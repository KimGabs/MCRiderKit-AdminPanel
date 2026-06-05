import React, { useState } from 'react';
import { AdminDataProvider, useAdminData } from './context/AdminDataContext';
import { AuthLayout } from './components/AuthLayout';
import { AdminDashboard } from './components/AdminDashboard';
import { UserManagement } from './components/UserManagement';
import { RoleManagement } from './components/RoleManagement';
import { QuizTelemetry } from './components/QuizTelemetry';
import { HptDashboard } from './components/HptDashboard';
import { logoutUser } from './firebase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Shield, Trophy, LayoutDashboard, Database, LogOut,
  Bell, Check, Info, AlertTriangle, KeyRound, Tv
} from 'lucide-react';
import { FirebaseTestComponent } from './components/test';

type NavigationTabs = 'dashboard' | 'users' | 'roles' | 'quizzes' | 'hpt' | 'test';

function DashboardContent() {
  const [activeTab, setActiveTab] = useState<NavigationTabs>('dashboard');
  const { 
    currentUserProfile, dbStatus, toast, clearToast, showToast, setDemoProfile 
  } = useAdminData();

  React.useEffect(() => {
    if (currentUserProfile && currentUserProfile.role !== 'admin' && activeTab === 'roles') {
      setActiveTab('dashboard');
    }
  }, [currentUserProfile, activeTab]);

  const handleSignout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.warn("Signout unsuccessful:", err);
    } finally {
      setDemoProfile(null);
      showToast("Signed out successfully!", "success");
    }
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'users':
        return <UserManagement />;
      case 'roles':
        return <RoleManagement />;
      case 'quizzes':
        return <QuizTelemetry />;
      case 'hpt':
        return <HptDashboard />;
      case 'test':
        return <FirebaseTestComponent />;
      default:
        return <AdminDashboard />;
    }
  };

  // Toast icon picker
  const renderToastIcon = () => {
    switch (toast.type) {
      case 'success':
        return <Check className="h-4 w-4 text-emerald-400 bg-emerald-950/60 rounded-full p-0.5 border border-emerald-800/50" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-400 bg-amber-950/60 rounded-full p-0.5 border border-amber-800/50" />;
      case 'error':
        return <Info className="h-4 w-4 text-rose-400 bg-rose-950/60 rounded-full p-0.5 border border-rose-800/50" />;
      default:
        return null;
    }
  };

  const getToastColors = () => {
    switch (toast.type) {
      case 'success':
        return 'bg-[#111114] border-emerald-500/30 text-emerald-200';
      case 'warning':
        return 'bg-[#111114] border-amber-500/30 text-amber-200';
      case 'error':
        return 'bg-[#111114] border-rose-500/30 text-rose-200';
      default:
        return 'bg-[#111114] border-[#27272a] text-zinc-200';
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-200 flex flex-col font-sans">
      
      {/* Toast alert notifications wrapper */}
      <AnimatePresence>
        {toast.type && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 max-w-sm w-full px-4"
          >
            <div className={`p-4 rounded-xl border flex gap-3 shadow-lg ${getToastColors()} justify-between items-center`}>
              <div className="flex items-center gap-2.5">
                {renderToastIcon()}
                <p className="text-xs font-semibold leading-relaxed">{toast.message}</p>
              </div>
              <button 
                onClick={clearToast}
                className="text-[10px] font-bold uppercase hover:underline opacity-80 text-zinc-300 border border-[#27272a] bg-[#1c1c21] hover:bg-[#27272a] px-2 py-0.5 rounded cursor-pointer transition-colors"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Header */}
      <header className="sticky top-0 z-40 bg-[#111114]/85 backdrop-blur-md border-b border-[#27272a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo brand */}
          <div className="flex items-center gap-2.5">
            <div className="h-8.5 w-8.5 bg-gradient-to-tr from-indigo-600 to-indigo-505 rounded-xl flex items-center justify-center text-white font-bold shadow-md shadow-indigo-500/20">
              <img src="/mcriderkit-logo.webp" alt="MCRider Kit Logo" className="rounded-xl object-cover" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm tracking-tight text-white animate-pulse">MCRiders Kit</h1>
              <p className="text-[10px] text-zinc-400 font-medium tracking-wide">Admin Panel</p>
            </div>
          </div>

          {/* Center tabs navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#161619] p-1 rounded-xl border border-[#27272a]">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'dashboard' ? 'bg-[#27272a] text-white shadow-sm' : 'text-zinc-400 hover:text-[#fafafa]'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'users' ? 'bg-[#27272a] text-white shadow-sm' : 'text-zinc-400 hover:text-[#fafafa]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              User Roster
            </button>
            {currentUserProfile?.role === 'admin' && (
              <button
                onClick={() => setActiveTab('roles')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'roles' ? 'bg-[#27272a] text-white shadow-sm' : 'text-zinc-400 hover:text-[#fafafa]'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                RBAC Policies
              </button>
            )}
            <button
              onClick={() => setActiveTab('quizzes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'quizzes' ? 'bg-[#27272a] text-white shadow-sm' : 'text-zinc-400 hover:text-[#fafafa]'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              Quiz Catalog
            </button>

            <button
              onClick={() => setActiveTab('hpt')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'hpt' ? 'bg-[#27272a] text-white shadow-sm' : 'text-zinc-400 hover:text-[#fafafa]'
              }`}
            >
              <Tv className="h-3.5 w-3.5" />
              HPT Dashboard
            </button>
          </nav>

          {/* Right actions: Avatar info + Logout */}
          <div className="flex items-center gap-3">

            {/* Profile Avatar info badge */}
            {currentUserProfile && (
              <div className="flex items-center gap-2 border-l border-[#27272a] pl-3">
                <img
                  src={currentUserProfile.avatarUrl}
                  alt={currentUserProfile.name}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${currentUserProfile.name}`;
                  }}
                  className="h-8 w-8 rounded-xl object-cover border border-[#27272a] bg-zinc-800"
                />
                <div className="hidden lg:block text-left text-xs">
                  <p className="font-bold text-zinc-200 leading-tight">{currentUserProfile.name}</p>
                  <p className="text-[10px] text-indigo-400 font-bold tracking-wide uppercase mt-0.5">{currentUserProfile.role}</p>
                </div>
              </div>
            )}

            {/* Logout actions */}
            <button
              onClick={handleSignout}
              className="p-2 border border-[#27272a] rounded-xl hover:bg-[#1c1c21] text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="Disconnect session"
            >
              <LogOut className="h-4 w-4" />
            </button>

          </div>

        </div>

        {/* Responsive Mobile Tab selections */}
        <div className="md:hidden border-t border-[#27272a] bg-[#111114] flex items-center p-1.5 justify-around">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center gap-0.5 p-2 rounded-lg text-[9px] font-bold ${activeTab === 'dashboard' ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'}`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`flex flex-col items-center gap-0.5 p-2 rounded-lg text-[9px] font-bold ${activeTab === 'users' ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'}`}
          >
            <Users className="h-4 w-4" />
            Users
          </button>
          {currentUserProfile?.role === 'admin' && (
            <button
              onClick={() => setActiveTab('roles')}
              className={`flex flex-col items-center gap-0.5 p-2 rounded-lg text-[9px] font-bold ${activeTab === 'roles' ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'}`}
            >
              <Shield className="h-4 w-4" />
              Policies
            </button>
          )}
          <button
            onClick={() => setActiveTab('quizzes')}
            className={`flex flex-col items-center gap-0.5 p-2 rounded-lg text-[9px] font-bold ${activeTab === 'quizzes' ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'}`}
          >
            <Trophy className="h-4 w-4" />
            Quizzes
          </button>
          <button
            onClick={() => setActiveTab('hpt')}
            className={`flex flex-col items-center gap-0.5 p-2 rounded-lg text-[9px] font-bold ${activeTab === 'hpt' ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'}`}
          >
            <Tv className="h-4 w-4" />
            HPT
          </button>
        </div>
      </header>

      {/* Primary Workspace container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            {renderActiveView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer copyright */}
      <footer className="bg-[#111114] border-t border-[#27272a] py-5 text-center text-[10px] text-zinc-500">
        <p>© 2026 MCRiders Kit Admin Dashboard. For educational purposes only.</p>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <React.StrictMode>
      <AdminDataProvider>
        <AuthLayout>
          <DashboardContent />
        </AuthLayout>
      </AdminDataProvider>
    </React.StrictMode>
  );
}
