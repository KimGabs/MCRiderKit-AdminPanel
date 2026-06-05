import React, { useState } from 'react';
import { useAdminData } from '../context/AdminDataContext';
import { auth, rtdb, loginWithGoogle, logoutUser } from '../firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile,
  sendEmailVerification
} from 'firebase/auth';
import { ref, set, update } from 'firebase/database';
import { 
  ShieldCheck, Database, ChevronRight, Lock, 
  User, Mail, KeyRound, Calendar, CreditCard, 
  AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, RefreshCw
} from 'lucide-react';

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { 
    currentUser, currentUserProfile, authLoading, dbStatus, toggleDbMode, showToast, setDemoProfile, users 
  } = useAdminData();
  
  const [loggingIn, setLoggingIn] = useState(false);
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  
  // Custom Registration Form Fields
  const [username, setusername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [licenseType, setLicenseType] = useState('Non-Professional');
  const [examDate, setExamDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [resending, setResending] = useState(false);

  const handleGoogleClick = async () => {
    setLoggingIn(true);
    setFormError(null);
    try {
      await loginWithGoogle();
      showToast("Successfully authenticated via Google Auth!", "success");
    } catch (err: any) {
      console.error(err);
      showToast("Google authentication interrupted.", "error");
      setFormError(err.message || "Failed to log in with Google.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setFormError(null);

    if (!email || !password) {
      setFormError("Please fill in email and password fields.");
      setLoggingIn(false);
      return;
    }

    if (mode === 'register' && !username) {
      setFormError("Please provide your full username for registration.");
      setLoggingIn(false);
      return;
    }

    if (password.length < 6) {
      setFormError("Password must be at least 6 characters long.");
      setLoggingIn(false);
      return;
    }

    const isLive = dbStatus.mode === 'live';

    try {
      if (mode === 'register') {
        // --- REGISTRATION FLOW ---
        if (isLive) {
          // 1. Firebase Admin Client signup
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const user = userCredential.user;

          // 2. Set Firebase Auth Display username
          await updateProfile(user, { displayName: username });

          // 3. Sync profile to Realtime Database
          const isRuntimeAdmin = email.toLowerCase() === "kimcarlo2@gmail.com";
          const newProfile = {
            id: user.uid,
            username: username,
            email: email,
            role: isRuntimeAdmin ? 'admin' : 'viewer',
            status: 'active',
            createdAt: Date.now(),
            lastLogin: Date.now(),
            quizzesTakenCount: 0,
            emailVerified: false, // Init as false to force verification check
            examDate: examDate || '',
            licenseType: licenseType || 'Non-Professional',
            onboardingComplete: true
          };
          
          await set(ref(rtdb, `users/${user.uid}`), newProfile);

          // 4. Send Verification Email Trigger
          try {
            await sendEmailVerification(user);
            showToast("Registration successful! A verification link has been sent to your email inbox.", "success");
          } catch (verificationErr: any) {
            console.error("Failed to trigger verification email:", verificationErr);
            showToast("Successfully registered, but verification link could not be sent. You can request a resend.", "warning");
          }
        } else {
          // --- DEMO REGISTRATION ---
          const isRuntimeAdmin = email.toLowerCase() === "kimcarlo2@gmail.com";
          const mockUid = `demo_user_${Date.now()}`;
          const newMockProfile = {
            id: mockUid,
            username: username,
            email: email,
            avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${mockUid}`,
            role: isRuntimeAdmin ? 'admin' : 'viewer',
            status: 'active' as const,
            createdAt: Date.now(),
            lastLogin: Date.now(),
            quizzesTakenCount: 0,
            hptsCount: 0,
            avgScore: 0,
            emailVerified: false,
            examDate: examDate || '',
            licenseType: licenseType || 'Non-Professional',
            onboardingComplete: true
          };

          setDemoProfile(newMockProfile);
          showToast("Successfully registered inside Local Simulator Cache!", "success");
        }
      } else {
        // --- SIGN IN FLOW ---
        if (isLive) {
          await signInWithEmailAndPassword(auth, email, password);
          showToast("Welcome back! Signed in with Firebase.", "success");
        } else {
          // --- DEMO SIGN IN ---
          const emailLower = email.toLowerCase();
          const matchedUser = users.find(u => u.email.toLowerCase() === emailLower);

          if (matchedUser) {
            if (matchedUser.status === 'blocked') {
              throw new Error("This profile is currently blocked by administration policy.");
            }
            setDemoProfile({
              ...matchedUser,
              lastLogin: Date.now()
            });
            showToast(`Sign in approved as ${matchedUser.username}!`, "success");
          } else {
            // Self-register them automatically on the fly to help with testing, or flag them
            setFormError("No demo profile found under that email. Select 'Create Account' to self-register.");
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = err.message || "Authentication process failed.";
      if (err.code === 'auth/email-already-in-use') {
        errMsg = "This email address is already connected to an account.";
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        errMsg = "Invalid password or email. Please check your credentials.";
      } else if (err.code === 'auth/user-not-found') {
        errMsg = "No profile exists with this email address.";
      }
      setFormError(errMsg);
      showToast(errMsg, "error");
    } finally {
      setLoggingIn(false);
    }
  };

  const bypassAuthForTesting = () => {
    const isRuntimeAdmin = "kimcarlo2@gmail.com";
    const demoAdminUser = {
      id: "demo_admin_uuid",
      userusername: "Demo Instructor / Admin",
      email: isRuntimeAdmin,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=admin`,
      role: 'admin' as const,
      status: 'active' as const,
      createdAt: Date.now(),
      lastLogin: Date.now(),
      quizzesTakenCount: 15,
      hptsCount: 12,
      avgScore: 92,
      emailVerified: true,
      licenseType: 'Non-Professional',
      examDate: 'Already Passed',
      onboardingComplete: true
    };
    
    setDemoProfile(demoAdminUser);
    showToast("Sandbox Admin Access Activated Securely!", "success");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-zinc-400">Checking credentials & active policies...</p>
        </div>
      </div>
    );
  }

  const isUserAuthenticated = currentUser || currentUserProfile;
  const isLive = dbStatus.mode === 'live';
  const isUnverified = !!isUserAuthenticated && (
    isLive 
      ? (currentUser && !currentUser.emailVerified) 
      : (currentUserProfile && !currentUserProfile.emailVerified)
  );

  if (isUserAuthenticated) {
    if (isUnverified) {
      const userEmail = isLive ? currentUser?.email : currentUserProfile?.email;
      const userName = isLive ? (currentUser?.displayName || "Rider") : (currentUserProfile?.username || "Rider");

      const handleResendVerification = async () => {
        setResending(true);
        try {
          if (isLive && auth.currentUser) {
            await sendEmailVerification(auth.currentUser);
            showToast(`Verification link has been resent to ${userEmail}!`, "success");
          } else {
            showToast(`Simulated: Verification email link resent to ${userEmail}`, "success");
          }
        } catch (err: any) {
          console.error(err);
          showToast(err.message || "Failed to resend verification email.", "error");
        } finally {
          setResending(false);
        }
      };

      const handleCheckVerification = async () => {
        setRefreshing(true);
        try {
          if (isLive && auth.currentUser) {
            await auth.currentUser.reload();
            if (auth.currentUser.emailVerified) {
              // Update RTDB status
              await update(ref(rtdb, `users/${auth.currentUser.uid}`), { emailVerified: true });
              
              showToast("Success! Your email has been verified.", "success");
              // Force page reload to sync state with dashboard
              window.location.reload();
            } else {
              showToast("Still unverified. Please check your inbox and verify your email.", "warning");
            }
          } else {
            // Simulated verified trigger
            if (currentUserProfile) {
              setDemoProfile({
                ...currentUserProfile,
                emailVerified: true
              });
              showToast("Simulator: Verification activated! Welcome.", "success");
            }
          }
        } catch (err: any) {
          console.error(err);
          showToast("Failed to refresh status. Please retry.", "error");
        } finally {
          setRefreshing(false);
        }
      };

      const handleSignOutAction = async () => {
        try {
          if (isLive) {
            await logoutUser();
          } else {
            setDemoProfile(null);
          }
          showToast("Session cancelled successfully.", "success font-semibold");
        } catch (err) {
          console.warn("Failed signout:", err);
        }
      };

      return (
        <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 relative overflow-hidden text-zinc-100">
          <div className="absolute top-10 left-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl opacity-70" />
          <div className="absolute right-10 bottom-10 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl opacity-50" />

          <div className="w-full max-w-lg bg-[#111114] border border-[#27272a] rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6 text-center">
            
            <div className="h-16 w-16 bg-amber-950/40 border border-amber-900/60 rounded-3xl flex items-center justify-center mx-auto text-amber-400 shadow-md">
              <Mail className="h-7 w-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-white">Verify Your Email</h2>
              <p className="text-xs text-zinc-400">
                Welcome, <span className="text-indigo-400 font-semibold">{userName}</span>! We sent a security verification link to:
              </p>
              <div className="py-2 px-3.5 bg-[#161619] border border-[#27272a] rounded-xl inline-block text-xs font-semibold text-zinc-200 select-all">
                {userEmail}
              </div>
              <p className="text-[11px] text-zinc-500 max-w-sm mx-auto mt-2 leading-relaxed">
                If you don't find it in your main inbox, please check your <span className="text-zinc-450 font-semibold">Spam</span> or <span className="text-zinc-450 font-semibold">Promotions</span> folder. You must verify your email address before continuing.
              </p>
            </div>

            <div className="bg-amber-950/25 border border-amber-900/40 p-4 rounded-2xl flex items-start gap-3 text-left text-xs text-amber-300">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" />
              <div className="space-y-1">
                <span className="font-bold text-amber-400">Security Requirement</span>
                <p className="leading-relaxed text-zinc-400 text-[11px]">
                  {isLive 
                    ? "Our platform requires verified accounts for secure access. Once clicked, press the validation trigger below to enter." 
                    : "SANDBOX MODE: Click 'Simulate Verification' to pass local cache test cases."}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={refreshing}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {refreshing ? (
                  <RefreshCw className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isLive ? 'Check Verification Status' : 'Simulate Verification'}</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="py-2.5 border border-[#27272a] hover:border-zinc-500 bg-[#161619] hover:bg-[#1a1a1f] text-zinc-300 font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {resending ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-zinc-500" />
                  ) : (
                    <span>Resend Link</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSignOutAction}
                  className="py-2.5 border border-[#27272a] hover:border-red-500/50 bg-[#161619] hover:bg-[#201014]/10 text-zinc-400 hover:text-red-400 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Change Account
                </button>
              </div>
            </div>

            <div className="text-[10px] text-zinc-500 pt-2 border-t border-[#27272a] flex items-center justify-center gap-1 text-center font-mono select-none">
              <ShieldCheck className="h-3 w-3 text-indigo-500" />
              <span>MCRIDER KIT</span>
            </div>

          </div>
        </div>
      );
    }

    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 relative overflow-hidden text-zinc-100">
      {/* Visual background atmospheric layers */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl opacity-70" />
      <div className="absolute right-10 bottom-10 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl opacity-50" />

      {/* Main Container Card */}
      <div className="w-full max-w-lg bg-[#111114] border border-[#27272a] rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6">

        {/* Card Header branding */}
        <div className="text-center space-y-2">
          <div className="h-12 w-12 bg-indigo-950/40 border border-indigo-900/60 rounded-2xl flex items-center justify-center mx-auto text-indigo-400 shadow-sm">
            <img src="/mcriderkit-logo.webp" alt="MCRider Kit Logo"/>
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">MCRiders Kit Dashboard</h2>
          </div>
        </div>

        {/* Dynamic Selector Tabs */}
        <div className="flex bg-[#161619] p-1 rounded-xl border border-[#27272a] select-none p-1 bg-[#161619] border border-[#27272a] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setFormError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              mode === 'signin' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setFormError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              mode === 'register' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Custom Form Error Block */}
        {formError && (
          <div className="bg-red-950/20 border border-red-900/50 p-3.5 rounded-xl flex items-start gap-2.5 text-xs text-red-400 animate-fadeIn">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{formError}</p>
          </div>
        )}

        {/* Email/Password Auth Form */}
        <form onSubmit={handleEmailAuthSubmit} className="space-y-4">
          
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400 block">Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="e.g. Rider"
                  value={username}
                  onChange={(e) => setusername(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#161619] border border-[#27272a] focus:border-indigo-500 text-white text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium placeholder-zinc-650"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400 block">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                placeholder="rider@mcriderkit.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-[#161619] border border-[#27272a] focus:border-indigo-500 text-white text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium placeholder-zinc-650"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400 block">Secure Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
                <KeyRound className="h-4 w-4" />
              </span>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-[#161619] border border-[#27272a] focus:border-indigo-500 text-white text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium placeholder-zinc-650"
                required
              />
            </div>
          </div>

          {/* Self-Registration Custom Fields (License Type & Exam Date) */}
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400 block flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5 text-zinc-500" />
                  Target License
                </label>
                <select
                  value={licenseType}
                  onChange={(e) => setLicenseType(e.target.value)}
                  className="w-full px-3 py-2 bg-[#161619] border border-[#27272a] focus:border-indigo-500 text-white text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium cursor-pointer"
                >
                  <option value="Non-Professional">Non-Professional</option>
                  <option value="Professional">Professional</option>
                  
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-400 block flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                  Exam Date <span className="text-[10px] text-zinc-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#161619] border border-[#27272a] focus:border-indigo-500 text-white text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Core Auth Action Trigger */}
          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/25 transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loggingIn ? (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>{mode === 'signin' ? 'Log In' : 'Complete Self-Registration'}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Third-party Sign In popups */}
        <div className="grid gap-3">
          <button
            onClick={handleGoogleClick}
            disabled={loggingIn}
            className="py-2.5 border border-[#27272a] hover:border-indigo-500 bg-[#161619] hover:bg-[#1a1a1f] text-zinc-200 font-semibold text-xs rounded-xl transition-all duration-150 shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google Logo" className="h-4 w-4" />
            <span>Google Web Auth</span>
          </button>
        </div>
      </div>
    </div>
  );
};
