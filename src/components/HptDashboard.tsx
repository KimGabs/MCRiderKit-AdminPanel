import React, { useState, useEffect, useMemo } from 'react';
import { useAdminData } from '../context/AdminDataContext';
import { db } from '../firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { 
  Tv, Eye, Play, Plus, Clock, BarChart3, Users, Compass, 
  Trash2, Edit, Save, PlusCircle, Check, HelpCircle, 
  Activity, ArrowUpDown, Flame, Database, RotateCcw, ShieldAlert
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, ResponsiveContainerProps, Cell, PieChart, Pie
} from 'recharts';

interface HazardClip {
  id: string;
  title: string;
  videoFileName: string;
  windowStart: number;
  windowEnd: number;
}

const DEFAULT_CLIPS: HazardClip[] = [
  { id: "hpt1", title: "Highway Daytime", videoFileName: "hpt1", windowStart: 11000, windowEnd: 16000 },
  { id: "hpt2", title: "Rainy Intersection", videoFileName: "hpt2", windowStart: 13000, windowEnd: 18000 },
  { id: "hpt3", title: "Suburban Pedestrian Crossing", videoFileName: "hpt3", windowStart: 9000, windowEnd: 14000 },
  { id: "hpt4", title: "Nighttime City Lane Merge", videoFileName: "hpt4", windowStart: 6000, windowEnd: 11000 },
  { id: "hpt5", title: "Rural Narrow Bridge Ascent", videoFileName: "hpt5", windowStart: 12000, windowEnd: 17050 },
  { id: "hpt6", title: "Motorway Fast-lane Hazard", videoFileName: "hpt6", windowStart: 8500, windowEnd: 13500 },
];

