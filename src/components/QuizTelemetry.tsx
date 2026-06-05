import React, { useState, useEffect, useMemo } from 'react';
import { useAdminData } from '../context/AdminDataContext';
import { 
  db, auth 
} from '../firebase';
import { 
  collection, 
  onSnapshot, 
  doc, 
  addDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { 
  Database, Plus, Trash2, Edit, Search, HelpCircle, Save, X, 
  BookOpen, Layers, CheckCircle2, Languages, Image, Sparkles, 
  AlertTriangle, Filter, Eye, ArrowRight, Server, FileText, ChevronRight,
  RefreshCw, ShieldAlert
} from 'lucide-react';

// Define Firestore Question Structure
export interface FirestoreQuestion {
  id: string; // Document ID
  answerIndex: number;
  category: string;
  choices: string[];
  choicesTL: string[];
  explanation: string;
  explanationTL: string;
  imageUrl?: string;
  imageURL?: string; // Fallback for casing
  licenseType: string; // 'Pro' | 'Non-Pro'
  text: string;
  textTL: string;
}

// Security & Database Ops Error Handling conform with Guidelines
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Payload: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// High Quality Offline Seed Questions for Resilience and Sandbox demo
const SEED_QUESTIONS: FirestoreQuestion[] = [
  {
    id: "q_seed_1",
    answerIndex: 1,
    category: "Passenger & Public Safety",
    choices: [
      "Open immediately",
      "Check mirrors and surroundings for approaching vehicles",
      "Accelerate slightly",
      "Ignore traffic"
    ],
    choicesTL: [
      "Buksan agad",
      "Suriin ang salamin at paligid kung may paparating na sasakyan",
      "Dagdagan ang silinyador",
      "Balewalain ang trapiko"
    ],
    explanation: "Checking surroundings prevents dooring accidents and ensures absolute passenger safety.",
    explanationTL: "Nakakaiwas ito sa aksidenteng mabangga ang pinto ng sasakyan o makabangga ng paparating na bisikleta.",
    imageUrl: "",
    licenseType: "Pro",
    text: "What should you do before opening doors for passengers to alight?",
    textTL: "Ano ang dapat gawin bago buksan ang pinto para bumaba ang pasahero?"
  },
  {
    id: "q_seed_2",
    answerIndex: 2,
    category: "Road Signs & Markings",
    choices: [
      "No Parking",
      "No Entry for all vehicles",
      "No overtaking allowed within the zone",
      "Yield right of way"
    ],
    choicesTL: [
      "Bawal pumarada",
      "Bawal pumasok ang lahat ng sasakyan",
      "Bawal lumampas o mag-overtake sa lugar na ito",
      "Magbigay-daan sa may karapatan"
    ],
    explanation: "A double solid yellow line on the road signifies a highly restricted zone where overtaking is strictly prohibited in both directions.",
    explanationTL: "Ang dobleng linyang dilaw ay nangangahulugang bawal mag-overtake o lumampas sa kabilang linya ang magkabilang direksyon.",
    imageUrl: "https://images.unsplash.com/photo-1542128962-9d50ad7bf014?auto=format&fit=crop&q=80&w=400",
    licenseType: "Non-Pro",
    text: "What does a double solid yellow road centerline indicate?",
    textTL: "Ano ang ibig sabihin ng dobleng solidong linyang dilaw (double solid yellow line) sa gitna ng daan?"
  },
  {
    id: "q_seed_3",
    answerIndex: 0,
    category: "General Driving & Regulations",
    choices: [
      "Apply the defensive driving principle and reduce speed",
      "Sound your horn continuously to force others away",
      "Swerve quickly to either shoulder",
      "Accelerate to clear the intersection quickly"
    ],
    choicesTL: [
      "Ipatupad ang defensive driving at bawasan ang bilis",
      "Bumusal nang tuluy-tuloy upang umalis ang iba",
      "Mabilis na kumaliwa o kumanan sa gilid ng daan",
      "Pabilisin ang takbo upang makalagpas agad sa interseksyon"
    ],
    explanation: "Approaching public school zones and pedestrian crossings mandates immediate reduction of speed and pre-emptive braking for extreme hazard mitigation.",
    explanationTL: "Ang paglapit sa lugar ng paaralan at pedestrian crossing ay nangangailangan ng agarang pagbawas ng bilis para sa kaligtasan.",
    imageUrl: "",
    licenseType: "Non-Pro",
    text: "When approaching a busy pedestrian crossing or a school zone, what is the best practice?",
    textTL: "Kapag lumalapit sa isang mataong tawiran ng tao o lugar ng paaralan, ano ang pinakamainam na gawin?"
  }
];

export const QuizTelemetry: React.FC = () => {
  const { currentUserProfile, showToast, roles } = useAdminData();

  // Firestore Stream States
  const [questions, setQuestions] = useState<FirestoreQuestion[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDemoData, setIsDemoData] = useState<boolean>(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Active question selected in Master-Detail layout
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLicenseType, setSelectedLicenseType] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Form states for creation and modification
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null); // null means adding new
  const [formState, setFormState] = useState({
    text: '',
    textTL: '',
    category: 'General Driving & Regulations',
    licenseType: 'Pro',
    answerIndex: 0,
    imageUrl: '',
    explanation: '',
    explanationTL: '',
    choices: ['', '', '', ''],
    choicesTL: ['', '', '', '']
  });

  // Fetch Firestore Questions with real-time onSnapshot listener
  useEffect(() => {
    setLoading(true);
    setFirestoreError(null);

    const questionsCollection = collection(db, 'questions');

    const unsubscribe = onSnapshot(
      questionsCollection,
      (snapshot) => {
        const list: FirestoreQuestion[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            answerIndex: data.answerIndex !== undefined ? Number(data.answerIndex) : 0,
            category: data.category || 'General',
            choices: Array.isArray(data.choices) ? data.choices : [],
            choicesTL: Array.isArray(data.choicesTL) ? data.choicesTL : [],
            explanation: data.explanation || '',
            explanationTL: data.explanationTL || '',
            imageUrl: data.imageUrl || data.imageURL || '',
            imageURL: data.imageURL || data.imageUrl || '',
            licenseType: data.licenseType || 'Pro',
            text: data.text || '',
            textTL: data.textTL || '',
          });
        });

        setQuestions(list);
        setLoading(false);
        setIsDemoData(false);
        if (list.length > 0 && !selectedQuestionId) {
          setSelectedQuestionId(list[0].id);
        }
      },
      (err) => {
        console.warn("Unable to stream questions from live Firestore document collection:", err.message);
        setFirestoreError(err.message);
        
        // Handle gracefully by falling back to offline seeds so the admin panel remains beautifully functional
        setQuestions(SEED_QUESTIONS);
        setLoading(false);
        setIsDemoData(true);
        setSelectedQuestionId(SEED_QUESTIONS[0].id);
        showToast("Connected to Offline Sandbox Question Bank. Real-time Firestore sync is resting.", "warning");
      }
    );

    return () => unsubscribe();
  }, []);

  // Compute unique categories dynamically for filtering
  const dynamicallyDiscoveredCategories = useMemo(() => {
    const list = new Set<string>();
    questions.forEach((q) => {
      if (q.category) list.add(q.category);
    });
    return Array.from(list);
  }, [questions]);

  // Filters logic
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchSearch = 
        q.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
        q.textTL.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.explanation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.explanationTL.toLowerCase().includes(searchQuery.toLowerCase());

      const matchLicense = 
        selectedLicenseType === 'All' || 
        q.licenseType.toLowerCase() === selectedLicenseType.toLowerCase();

      const matchCat = 
        selectedCategory === 'All' || 
        q.category === selectedCategory;

      return matchSearch && matchLicense && matchCat;
    });
  }, [questions, searchQuery, selectedLicenseType, selectedCategory]);

  // Retrieve current active question object
  const activeQuestion = useMemo(() => {
    return questions.find(q => q.id === selectedQuestionId) || filteredQuestions[0] || questions[0];
  }, [questions, selectedQuestionId, filteredQuestions]);

  // Sync selected question ID if activeQuestion changes
  useEffect(() => {
    if (activeQuestion && activeQuestion.id !== selectedQuestionId) {
      setSelectedQuestionId(activeQuestion.id);
    }
  }, [activeQuestion]);

  // Open Form for Adding New Question
  const handleOpenAddModal = () => {
    setEditingQuestionId(null);
    setFormState({
      text: '',
      textTL: '',
      category: 'General Driving & Regulations',
      licenseType: 'Pro',
      answerIndex: 0,
      imageUrl: '',
      explanation: '',
      explanationTL: '',
      choices: ['', '', '', ''],
      choicesTL: ['', '', '', '']
    });
    setIsFormOpen(true);
  };

  // Open Form for Editing Existing Question
  const handleOpenEditModal = (q: FirestoreQuestion) => {
    setEditingQuestionId(q.id);
    setFormState({
      text: q.text,
      textTL: q.textTL,
      category: q.category,
      licenseType: q.licenseType,
      answerIndex: q.answerIndex,
      imageUrl: q.imageUrl || q.imageURL || '',
      explanation: q.explanation,
      explanationTL: q.explanationTL,
      choices: [...q.choices],
      choicesTL: Array.isArray(q.choicesTL) ? [...q.choicesTL] : ['', '', '', '']
    });
    setIsFormOpen(true);
  };

  // Submit questions write operation (Support both Creation & Modification)
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simple validation guards
    if (!formState.text || !formState.textTL || !formState.category) {
      showToast("Please supply the required English and Filipino question texts.", "warning");
      return;
    }

    if (formState.choices.some(c => !c.trim()) || formState.choicesTL.some(c => !c.trim())) {
      showToast("Each answer option must be filled in both English and Filipino.", "warning");
      return;
    }

    const payload = {
      text: formState.text.trim(),
      textTL: formState.textTL.trim(),
      category: formState.category.trim(),
      licenseType: formState.licenseType,
      answerIndex: Number(formState.answerIndex),
      imageUrl: formState.imageUrl.trim(),
      imageURL: formState.imageUrl.trim(), // Casing redundancy
      explanation: formState.explanation.trim(),
      explanationTL: formState.explanationTL.trim(),
      choices: formState.choices.map(c => c.trim()),
      choicesTL: formState.choicesTL.map(c => c.trim())
    };

    if (isDemoData) {
      // Manage local state write for Offline Sandbox environments cleanly
      if (editingQuestionId) {
        setQuestions(prev => prev.map(item => item.id === editingQuestionId ? { ...item, ...payload } : item));
        showToast("Question adjusted locally (Offline Sandbox Mode)!", "success");
      } else {
        const dummyId = `q_local_${Date.now()}`;
        const newQObj: FirestoreQuestion = {
          id: dummyId,
          ...payload
        };
        setQuestions(prev => [newQObj, ...prev]);
        setSelectedQuestionId(dummyId);
        showToast("New question created locally (Offline Sandbox Mode)!", "success");
      }
      setIsFormOpen(false);
      return;
    }

    // Real Live Firestore write operations wrapped in handleFirestoreError
    try {
      if (editingQuestionId) {
        const questionDocRef = doc(db, 'questions', editingQuestionId);
        await updateDoc(questionDocRef, payload);
        showToast("Question successfully modified in Firestore!", "success");
      } else {
        const questionsCollection = collection(db, 'questions');
        const docRef = await addDoc(questionsCollection, payload);
        setSelectedQuestionId(docRef.id);
        showToast("New question permanently generated in Firestore!", "success");
      }
      setIsFormOpen(false);
    } catch (err: any) {
      const op = editingQuestionId ? OperationType.UPDATE : OperationType.CREATE;
      handleFirestoreError(err, op, `questions/${editingQuestionId || 'new'}`);
    }
  };

  // Delete question handler
  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm("Are you absolutely sure you want to permanently purge this question document? This cannot be undone.")) {
      return;
    }

    if (isDemoData) {
      setQuestions(prev => prev.filter(q => q.id !== qId));
      showToast("Question removed from local sandbox.", "success");
      return;
    }

    try {
      const questionDocRef = doc(db, 'questions', qId);
      await deleteDoc(questionDocRef);
      showToast("Question permanently purged from Firestore database.", "success");
      
      if (selectedQuestionId === qId) {
        setSelectedQuestionId(null);
      }
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `questions/${qId}`);
    }
  };

  // Helper arrays for options setup
  const optionLabels = ['Option A', 'Option B', 'Option C', 'Option D'];

  // Check RBAC roles dynamically using permissions array
  const userRoleDetails = roles?.find(r => r.role === currentUserProfile?.role);
  const hasQuizzesView = currentUserProfile?.role === 'admin' || (userRoleDetails?.permissions?.includes('quizzes_view') ?? false);
  const canModify = currentUserProfile?.role === 'admin' || (userRoleDetails?.permissions?.includes('quizzes_edit') ?? false);

  if (!hasQuizzesView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[550px] p-8 text-center select-none bg-[#111114] border border-[#27272a] rounded-3xl relative overflow-hidden shadow-xl">
        <div className="absolute inset-0 bg-radial-gradient from-rose-955/5 to-transparent pointer-events-none" />
        
        <div className="relative mb-6">
          <div className="absolute -inset-2 bg-rose-500/20 rounded-full blur-xl animate-pulse"></div>
          <div className="h-16 w-16 bg-[#161619] border border-rose-500/35 rounded-2xl flex items-center justify-center text-rose-500 relative shadow-inner">
            <ShieldAlert className="h-7 w-7" />
          </div>
        </div>

        <span className="text-[10px] font-black uppercase text-rose-450 tracking-widest bg-rose-500/10 border border-rose-500/20 px-3.5 py-1.5 rounded-full mb-4">
          Access Policy Violation
        </span>

        <h3 className="text-lg font-black text-white tracking-tight mb-2">
          Quiz Catalog Access Restricted
        </h3>
        
        <p className="text-xs text-zinc-450 max-w-sm mx-auto leading-relaxed mb-6 font-medium">
          Your active security role credentials (<span className="text-rose-450 uppercase font-mono">{currentUserProfile?.role || 'GUEST'}</span>) do not grant you the <span className="text-indigo-400 font-mono">quizzes_view</span> privilege required to load quiz telemetry or questionnaire datasets.
        </p>

        <div className="bg-[#09090b] border border-[#27272a] rounded-2xl px-5 py-3.5 text-left font-semibold text-[11px] max-w-xs w-full divide-y divide-[#27272a]">
          <div className="flex justify-between py-2 items-center">
            <span className="text-zinc-500">Active Identity</span>
            <span className="text-zinc-200 truncate max-w-[140px]">{currentUserProfile?.name || 'Anonymous User'}</span>
          </div>
          <div className="flex justify-between py-2 items-center">
            <span className="text-zinc-500">Assigned Privilege Tier</span>
            <span className="text-rose-400 capitalize">{currentUserProfile?.role || 'Guest'}</span>
          </div>
          <div className="flex justify-between py-2 items-center">
            <span className="text-zinc-500">Required Privilege Node</span>
            <span className="text-indigo-400 font-bold font-mono">quizzes_view</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-zinc-100">
      
      {/* Upper Analytics Banner Block */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-[#111114] border border-[#27272a] p-5 rounded-2xl shadow-sm">
        <div className="p-4 rounded-xl border border-[#1b1b22] bg-[#0c0c0e] flex items-center gap-4">
          <div className="h-10 w-10 bg-indigo-950/40 text-indigo-400 border border-indigo-900/40 rounded-lg flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Total Questions</p>
            <p className="text-xl font-black text-white mt-1">{questions.length}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#1b1b22] bg-[#0c0c0e] flex items-center gap-4">
          <div className="h-10 w-10 bg-purple-950/40 text-purple-400 border border-purple-900/40 rounded-lg flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Professional (Pro)</p>
            <p className="text-xl font-black text-purple-300 mt-1">
              {questions.filter(q => q.licenseType?.toLowerCase() === 'pro').length}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#1b1b22] bg-[#0c0c0e] flex items-center gap-4">
          <div className="h-10 w-10 bg-amber-950/40 text-amber-400 border border-amber-900/40 rounded-lg flex items-center justify-center shrink-0">
            <BookOpen  className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Non-Professional</p>
            <p className="text-xl font-black text-amber-300 mt-1">
              {questions.filter(q => q.licenseType?.toLowerCase() !== 'pro').length}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#1b1b22] bg-[#0c0c0e] flex items-center gap-4">
          <div className="h-10 w-10 bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 rounded-lg flex items-center justify-center shrink-0">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Sync Environment</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`h-2 w-2 rounded-full ${isDemoData ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`}></span>
              <p className="text-xs font-black uppercase tracking-wider text-zinc-200">
                {isDemoData ? 'Sandbox Mode' : 'Firestore DB'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dual-Layout Workspace Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Side Column: Search, Catalog Filter, and Questions List (width 5/12) */}
        <div className="xl:col-span-5 bg-[#111114] border border-[#27272a] p-5 rounded-2xl flex flex-col justify-between xl:h-[820px] min-h-[650px] space-y-4">
          <div className="flex flex-col flex-1 min-h-0 space-y-4">
            <div className="border-b border-[#27272a] pb-3 flex justify-between items-center shrink-0">
              <div>
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Database className="h-5 w-5 text-indigo-400" />
                  MCRiders Firestore Catalog
                </h3>
                <p className="text-xs text-zinc-400 mt-1">Configure licenses, localize translations, and inspect cards.</p>
              </div>
            </div>

            {/* Robust Filter Controllers */}
            <div className="space-y-3 shrink-0">
              {/* License Type Badge Row Selector */}
              <div className="flex items-center gap-1.5 bg-[#161619] p-1 rounded-xl border border-[#27272a]">
                {['All', 'Pro', 'Non-Pro'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedLicenseType(t)}
                    className={`flex-1 text-center py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                      selectedLicenseType === t
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#202025]'
                    }`}
                  >
                    {t === 'All' ? 'All Drivers' : t === 'Pro' ? 'Pro License' : 'Non-Pro'}
                  </button>
                ))}
              </div>

              {/* Dynamic Category List & Text Search */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search queries..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none placeholder:text-zinc-550"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2 text-zinc-400 hover:text-white font-bold text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full border border-[#27272a] bg-[#161619] text-zinc-300 rounded-lg text-xs p-1.5 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Categories</option>
                  {dynamicallyDiscoveredCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  {dynamicallyDiscoveredCategories.length === 0 && (
                    <>
                      <option value="Passenger & Public Safety">Passenger & Public Safety</option>
                      <option value="Road Signs & Markings">Road Signs & Markings</option>
                      <option value="General Driving & Regulations">General Driving & Regulations</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Question Entry Buttons list */}
            <div className="space-y-2 overflow-y-auto flex-1 min-h-0 pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
              {loading ? (
                <div className="p-8 text-center text-zinc-400 space-y-2">
                  <RefreshCw className="h-6 w-6 text-indigo-400 animate-spin mx-auto" />
                  <p className="text-xs">Streaming questions catalog from firestore...</p>
                </div>
              ) : filteredQuestions.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 border border-dashed border-[#27272a] rounded-xl">
                  <AlertTriangle className="h-6 w-6 mx-auto text-amber-500 mb-2" />
                  <p className="text-xs font-semibold">No questions match filter criteria.</p>
                  <button 
                    onClick={() => { setSearchQuery(''); setSelectedLicenseType('All'); setSelectedCategory('All'); }}
                    className="text-[10px] text-indigo-400 mt-2 underline block mx-auto hover:text-indigo-300"
                  >
                    Clear Filter Parameters
                  </button>
                </div>
              ) : (
                filteredQuestions.map((q, idx) => {
                  const isActive = q.id === selectedQuestionId;
                  const hasImage = !!q.imageUrl || !!q.imageURL;
                  
                  return (
                    <button
                      key={q.id}
                      onClick={() => setSelectedQuestionId(q.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer relative group ${
                        isActive 
                          ? 'bg-indigo-950/20 border-indigo-500/40 ring-1 ring-indigo-500/10' 
                          : 'bg-[#161619] hover:bg-zinc-850/10 border-[#27272a]'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                          ID: {q.id.substring(0, 5)}
                        </span>

                        <div className="flex gap-1">
                          {hasImage && (
                            <span className="text-[9px] bg-sky-950/40 text-sky-400 border border-sky-900/60 px-1 py-0.2 rounded flex items-center gap-0.5">
                              <Image className="h-2.5 w-2.5" /> Media
                            </span>
                          )}
                          <span className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded shrink-0 ${
                            q.licenseType?.toLowerCase() === 'pro' 
                              ? 'bg-purple-950/40 text-purple-400 border border-purple-900/60' 
                              : 'bg-amber-950/40 text-amber-400 border border-amber-900/60'
                          }`}>
                            {q.licenseType || 'Pro'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 space-y-1">
                        <h4 className={`font-semibold text-xs leading-snug line-clamp-2 ${isActive ? 'text-white' : 'text-zinc-300 group-hover:text-zinc-200'}`}>
                          {q.text}
                        </h4>
                        <p className="text-[10px] text-zinc-500 italic line-clamp-1">{q.textTL}</p>
                      </div>

                      <div className="flex justify-between items-center text-[9px] text-zinc-400 mt-3 pt-2.5 border-t border-[#1b1b22]">
                        <span className="truncate max-w-[200px] text-indigo-400/80 font-semibold">{q.category}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-650 shrink-0" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {canModify && (
            <button
              onClick={handleOpenAddModal}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-xs font-semibold shadow-sm hover:shadow transition-all cursor-pointer mt-4"
            >
              <Plus className="h-4.5 w-4.5" />
              Add Question Entry
            </button>
          )}
        </div>

        {/* Right Side Column: Detailed Question Blueprint & Option Breakout (width 7/12) */}
        <div className="xl:col-span-7 space-y-6">
          
          {activeQuestion ? (
            <div className="bg-[#111114] border border-[#27272a] p-6 rounded-2xl space-y-6">
              
              {/* Blueprint Header */}
              <div className="flex justify-between items-start gap-4 border-b border-[#27272a] pb-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-indigo-400 font-bold">
                      Doc ID: {activeQuestion.id}
                    </span>
                    <span className={`text-[10px] uppercase font-black tracking-widest px-2 py-0.5 rounded ${
                      activeQuestion.licenseType?.toLowerCase() === 'pro' 
                        ? 'bg-purple-950/50 text-purple-400 border border-purple-900/40' 
                        : 'bg-amber-955/50 text-amber-400 border border-amber-900/40'
                    }`}>
                      {activeQuestion.licenseType || 'Pro'} License Requirement
                    </span>
                  </div>
                  <h2 className="text-[10px] text-zinc-400 uppercase font-black tracking-widest mt-2">Active Category</h2>
                  <p className="text-sm font-black text-indigo-300">{activeQuestion.category}</p>
                </div>

                {canModify && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenEditModal(activeQuestion)}
                      className="flex items-center gap-1.5 bg-indigo-950/45 hover:bg-indigo-900/40 text-indigo-400 border border-indigo-900/60 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                      title="Edit question text and translational content"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Edit Details
                    </button>
                    <button
                      onClick={() => handleDeleteQuestion(activeQuestion.id)}
                      className="p-1.5 hover:bg-rose-950/40 rounded-lg text-rose-400 hover:text-rose-350 border border-[#27272a] hover:border-rose-900/60 transition-all cursor-pointer"
                      title="Permanently Delete Question"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Parallel Localization Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* English Version */}
                <div className="p-4 rounded-xl bg-[#161619] border border-[#27272a] space-y-2">
                  <div className="flex items-center gap-1.5 text-zinc-400 text-[10px] uppercase font-black tracking-wider border-b border-[#27272a]/50 pb-1.5 mb-2">
                    <span className="font-bold text-indigo-400">EN</span> English Core Prompt
                  </div>
                  <p className="text-xs text-white leading-relaxed font-semibold">
                    {activeQuestion.text}
                  </p>
                </div>

                {/* Filipino Translation */}
                <div className="p-4 rounded-xl bg-[#161619] border border-[#27272a] space-y-2">
                  <div className="flex items-center gap-1.5 text-zinc-400 text-[10px] uppercase font-black tracking-wider border-b border-[#27272a]/50 pb-1.5 mb-2">
                    <span className="font-bold text-amber-400">TL</span> Tagalog Translation (Filipino)
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed italic">
                    {activeQuestion.textTL || 'No Tagalog translation set.'}
                  </p>
                </div>
              </div>

              {/* Road Sign Image Scenario Rendering helper */}
              {(activeQuestion.imageUrl || activeQuestion.imageURL) && (
                <div className="p-4 bg-[#161619] border border-[#27272a] rounded-xl flex flex-col md:flex-row items-center gap-4">
                  <div className="w-full md:w-1/3 max-w-[200px] h-32 rounded-lg overflow-hidden border border-[#27272a] bg-zinc-900 flex items-center justify-center shrink-0">
                    <img 
                      src={activeQuestion.imageUrl || activeQuestion.imageURL} 
                      alt="Driving road scenario visual sign illustration" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542128962-9d50ad7bf014?auto=format&fit=crop&q=80&w=400';
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-[10px] uppercase font-black tracking-wider text-zinc-400 flex items-center gap-1">
                      <Image className="h-3.5 w-3.5 text-sky-400" /> Attached Road Sign Marking / Scenario Mockup
                    </h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      This illustration assists drivers in identifying road regulations, speed limitations, or active intersection pathways.
                    </p>
                    <div className="pt-2 text-[10px] font-mono text-zinc-500 break-all select-all">
                      File: {activeQuestion.imageUrl || activeQuestion.imageURL}
                    </div>
                  </div>
                </div>
              )}

              {/* Interactive Answer Key Breakout List */}
              <div className="space-y-3">
                <h3 className="text-[10px] uppercase font-black tracking-wider text-zinc-400">
                  Multiple Choice Options Layout & Translation mapping
                </h3>
                
                <div className="space-y-2">
                  {optionLabels.map((label, index) => {
                    const isKey = activeQuestion.answerIndex === index;
                    const choiceEng = activeQuestion.choices?.[index] || '';
                    const choiceTl = activeQuestion.choicesTL?.[index] || '';

                    return (
                      <div 
                        key={index}
                        className={`p-3.5 rounded-xl border transition-all text-xs flex flex-col ${
                          isKey 
                            ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-250 ring-1 ring-emerald-500/10' 
                            : 'bg-[#161619] border-[#27272a]'
                        }`}
                      >
                        <div className="flex justify-between items-center border-b border-[#27272a]/30 pb-1.5 mb-1.5">
                          <span className={`font-black uppercase text-[10px] ${isKey ? 'text-emerald-400' : 'text-zinc-500'}`}>
                            {label}
                          </span>
                          {isKey && (
                            <span className="flex items-center gap-1 text-[9px] uppercase font-black bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900/60">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Correct Answer Key
                            </span>
                          )}
                        </div>

                        {/* Choice Contents Stack */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[8px] uppercase tracking-widest text-zinc-550 mr-1 block">English</span>
                            <span className={isKey ? 'text-white' : 'text-zinc-300'}>{choiceEng || 'Void option'}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase tracking-widest text-zinc-550 mr-1 block">Filipino</span>
                            <span className={`italic ${isKey ? 'text-emerald-300' : 'text-zinc-400'}`}>{choiceTl || 'Hindi isinalin'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Explanation Background Cards */}
              <div className="space-y-3 pt-3 border-t border-[#27272a]/70">
                <h3 className="text-[10px] uppercase font-black tracking-wider text-zinc-400">
                  Concept Rationales & Local Explanations
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* EN Explanation */}
                  <div className="p-4 bg-indigo-950/10 border border-indigo-900/40 text-indigo-200 rounded-xl space-y-1 text-xs">
                    <span className="text-[9px] font-black uppercase text-indigo-400 tracking-wider block mb-1">
                      EN Explanation
                    </span>
                    <p className="leading-relaxed">
                      {activeQuestion.explanation || 'No pedagogical background rationale provided in English.'}
                    </p>
                  </div>

                  {/* TL Explanation */}
                  <div className="p-4 bg-amber-955/10 border border-amber-900/40 text-amber-200 rounded-xl space-y-1 text-xs">
                    <span className="text-[9px] font-black uppercase text-amber-400 tracking-wider block mb-1">
                      TL Paliwanag (Tagalog)
                    </span>
                    <p className="leading-relaxed italic">
                      {activeQuestion.explanationTL || 'Walang paliwanag na ibinigay sa Tagalog.'}
                    </p>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-[#111114] border border-[#27272a] p-12 text-center rounded-2xl">
              <BookOpen className="h-12 w-12 text-zinc-500 mx-auto" />
              <h3 className="text-md font-semibold text-zinc-300 mt-3">No Active Selection</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                No question exhibits. Create or filter items on the left roster list to load document details.
              </p>
            </div>
          )}

        </div>

      </div>

      {/* Structured CRUD Modal Form (Overlay) */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#111114] border border-[#27272a] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl duration-200 text-zinc-200 my-8">
            <div className="bg-[#161619] border-b border-[#27272a] px-6 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-400" />
                {editingQuestionId ? 'Customize Question Document' : 'Generate Question Entry'}
              </h3>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Question text sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Question Text (English) *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g. What should you do before opening doors for passengers to alight?"
                    value={formState.text}
                    onChange={(e) => setFormState(prev => ({ ...prev, text: e.target.value }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-555 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Munting Salin sa Tagalog (textTL) *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g. Ano ang dapat gawin bago buksan ang pinto para bumaba ang pasahero?"
                    value={formState.textTL}
                    onChange={(e) => setFormState(prev => ({ ...prev, textTL: e.target.value }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-555 resize-none"
                  />
                </div>
              </div>

              {/* Taxonomy Categorization and License Types */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Category Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Passenger & Public Safety"
                    value={formState.category}
                    onChange={(e) => setFormState(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-555"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">License Segment</label>
                  <select
                    value={formState.licenseType}
                    onChange={(e) => setFormState(prev => ({ ...prev, licenseType: e.target.value }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] rounded-xl text-xs focus:outline-none focus:ring-1 text-[#fafafa]"
                  >
                    <option value="Pro">Professional (Pro)</option>
                    <option value="Non-Pro">Non-Professional (Non-Pro)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Correct Answer Key</label>
                  <select
                    value={formState.answerIndex}
                    onChange={(e) => setFormState(prev => ({ ...prev, answerIndex: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] rounded-xl text-xs focus:outline-none focus:ring-1 text-[#fafafa]"
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Answer Options editing setup */}
              <div className="space-y-3 pt-2.5 border-t border-[#1b1b22]">
                <h4 className="text-[10px] uppercase font-black tracking-wider text-zinc-400">Choices Configuration (EN and Tagalog side-by-side)</h4>
                
                <div className="space-y-3">
                  {optionLabels.map((lbl, i) => (
                    <div key={i} className="bg-[#161619] p-3 rounded-xl border border-[#27272a]/55 space-y-2">
                      <p className="text-[9px] font-bold text-indigo-400 tracking-wide uppercase">{lbl} Choices</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <input
                            type="text"
                            required
                            placeholder={`English Option text for ${lbl}`}
                            value={formState.choices[i]}
                            onChange={(e) => {
                              const nextChoices = [...formState.choices];
                              nextChoices[i] = e.target.value;
                              setFormState(prev => ({ ...prev, choices: nextChoices }));
                            }}
                            className="w-full px-3 py-1.5 border border-[#27272a] bg-[#0c0c0e] text-[#fafafa] rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <input
                            type="text"
                            required
                            placeholder={`Tagalog (Salin) for ${lbl}`}
                            value={formState.choicesTL[i]}
                            onChange={(e) => {
                              const nextChoicesTL = [...formState.choicesTL];
                              nextChoicesTL[i] = e.target.value;
                              setFormState(prev => ({ ...prev, choicesTL: nextChoicesTL }));
                            }}
                            className="w-full px-3 py-1.5 border border-[#27272a] bg-[#0c0c0e] text-[#fafafa] rounded-lg text-xs italic"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Optional scenario Image */}
              <div className="pt-2.5 border-t border-[#1b1b22]">
                <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Scenario Image URL (For Traffic Signs & Markings)</label>
                <input
                  type="text"
                  placeholder="e.g. https://images.unsplash.com/photo-1542128962-9d50ad7bf014..."
                  value={formState.imageUrl}
                  onChange={(e) => setFormState(prev => ({ ...prev, imageUrl: e.target.value }))}
                  className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-xl text-xs focus:outline-none focus:ring-1"
                />
              </div>

              {/* Pedagogy explanations English & Tagalog */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2.5 border-t border-[#1b1b22]">
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Concept Explanation (English) *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Checking mirrors prevents dooring safety incidents."
                    value={formState.explanation}
                    onChange={(e) => setFormState(prev => ({ ...prev, explanation: e.target.value }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-xl text-xs focus:outline-none focus:ring-1 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-zinc-450 tracking-wider mb-1.5">Pedagogy Explanation (Tagalog/Paliwanag) *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Nakakaiwas ito sa aksidenteng mabangga ang pinto ng sasakyan."
                    value={formState.explanationTL}
                    onChange={(e) => setFormState(prev => ({ ...prev, explanationTL: e.target.value }))}
                    className="w-full px-3.5 py-2 border border-[#27272a] bg-[#161619] text-[#fafafa] rounded-xl text-xs focus:outline-none focus:ring-1 resize-none"
                  />
                </div>
              </div>

              {/* Options buttons */}
              <div className="flex gap-3 justify-end pt-3.5 border-t border-[#27272a] mt-6">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 border border-[#27272a] text-zinc-400 hover:bg-[#1a1a24] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all shadow shadow-indigo-500/20 cursor-pointer"
                >
                  Save Question Entry
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
