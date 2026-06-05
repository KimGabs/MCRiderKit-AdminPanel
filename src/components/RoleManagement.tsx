import React, { useState, useMemo } from 'react';
import { useAdminData } from '../context/AdminDataContext';
import { UserRole, UserDef, RolePermissionDef } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, Check, AlertCircle, HelpCircle, 
  Users, Key, Layers, Award, RotateCcw,
  Search, Filter, Lock, Unlock, Zap, Play,
  Terminal, CheckCircle2, ChevronRight, Ban,
  Clock, Mail, Copy, CheckSquare, Square,
  Settings, Database, HeartPulse
} from 'lucide-react';

export const RoleManagement: React.FC = () => {
  const { 
    roles, permissions, updateRolePermissions, users, dbStatus, showToast, currentUserProfile 
  } = useAdminData();

  const [activeRoleTab, setActiveRoleTab] = useState<UserRole>('admin');
  const [activePanelTab, setActivePanelTab] = useState<'permissions' | 'matrix' | 'personnel'>('permissions');

  // Ground-check permission tier clearance
  if (currentUserProfile?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[550px] p-8 text-center select-none bg-[#111114] border border-[#27272a] rounded-3xl relative overflow-hidden shadow-xl">
        <div className="absolute inset-0 bg-radial-gradient from-rose-955/5 to-transparent pointer-events-none" />
        
        <div className="relative mb-6">
          <div className="absolute -inset-2 bg-rose-500/20 rounded-full blur-xl animate-pulse"></div>
          <div className="h-16 w-16 bg-[#161619] border border-rose-500/35 rounded-2xl flex items-center justify-center text-rose-500 relative shadow-inner">
            <Lock className="h-7 w-7" />
          </div>
        </div>

        <span className="text-[10px] font-black uppercase text-rose-450 tracking-widest bg-rose-500/10 border border-rose-500/20 px-3.5 py-1.5 rounded-full mb-4">
          Access Level Blocked
        </span>

        <h3 className="text-lg font-black text-white tracking-tight mb-2">
          Administrative Privileges Required
        </h3>
        
        <p className="text-xs text-zinc-450 max-w-sm mx-auto leading-relaxed mb-6 font-medium">
          Your active security role credentials correspond to <span className="text-rose-450 uppercase font-mono">{currentUserProfile?.role || 'GUEST'}</span>. 
          Dynamic authorization calibration, privilege grid toggles, and live policy injection are restricted to designated system administrators.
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
            <span className="text-zinc-500">Required Clearance</span>
            <span className="text-indigo-400 font-bold uppercase">Administrator</span>
          </div>
        </div>
      </div>
    );
  }

  // Search & Filtering States
  const [permSearch, setPermSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [personnelSearch, setPersonnelSearch] = useState('');

  // Computed Properties for Selected Role
  const activeRoleDetails = useMemo(() => {
    return roles.find(r => r.role === activeRoleTab);
  }, [roles, activeRoleTab]);

  const getUsersCountForRole = (role: UserRole) => {
    return users.filter(u => u.role === role).length;
  };

  const currentRoleUsers = useMemo(() => {
    return users.filter(u => u.role === activeRoleTab);
  }, [users, activeRoleTab]);

  const filteredRoleUsers = useMemo(() => {
    if (!personnelSearch.trim()) return currentRoleUsers;
    const term = personnelSearch.toLowerCase();
    return currentRoleUsers.filter(u => 
      u.name.toLowerCase().includes(term) || 
      u.email.toLowerCase().includes(term)
    );
  }, [currentRoleUsers, personnelSearch]);

  // Handle Permission toggles
  const handlePermissionToggle = (permissionId: string, targetRole: UserRole = activeRoleTab) => {
    const targetRoleDetails = roles.find(r => r.role === targetRole);
    if (!targetRoleDetails) return;
    
    // Admins cannot lose permissions to guarantee they are never locked out of Admin Panel setup
    if (targetRole === 'admin') {
      showToast("Administrator role permissions are absolute and immutable to prevent lockout.", "warning");
      return;
    }

    const currentPerms = targetRoleDetails.permissions;
    const isAssigned = currentPerms.includes(permissionId);
    
    let nextPerms: string[];
    if (isAssigned) {
      nextPerms = currentPerms.filter(p => p !== permissionId);
    } else {
      nextPerms = [...currentPerms, permissionId];
    }

    updateRolePermissions(targetRole, nextPerms);
  };

  const resetRoleToDefault = () => {
    if (activeRoleTab === 'admin') return;
    
    let defaultPerms: string[] = [];
    if (activeRoleTab === 'editor') {
      defaultPerms = ['quizzes_view', 'quizzes_edit', 'users_view', 'hpt_view', 'hpt_edit'];
    } else if (activeRoleTab === 'viewer') {
      defaultPerms = ['quizzes_view', 'users_view', 'hpt_view'];
    }

    updateRolePermissions(activeRoleTab, defaultPerms);
  };

  // Dynamic modules list
  const uniqueModules = useMemo(() => {
    const mods = new Set(permissions.map(p => p.module));
    return ['all', ...Array.from(mods)];
  }, [permissions]);

  // Filtered permission definitions
  const filteredPermissions = useMemo(() => {
    return permissions.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(permSearch.toLowerCase()) || 
                            p.description.toLowerCase().includes(permSearch.toLowerCase()) ||
                            p.id.toLowerCase().includes(permSearch.toLowerCase());
      const matchesModule = moduleFilter === 'all' || p.module === moduleFilter;
      return matchesSearch && matchesModule;
    });
  }, [permissions, permSearch, moduleFilter]);

  // Helper styles for module tags
  const getModuleBadgeStyles = (module: string) => {
    switch(module) {
      case 'users': 
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'quizzes': 
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'telemetry': 
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'HPT':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: 
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  const copyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    showToast(`Email copied: ${email}`, "success");
  };

  return (
    <div className="space-y-6 text-zinc-100">
      
      {/* Top Banner & Fast Dashboard Metrics Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#111114] border border-[#27272a] rounded-2xl p-6 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></span>
            <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider">Access Policy Management</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#fafafa] tracking-tight">Role-Based Access Control (RBAC)</h2>
          <p className="text-xs text-zinc-400 max-w-xl">
            Audit personnel authorizations, calibrate access privileges, and check live system policies mapped in Firebase and simulated local caches.
          </p>
        </div>
      </div>

      {/* Main Structural Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        
        {/* Left Column: Role Selector & Assignment Coverage Metrics */}
        <div className="xl:col-span-1 space-y-6">
          
          {/* Organizational Role Selector Card */}
          <div className="bg-[#111114] rounded-2xl border border-[#27272a] p-5 shadow-sm space-y-4">
            <div className="border-b border-[#27272a] pb-3">
              <h3 className="font-semibold text-white flex items-center gap-2 text-sm">
                <Shield className="h-5 w-5 text-indigo-400" />
                Select Role Template
              </h3>
              <p className="text-xs text-zinc-400 mt-1">Select a template to configure specific database node permissions.</p>
            </div>

            <div className="space-y-3">
              {roles.map((r) => {
                const count = getUsersCountForRole(r.role);
                const isActive = activeRoleTab === r.role;
                const validPermissionsCount = r.permissions.filter(pId => 
                  permissions.some(p => p.id === pId)
                ).length;
                const coveragePct = permissions.length > 0 
                  ? Math.round((validPermissionsCount / permissions.length) * 100) 
                  : 0;

                return (
                  <button
                    key={r.role}
                    onClick={() => setActiveRoleTab(r.role)}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-300 cursor-pointer ${
                      isActive 
                        ? 'bg-gradient-to-br from-indigo-950/25 to-indigo-950/5 border-indigo-500/40 shadow-sm ring-1 ring-indigo-500/15' 
                        : 'bg-[#161619] hover:bg-[#1c1c21] border-[#27272a] hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <div>
                        <h4 className="font-bold text-sm text-white capitalize flex items-center gap-1.5">
                          {r.role === 'admin' && <Lock className="h-3.5 w-3.5 text-rose-400" />}
                          {r.role === 'editor' && <Shield className="h-3.5 w-3.5 text-amber-400" />}
                          {r.role === 'viewer' && <Unlock className="h-3.5 w-3.5 text-teal-400" />}
                          {r.name}
                        </h4>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed line-clamp-2">{r.description}</p>
                      </div>
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border shrink-0 ${
                        isActive 
                          ? 'bg-indigo-950/40 text-indigo-400 border-indigo-900/60' 
                          : 'bg-[#1c1c21] text-zinc-400 border-transparent'
                      }`}>
                        {count} {count === 1 ? 'User' : 'Users'}
                      </span>
                    </div>

                    {/* Progress indicator of scope allocation */}
                    <div className="space-y-1 pt-1 border-t border-[#27272a]/40 mt-3">
                      <div className="flex justify-between text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                        <span>Permission Scope</span>
                        <span className="font-mono text-zinc-450">{validPermissionsCount} of {permissions.length} ({coveragePct}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#09090b] rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            r.role === 'admin' 
                              ? 'bg-indigo-500' 
                              : r.role === 'editor' 
                                ? 'bg-amber-500' 
                                : 'bg-teal-500'
                          }`}
                          style={{ width: `${coveragePct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Columns: Active Settings Calibration and Simulation Panels */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Feature Navigation Tabs */}
          <div className="bg-[#111114] border border-[#27272a] rounded-2xl p-2 flex gap-1 select-none overflow-x-auto scrollbar-none">
            {[
              { id: 'permissions', label: 'Calibration Grid', icon: Key },
              { id: 'matrix', label: 'Policy Matrix', icon: Layers },
              { id: 'personnel', label: 'Active Personnel', icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activePanelTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActivePanelTab(tab.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                    isActive 
                      ? 'bg-[#1c1c21] text-indigo-400 border border-[#27272a] shadow-sm' 
                      : 'text-zinc-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Contents Frame */}
          <div className="bg-[#111114] rounded-2xl border border-[#27272a] p-6 shadow-sm min-h-[460px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePanelTab + activeRoleTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-5 flex-1"
              >
                
                {/* TAB 1: Permissions Calibration Checklist */}
                {activePanelTab === 'permissions' && (
                  <div className="space-y-5">
                    
                    {/* Header Calibration with reset triggers */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#27272a] pb-4 gap-3">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full select-none">
                          Calibrate Permissions
                        </span>
                        <h3 className="font-extrabold text-white text-base mt-1.5 capitalize">
                          {activeRoleDetails?.name} Authorization Scope
                        </h3>
                      </div>
                      
                      {activeRoleTab !== 'admin' && (
                        <button
                          onClick={resetRoleToDefault}
                          className="flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white px-3.5 py-2 border border-[#27272a] hover:border-zinc-700 hover:bg-[#161619] bg-[#09090b] rounded-xl transition-all cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore Defaults
                        </button>
                      )}
                    </div>

                    {/* Filter controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                        <input
                          type="text"
                          placeholder="Search permissions by tag..."
                          value={permSearch}
                          onChange={(e) => setPermSearch(e.target.value)}
                          className="w-full bg-[#161619] border border-[#27272a] rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="flex gap-2.5 overflow-x-auto scrollbar-none items-center">
                        <Filter className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                        {uniqueModules.map((mod) => (
                          <button
                            key={mod}
                            onClick={() => setModuleFilter(mod)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider leading-none transition-all cursor-pointer border ${
                              moduleFilter === mod 
                                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' 
                                : 'bg-[#161619] text-zinc-400 hover:text-white border-[#27272a]'
                            }`}
                          >
                            {mod}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Permission items Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {filteredPermissions.length === 0 ? (
                        <div className="col-span-2 py-12 flex flex-col items-center justify-center text-zinc-500 border border-dashed border-[#27272a] rounded-2xl bg-[#161619]/40 gap-2">
                          <HelpCircle className="h-8 w-8 text-zinc-600 animate-pulse" />
                          <span className="text-xs italic">No authorization scopes matched your search filters.</span>
                        </div>
                      ) : (
                        filteredPermissions.map((p) => {
                          const isAssigned = activeRoleDetails?.permissions.includes(p.id);
                          const isAdminRole = activeRoleTab === 'admin';
                          return (
                            <div
                              key={p.id}
                              onClick={() => handlePermissionToggle(p.id)}
                              className={`p-4 rounded-xl border transition-all duration-200 flex gap-3 cursor-pointer items-start select-none ${
                                isAssigned 
                                  ? 'bg-gradient-to-br from-emerald-950/10 to-transparent border-emerald-500/20 shadow-sm' 
                                  : 'bg-[#161619] border-[#27272a] text-zinc-400 hover:border-zinc-700'
                              }`}
                            >
                              {/* Checkbox item */}
                              <div className={`h-5 w-5 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                isAssigned 
                                  ? 'bg-emerald-600 border-emerald-500 text-white' 
                                  : 'border-[#27272a] bg-[#09090b]'
                              }`}>
                                {isAssigned && <Check className="h-3 w-3 stroke-[3]" />}
                              </div>

                              <div className="space-y-1">
                                <p className={`font-bold text-xs leading-none ${isAssigned ? 'text-emerald-400' : 'text-zinc-300'}`}>
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-zinc-400 leading-relaxed font-semibold">
                                  {p.description}
                                </p>
                                <div className="flex items-center gap-1.5 pt-1">
                                  <span className={`inline-block text-[9px] font-extrabold px-2 py-0.5 rounded capitalize border ${getModuleBadgeStyles(p.module)}`}>
                                    {p.module}
                                  </span>
                                  <span className="font-mono text-[9px] text-zinc-500">{p.id}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {activeRoleTab === 'admin' && (
                      <div className="bg-indigo-950/15 border border-indigo-900/55 p-3.5 rounded-xl text-[11px] text-indigo-300 flex items-center gap-2">
                        <Lock className="h-4 w-4 text-indigo-400 shrink-0" />
                        <span>Administrator scope remains absolute. Modifications are disabled to preserve dashboard orchestration continuity.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: Dynamic Matrix Assignment Grid */}
                {activePanelTab === 'matrix' && (
                  <div className="space-y-4">

                    <div className="overflow-x-auto rounded-xl border border-[#27272a] bg-[#161619]/40">
                      <table className="w-full text-left text-xs text-zinc-300 border-collapse">
                        <thead>
                          <tr className="bg-[#161619] border-b border-[#27272a] text-[10px] font-bold uppercase tracking-wider text-zinc-450 select-none">
                            <th className="p-3.5 pl-4">Authorization Privilege Node</th>
                            {roles.map((r) => (
                              <th key={r.role} className="p-3.5 text-center min-w-[120px]">
                                {r.name}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#27272a]/75">
                          {permissions.map((p) => {
                            return (
                              <tr key={p.id} className="hover:bg-zinc-850/10 transition-colors">
                                <td className="p-3.5 pl-4">
                                  <div className="font-bold text-zinc-200">{p.name}</div>
                                  <div className="text-[10px] text-zinc-500 leading-relaxed inline-flex items-center gap-1.5 select-all font-mono">
                                    <span className={`text-[8px] font-extrabold px-1.5 py-0.2 rounded capitalize ${getModuleBadgeStyles(p.module)}`}>
                                      {p.module}
                                    </span>
                                    {p.id}
                                  </div>
                                </td>
                                {roles.map((r) => {
                                  const isAssigned = r.permissions.includes(p.id);
                                  const isAdmin = r.role === 'admin';
                                  
                                  return (
                                    <td key={r.role} className="p-3.5 text-center">
                                      <button
                                        onClick={() => handlePermissionToggle(p.id, r.role)}
                                        disabled={isAdmin}
                                        className={`mx-auto h-7 px-3 rounded-lg border flex items-center justify-center gap-1.5 text-[10.5px] font-bold transition-all ${
                                          isAdmin 
                                            ? 'bg-zinc-900 border-zinc-800 text-zinc-650 cursor-not-allowed select-none' 
                                            : isAssigned 
                                              ? 'bg-emerald-950/20 hover:bg-emerald-950/40 border-emerald-500/30 text-emerald-400 cursor-pointer' 
                                              : 'bg-[#09090b] hover:bg-zinc-900 border-[#27272a] hover:border-zinc-700 text-zinc-500 hover:text-white cursor-pointer'
                                        }`}
                                      >
                                        {isAdmin ? (
                                          <>
                                            <Lock className="h-3 w-3 text-zinc-600" />
                                            <span>Locked</span>
                                          </>
                                        ) : isAssigned ? (
                                          <>
                                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500/10" />
                                            <span>Granted</span>
                                          </>
                                        ) : (
                                          <>
                                            <span className="h-1.5 w-1.5 rounded-full bg-zinc-700 shrink-0"></span>
                                            <span>Restricted</span>
                                          </>
                                        )}
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}


                {/* TAB 4: Personnel Directory Catalog */}
                {activePanelTab === 'personnel' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#27272a] pb-3 gap-2.5">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full select-none font-sans">
                          Personnel assignments
                        </span>
                        <h3 className="font-extrabold text-white text-base mt-1.5">
                          Assigned Candidates ({currentRoleUsers.length})
                        </h3>
                      </div>

                      <div className="relative w-full sm:w-auto">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 animate-pulse" />
                        <input
                          type="text"
                          placeholder="Search assigned..."
                          value={personnelSearch}
                          onChange={(e) => setPersonnelSearch(e.target.value)}
                          className="w-full sm:w-52 bg-[#161619] border border-[#27272a] rounded-xl pl-9 pr-4 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredRoleUsers.length === 0 ? (
                        <div className="col-span-2 py-10 flex flex-col items-center justify-center text-zinc-600 gap-2 border border-[#27272a] bg-[#161619]/30 rounded-2xl">
                          <Users className="h-8 w-8 text-zinc-700 animate-pulse shrink-0" />
                          <p className="text-xs italic">No personnel currently logged in under the "{activeRoleTab}" role preset.</p>
                        </div>
                      ) : (
                        filteredRoleUsers.map((u) => {
                          const initials = u.name.split(' ').map(n=>n[0]).join('').substring(0, 2);
                          return (
                            <div 
                              key={u.id}
                              className="bg-[#161619]/60 hover:bg-[#161619] border border-[#27272a] p-4 rounded-2xl transition-all duration-300 flex items-start justify-between gap-3 box-border"
                            >
                              <div className="flex items-start gap-4">
                                {u.avatarUrl ? (
                                  <img 
                                    src={u.avatarUrl} 
                                    alt={u.name} 
                                    className="h-10 w-10 rounded-full border border-[#27272a] object-cover bg-[#09090b] shrink-0"
                                  />
                                ) : (
                                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500/20 to-zinc-900 border border-[#27272a] flex items-center justify-center text-xs font-bold text-indigo-400 font-mono shrink-0 select-none">
                                    {initials || 'U'}
                                  </div>
                                )}

                                <div className="space-y-0.5">
                                  <h4 className="font-bold text-xs text-zinc-150">{u.name}</h4>
                                  <button
                                    onClick={() => copyEmail(u.email)}
                                    className="text-[10.5px] text-zinc-400 hover:text-white flex items-center gap-1 hover:underline text-left cursor-pointer"
                                  >
                                    <Mail className="h-3 w-3 inline text-zinc-500" />
                                    {u.email}
                                  </button>
                                  
                                  <div className="flex gap-2 items-center pt-2 text-[10px] select-none font-bold">
                                    <span className={`h-1.5 w-1.5 rounded-full ${u.status === 'active' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400 animate-pulse'}`}></span>
                                    <span className={u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'}>
                                      {u.status === 'active' ? 'ACTIVE SESSION' : 'ACCOUNT BLOCKED'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <span className="text-[9px] text-zinc-500 font-mono flex items-center gap-1 font-semibold select-none leading-none pt-0.5 shrink-0">
                                <Clock className="h-3 w-3 text-zinc-650" />
                                {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) : '--'}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Personnel action note */}
                    <div className="bg-[#161619]/40 border border-[#27272a] p-3 rounded-xl text-[10.5px] text-zinc-450 leading-relaxed font-semibold">
                      Note: You can override candidate assigned identities or access scopes inside the <strong className="text-zinc-300">User Management</strong> module to instantly reflect here.
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>

        </div>

      </div>

      {/* Access Grid explanation footer block details */}
      <div className="bg-[#111114] rounded-2xl border border-[#27272a] p-5 shadow-sm space-y-4">
        <h4 className="font-bold text-white flex items-center gap-2 text-sm select-none">
          <Key className="h-4.5 w-4.5 text-indigo-400" />
          Policy Guidelines
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed text-zinc-400 font-semibold">
          <div className="bg-[#161619] p-4 border border-[#27272a] rounded-xl space-y-1.5 hover:border-indigo-500/10 transition-colors">
            <p className="font-extrabold text-indigo-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px] select-none">
              <Award className="h-4 w-4" /> Admin
            </p>
            <p className="text-zinc-400 font-medium">
              Full system control. Authorizes user role changes, database credentials adjustment, and core telemetry inspection.
            </p>
          </div>
          <div className="bg-[#161619] p-4 border border-[#27272a] rounded-xl space-y-1.5 hover:border-amber-500/10 transition-colors">
            <p className="font-extrabold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px] select-none">
              <Award className="h-4 w-4" /> Editors
            </p>
            <p className="text-zinc-400 font-medium">
              Course facilitator role parameters. Enables creating and editing content.
            </p>
          </div>
          <div className="bg-[#161619] p-4 border border-[#27272a] rounded-xl space-y-1.5 hover:border-teal-500/10 transition-colors">
            <p className="font-extrabold text-teal-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px] select-none">
              <Award className="h-4 w-4" /> Viewers 
            </p>
            <p className="text-zinc-400 font-medium">
              General privileges. Only features read permissions.
            </p>
          </div>
        </div>
      </div>
      
    </div>
  );
};