export const HptDashboard: React.FC = () => {
  const { users, roles, dbStatus, showToast, currentUserProfile } = useAdminData();

  const userRoleDetails = roles?.find(r => r.role === currentUserProfile?.role);
  const hasHptView = currentUserProfile?.role === 'admin' || (userRoleDetails?.permissions?.includes('hpt_view') ?? false);
  const canModifyHpt = currentUserProfile?.role === 'admin' || (userRoleDetails?.permissions?.includes('hpt_edit') ?? false);

  if (!hasHptView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[550px] p-8 text-center select-none bg-[#111114] border border-[#27272a] rounded-3xl relative overflow-hidden shadow-xl text-zinc-100">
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
          HPT Dashboard Access Restricted
        </h3>
        
        <p className="text-xs text-zinc-450 max-w-sm mx-auto leading-relaxed mb-6 font-medium">
          Your active security role credentials (<span className="text-rose-450 uppercase font-mono">{currentUserProfile?.role || 'GUEST'}</span>) do not grant you the <span className="text-indigo-400 font-mono">hpt_view</span> privilege required to view hazard perception data, history logs, or active clips.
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
            <span className="text-indigo-400 font-bold font-mono">hpt_view</span>
          </div>
        </div>
      </div>
    );
  }
  
  // Real Firestore state
  const [clips, setClips] = useState<HazardClip[]>([]);
  const [loadingClips, setLoadingClips] = useState(true);
  const [firestoreSynced, setFirestoreSynced] = useState(false);

  // Modal / Form state for clip management
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formId, setFormId] = useState('');
  const [formVideoFileName, setFormVideoFileName] = useState('');
  const [formWindowStart, setFormWindowStart] = useState(10000);
  const [formWindowEnd, setFormWindowEnd] = useState(15000);
  
  // Active UI filters
  const [selectedClipFilter, setSelectedClipFilter] = useState<string>('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all'); // 'all' | 'daily' | 'practice'
  const [selectedScoreFilter, setSelectedScoreFilter] = useState<string>('all'); // 'all' | 'perfect' | 'passing' | 'low'
  const [sortBy, setSortBy] = useState<string>('date-desc'); // 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc' | 'latency-asc' | 'latency-desc' | 'name-asc'
  const [searchEmail, setSearchEmail] = useState('');

  // 1. Fetch clips from Firestore (with RTDB/local fallback)
  const fetchClips = async () => {
    setLoadingClips(true);
    try {
      if (dbStatus.mode === 'live') {
        const querySnapshot = await getDocs(collection(db, "hazard_clips"));
        if (!querySnapshot.empty) {
          const list: HazardClip[] = [];
          querySnapshot.forEach((doc) => {
            const data = doc.data();
            list.push({
              id: doc.id,
              title: data.title || '',
              videoFileName: data.videoFileName || '',
              windowStart: Number(data.windowStart) || 0,
              windowEnd: Number(data.windowEnd) || 0
            });
          });
          // Sort by id naturally (hpt1, hpt2, etc)
          list.sort((a,b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
          setClips(list);
          setFirestoreSynced(true);
        } else {
          // If Firestore is empty, we fallback to default clips but offer a Seeding button
          setClips(DEFAULT_CLIPS);
          setFirestoreSynced(false);
        }
      } else {
        // DEMO Mode: check localStorage first to persist admin modifications
        const saved = localStorage.getItem('mcr_hazard_clips');
        if (saved) {
          setClips(JSON.parse(saved));
        } else {
          setClips(DEFAULT_CLIPS);
          localStorage.setItem('mcr_hazard_clips', JSON.stringify(DEFAULT_CLIPS));
        }
        setFirestoreSynced(false);
      }
    } catch (err: any) {
      console.warn("Firestore hazard_clips fetch issue (falling back to default templates):", err);
      setClips(DEFAULT_CLIPS);
      setFirestoreSynced(false);
    } finally {
      setLoadingClips(false);
    }
  };

  useEffect(() => {
    fetchClips();
  }, [dbStatus.mode]);

  // Seeding tool for Firestore database
  const handleSeedFirestore = async () => {
    if (!canModifyHpt) {
      showToast("Security privileges restricted: You require the 'hpt_edit' permission to seed clips.", "error");
      return;
    }
    if (dbStatus.mode !== 'live') {
      showToast("Seeding operates on Live mode only. Switch DB connection to Live.", "warning");
      return;
    }
    
    try {
      for (const clip of DEFAULT_CLIPS) {
        const docRef = doc(db, "hazard_clips", clip.id);
        await setDoc(docRef, {
          title: clip.title,
          videoFileName: clip.videoFileName,
          windowStart: clip.windowStart,
          windowEnd: clip.windowEnd
        });
      }
      showToast("Successfully seeded typical hpt1 to hpt6 clips inside Firestore!", "success");
      fetchClips();
    } catch (e: any) {
      console.error(e);
      showToast(`Firestore write failed: ${e.message || "Permissions denied / Check rules"}`, "error");
    }
  };

  // Create/Edit Submit
  const handleClipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyHpt) {
      showToast("Security privileges restricted: You require the 'hpt_edit' permission to modify clip configurations.", "error");
      return;
    }
    if (!formId || !formTitle || !formVideoFileName) {
      showToast("Please provide all required clip configurations.", "warning");
      return;
    }

    const clipPayload: HazardClip = {
      id: formId.trim().toLowerCase(),
      title: formTitle.trim(),
      videoFileName: formVideoFileName.trim(),
      windowStart: Number(formWindowStart),
      windowEnd: Number(formWindowEnd)
    };

    try {
      if (dbStatus.mode === 'live') {
        const docRef = doc(db, "hazard_clips", clipPayload.id);
        await setDoc(docRef, {
          title: clipPayload.title,
          videoFileName: clipPayload.videoFileName,
          windowStart: clipPayload.windowStart,
          windowEnd: clipPayload.windowEnd
        });
        showToast(`Clip ${clipPayload.id} saved to Cloud Firestore successfully!`, "success");
      } else {
        const revised = clips.some(c => c.id === clipPayload.id)
          ? clips.map(c => c.id === clipPayload.id ? clipPayload : c)
          : [...clips, clipPayload];
          
        setClips(revised);
        localStorage.setItem('mcr_hazard_clips', JSON.stringify(revised));
        showToast(`Clip ${clipPayload.id} stored in simulated Sandbox storage!`, "success");
      }

      setIsFormOpen(false);
      setEditId(null);
      setFormId('');
      setFormTitle('');
      setFormVideoFileName('');
      fetchClips();
    } catch (error: any) {
      console.error("Failed to commit clip", error);
      showToast(`Policy restriction or write failed: ${error.message}`, "error");
    }
  };

  // Delete clip helper
  const handleDeleteClip = async (clipId: string) => {
    if (!canModifyHpt) {
      showToast("Security privileges restricted: You require the 'hpt_edit' permission to delete clips.", "error");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete clip "${clipId}"?`)) return;

    try {
      if (dbStatus.mode === 'live') {
        await deleteDoc(doc(db, "hazard_clips", clipId));
        showToast("Clip removed from Cloud Firestore successfully.", "warning");
      } else {
        const updated = clips.filter(c => c.id !== clipId);
        setClips(updated);
        localStorage.setItem('mcr_hazard_clips', JSON.stringify(updated));
        showToast("Clip removed from simulated local database.", "warning");
      }
      fetchClips();
    } catch (err: any) {
      showToast(`Failed to delete clip: ${err.message}`, "error");
    }
  };

  // 2. Synthesize HPT history tracking attributes across users
  const userHptAttempts = useMemo(() => {
    const attemptsList: Array<{
      userId: string;
      userName: string;
      userEmail: string;
      avatarUrl?: string;
      clipId: string;
      isDaily: boolean;
      score: number;
      tapTime: number;
      date: any;
    }> = [];

    users.forEach((user) => {
      // Loop over possible keys: 'hpthistory' or 'hptHistory'
      const history = user.hpthistory || user.hptHistory;
      if (history && typeof history === 'object') {
        Object.entries(history).forEach(([key, attempt]: [string, any]) => {
          if (!attempt) return;
          
          const clipId = (attempt.clipId || attempt.clip_id || "hpt1").trim().toLowerCase();
          const score = attempt.score !== undefined ? Number(attempt.score) : 0;
          const tapTime = attempt.tapTime !== undefined ? Number(attempt.tapTime) : attempt.tap_time !== undefined ? Number(attempt.tap_time) : 0;
          const isDaily = attempt.Daily === true || attempt.daily === true || attempt.isDaily === true;
          
          attemptsList.push({
            userId: user.id,
            userName: user.name,
            userEmail: user.email,
            avatarUrl: user.avatarUrl,
            clipId,
            isDaily,
            score,
            tapTime,
            date: attempt.date || attempt.dateKey || Date.now()
          });
        });
      }
    });

    return attemptsList;
  }, [users]);

  // 3. Compute detailed statistics per active clip
  const clipStatistics = useMemo(() => {
    return clips.map(clip => {
      const matchAttempts = userHptAttempts.filter(at => at.clipId === clip.id);
      
      const practices = matchAttempts.filter(at => !at.isDaily);
      const dailyChallenges = matchAttempts.filter(at => at.isDaily);

      const totalPractices = practices.length;
      const totalDailyChallenges = dailyChallenges.length;

      const avgPracticeScore = totalPractices > 0
        ? Number((practices.reduce((sum, current) => sum + current.score, 0) / totalPractices).toFixed(2))
        : 0;

      const avgDailyScore = totalDailyChallenges > 0
        ? Number((dailyChallenges.reduce((sum, current) => sum + current.score, 0) / totalDailyChallenges).toFixed(2))
        : 0;

      const overallAvgScore = matchAttempts.length > 0
        ? Number((matchAttempts.reduce((sum, current) => sum + current.score, 0) / matchAttempts.length).toFixed(2))
        : 0;

      const validTapTimes = matchAttempts.filter(at => at.tapTime > 0);
      const avgTapTime = validTapTimes.length > 0
        ? Math.round(validTapTimes.reduce((sum, curr) => sum + curr.tapTime, 0) / validTapTimes.length)
        : 0;

      return {
        ...clip,
        totalAttempts: matchAttempts.length,
        totalPractices,
        totalDailyChallenges,
        avgPracticeScore,
        avgDailyScore,
        overallAvgScore,
        avgTapTime
      };
    });
  }, [clips, userHptAttempts]);

  // Overall metadata counters for KPIs
  const kpis = useMemo(() => {
    const totalTaken = userHptAttempts.length;
    const standardTaken = userHptAttempts.filter(at => !at.isDaily).length;
    const dailyTaken = userHptAttempts.filter(at => at.isDaily).length;
    
    const sumScore = userHptAttempts.reduce((sum, at) => sum + at.score, 0);
    const avgScoreWorld = totalTaken > 0 ? (sumScore / totalTaken).toFixed(2) : '0';

    return {
      totalTaken,
      standardTaken,
      dailyTaken,
      avgScoreWorld
    };
  }, [userHptAttempts]);

  // Bar chart statistics processing
  const chartData = useMemo(() => {
    return clipStatistics.map(stat => ({
      name: stat.id.toUpperCase(),
      "Practice Attempts": stat.totalPractices,
      "Daily Challenges": stat.totalDailyChallenges,
      "Average Score (x10)": Math.round(stat.overallAvgScore * 10)
    }));
  }, [clipStatistics]);

  const openEditForm = (clip: HazardClip) => {
    setEditId(clip.id);
    setFormId(clip.id);
    setFormTitle(clip.title);
    setFormVideoFileName(clip.videoFileName);
    setFormWindowStart(clip.windowStart || 10000);
    setFormWindowEnd(clip.windowEnd || 15000);
    setIsFormOpen(true);
  };

  const filteredHistoryLogs = useMemo(() => {
    const list = userHptAttempts.filter(log => {
      const matchClip = selectedClipFilter === 'all' || log.clipId === selectedClipFilter;
      const matchSearch = !searchEmail || 
        log.userEmail.toLowerCase().includes(searchEmail.toLowerCase()) ||
        log.userName.toLowerCase().includes(searchEmail.toLowerCase());
      
      const matchType = selectedTypeFilter === 'all' || 
        (selectedTypeFilter === 'daily' && log.isDaily) || 
        (selectedTypeFilter === 'practice' && !log.isDaily);
        
      const matchScore = selectedScoreFilter === 'all' ||
        (selectedScoreFilter === 'perfect' && log.score === 5) ||
        (selectedScoreFilter === 'passing' && log.score >= 3) ||
        (selectedScoreFilter === 'low' && log.score <= 1);

      return matchClip && matchSearch && matchType && matchScore;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-desc') {
        const timeA = typeof a.date === 'number' ? a.date : new Date(a.date).getTime();
        const timeB = typeof b.date === 'number' ? b.date : new Date(b.date).getTime();
        return timeB - timeA;
      }
      if (sortBy === 'date-asc') {
        const timeA = typeof a.date === 'number' ? a.date : new Date(a.date).getTime();
        const timeB = typeof b.date === 'number' ? b.date : new Date(b.date).getTime();
        return timeA - timeB;
      }
      if (sortBy === 'score-desc') {
        return b.score - a.score;
      }
      if (sortBy === 'score-asc') {
        return a.score - b.score;
      }
      if (sortBy === 'latency-asc') {
        const latA = a.tapTime <= 0 ? Infinity : a.tapTime;
        const latB = b.tapTime <= 0 ? Infinity : b.tapTime;
        return latA - latB;
      }
      if (sortBy === 'latency-desc') {
        return b.tapTime - a.tapTime;
      }
      if (sortBy === 'name-asc') {
        return a.userName.localeCompare(b.userName);
      }
      return 0;
    });
  }, [userHptAttempts, selectedClipFilter, searchEmail, selectedTypeFilter, selectedScoreFilter, sortBy]);

  return (
    <div className="space-y-6 text-zinc-100">
      
      {/* Banner Component */}
      <div id="hpt-banner-section" className="bg-[#111114] text-white rounded-2xl border border-[#27272a] p-6 flex flex-col lg:flex-row items-center justify-between shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-gradient-to-br from-indigo-500/10 via-amber-500/5 to-transparent rounded-full blur-2xl pointer-events-none" />
        
        <div className="space-y-1 w-full lg:w-3/4">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-950/40 border border-indigo-900/60 rounded-lg text-indigo-400 flex items-center justify-center">
              <Compass className="h-4.5 w-4.5 animate-spin" style={{ animationDuration: '20s' }} />
            </span>
            <span className="text-[10px] uppercase font-black text-indigo-400 tracking-wider">Hazard Perception Test Analytics</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight pt-1">HPT System Dashboard</h2>
          <p className="text-zinc-400 text-xs leading-relaxed max-w-2xl">
            Audit standard practice and daily challenge participation counts, verify perceived hazard response latency thresholds, and coordinate the active collection schema from your live database.
          </p>
        </div>
      </div>

      {/* KPI Cards section */}
      <div id="hpt-kpi-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Active clips */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-4.5 shadow-sm relative overflow-hidden">
          <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1 flex justify-between items-center">
            <span>Active Hazard Clips</span>
            <Tv className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-white">{clips.length}</span>
            <span className="text-[10px] text-zinc-500 font-semibold">clips loaded</span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-1.5 truncate">
            {dbStatus.mode === 'live' ? 'Synced with Firestore' : 'Locally cached state'}
          </p>
        </div>

        {/* Practice attempts */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-4.5 shadow-sm relative overflow-hidden">
          <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1 flex justify-between items-center">
            <span>Practice Attempts (Standard)</span>
            <Compass className="h-3.5 w-3.5 text-zinc-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-white">{kpis.standardTaken}</span>
            <span className="text-[10px] text-zinc-500 font-semibold">submissions</span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-1.5 truncate">Attempts not labeled as daily challenge</p>
        </div>

        {/* Daily Challenges */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-4.5 shadow-sm relative overflow-hidden">
          <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1 flex justify-between items-center">
            <span>Daily Challenges</span>
            <Flame className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-white">{kpis.dailyTaken}</span>
            <span className="text-[10px] text-zinc-400 font-semibold">completed</span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-1.5 truncate">Tracked streak multipliers</p>
        </div>

        {/* Global Avg Score */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-4.5 shadow-sm relative overflow-hidden">
          <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1 flex justify-between items-center">
            <span>Average Hazard Score</span>
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-emerald-400">{kpis.avgScoreWorld}</span>
            <span className="text-[11px] text-zinc-500 font-bold">/ 5.00</span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-1.5 truncate">Across all logged user trials</p>
        </div>

      </div>

      {/* CHARTS CONTAINER */}
      <div id="hpt-charts-container" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recharts chart showing attempts and score factors */}
        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm lg:col-span-2">
          <h3 className="text-xs font-extrabold uppercase text-white tracking-widest mb-4 flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-indigo-400" />
            Participation Burden & Metric Allocation (hpt1 - hpt6)
          </h3>
          <div className="h-64 w-full text-xs font-semibold">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                <XAxis dataKey="name" stroke="#71717a" filter="none" />
                <YAxis stroke="#71717a" filter="none" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111114', borderColor: '#27272a', borderRadius: '12px' }}
                  labelStyle={{ fontWeight: 'bold', color: '#fff' }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="Practice Attempts" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Daily Challenges" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-extrabold uppercase text-white tracking-widest mb-4 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-emerald-400" />
              Response Margin Accuracy (ms)
            </h3>
            <p className="text-[11px] text-zinc-400 leading-normal mb-4">
              Average delay (milliseconds) between target video cue trigger and candidate screen tap registration. A lower duration maps to acute reflexes.
            </p>
          </div>

          <div className="space-y-3.5">
            {clipStatistics.map((stat, i) => (
              <div key={stat.id} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-zinc-200">{stat.id.toUpperCase()} - {stat.title}</span>
                  <span className="font-mono text-zinc-350">{stat.avgTapTime > 0 ? `${stat.avgTapTime} ms` : 'No logs'}</span>
                </div>
                <div className="w-full h-1.5 bg-[#09090b] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                    style={{ width: `${stat.avgTapTime > 0 ? Math.min(100, (stat.avgTapTime / 20000) * 100) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* CLIPS GRID */}
      <div id="hpt-grid" className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-extrabold uppercase text-white tracking-wider flex items-center gap-1.5">
            <Tv className="h-4.5 w-4.5 text-indigo-400" />
            Hazard Clips Inventory ({clips.length})
          </h3>
          <span className="text-[10px] text-zinc-500 bg-[#161619] border border-[#27272a] px-3 py-1 rounded-full font-bold">
            Database Mode: <span className="text-indigo-400 font-mono capitalize">{dbStatus.mode}</span>
          </span>
        </div>

        {loadingClips ? (
          <div className="text-center py-20 bg-[#111114] border border-[#27272a] rounded-2xl flex flex-col justify-center items-center gap-3">
            <Activity className="h-8 w-8 text-indigo-400 animate-spin" />
            <p className="text-sm font-semibold text-zinc-400 font-sans">Retesting Firestore safety bounds and loading clips...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clips.map(clip => {
              const stat = clipStatistics.find(s => s.id === clip.id) || {
                totalAttempts: 0,
                totalPractices: 0,
                totalDailyChallenges: 0,
                avgPracticeScore: 0,
                avgDailyScore: 0,
                overallAvgScore: 0,
                avgTapTime: 0
              };

              return (
                <div 
                  key={clip.id} 
                  id={`clip-card-${clip.id}`}
                  className="bg-[#111114] border border-[#27272a] rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:border-[#3f3f46] transition-all relative group"
                >
                  <div className="space-y-2">
                    {/* Header bar of clip */}
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] uppercase font-mono font-black text-indigo-400 bg-indigo-950/40 border border-indigo-900/60 px-3 py-1 rounded-full shadow-inner">
                        {clip.id}
                      </span>
                      {canModifyHpt && (
                        <div className="flex gap-1.5 opacity-60 group-hover:opacity-100 transition-all">
                          <button 
                            id={`btn-edit-clip-${clip.id}`}
                            onClick={() => openEditForm(clip)}
                            className="p-1 hover:text-indigo-400 transition-colors cursor-pointer" 
                            title="Edit boundaries"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button 
                            id={`btn-delete-clip-${clip.id}`}
                            onClick={() => handleDeleteClip(clip.id)}
                            className="p-1 hover:text-rose-450 transition-colors cursor-pointer" 
                            title="Delete clip"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <h4 className="font-extrabold text-white text-sm line-clamp-1">{clip.title}</h4>
                    <p className="text-[11px] text-zinc-450 font-semibold font-mono flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-zinc-500" />
                      Cue Trigger: {clip.windowStart}ms - {clip.windowEnd}ms
                    </p>
                    <p className="text-[10px] text-zinc-500 font-bold truncate">
                      File: <span className="text-zinc-400">{clip.videoFileName}.mp4</span>
                    </p>
                  </div>

                  {/* Stat parameters block */}
                  <div className="bg-[#09090b] border border-[#27272a]/70 rounded-xl p-3 space-y-2.5 text-[11px] font-semibold divide-y divide-[#27272a]/30">
                    
                    {/* Practice stats */}
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Practice (Not Daily)</span>
                      <div className="text-right font-mono">
                        <span className="text-white font-bold">{stat.totalPractices} taken</span>
                        {stat.totalPractices > 0 && (
                          <span className="text-indigo-400 text-[10px] block font-bold">Avg: {stat.avgPracticeScore} / 5</span>
                        )}
                      </div>
                    </div>

                    {/* Daily Challenge stats */}
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-zinc-500 flex items-center gap-1">
                        Daily Challenges
                        <Flame className="h-3 w-3 text-amber-500" />
                      </span>
                      <div className="text-right font-mono">
                        <span className="text-white font-bold">{stat.totalDailyChallenges} times</span>
                        {stat.totalDailyChallenges > 0 && (
                          <span className="text-amber-500 text-[10px] block font-bold">Avg: {stat.avgDailyScore} / 5</span>
                        )}
                      </div>
                    </div>

                    {/* Overall metric score of matching clip */}
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-zinc-400 font-bold">Combined Avg Score</span>
                      <span className="text-emerald-400 font-black font-mono">{stat.totalAttempts > 0 ? `${stat.overallAvgScore} / 5.0` : 'No data'}</span>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* DETAILED ATT-USER TRANSACTION LOGS */}
      <div id="hpt-attempts-log" className="bg-[#111114] border border-[#27272a] rounded-2xl p-6 shadow-sm space-y-6">
        
        <div className="border-b border-[#27272a] pb-4 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-extrabold text-white text-sm flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-indigo-400" />
                Dynamic User Attempts History (Associate hptHistory)
              </h3>
              <p className="text-xs text-zinc-450 mt-1">
                Analyze specific trials of active candidates on each hazard clip to verify correct score and Daily vs Practice statuses.
              </p>
            </div>
            
            {/* Show counters of filtered items */}
            <span className="text-[10px] text-zinc-400 bg-zinc-900 border border-[#27272a] px-3.5 py-1.5 rounded-xl font-bold font-mono">
              Showing {filteredHistoryLogs.length} of {userHptAttempts.length} entries
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 w-full text-xs font-semibold">
            {/* Search email or name */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Search Candidate</label>
              <input
                id="input-search-email"
                type="text"
                placeholder="Name or email..."
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="bg-[#161619] border border-[#27272a] text-zinc-100 rounded-xl px-3 py-2 placeholder-zinc-500 text-xs outline-none focus:border-zinc-500 w-full"
              />
            </div>

            {/* Filter by Clip */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Clip Filter</label>
              <select
                id="select-clip-filter"
                value={selectedClipFilter}
                onChange={(e) => setSelectedClipFilter(e.target.value)}
                className="bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-zinc-200 focus:outline-none cursor-pointer text-xs w-full"
              >
                <option value="all">All clips</option>
                {clips.map(c => (
                  <option key={c.id} value={c.id}>{c.id.toUpperCase()} - {c.title}</option>
                ))}
              </select>
            </div>

            {/* Filter by Type */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Evaluation Type</label>
              <select
                id="select-type-filter"
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-zinc-200 focus:outline-none cursor-pointer text-xs w-full"
              >
                <option value="all">All Types</option>
                <option value="practice">Standard Practice</option>
                <option value="daily">Daily Challenge</option>
              </select>
            </div>

            {/* Filter by Score */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Score Rating</label>
              <select
                id="select-score-filter"
                value={selectedScoreFilter}
                onChange={(e) => setSelectedScoreFilter(e.target.value)}
                className="bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-zinc-200 focus:outline-none cursor-pointer text-xs w-full"
              >
                <option value="all">All Scores</option>
                <option value="perfect">Perfect (5 / 5)</option>
                <option value="passing">Pass (3+ / 5)</option>
                <option value="low">Needs review (0-1 / 5)</option>
              </select>
            </div>

            {/* Sort Order */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold flex items-center gap-1">
                <ArrowUpDown className="h-3 w-3" /> Sort Order
              </label>
              <select
                id="select-sort-order"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-zinc-200 focus:outline-none cursor-pointer text-xs w-full"
              >
                <option value="date-desc">Trial: Newest First</option>
                <option value="date-asc">Trial: Oldest First</option>
                <option value="score-desc">Score: Highest First</option>
                <option value="score-asc">Score: Lowest First</option>
                <option value="latency-asc">Response Lag: Fastest First</option>
                <option value="latency-desc">Response Lag: Slowest First</option>
                <option value="name-asc">Candidate Name (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        {filteredHistoryLogs.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs italic bg-[#161619] border border-[#27272a]/60 rounded-xl">
            No active HPT entries found matching selected search or filtering parameters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table id="tbl-hpt-history" className="w-full text-left text-xs divide-y divide-[#27272a]/50">
              <thead>
                <tr className="text-zinc-500 font-bold tracking-wider uppercase text-[10px] select-none">
                  <th 
                    className="pb-3 pl-4 cursor-pointer hover:text-white transition-colors"
                    onClick={() => setSortBy('name-asc')}
                    title="Sort by Candidate Name (A-Z)"
                  >
                    Candidate Profile {sortBy === 'name-asc' && '▲'}
                  </th>
                  <th className="pb-3">Hazard Clip</th>
                  <th className="pb-3">Evaluation Type</th>
                  <th 
                    className="pb-3 cursor-pointer hover:text-white transition-colors"
                    onClick={() => setSortBy(prev => prev === 'score-desc' ? 'score-asc' : 'score-desc')}
                    title="Toggle score sort direction"
                  >
                    Registered Score {sortBy === 'score-desc' ? '▼' : sortBy === 'score-asc' ? '▲' : '⇅'}
                  </th>
                  <th 
                    className="pb-3 cursor-pointer hover:text-white transition-colors"
                    onClick={() => setSortBy(prev => prev === 'latency-asc' ? 'latency-desc' : 'latency-asc')}
                    title="Toggle response lag sort direction"
                  >
                    Response Lag {sortBy === 'latency-asc' ? '▲' : sortBy === 'latency-desc' ? '▼' : '⇅'}
                  </th>
                  <th 
                    className="pb-3 pr-4 text-right cursor-pointer hover:text-white transition-colors"
                    onClick={() => setSortBy(prev => prev === 'date-desc' ? 'date-asc' : 'date-desc')}
                    title="Toggle trail date sort direction"
                  >
                    Trial Datetime {sortBy === 'date-desc' ? '▼' : sortBy === 'date-asc' ? '▲' : '⇅'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272a]/30 font-medium text-zinc-300">
                {filteredHistoryLogs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-[#161619]/40 transition-colors">
                    <td className="py-3.5 pl-4 flex items-center gap-2.5">
                      <img
                        src={log.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${log.userName}`}
                        alt=""
                        className="h-7 w-7 rounded-lg bg-zinc-800 border border-[#27272a]"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${log.userName}`;
                        }}
                      />
                      <div>
                        <p className="text-white font-bold">{log.userName}</p>
                        <p className="text-[10px] text-zinc-500 font-mono">{log.userEmail}</p>
                      </div>
                    </td>
                    <td className="py-3.5">
                      <span className="text-zinc-200 font-bold">{log.clipId.toUpperCase()}</span>
                      <span className="text-[11px] text-zinc-500 block">
                        {clips.find(c => c.id === log.clipId)?.title || 'Hazard Event'}
                      </span>
                    </td>
                    <td className="py-3.5">
                      {log.isDaily ? (
                        <span className="inline-flex items-center gap-1 text-amber-400 bg-amber-950/20 border border-amber-900/40 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                          <Flame className="h-2.5 w-2.5" />
                          Daily Challenge
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-indigo-400 bg-indigo-950/20 border border-indigo-900/40 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                          Standard Practice
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 font-mono">
                      <span className={`font-bold ${log.score >= 4 ? 'text-emerald-400' : log.score >= 2 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {log.score}
                      </span>
                      <span className="text-zinc-600 font-semibold text-[10.5px]"> / 5</span>
                    </td>
                    <td className="py-3.5 font-mono font-bold text-zinc-400">
                      {log.tapTime > 0 ? `${log.tapTime.toLocaleString()} ms` : '--'}
                    </td>
                    <td className="py-3.5 text-right pr-4 font-mono text-[10.5px] text-zinc-450 font-bold">
                      {typeof log.date === 'number' 
                        ? new Date(log.date).toLocaleString('en-US', {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})
                        : log.date
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* POPUP MODAL DIALOG: Form setup */}
      {isFormOpen && (
        <div id="modal-container-clip" className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] border border-[#27272a] rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            
            <div className="border-b border-[#27272a] pb-3">
              <h3 className="font-extrabold text-[#fafafa] text-base flex items-center gap-2">
                <Tv className="h-4.5 w-4.5 text-indigo-400" />
                {editId ? `Modify Hazard Clip details` : 'Add New Hazard Clip document'}
              </h3>
              <p className="text-xs text-zinc-450 mt-1">Configures target timing cues inside candidate playback.</p>
            </div>

            <form onSubmit={handleClipSubmit} className="space-y-4 font-semibold text-xs text-zinc-300">
              
              <div className="grid grid-cols-2 gap-3">
                {/* ID parameter */}
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-450 uppercase font-black uppercase block">Clip ID (Lowercased string)</label>
                  <input
                    id="input-form-id"
                    type="text"
                    required
                    disabled={editId !== null}
                    placeholder="e.g. hpt1"
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                    className="w-full bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none disabled:opacity-50 font-mono font-bold"
                  />
                </div>

                {/* Video filename */}
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-450 uppercase font-black uppercase block">Video Asset Name</label>
                  <input
                    id="input-form-video"
                    type="text"
                    required
                    placeholder="e.g. hpt1 (no extension)"
                    value={formVideoFileName}
                    onChange={(e) => setFormVideoFileName(e.target.value)}
                    className="w-full bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Title parameter */}
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-450 uppercase font-black uppercase block">Clip Human Display Title</label>
                <input
                  id="input-form-title"
                  type="text"
                  required
                  placeholder="e.g. Motorway Construction Daytime"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              {/* Window start & end timing controls in ms */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-450 uppercase font-black uppercase block">Window Start (ms)</label>
                  <input
                    id="input-form-start"
                    type="number"
                    min="0"
                    step="100"
                    required
                    value={formWindowStart}
                    onChange={(e) => setFormWindowStart(Number(e.target.value))}
                    className="w-full bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-450 uppercase font-black uppercase block">Window End (ms)</label>
                  <input
                    id="input-form-end"
                    type="number"
                    min="0"
                    step="100"
                    required
                    value={formWindowEnd}
                    onChange={(e) => setFormWindowEnd(Number(e.target.value))}
                    className="w-full bg-[#161619] border border-[#27272a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-mono"
                  />
                </div>
              </div>
              
              <div className="bg-[#161619] p-2.5 rounded-xl border border-[#27272a] text-[10px] leading-relaxed text-zinc-450 font-normal">
                Note: Standard HPT evaluation scores are triggered if the candidate taps between <span className="text-zinc-200 font-mono font-semibold">{formWindowStart}ms</span> and <span className="text-zinc-200 font-mono font-semibold">{formWindowEnd}ms</span> of video runtime.
              </div>

              {/* Form submit/abort keys */}
              <div className="flex gap-2 justify-end pt-2">
                <button
                  id="btn-form-cancel"
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-transparent text-zinc-400 border border-[#27272a] hover:bg-[#1c1c21] rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-form-submit"
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all cursor-pointer"
                >
                  {editId ? 'Apply Adjustments' : 'Create Clip'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
