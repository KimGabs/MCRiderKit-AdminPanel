import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserDef, QuizDef, AttemptDef, RoleDetail, UserRole, RolePermissionDef } from '../types';
import { 
  INITIAL_USERS, 
  INITIAL_QUIZZES, 
  INITIAL_ATTEMPTS, 
  INITIAL_PERMISSIONS, 
  INITIAL_ROLES 
} from '../initialData';
import { auth, rtdb } from '../firebase';
import { onValue, ref, set, update, push, remove, get } from 'firebase/database';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

interface DatabaseConnectionStatus {
  mode: 'live' | 'demo';
  connected: boolean;
  error: string | null;
}

interface AdminDataContextProps {
  // Authentication State
  currentUser: FirebaseUser | null;
  currentUserProfile: UserDef | null;
  authLoading: boolean;

  // System Setup State
  dbStatus: DatabaseConnectionStatus;
  toggleDbMode: () => void;

  // Core Entity Arrays
  users: UserDef[];
  quizzes: QuizDef[];
  attempts: AttemptDef[];
  roles: RoleDetail[];
  permissions: RolePermissionDef[];

  // Mutators / Write Operations
  updateUserRole: (userId: string, role: UserRole) => Promise<void>;
  updateUserStatus: (userId: string, status: 'active' | 'blocked') => Promise<void>;
  updateUserEmailVerified: (userId: string, emailVerified: boolean) => Promise<void>;
  createUser: (user: Omit<UserDef, 'id' | 'createdAt' | 'lastActive' | 'quizzesTakenCount' | 'avgScore'>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;

  setDemoProfile: (profile: UserDef | null) => void;

  createQuiz: (quiz: Omit<QuizDef, 'id' | 'createdAt' | 'questionsCount'> & { id?: string }) => Promise<void>;
  updateQuiz: (quizId: string, updatedQuiz: Partial<QuizDef>) => Promise<void>;
  deleteQuiz: (quizId: string) => Promise<void>;

  updateRolePermissions: (role: UserRole, permissions: string[]) => Promise<void>;

  // UI Toast helper
  toast: { message: string; type: 'success' | 'warning' | 'error' | null };
  showToast: (message: string, type: 'success' | 'warning' | 'error') => void;
  clearToast: () => void;
}

const AdminDataContext = createContext<AdminDataContextProps | undefined>(undefined);

export const AdminDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Live vs Demo State Settings
  const [dbStatus, setDbStatus] = useState<DatabaseConnectionStatus>(() => {
    const savedMode = localStorage.getItem('mcrider_db_mode');
    return {
      mode: savedMode === 'live' ? 'live' : 'demo',
      connected: false,
      error: null,
    };
  });

  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserDef | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Lists State
  const [users, setUsers] = useState<UserDef[]>([]);
  const [quizzes, setQuizzes] = useState<QuizDef[]>([]);
  const [attempts, setAttempts] = useState<AttemptDef[]>([]);
  const [roles, setRoles] = useState<RoleDetail[]>(INITIAL_ROLES);
  const [permissions] = useState<RolePermissionDef[]>(INITIAL_PERMISSIONS);

