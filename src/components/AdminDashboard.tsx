import React, { useState, useEffect } from 'react';
import { useAdminData } from '../context/AdminDataContext';
import { 
  Users as UsersIcon, BookOpen as BookOpenIcon, CheckCheck, Landmark,
  LineChart as LineChartIcon, Activity, Trophy, HelpCircle, Copy, Check, FileCode, CheckCircle, Flame,
  Database, RefreshCw, Layers, Globe, Clock,
  Send, Terminal, Wifi, WifiOff, Server, AlertCircle, XCircle
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, BarChart, Bar, Cell 
} from 'recharts';
import { ref, set, onValue } from 'firebase/database';
import { rtdb, db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';

const fallbackGlobalStats: Record<string, Record<string, Record<string, number>>> = {
  "2026-05-26": {
    "hpt4": {
      "1": 3,
      "2": 5,
      "3": 12,
      "4": 18,
      "5": 8
    }
  },
  "2026-05-25": {
    "hpt1": {
      "1": 1,
      "2": 4,
      "3": 15,
      "4": 22,
      "5": 14
    }
  },
  "2026-05-24": {
    "hpt3": {
      "1": 2,
      "2": 8,
      "3": 10,
      "4": 16,
      "5": 6
    }
  },
  "2026-02-18": {
    "hpt4": {
      "1": 3,
      "2": 5,
      "3": 2,
      "4": 1,
      "5": 6
    }
  }
};

export const AdminDashboard: React.FC = () => {
  const { 
    users, quizzes, attempts, dbStatus, toggleDbMode, showToast
  } = useAdminData();

  const [copiedText, setCopiedText] = useState(false);

  // HPT Global Daily Challenge states
  const [globalStats, setGlobalStats] = useState<any>(null);
  const [globalStatsLoading, setGlobalStatsLoading] = useState<boolean>(true);
  const [selectedStatDate, setSelectedStatDate] = useState<string>('');

  useEffect(() => {
    let active = true;
    const processData = (data: any) => {
      if (!active) return;
      setGlobalStats(data);
      if (data) {
        const dates = Object.keys(data).sort((a, b) => b.localeCompare(a));
        if (dates.length > 0) {
          setSelectedStatDate(prev => prev && data[prev] ? prev : dates[0]);
        }
      }
      setGlobalStatsLoading(false);
    };

    const cached = localStorage.getItem('mcr_globalStats');
    const defaultData = cached ? JSON.parse(cached) : fallbackGlobalStats;

    if (dbStatus.mode !== 'live') {
      processData(defaultData);
      return;
    }

    const statsRef = ref(rtdb, 'globalStats');
    const unsub = onValue(statsRef, (snapshot) => {
      if (snapshot.exists()) {
        const liveData = snapshot.val();
        localStorage.setItem('mcr_globalStats', JSON.stringify(liveData));
        processData(liveData);
      } else {
        set(statsRef, defaultData)
          .then(() => {
            if (active) processData(defaultData);
          })
          .catch(err => {
            console.warn("Seeding globalStats fell back locally:", err);
            if (active) processData(defaultData);
          });
      }
    }, (error) => {
      console.warn("RTDB globalStats read failure:", error);
      if (active) processData(defaultData);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [dbStatus.mode]);

  const modifyRecordCount = async (date: string, challengeId: string, scoreKey: string, increment: boolean) => {
    if (!globalStats || !globalStats[date] || !globalStats[date][challengeId]) return;
    
    const currentCount = Number(globalStats[date][challengeId][scoreKey] || 0);
    const newCount = Math.max(0, currentCount + (increment ? 1 : -1));
    
    const updatedStats = {
      ...globalStats,
      [date]: {
        ...globalStats[date],
        [challengeId]: {
          ...globalStats[date][challengeId],
          [scoreKey]: newCount
        }
      }
    };
    
    setGlobalStats(updatedStats);
    localStorage.setItem('mcr_globalStats', JSON.stringify(updatedStats));

    if (dbStatus.mode === 'live') {
      try {
        const scoreRef = ref(rtdb, `globalStats/${date}/${challengeId}/${scoreKey}`);
        await set(scoreRef, newCount);
        showToast("Challenge stats updated in Realtime Database!", "success");
      } catch (err: any) {
        console.warn("RTDB update failed:", err);
        showToast(`Locally updated: Firebase sync failed (${err.message || "Permission restricted"})`, "warning");
      }
    } else {
      showToast("Daily challenge statistic modified inside simulator cache!", "success");
    }
  };

  const copyHptStats = () => {
    if (!globalStats || !selectedStatDate) return;
    const challengeData = globalStats[selectedStatDate] || {};
    const chId = Object.keys(challengeData)[0] || 'hpt1';
    const scoreMap = challengeData[chId] || {};
    
    const tChallengers = Object.values(scoreMap).reduce((sum: number, count: any) => sum + Number(count || 0), 0) as number;
    const tScorePoints = Object.entries(scoreMap).reduce((sum: number, [scoreKey, count]: [string, any]) => {
      return sum + (Number(scoreKey) * Number(count || 0));
    }, 0);
    const avgDailyScore = tChallengers > 0 ? (tScorePoints / tChallengers).toFixed(1) : '0';

    let shareText = `🎯 HPT Daily Challenge – ${selectedStatDate} (${chId.toUpperCase()})\n`;
    Object.entries(scoreMap).sort((a,b) => a[0].localeCompare(b[0])).forEach(([score, cnt]) => {
      const countNum = Number(cnt || 0);
      const blocks = "■".repeat(Math.max(0, Math.min(countNum, 20)));
      shareText += `[${score} Pt(s)] ${blocks || '■'} (${cnt})\n`;
    });
    shareText += `Total Users: ${tChallengers} | Avg Score: ${avgDailyScore}/5\n`;
    
    navigator.clipboard.writeText(shareText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
    showToast("Wordle-Style share stats copied to clipboard!", "success");
  };

  // Firebase Connection Testbench States
  const [testValue, setTestValue] = useState<{ message: string; sender: string; timestamp: string } | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [inputTestValue, setInputTestValue] = useState("Hello from Hostinger deployment client!");
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [isTestingWrite, setIsTestingWrite] = useState(false);

  // User dashboard overhaul states
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('all');
  const [selectedMetric, setSelectedMetric] = useState<'count' | 'score' | 'success'>('count');
  const [chartStyle, setChartStyle] = useState<'area' | 'bar'>('area');
  const [timelineTypeFilter, setTimelineTypeFilter] = useState<'ALL' | 'HPT' | 'QUIZ'>('ALL');
  const [timelineSearch, setTimelineSearch] = useState<string>('');

  // Firestore Questions subscription state
  const [firestoreQuestions, setFirestoreQuestions] = useState<any[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState<boolean>(true);

  // Subscribe to Firestore custom questions for Syllabus Breakdown
  useEffect(() => {
    const questionsCollection = collection(db, 'questions');
    const unsubscribe = onSnapshot(
      questionsCollection,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            category: data.category || 'General Driving & Regulations',
            ...data
          });
        });
        setFirestoreQuestions(list);
        setQuestionsLoading(false);
      },
      (err) => {
        console.warn("Unable to stream questions in AdminDashboard:", err.message);
        // Fallback to high-quality fallback questions in case of sandbox / first run
        setFirestoreQuestions([
          { id: "fs_fallback_1", category: "Passenger & Public Safety" },
          { id: "fs_fallback_2", category: "Road Signs & Markings" },
          { id: "fs_fallback_3", category: "Road Signs & Markings" },
          { id: "fs_fallback_4", category: "General Driving & Regulations" }
        ]);
        setQuestionsLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Subscribe to raw test path dynamically
  useEffect(() => {
    if (dbStatus.mode !== 'live') {
      setTestValue(null);
      setTestError(null);
      return;
    }

    setIsReading(true);
    const testRef = ref(rtdb, 'live_connection_test');
    
    const unsub = onValue(testRef, (snapshot) => {
      setIsReading(false);
      if (snapshot.exists()) {
        const val = snapshot.val();
        setTestValue(val);
        setTestError(null);
      } else {
        setTestValue(null);
        setTestError("Database path empty! But connection succeeded.");
      }
    }, (error) => {
      setIsReading(false);
      console.warn("Test read listener failed:", error);
      setTestError(`Sync restricted: ${error.message || 'Permission denied'}`);
    });

    return () => unsub();
  }, [dbStatus.mode]);

  const writeTestDatabaseValue = async () => {
    if (dbStatus.mode !== 'live') {
      setTestFeedback("Please toggle 'Firebase RTDB Live Sync' mode first to test writing to Firebase.");
      return;
    }
    setIsTestingWrite(true);
    setTestFeedback(null);
    try {
      const testRef = ref(rtdb, 'live_connection_test');
      await set(testRef, {
        message: inputTestValue,
        sender: "KimCarlo2 [PHP Developer Admin]",
        timestamp: new Date().toISOString()
      });
      setTestFeedback("Successfully push-wrote live packet to path '/live_connection_test'!");
    } catch (err: any) {
      console.error(err);
      setTestFeedback(`Write failed: ${err.message || "Permission restricted"}`);
    } finally {
      setIsTestingWrite(false);
    }
  };

  // Calculations
  const totalUsersCount = users.length;
  // Overhauled to display dynamic questions count in Firestore
  const totalQuizzesCount = firestoreQuestions.length;
  const totalAttemptsCount = attempts.length;
  
  const averagePercentage = attempts.length > 0 
    ? (attempts.reduce((sum, current) => sum + current.percentage, 0) / attempts.length)
    : 0;

  const passedAttempts = attempts.filter(att => att.status === 'passed').length;
  const globalPassRate = attempts.length > 0
    ? ((passedAttempts / attempts.length) * 100).toFixed(0)
    : '0';

  // Compute dynamic Firestore question counts per category for Syllabus Breakdown chart
  const categoryStats = firestoreQuestions.reduce((accumulator: { [key: string]: number }, current) => {
    const cat = current.category || 'General Driving & Regulations';
    accumulator[cat] = (accumulator[cat] || 0) + 1;
    return accumulator;
  }, {});

  const categoryChartData = Object.entries(categoryStats).map(([key, val]) => ({
    name: key,
    quizzesCount: val
  }));

  const dynamicChartHeight = Math.max(240, categoryChartData.length * 45);

  // HPT Daily Challenge Stats Calculations
  const hptDates = globalStats ? Object.keys(globalStats).sort((a,b) => b.localeCompare(a)) : [];
  const challengeData = (globalStats && selectedStatDate) ? globalStats[selectedStatDate] : {};
  const challengeId = Object.keys(challengeData)[0] || 'hpt1';
  const scores = challengeData[challengeId] || { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  
  const totalChallengers = Object.values(scores).reduce((sum: number, count: any) => sum + Number(count || 0), 0) as number;
  const maxCount = Math.max(...Object.values(scores).map((v: any) => Number(v || 0)), 1);
  
  const totalScorePoints = Object.entries(scores).reduce((sum: number, [scoreKey, count]: [string, any]) => {
    return sum + (Number(scoreKey) * Number(count || 0));
  }, 0);
  const averageDailyScore = totalChallengers > 0 ? (totalScorePoints / totalChallengers).toFixed(1) : '0';

  const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ec4899', '#3b82f6'];

  const safeFormatDate = (val: any) => {
    if (!val || val === 'null' || val === 'undefined') return 'N/A';
    try {
      const num = typeof val === 'number' ? val : (typeof val === 'string' && /^\d+$/.test(val) ? parseInt(val, 10) : null);
      if (num !== null) {
        const d = new Date(num);
        if (!isNaN(d.getTime())) return d.toLocaleDateString();
      }
      const d = new Date(val);
      if (!isNaN(d.getTime())) return d.toLocaleDateString();
      return 'N/A';
    } catch {
      return 'N/A';
    }
  };

  // Unified activities feed (HPT and Topic Exams) to drive analytics
  const unifiedEvents = React.useMemo(() => {
    const events: Array<{
      id: string;
      userId: string;
      userName: string;
      userEmail: string;
      type: 'HPT' | 'QUIZ';
      title: string;
      score: number;
      total: number;
      percentage: number;
      passed: boolean;
      date: number;
    }> = [];

    // 1. User-specific histories
    users.forEach((u) => {
      const name = u.name || u.email?.split('@')[0] || `Candidate ${u.id?.substring(0, 5)}`;
      const email = u.email || 'N/A';
      const uId = u.id || u.uid || '';

      // HPT Attempts
      const rawHptHistory = u.hpthistory || u.hptHistory || {};
      if (typeof rawHptHistory === 'object' && rawHptHistory !== null) {
        Object.entries(rawHptHistory).forEach(([key, value]: [string, any]) => {
          if (!value) return;
          const score = value?.score !== undefined ? Number(value.score) : 0;
          const date = value?.date || null;
          const timestamp = typeof date === 'number' ? date : (date ? new Date(date).getTime() : Date.now());
          const clipId = value?.clipId || 'N/A';
          events.push({
            id: `hpt-${uId}-${key}`,
            userId: uId,
            userName: name,
            userEmail: email,
            type: 'HPT',
            title: `Hazard Clip: ${clipId.toUpperCase()}`,
            score,
            total: 5,
            percentage: (score / 5) * 100,
            passed: score >= 3,
            date: timestamp,
          });
        });
      }

      // QUIZ Attempts
      const rawExamHistory = u.examhistory || u.examHistory || {};
      if (Array.isArray(rawExamHistory)) {
        rawExamHistory.forEach((value: any, index: number) => {
          if (!value) return;
          const score = value?.score !== undefined ? Number(value.score) : 0;
          const total = value?.total !== undefined ? Number(value.total) : 5;
          const percentage = value?.percentage !== undefined ? Number(value.percentage) : (score / (total || 1)) * 100;
          const passed = value?.passed !== undefined ? !!value.passed : percentage >= 70;
          const date = value?.date || null;
          const timestamp = typeof date === 'number' ? date : (date ? new Date(date).getTime() : Date.now());
          events.push({
            id: `exam-arr-${uId}-${index}`,
            userId: uId,
            userName: name,
            userEmail: email,
            type: 'QUIZ',
            title: `Topic: ${value?.examType || 'Practice Test'}`,
            score,
            total,
            percentage,
            passed,
            date: timestamp,
          });
        });
      } else if (typeof rawExamHistory === 'object' && rawExamHistory !== null) {
        Object.entries(rawExamHistory).forEach(([key, value]: [string, any]) => {
          if (!value) return;
          const score = value?.score !== undefined ? Number(value.score) : 0;
          const total = value?.total !== undefined ? Number(value.total) : 5;
          const percentage = value?.percentage !== undefined ? Number(value.percentage) : (score / (total || 1)) * 100;
          const passed = value?.passed !== undefined ? !!value.passed : percentage >= 70;
          const date = value?.date || null;
          const timestamp = typeof date === 'number' ? date : (date ? new Date(date).getTime() : Date.now());
          events.push({
            id: `exam-obj-${uId}-${key}`,
            userId: uId,
            userName: name,
            userEmail: email,
            type: 'QUIZ',
            title: `Topic: ${value?.examType || 'Practice Test'}`,
            score,
            total,
            percentage,
            passed,
            date: timestamp,
          });
        });
      }
    });

    return events.sort((a, b) => b.date - a.date);
  }, [attempts, users]);

  // Aggregated Performance statistics grouped by calendar months
  const monthlyChartData = React.useMemo(() => {
    const isUserFiltered = selectedUserFilter !== 'all';
    const filteredEvents = unifiedEvents.filter((ev) => {
      if (!isUserFiltered) return true;
      return ev.userId === selectedUserFilter;
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Construct empty calendar month bins dynamically for the current month and the previous 5 months
    const now = new Date();
    const bins: Array<{
      monthIndex: number;
      yearOffset: number;
      name: string;
      quiz: number;
      hpt: number;
      exam: number;
      scoreSum: number;
      scoreCount: number;
      passCount: number;
    }> = [];

    // Initialize 6 sequential months chronologically from oldest to newest (current month)
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const m = d.getMonth();
      const yr = d.getFullYear();
      bins.push({
        monthIndex: m,
        yearOffset: yr,
        name: monthNames[m],
        quiz: 0,
        hpt: 0,
        exam: 0,
        scoreSum: 0,
        scoreCount: 0,
        passCount: 0
      });
    }

    // Now group any filteredEvents into their respective month bins
    filteredEvents.forEach((ev) => {
      if (!ev.date) return;
      const d = new Date(ev.date);
      const m = d.getMonth();
      const yr = d.getFullYear();

      let targetBin = bins.find(b => b.monthIndex === m && b.yearOffset === yr);
      if (!targetBin) {
        // If the event falls outside our immediate 6-month sliding window, create the slot dynamically so user data is never lost!
        targetBin = {
          monthIndex: m,
          yearOffset: yr,
          name: `${monthNames[m]} '${String(yr).substring(2)}`,
          quiz: 0,
          hpt: 0,
          exam: 0,
          scoreSum: 0,
          scoreCount: 0,
          passCount: 0
        };
        bins.push(targetBin);
        bins.sort((a, b) => {
          if (a.yearOffset !== b.yearOffset) return a.yearOffset - b.yearOffset;
          return a.monthIndex - b.monthIndex;
        });
      }

      if (ev.type === 'HPT') targetBin.hpt += 1;
      else if (ev.type === 'QUIZ') targetBin.exam += 1;

      targetBin.scoreSum += ev.percentage;
      targetBin.scoreCount += 1;
      if (ev.passed) {
        targetBin.passCount += 1;
      }
    });

    return bins.map((bin) => {
      const completions = bin.quiz + bin.hpt + bin.exam;
      const avgScore = bin.scoreCount > 0 ? Math.round(bin.scoreSum / bin.scoreCount) : 0;
      const successRate = completions > 0 ? Math.round((bin.passCount / completions) * 100) : 0;

      return {
        name: bin.name,
        quiz: bin.quiz,
        hpt: bin.hpt,
        exam: bin.exam,
        completions,
        avgScore,
        successRate,
      };
    });
  }, [unifiedEvents, selectedUserFilter]);

  // Filtered submittals list matching search pattern and type selection
  const filteredTimelineEvents = React.useMemo(() => {
    return unifiedEvents.filter((ev) => {
      // 1. Type filter
      if (timelineTypeFilter !== 'ALL' && ev.type !== timelineTypeFilter) {
        return false;
      }
      // 2. Search filter (candidate name, candidate email, attempt title)
      if (timelineSearch.trim() !== '') {
        const query = timelineSearch.toLowerCase();
        const nameMatch = ev.userName?.toLowerCase().includes(query);
        const emailMatch = ev.userEmail?.toLowerCase().includes(query);
        const titleMatch = ev.title?.toLowerCase().includes(query);
        return nameMatch || emailMatch || titleMatch;
      }
      return true;
    });
  }, [unifiedEvents, timelineTypeFilter, timelineSearch]);

  // Consolidate both HPT and Exam history of all users
  const consolidatedAttempts = React.useMemo(() => {
    const list: Array<{
      id: string;
      userName: string;
      userEmail: string;
      type: 'HPT' | 'QUIZ';
      title: string;
      score: number;
      total: number;
      percentage: number;
      passed: boolean;
      date: number | null;
    }> = [];

    users.forEach((u) => {
      const name = u.name || u.email?.split('@')[0] || `User ${u.id?.substring(0, 5)}`;
      const email = u.email || 'N/A';

      // 1. Gather HPT attempts
      const rawHptHistory = u.hpthistory || u.hptHistory || {};
      if (typeof rawHptHistory === 'object' && rawHptHistory !== null) {
        Object.entries(rawHptHistory).forEach(([key, value]: [string, any]) => {
          if (!value) return;
          const score = value?.score !== undefined ? Number(value.score) : 0;
          const date = value?.date || null;
          const clipId = value?.clipId || 'N/A';
          list.push({
            id: `hpt-${u.id || u.uid || key}-${key}`,
            userName: name,
            userEmail: email,
            type: 'HPT',
            title: `Hazard Perception Clip: ${clipId.toUpperCase()}`,
            score,
            total: 5,
            percentage: (score / 5) * 100,
            passed: score >= 3,
            date
          });
        });
      }

      // 2. Gather Exam attempts
      const rawExamHistory = u.examhistory || u.examHistory || {};
      if (Array.isArray(rawExamHistory)) {
        rawExamHistory.forEach((value: any, index: number) => {
          if (!value) return;
          const score = value?.score !== undefined ? Number(value.score) : 0;
          const total = value?.total !== undefined ? Number(value.total) : 5;
          const percentage = value?.percentage !== undefined ? Number(value.percentage) : (score / (total || 1)) * 100;
          const passed = value?.passed !== undefined ? !!value.passed : percentage >= 70;
          const date = value?.date || null;
          list.push({
            id: `exam-array-${u.id || u.uid || 'unkn'}-${index}`,
            userName: name,
            userEmail: email,
            type: 'QUIZ',
            title: `Exam Attempt: ${value?.examType || 'Driving Practice'}`,
            score,
            total,
            percentage,
            passed,
            date
          });
        });
      } else if (typeof rawExamHistory === 'object' && rawExamHistory !== null) {
        Object.entries(rawExamHistory).forEach(([key, value]: [string, any]) => {
          if (!value) return;
          const score = value?.score !== undefined ? Number(value.score) : 0;
          const total = value?.total !== undefined ? Number(value.total) : 5;
          const percentage = value?.percentage !== undefined ? Number(value.percentage) : (score / (total || 1)) * 100;
          const passed = value?.passed !== undefined ? !!value.passed : percentage >= 70;
          const date = value?.date || null;
          list.push({
            id: `exam-dict-${u.id || u.uid || key}-${key}`,
            userName: name,
            userEmail: email,
            type: 'QUIZ',
            title: `Exam Attempt: ${value?.examType || 'Driving Practice'}`,
            score,
            total,
            percentage,
            passed,
            date
          });
        });
      }
    });

    // Sort by newest first
    return list.sort((a, b) => {
      const timeA = a.date || 0;
      const timeB = b.date || 0;
      return timeB - timeA;
    });
  }, [users]);

  const copyBuildDetails = () => {
    navigator.clipboard.writeText("npm run build");
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="space-y-6 text-zinc-100">

      {/* Numerical Bento Grid Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Registered Users */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm space-y-4 hover:border-indigo-500/20 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-br from-indigo-500/5 to-transparent rounded-full blur-xl group-hover:bg-indigo-500/10 transition-all" />
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest leading-none">Registered Candidates</span>
            <div className="p-2 rounded-xl bg-indigo-950/40 text-indigo-400 border border-indigo-900/60 transition-transform group-hover:scale-105">
              <UsersIcon className="h-4.5 w-4.5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold text-[#fafafa] tracking-tight">{totalUsersCount}</p>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded font-mono font-bold">ACTIVE</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Classroom size & study groups</p>
          </div>
        </div>

        {/* Total Quizzes Catalog */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm space-y-4 hover:border-amber-500/20 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-br from-amber-500/5 to-transparent rounded-full blur-xl group-hover:bg-amber-500/10 transition-all" />
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest leading-none">Firestore Question Bank</span>
            <div className="p-2 rounded-xl bg-amber-950/40 text-amber-400 border border-amber-900/60 transition-transform group-hover:scale-105">
              <BookOpenIcon className="h-4.5 w-4.5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold text-[#fafafa] tracking-tight">{totalQuizzesCount}</p>
              <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded font-mono font-bold">FIRESTORE</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Theory questions stored & translated</p>
          </div>
        </div>

        {/* Total quiz attempts */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm space-y-4 hover:border-emerald-500/20 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-br from-emerald-500/5 to-transparent rounded-full blur-xl group-hover:bg-emerald-500/10 transition-all" />
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest leading-none">Evaluations Run</span>
            <div className="p-2 rounded-xl bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 transition-transform group-hover:scale-105">
              <CheckCheck className="h-4.5 w-4.5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold text-[#fafafa] tracking-tight">{consolidatedAttempts.length}</p>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-mono font-bold">Submissions</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Combines HPT and Exams</p>
          </div>
        </div>

        {/* Avg Performance / Success rates */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm space-y-4 hover:border-rose-500/20 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-br from-rose-500/5 to-transparent rounded-full blur-xl group-hover:bg-rose-500/10 transition-all" />
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest leading-none">Global Accuracy</span>
            <div className="p-2 rounded-xl bg-rose-950/40 text-rose-400 border border-rose-900/60 transition-transform group-hover:scale-105">
              <Trophy className="h-4.5 w-4.5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold text-[#fafafa] tracking-tight">{averagePercentage.toFixed(1)}%</p>
              <span className="text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1.5 py-0.5 rounded font-mono font-bold">{globalPassRate}% Pass</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Passing threshold performance</p>
          </div>
        </div>

      </div>

      {/* Responsive Diagrams Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left Side completions trend area chart */}
        <div className="xl:col-span-2 bg-[#111114] rounded-2xl border border-[#27272a] p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-[#27272a]/60 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                  <LineChartIcon className="h-4.5 w-4.5 text-indigo-400" />
                  Monthly Performance History
                </h3>
                <p className="text-xs text-zinc-400">Dynamically processes candidate submittals in Syllabus, HPT clips, and Quizzes.</p>
              </div>
            </div>

            {/* Quick selectors controllers */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3 bg-[#0a0a0c] p-3 rounded-xl border border-[#27272a]/60 text-xs text-zinc-300">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-zinc-500 font-extrabold select-none uppercase tracking-wide text-[9px]">Candidate:</span>
                <select
                  value={selectedUserFilter}
                  onChange={(e) => setSelectedUserFilter(e.target.value)}
                  className="bg-[#161619] border border-[#27272a] text-[#fafafa] rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold cursor-pointer text-[11px]"
                >
                  <option value="all">📁 All Candidates</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      👤 {u.name || u.email?.split('@')[0]}
                    </option>
                  ))}
                </select>

                <span className="text-zinc-700 font-black select-none hidden sm:inline">|</span>

                <span className="text-zinc-500 font-extrabold select-none uppercase tracking-wide text-[9px]">Metric:</span>
                <div className="inline-flex rounded-lg bg-[#161619] p-0.5 border border-[#27272a]">
                  <button
                    type="button"
                    onClick={() => setSelectedMetric('count')}
                    className={`px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      selectedMetric === 'count'
                        ? 'bg-[#27272a] text-[#fafafa]'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Volume
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMetric('score')}
                    className={`px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      selectedMetric === 'score'
                        ? 'bg-[#27272a] text-[#fafafa]'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Avg Score
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMetric('success')}
                    className={`px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      selectedMetric === 'success'
                        ? 'bg-[#27272a] text-[#fafafa]'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Pass cuts
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-zinc-500 font-extrabold select-none uppercase tracking-wide text-[9px]">Type:</span>
                <div className="inline-flex rounded-lg bg-[#161619] p-0.5 border border-[#27272a]">
                  <button
                    type="button"
                    onClick={() => setChartStyle('area')}
                    className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      chartStyle === 'area' ? 'bg-[#27272a] text-indigo-400' : 'text-zinc-400'
                    }`}
                  >
                    Area
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartStyle('bar')}
                    className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      chartStyle === 'bar' ? 'bg-[#27272a] text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    Bars
                  </button>
                </div>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                {chartStyle === 'area' ? (
                  <AreaChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                    <YAxis stroke="#71717a" fontSize={11} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111114', borderRadius: '12px', border: '1px solid #27272a', color: '#fafafa' }}
                      labelStyle={{ fontWeight: 'bold', color: '#ffffff' }}
                    />
                    {selectedMetric === 'count' ? (
                      <>
                        <defs>
                          <linearGradient id="completionsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="completions" name="Total Activity" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#completionsGrad)" />
                        <Area type="monotone" dataKey="hpt" name="Hazard Clips" stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 3" fill="none" />
                        <Area type="monotone" dataKey="exam" name="Topic Quizzes" stroke="#10b981" strokeWidth={1} strokeDasharray="3 3" fill="none" />
                      </>
                    ) : (
                      <>
                        <defs>
                          <linearGradient id="perfGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <Area 
                          type="monotone" 
                          dataKey={selectedMetric === 'score' ? 'avgScore' : 'successRate'} 
                          name={selectedMetric === 'score' ? 'Average Score (%)' : 'Success Cutoff Rate (%)'} 
                          stroke="#10b981" 
                          strokeWidth={2} 
                          fillOpacity={1} 
                          fill="url(#perfGrad)" 
                        />
                      </>
                    )}
                  </AreaChart>
                ) : (
                  <BarChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                    <YAxis stroke="#71717a" fontSize={11} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111114', borderRadius: '12px', border: '1px solid #27272a', color: '#fafafa' }}
                      labelStyle={{ fontWeight: 'bold', color: '#ffffff' }}
                    />
                    {selectedMetric === 'count' ? (
                      <>
                        <Bar dataKey="hpt" name="Hazard Clips" stackId="completions" fill="#f59e0b" />
                        <Bar dataKey="exam" name="Topic Quizzes" stackId="completions" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </>
                    ) : (
                      <Bar 
                        dataKey={selectedMetric === 'score' ? 'avgScore' : 'successRate'} 
                        name={selectedMetric === 'score' ? 'Average Score (%)' : 'Success Cutoff Rate (%)'} 
                        fill="#6366f1" 
                        radius={[4, 4, 0, 0]} 
                      />
                    )}
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Side Category Distribution Bar Chart */}
        <div className="xl:col-span-1 bg-[#111114] rounded-2xl border border-[#27272a] p-5 shadow-sm space-y-4">
          <div className="border-b border-[#27272a] pb-3">
            <h3 className="font-semibold text-white text-sm flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-indigo-400" />
              Syllabus Coverage Breakdown
            </h3>
            <p className="text-xs text-zinc-400">Total questions registered in Firestore by category.</p>
          </div>
 
          <div className="h-full w-full overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
            {categoryChartData.length === 0 ? (
              <div className="h-full w-full flex items-center justify-center">
                <p className="text-xs text-zinc-500 italic">No category metrics captured.</p>
              </div>
            ) : (
              <div style={{ height: `${dynamicChartHeight}px`, minHeight: '240px' }} className="w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} layout="vertical" margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                    <XAxis 
                    type="number" 
                    stroke="#71717a" 
                    fontSize={10} 
                    tick={{ fill: '#ffffff', fontSize: 10 }}
                    />
                    <YAxis 
                      type="category" 
                      dataKey="name" 
                      stroke="#71717a" 
                      fontSize={10} 
                      width={110} 
                      tick={{ fill: 'white', fontSize: 10 }}
                      tickFormatter={(value) => value.length > 18 ? `${value.substring(0, 16)}...` : value}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111114', borderRadius: '12px', border: '1px solid #27272a', color: '#fafafa' }}
                      labelStyle={{ fontWeight: 'bold', color: '#ffffff' }}
                      itemStyle={{ color: '#f59e0b' }}
                    />
                    <Bar dataKey="quizzesCount" name="Questions Count" radius={[0, 4, 4, 0]} barSize={16}>
                      {categoryChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Timeline of Recent Quiz Attempt Logs */}
        <div className="xl:col-span-2 bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:border-indigo-500/10 transition-all duration-300">
          <div className="space-y-4">
            <div className="border-b border-[#27272a]/60 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                  <Activity className="h-4.5 w-4.5 text-indigo-400" />
                  Recent Submittals Audit Timeline
                </h3>
                <p className="text-xs text-zinc-400">Real-time candidate results streaming from user attempts (HPT and Exams).</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950/40 text-indigo-400 border border-indigo-900/40 select-none">
                {filteredTimelineEvents.length} Items Listed
              </span>
            </div>

            {/* Interactive Timeline Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[#09090b] p-3 rounded-xl border border-[#27272a] text-xs">
              {/* Search Bar */}
              <div className="sm:col-span-5 relative">
                <input
                  type="text"
                  value={timelineSearch}
                  onChange={(e) => setTimelineSearch(e.target.value)}
                  placeholder="🔎 Search by candidate name or test..."
                  className="w-full bg-[#161619] border border-[#27272a] rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                />
              </div>

              {/* Type pills selector buttons */}
              <div className="sm:col-span-7 flex items-center justify-start sm:justify-end gap-1 flex-wrap">
                <span className="text-zinc-500 font-extrabold text-[9px] uppercase tracking-wider pr-1">Filter class:</span>
                <div className="inline-flex rounded-lg bg-[#161619] p-0.5 border border-[#27272a]">
                  <button
                    type="button"
                    onClick={() => setTimelineTypeFilter('ALL')}
                    className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      timelineTypeFilter === 'ALL' ? 'bg-[#27272a] text-[#ffffff]' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimelineTypeFilter('HPT')}
                    className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      timelineTypeFilter === 'HPT' ? 'bg-[#27272a] text-amber-400' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    HPT
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimelineTypeFilter('QUIZ')}
                    className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-all ${
                      timelineTypeFilter === 'QUIZ' ? 'bg-[#27272a] text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Quizzes
                  </button>
                </div>
              </div>
            </div>

            <div className="divide-y divide-[#27272a]/60 max-h-[360px] overflow-y-auto pr-1">
              {filteredTimelineEvents.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 space-y-2">
                  <p className="text-xs italic">No matching submittals or evaluation attempts found.</p>
                  <button 
                    onClick={() => { setTimelineSearch(''); setTimelineTypeFilter('ALL'); }}
                    className="text-[10px] text-indigo-400 font-bold hover:underline cursor-pointer"
                  >
                    Reset Active Filters
                  </button>
                </div>
              ) : (
                filteredTimelineEvents.map((att) => (
                  <div key={att.id} className="py-3 flex items-center justify-between gap-4 text-xs font-medium hover:bg-[#1a1a1f] p-1.5 rounded-lg transition-colors">
                    
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`h-8 w-8 rounded-lg font-black text-[10px] flex items-center justify-center shrink-0 border tracking-tight ${
                        att.type === 'HPT' 
                          ? 'bg-amber-950/40 text-amber-400 border-amber-900/60' 
                          : att.type === 'QUIZ'
                            ? 'bg-emerald-950/30 text-emerald-450 border-emerald-900/60'
                            : 'bg-indigo-950/40 text-indigo-400 border-indigo-900/60'
                      }`}>
                        {att.type}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-[#fafafa] truncate">{att.userName}</p>
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide border leading-tight shrink-0 ${
                            att.type === 'HPT'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : att.type === 'QUIZ'
                                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                                : 'bg-[#6366f1]/10 text-indigo-300 border-[#6366f1]/20'
                          }`}>
                            {att.type === 'HPT' ? 'Hazard Perception' : att.type === 'QUIZ' ? 'Topic Quiz' : 'Theory Quiz'}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-0.5 truncate select-none">
                          {att.title} {att.date ? ` | ${safeFormatDate(att.date)}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      {/* Score metrics */}
                      <div className="text-right">
                        <p className="font-bold text-[#fafafa]">{att.score}/{att.total} pts</p>
                        <p className="text-[10px] text-zinc-500 mt-0.5">{att.percentage ? att.percentage.toFixed(0) : '0'}% Correct</p>
                      </div>

                      {/* Status indicator pill */}
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                        att.passed 
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/60' 
                          : 'bg-rose-950/30 text-rose-400 border-rose-900/60'
                      }`}>
                        {att.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>

                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-[#27272a]/60 pt-4 text-[11px] text-zinc-400 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            <span>Updates are continuous and dynamic.</span>
          </div>
        </div>

        {/* HPT Global Daily Challenge Panel */}
        <div className="xl:col-span-1 bg-[#111114] border border-[#27272a] text-white rounded-2xl p-6 shadow-md flex flex-col hover:border-amber-500/10 transition-all duration-300">
          <div className="space-y-4">
            
            {/* Header & Badging */}
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full flex items-center gap-1 leading-none select-none">
                <Flame className="h-3 w-3 text-amber-500 fill-amber-500 animate-pulse" />
                HPT Global Live
              </span>
              <button
                onClick={copyHptStats}
                className="p-1.5 bg-[#161619] hover:bg-[#27272a] text-zinc-400 hover:text-white rounded-lg border border-[#27272a] transition-all cursor-pointer flex items-center gap-1 text-[10px] font-bold"
                title="Share statistics Wordle-style"
              >
                {copiedText ? <Check className="h-3 w-3.5 text-emerald-400" /> : <Copy className="h-3 w-3.5" />}
                Share
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-md font-bold text-[#fafafa] flex items-center gap-2">
                <Trophy className="h-4.5 w-4.5 text-amber-400 fill-amber-400/10" />
                HPT Daily Challenge
              </h3>
              <p className="text-xs text-zinc-450 leading-relaxed">
                Distribution of user scores in daily hazard perception test.
              </p>
            </div>

            {/* Date Select & Current Challenge Name */}
            <div className="grid grid-cols-2 gap-2 bg-[#09090b] p-2.5 border border-[#27272a] rounded-xl text-xs">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wide block">Select Date</label>
                <select
                  value={selectedStatDate}
                  onChange={(e) => setSelectedStatDate(e.target.value)}
                  className="w-full bg-[#161619] border border-[#27272a] rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer font-semibold outline-none"
                >
                  {hptDates.map((dateVal) => (
                    <option key={dateVal} value={dateVal} className="bg-[#111114]">
                      {dateVal}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 flex flex-col justify-between">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wide">Challenge Module</span>
                <span className="text-[11px] font-mono text-amber-400 bg-amber-950/20 border border-amber-900/60 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 capitalize select-none leading-none">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
                  {challengeId}
                </span>
              </div>
            </div>

            {/* Wordle Distribution representation */}
            <div className="space-y-2 pt-1 font-sans">
              <div className="flex items-center justify-between text-[10px] text-zinc-400 border-b border-[#27272a] pb-1.5 mb-1">
                <span className="font-bold">SCORE BREAKDOWN</span>
                <span className="font-mono text-[9px] text-zinc-500 uppercase">Score Counts</span>
              </div>

              {globalStatsLoading ? (
                <div className="py-6 flex flex-col items-center justify-center gap-2 text-zinc-500">
                  <RefreshCw className="h-5 w-5 animate-spin text-amber-400" />
                  <span className="text-xs italic">Streaming statistics...</span>
                </div>
              ) : (
                ["1", "2", "3", "4", "5"].map((scoreKey) => {
                  const count = Number(scores[scoreKey] || 0);
                  const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  
                  return (
                    <div key={scoreKey} className="flex items-center gap-2 text-xs font-semibold w-full">
                      {/* Score point label */}
                      <span className="w-10 text-zinc-400 shrink-0 select-none text-left">
                        {scoreKey} pts
                      </span>

                      {/* Bar filled element */}
                      <div className="flex-1 h-6 bg-[#161619] rounded border border-[#27272a] relative overflow-hidden flex items-center">
                        <div
                          style={{ width: `${Math.max(8, pct)}%` }}
                          className="h-full bg-gradient-to-r from-amber-600/30 to-amber-500/40 border-r border-amber-400/30 flex items-center justify-end px-2.5 transition-all duration-500"
                        >
                          <span className="text-[10px] text-white font-black font-mono">
                            {count}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>

          {/* Bottom quick statistics info overlay */}
          <div className="bg-[#09090b]/80 border border-[#27272a]/80 p-3 rounded-xl flex items-center justify-between text-[11px] leading-none text-zinc-350 mt-4 select-none">
            <div className="flex items-center gap-1.5">
              <UsersIcon className="h-3.5 w-3.5 text-amber-500" />
              <span>Challengers: <strong className="text-white font-mono">{totalChallengers}</strong></span>
            </div>
            <div className="h-4 w-px bg-[#27272a]" />
            <div className="flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-500 fill-amber-500/10" />
              <span>Avg Correct: <strong className="text-white font-mono">{averageDailyScore}/5</strong></span>
            </div>
          </div>

        </div>

      </div>

            {/* Top Banner Context: Status and Database Toggle */}
      <div className="bg-[#111114] text-white rounded-2xl border border-[#27272a] p-6 flex flex-col md:flex-row items-center justify-between shadow-xl relative overflow-hidden">
        {/* Abstract background graphics */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent rounded-full blur-2xl pointer-events-none" />
        
        <div className="space-y-1 w-full md:w-3/4">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
              dbStatus.mode === 'live' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              <Database className="h-3 w-3 inline" />
              {dbStatus.mode === 'live' ? 'Firebase RTDB Live Sync' : 'Simulated Sandbox Mode'}
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight pt-1">Administrative Intelligence Dashboard</h2>
          <p className="text-zinc-450 text-xs leading-relaxed max-w-2xl">
            {dbStatus.mode === 'live' 
              ? `Connected directly to Realtime DB: https://mcriderkit-18-default-rtdb.firebaseio.com. Writes instantly synchronize up to active quiz-takers.`
              : `Rendering isolated state in Local Storage. Perfect for sandbox testing or offline template reviews.`
            }
          </p>
        </div>

        <button
          onClick={toggleDbMode}
          className="mt-4 md:mt-0 px-4 py-2.5 rounded-xl border font-semibold text-xs transition-all duration-200 cursor-pointer flex items-center gap-2 shrink-0 bg-[#1a1a1f] hover:bg-[#222226] border-[#27272a] text-zinc-350 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Toggle Sync Mode
        </button>
      </div>

    </div>
  );
};