  // Toast message
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' | 'error' | null }>({
    message: '',
    type: null,
  });

  const showToast = (message: string, type: 'success' | 'warning' | 'error') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => prev.message === message ? { message: '', type: null } : prev);
    }, 4000);
  };

  const clearToast = () => setToast({ message: '', type: null });

  // Load / Sync Local State
  useEffect(() => {
    // Check if localStorage lists exist. If not, bootstrap them.
    if (!localStorage.getItem('mcr_users')) {
      localStorage.setItem('mcr_users', JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem('mcr_quizzes')) {
      localStorage.setItem('mcr_quizzes', JSON.stringify(INITIAL_QUIZZES));
    }
    if (!localStorage.getItem('mcr_attempts')) {
      localStorage.setItem('mcr_attempts', JSON.stringify(INITIAL_ATTEMPTS));
    }
    if (!localStorage.getItem('mcr_roles')) {
      localStorage.setItem('mcr_roles', JSON.stringify(INITIAL_ROLES));
    }

    if (dbStatus.mode === 'demo') {
      const u = JSON.parse(localStorage.getItem('mcr_users') || '[]');
      const q = JSON.parse(localStorage.getItem('mcr_quizzes') || '[]');
      const a = JSON.parse(localStorage.getItem('mcr_attempts') || '[]');
      const r = JSON.parse(localStorage.getItem('mcr_roles') || '[]');

      setUsers(u);
      setQuizzes(q);
      setAttempts(a);
      setRoles(r);
      setDbStatus(prev => ({ ...prev, connected: true, error: null }));
    }
  }, [dbStatus.mode]);

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        // Bootstrapped Admin: Check user email from runtime (kimcarlo2@gmail.com)
        const runtimeEmail = "kimcarlo2@gmail.com";
        const isRuntimeAdmin = user.email?.toLowerCase() === runtimeEmail.toLowerCase();
        
        const profile: UserDef = {
          id: user.uid,
          name: user.displayName || user.email?.split('@')[0] || "Authenticated User",
          email: user.email || "",
          avatarUrl: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
          role: isRuntimeAdmin ? 'admin' : 'viewer', // Bootstrapped Admin check
          status: 'active',
          createdAt: Date.now(),
          lastActive: Date.now(),
          lastLogin: Date.now(),
          quizzesTakenCount: 1,
          hptsCount: 0,
          avgScore: 90,
          emailVerified: user.emailVerified
        };
        setCurrentUserProfile(profile);

        // If live mode is active, sync user database record (this covers Google Sign-In registration)
        const isLive = localStorage.getItem('mcrider_db_mode') === 'live';
        if (isLive) {
          const userRef = ref(rtdb, `users/${user.uid}`);
          get(userRef).then((snapshot) => {
            if (!snapshot.exists()) {
              // Create new database record for this user
              set(userRef, {
                id: user.uid,
                username: user.displayName?.toLowerCase().replace(/\s+/g, '') || user.email?.split('@')[0] || "rider",
                name: user.displayName || user.email?.split('@')[0] || "Authenticated User",
                email: user.email || "",
                avatarUrl: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
                role: isRuntimeAdmin ? 'admin' : 'viewer',
                status: 'active',
                createdAt: Date.now(),
                lastActive: Date.now(),
                lastLogin: Date.now(),
                quizzesTakenCount: 1,
                hptsCount: 0,
                avgScore: 90,
                emailVerified: user.emailVerified,
                onboardingComplete: true,
                licenseType: 'Non-Professional',
                examDate: ''
              }).catch(e => console.error("Failed to create new live user in RTDB:", e));
            } else {
              // Update last active and login timestamps
              update(userRef, {
                lastActive: Date.now(),
                lastLogin: Date.now(),
                emailVerified: user.emailVerified
              }).catch(e => console.error("Failed to update user login timestamps in RTDB:", e));
            }
          }).catch(err => {
            console.error("RTDB lookup failed on auth verification:", err);
          });
        }

        // Also add or update this user in our active list
        setUsers(prev => {
          if (!prev.some(u => u.email.toLowerCase() === profile.email.toLowerCase())) {
            const updated = [profile, ...prev];
            localStorage.setItem('mcr_users', JSON.stringify(updated));
            return updated;
          }
          return prev.map(u => u.email.toLowerCase() === profile.email.toLowerCase() ? { ...u, lastActive: Date.now(), lastLogin: Date.now() } : u);
        });
      } else {
        const savedDemoUser = localStorage.getItem('mcr_demo_user');
        if (savedDemoUser) {
          try {
            setCurrentUserProfile(JSON.parse(savedDemoUser));
          } catch (e) {
            setCurrentUserProfile(null);
          }
        } else {
          setCurrentUserProfile(null);
        }
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Synchronize currentUserProfile with the users list database/local record
  useEffect(() => {
    const loggedInEmail = currentUser?.email || currentUserProfile?.email;
    if (!loggedInEmail) return;

    const emailLower = loggedInEmail.toLowerCase();
    const matchedUserFromList = users.find(u => u.email.toLowerCase() === emailLower);

    if (matchedUserFromList) {
      setCurrentUserProfile(prev => {
        if (!prev) return matchedUserFromList;
        if (
          prev.role !== matchedUserFromList.role ||
          prev.status !== matchedUserFromList.status ||
          prev.name !== matchedUserFromList.name ||
          prev.avatarUrl !== matchedUserFromList.avatarUrl ||
          prev.emailVerified !== matchedUserFromList.emailVerified ||
          prev.accountActive !== matchedUserFromList.accountActive
        ) {
          const updated = { ...prev, ...matchedUserFromList };
          if (dbStatus.mode === 'demo') {
            localStorage.setItem('mcr_demo_user', JSON.stringify(updated));
          }
          return updated;
        }
        return prev;
      });
    }
  }, [users, currentUser, currentUserProfile?.email, dbStatus.mode]);

  // Sync with Live Firebase RTDB when Mode is 'live'
  useEffect(() => {
    if (dbStatus.mode !== 'live') return;

    let unsubUsers = () => {};
    let unsubQuizzes = () => {};
    let unsubAttempts = () => {};
    let unsubRoles = () => {};

    try {
      // Connect to users
      const usersRef = ref(rtdb, 'users');
      unsubUsers = onValue(usersRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list = Object.entries(data).map(([key, val]: [string, any]) => {
            if (val && typeof val === 'object') {
              const accountActive = val.accountActive !== undefined ? val.accountActive : (val.status !== 'blocked');
              const statusValue = val.status || (accountActive ? 'active' : 'blocked');
              const usernameValue = val.username || val.name?.toLowerCase().replace(/\s+/g, '') || val.email?.split('@')[0] || `user_${key.substring(0, 5)}`;
              
              const hpthistoryObj = val.hpthistory || val.hptHistory || null;
              const examHistoryObj = val.examhistory || val.examHistory || null;
              let computedHptsCount = 0;
              if (hpthistoryObj && typeof hpthistoryObj === 'object') {
                computedHptsCount = Object.keys(hpthistoryObj).length;
              } else if (val.hptsCount !== undefined) {
                computedHptsCount = val.hptsCount;
              } else {
                computedHptsCount = val.quizzesTakenCount || 0;
              }

              return {
                id: val.id || key,
                username: usernameValue,
                name: val.name || val.username || val.email?.split('@')[0] || `User ${key.substring(0, 5)}`,
                email: val.email || '',
                avatarUrl: val.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${val.email || key}`,
                role: val.role || 'viewer',
                status: statusValue as 'active' | 'blocked',
                createdAt: val.accountCreated || val.createdAt || null,
                lastActive: val.lastLogin || val.lastActive || null,
                quizzesTakenCount: val.quizzesTakenCount || 0,
                hptsCount: computedHptsCount,
                hpthistory: hpthistoryObj,
                examhistory: examHistoryObj,
                examHistory: examHistoryObj,
                avgScore: val.avgScore || 0,
                emailVerified: val.emailVerified !== undefined ? val.emailVerified : false,
                
                // Custom fields
                accountActive,
                accountCreated: val.accountCreated || (val.createdAt ? new Date(val.createdAt).getTime() : null),
                lastLogin: val.lastLogin || (val.lastActive ? new Date(val.lastActive).getTime() : null),
                examDate: val.examDate || '',
                licenseType: val.licenseType || '',
                onboardingComplete: val.onboardingComplete !== undefined ? val.onboardingComplete : false,
                trophyCount: val.trophyCount !== undefined ? val.trophyCount : 0,
                maxStreak: val.maxStreak !== undefined ? val.maxStreak : 0,
                masteredQuestions: val.masteredQuestions || null
              } as UserDef;
            }
            return null;
          }).filter(Boolean) as UserDef[];
          setUsers(list);
        } else {
          // If live database has no users, we copy current local storage users to RTDB to seed it!
          const localList = JSON.parse(localStorage.getItem('mcr_users') || '[]');
          localList.forEach((u: UserDef) => {
            set(ref(rtdb, `users/${u.id}`), u).catch(err => console.warn("Seed users live failed:", err));
          });
          setUsers(localList);
        }
        setDbStatus(prev => ({ ...prev, connected: true, error: null }));
      }, (error) => {
        console.error("Firebase RTDB sync error (users):", error);
        setDbStatus(prev => ({ 
          ...prev, 
          connected: false, 
          error: "Permission denied or connection failed. Reaching sandbox restrictions." 
        }));
        showToast("Firebase connection restricted by current rules. Displaying offline persistent cache.", "warning");
        // Fallback to local
        const u = JSON.parse(localStorage.getItem('mcr_users') || '[]');
        setUsers(u);
      });

      // Connect to quizzes
      const quizzesRef = ref(rtdb, 'quizzes');
      unsubQuizzes = onValue(quizzesRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list = Object.entries(data).map(([key, val]: [string, any]) => {
            if (val && typeof val === 'object') {
              return {
                id: val.id || key,
                title: val.title || 'Untitled Quiz',
                description: val.description || '',
                category: val.category || 'General',
                difficulty: val.difficulty || 'medium',
                durationMinutes: val.durationMinutes || 10,
                questionsCount: val.questionsCount || val.questions?.length || 0,
                createdAt: val.createdAt || new Date().toISOString(),
                questions: val.questions || []
              } as QuizDef;
            }
            return null;
          }).filter(Boolean) as QuizDef[];
          setQuizzes(list);
        } else {
          // Seed Quizzes
          const localList = JSON.parse(localStorage.getItem('mcr_quizzes') || '[]');
          localList.forEach((q: QuizDef) => {
            set(ref(rtdb, `quizzes/${q.id}`), q).catch(err => console.warn("Seed quizzes live failed:", err));
          });
          setQuizzes(localList);
        }
      }, (error) => {
        console.warn("RTDB sync error (quizzes):", error);
        const q = JSON.parse(localStorage.getItem('mcr_quizzes') || '[]');
        setQuizzes(q);
      });

      // Connect to attempts
      const attemptsRef = ref(rtdb, 'attempts');
      unsubAttempts = onValue(attemptsRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list = Object.entries(data).map(([key, val]: [string, any]) => {
            if (val && typeof val === 'object') {
              return {
                id: val.id || key,
                userId: val.userId || '',
                userName: val.userName || 'Anonymous User',
                userEmail: val.userEmail || '',
                quizId: val.quizId || '',
                quizTitle: val.quizTitle || 'Deleted Quiz',
                score: val.score || 0,
                maxScore: val.maxScore || 0,
                percentage: val.percentage || 0,
                completedAt: val.completedAt || new Date().toISOString(),
                durationSeconds: val.durationSeconds || 0,
                status: val.status || 'passed'
              } as AttemptDef;
            }
            return null;
          }).filter(Boolean) as AttemptDef[];
          setAttempts(list);
        } else {
          // Seed Attempts
          const localList = JSON.parse(localStorage.getItem('mcr_attempts') || '[]');
          localList.forEach((a: AttemptDef) => {
            set(ref(rtdb, `attempts/${a.id}`), a).catch(err => console.warn("Seed attempts live failed:", err));
          });
          setAttempts(localList);
        }
      }, (error) => {
        console.warn("RTDB sync error (attempts):", error);
        const a = JSON.parse(localStorage.getItem('mcr_attempts') || '[]');
        setAttempts(a);
      });

      // Connect to roles
      const rolesRef = ref(rtdb, 'roles');
      unsubRoles = onValue(rolesRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          setRoles(data as RoleDetail[]);
        } else {
          set(ref(rtdb, 'roles'), INITIAL_ROLES).catch(err => console.warn("Seed roles failed:", err));
          setRoles(INITIAL_ROLES);
        }
      }, (error) => {
        console.warn("RTDB sync error (roles):", error);
        const r = JSON.parse(localStorage.getItem('mcr_roles') || '[]');
        setRoles(r);
      });

    } catch (err) {
      console.error("General Firebase RTDB connection failed:", err);
      setDbStatus(prev => ({ ...prev, connected: false, error: "Initialization failed" }));
    }

    return () => {
      unsubUsers();
      unsubQuizzes();
      unsubAttempts();
      unsubRoles();
    };
  }, [dbStatus.mode]);

  // Toggle Database Mode
  const toggleDbMode = () => {
    setDbStatus(prev => {
      const nextMode = prev.mode === 'live' ? 'demo' : 'live';
      localStorage.setItem('mcrider_db_mode', nextMode);
      showToast(`Switched interface dashboard to ${nextMode.toUpperCase()} mode!`, 'success');
      return {
        ...prev,
        mode: nextMode,
        connected: false,
        error: null
      };
    });
  };

  // MUTATORS: Users Management
  const updateUserRole = async (userId: string, role: UserRole) => {
    // 1. Update local cache
    const updatedUsers = users.map(u => u.id === userId ? { ...u, role } : u);
    setUsers(updatedUsers);
    localStorage.setItem('mcr_users', JSON.stringify(updatedUsers));

    // 2. Sync Live Firebase DB
    if (dbStatus.mode === 'live') {
      try {
        await update(ref(rtdb, `users/${userId}`), { role });
        showToast("User role updated successfully in Realtime Database!", "success");
      } catch (error: any) {
        showToast(`Locally saved: Firebase sync failed (${error.message || 'Permission denied'})`, "warning");
      }
    } else {
      showToast("User role updated successfully (Simulated Local Storage)!", "success");
    }
  };

  const updateUserStatus = async (userId: string, status: 'active' | 'blocked') => {
    const accountActive = status === 'active';
    // 1. Update local cache
    const updatedUsers = users.map(u => u.id === userId ? { ...u, status, accountActive } : u);
    setUsers(updatedUsers);
    localStorage.setItem('mcr_users', JSON.stringify(updatedUsers));

    // 2. Sync Live Firebase DB
    if (dbStatus.mode === 'live') {
      try {
        await update(ref(rtdb, `users/${userId}`), { status, accountActive });
        showToast(`User status set to ${status} in Realtime Database!`, "success");
      } catch (error: any) {
        showToast(`Locally set to ${status}: Firebase sync restricted.`, "warning");
      }
    } else {
      showToast(`User status marked as ${status} (Local Sandbox)!`, "success");
    }
  };

  const updateUserEmailVerified = async (userId: string, emailVerified: boolean) => {
    // 1. Update local cache
    const updatedUsers = users.map(u => u.id === userId ? { ...u, emailVerified } : u);
    setUsers(updatedUsers);
    localStorage.setItem('mcr_users', JSON.stringify(updatedUsers));

    // 2. Sync Live Firebase DB
    if (dbStatus.mode === 'live') {
      try {
        await update(ref(rtdb, `users/${userId}`), { emailVerified });
        showToast(`User email verification status updated in Realtime DB!`, "success");
      } catch (error: any) {
        showToast(`Locally set to ${emailVerified ? 'Verified' : 'Unverified'}: Firebase sync restricted.`, "warning");
      }
    } else {
      showToast(`User email verification set to ${emailVerified ? 'Verified' : 'Unverified'} (Local Sandbox)!`, "success");
    }
  };

  const createUser = async (user: Omit<UserDef, 'id' | 'createdAt' | 'lastActive' | 'quizzesTakenCount' | 'avgScore'>) => {
    const newId = `user_${Date.now()}`;
    const newUser: UserDef = {
      ...user,
      id: newId,
      createdAt: Date.now(),
      lastActive: Date.now(),
      lastLogin: Date.now(),
      quizzesTakenCount: 0,
      avgScore: 0,
    };

    // 1. Local Cache
    const updatedUsers = [newUser, ...users];
    setUsers(updatedUsers);
    localStorage.setItem('mcr_users', JSON.stringify(updatedUsers));

    // 2. Sync Live Firebase DB
    if (dbStatus.mode === 'live') {
      try {
        await set(ref(rtdb, `users/${newId}`), newUser);
        showToast("New user account registered in Realtime DB!", "success");
      } catch (error: any) {
        showToast("Locally created user. Firebase connection restricted.", "warning");
      }
    } else {
      showToast("New user registered successfully (Local Sandbox)!", "success");
    }
  };

  const deleteUser = async (userId: string) => {
    // 1. Local Cache
    const updatedUsers = users.filter(u => u.id !== userId);
    setUsers(updatedUsers);
    localStorage.setItem('mcr_users', JSON.stringify(updatedUsers));

    // 2. Sync Live DB
    if (dbStatus.mode === 'live') {
      try {
        await remove(ref(rtdb, `users/${userId}`));
        showToast("User deleted from Realtime Database!", "success");
      } catch (error: any) {
        showToast("Locally removed user: Firebase sync failed.", "warning");
      }
    } else {
      showToast("User account permanently purged (Local Cache)!", "success");
    }
  };

  // MUTATORS: Quizzes Management
  const createQuiz = async (quiz: Omit<QuizDef, 'id' | 'createdAt' | 'questionsCount'> & { id?: string }) => {
    const quizId = quiz.id || `quiz_${Date.now()}`;
    const newQuiz: QuizDef = {
      ...quiz,
      id: quizId,
      createdAt: new Date().toISOString(),
      questionsCount: quiz.questions?.length || 0,
    };

    // 1. Local Cache
    const updatedQuizzes = [newQuiz, ...quizzes];
    setQuizzes(updatedQuizzes);
    localStorage.setItem('mcr_quizzes', JSON.stringify(updatedQuizzes));

    // 2. Sync Live DB
    if (dbStatus.mode === 'live') {
      try {
        await set(ref(rtdb, `quizzes/${quizId}`), newQuiz);
        showToast("New quiz generated successfully in Firebase!", "success");
      } catch (error: any) {
        showToast("Locally generated quiz: Firebase sync restricted.", "warning");
      }
    } else {
      showToast("Quiz catalog updated (Local Sandbox)!", "success");
    }
  };

  const updateQuiz = async (quizId: string, updatedQuiz: Partial<QuizDef>) => {
    // 1. Local Cache
    const updatedList = quizzes.map(q => {
      if (q.id === quizId) {
        const fullQuiz = { ...q, ...updatedQuiz };
        fullQuiz.questionsCount = fullQuiz.questions?.length || 0;
        return fullQuiz;
      }
      return q;
    });
    setQuizzes(updatedList);
    localStorage.setItem('mcr_quizzes', JSON.stringify(updatedList));

    // 2. Sync Live Database
    if (dbStatus.mode === 'live') {
      try {
        // Prepare questions representation safe for Realtime DB
        const modifications = { ...updatedQuiz };
        if (updatedQuiz.questions) {
          modifications.questionsCount = updatedQuiz.questions.length;
        }
        await update(ref(rtdb, `quizzes/${quizId}`), modifications);
        showToast("Quiz updated in Realtime Database!", "success");
      } catch (error: any) {
        showToast("Locally updated quiz: Firebase sync restricted.", "warning");
      }
    } else {
      showToast("Quiz details revised successfully!", "success");
    }
  };

  const deleteQuiz = async (quizId: string) => {
    // 1. Local Cache
    const updatedQuizzes = quizzes.filter(q => q.id !== quizId);
    setQuizzes(updatedQuizzes);
    localStorage.setItem('mcr_quizzes', JSON.stringify(updatedQuizzes));

    // 2. Sync Live DB
    if (dbStatus.mode === 'live') {
      try {
        await remove(ref(rtdb, `quizzes/${quizId}`));
        showToast("Quiz removed from Realtime DB!", "success");
      } catch (error: any) {
        showToast("Locally deleted: Firebase sync failed.", "warning");
      }
    } else {
      showToast("Quiz permanently deleted (Local Sandbox)!", "success");
    }
  };

  // MUTATORS: Role Permissions Management
  const updateRolePermissions = async (role: UserRole, updatedPermissions: string[]) => {
    // 1. Local Cache
    const updatedRoles = roles.map(r => r.role === role ? { ...r, permissions: updatedPermissions } : r);
    setRoles(updatedRoles);
    localStorage.setItem('mcr_roles', JSON.stringify(updatedRoles));

    // 2. Sync Live DB
    if (dbStatus.mode === 'live') {
      try {
        await set(ref(rtdb, 'roles'), updatedRoles);
        showToast("RBAC policy permissions synchronized to Firebase!", "success");
      } catch (error: any) {
        showToast("Locally adjusted roles: Firebase synchronization restricted.", "warning");
      }
    } else {
      showToast("Access control schema updated (Local Sandbox)!", "success");
    }
  };

  const setDemoProfile = (profile: UserDef | null) => {
    if (profile) {
      localStorage.setItem('mcr_demo_user', JSON.stringify(profile));
      setCurrentUserProfile(profile);
      setUsers(prev => {
        if (!prev.some(u => u.email.toLowerCase() === profile.email.toLowerCase())) {
          const updated = [profile, ...prev];
          localStorage.setItem('mcr_users', JSON.stringify(updated));
          return updated;
        }
        return prev.map(u => u.email.toLowerCase() === profile.email.toLowerCase() ? { ...u, lastActive: Date.now(), lastLogin: Date.now() } : u);
      });
    } else {
      localStorage.removeItem('mcr_demo_user');
      setCurrentUserProfile(null);
    }
  };

  return (
    <AdminDataContext.Provider
      value={{
        currentUser,
        currentUserProfile,
        authLoading,
        dbStatus,
        toggleDbMode,
        users,
        quizzes,
        attempts,
        roles,
        permissions,
        updateUserRole,
        updateUserStatus,
        updateUserEmailVerified,
        createUser,
        deleteUser,
        setDemoProfile,
        createQuiz,
        updateQuiz,
        deleteQuiz,
        updateRolePermissions,
        toast,
        showToast,
        clearToast,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
};

export const useAdminData = () => {
  const context = useContext(AdminDataContext);
  if (!context) {
    throw new Error("useAdminData must be used within an AdminDataProvider");
  }
  return context;
};
