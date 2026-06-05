import React, { useState } from 'react';
import { useAdminData } from '../context/AdminDataContext';
import { UserDef, UserRole } from '../types';
import { 
  Users, Search, ShieldAlert, ShieldCheck, Trash2, 
  Ban, Shield, Mail, Calendar, Edit3, X, UserCheck, CheckCircle, Award, Target,
  MailCheck, MailMinus, ArrowUpDown, ArrowUp, ArrowDown,
  Flame, Trophy, History, Clock, Sparkles, XCircle, BookOpen
} from 'lucide-react';

export const UserManagement: React.FC = () => {
  const { 
    users, roles, updateUserRole, updateUserStatus, updateUserEmailVerified, deleteUser, currentUserProfile 
  } = useAdminData();

  const userRoleDetails = roles?.find(r => r.role === currentUserProfile?.role);
  const hasUsersView = currentUserProfile?.role === 'admin' || (userRoleDetails?.permissions?.includes('users_view') ?? false);
  const canModify = currentUserProfile?.role === 'admin' || (userRoleDetails?.permissions?.includes('users_edit') ?? false);

  if (!hasUsersView) {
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
          Roster Access Restricted
        </h3>
        
        <p className="text-xs text-zinc-450 max-w-sm mx-auto leading-relaxed mb-6 font-medium">
          Your active security role credentials (<span className="text-rose-450 uppercase font-mono">{currentUserProfile?.role || 'GUEST'}</span>) do not grant you the <span className="text-indigo-400 font-mono">users_view</span> privilege required to load candidate profiles or roster datasets.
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
            <span className="text-indigo-400 font-bold font-mono">users_view</span>
          </div>
        </div>
      </div>
    );
  }

  const safeFormatDate = (val: any) => {
    if (!val || val === 'null' || val === 'undefined') return 'null';
    try {
      const num = typeof val === 'number' ? val : (typeof val === 'string' && /^\d+$/.test(val) ? parseInt(val, 10) : null);
      if (num !== null) {
        const d = new Date(num);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString();
        }
      }
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString();
      }
      return 'null';
    } catch {
      return 'null';
    }
  };

  const safeFormatDateTime = (val: any) => {
    if (!val || val === 'null' || val === 'undefined') return 'null';
    try {
      const num = typeof val === 'number' ? val : (typeof val === 'string' && /^\d+$/.test(val) ? parseInt(val, 10) : null);
      if (num !== null) {
        const d = new Date(num);
        if (!isNaN(d.getTime())) {
          return d.toLocaleString();
        }
      }
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString();
      }
      return 'null';
    } catch {
      return 'null';
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [emailVerifiedFilter, setEmailVerifiedFilter] = useState<string>('all');
  


  // Handle Edit User role state
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [selectedUserForProfile, setSelectedUserForProfile] = useState<UserDef | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<'hpt' | 'exam'>('hpt');

  type SortField = 'name' | 'role' | 'status' | 'emailVerified' | 'hptsCount' | 'createdAt' | 'lastActive';
  type SortOrder = 'asc' | 'desc';

  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3 w-3 text-zinc-500 opacity-60 ml-0.5" />;
    }
    return sortOrder === 'asc' 
      ? <ArrowUp className="h-3 w-3 text-indigo-400 ml-0.5" />
      : <ArrowDown className="h-3 w-3 text-indigo-400 ml-0.5" />;
  };

  const filteredUsers = users.filter(user => {
    if (!user) return false;
    const name = user.name || '';
    const email = user.email || '';
    const role = user.role || 'viewer';
    const status = user.status || 'active';
    const emailVerified = !!user.emailVerified;

    const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || role === roleFilter;
    const matchesStatus = statusFilter === 'all' || status === statusFilter;
    const matchesEmailVerified = emailVerifiedFilter === 'all' || 
                                 (emailVerifiedFilter === 'verified' && emailVerified) ||
                                 (emailVerifiedFilter === 'unverified' && !emailVerified);
    return matchesSearch && matchesRole && matchesStatus && matchesEmailVerified;
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    if (!sortField) return 0;

    let valA: any = '';
    let valB: any = '';

    if (sortField === 'name') {
      valA = (a.name || a.email || '').toLowerCase();
      valB = (b.name || b.email || '').toLowerCase();
    } else if (sortField === 'role') {
      valA = (a.role || '').toLowerCase();
      valB = (b.role || '').toLowerCase();
    } else if (sortField === 'status') {
      valA = (a.status || '').toLowerCase();
      valB = (b.status || '').toLowerCase();
    } else if (sortField === 'emailVerified') {
      valA = a.emailVerified ? 1 : 0;
      valB = b.emailVerified ? 1 : 0;
    } else if (sortField === 'hptsCount') {
      valA = a.hptsCount ?? a.quizzesTakenCount ?? 0;
      valB = b.hptsCount ?? b.quizzesTakenCount ?? 0;
    } else if (sortField === 'createdAt') {
      const parseTime = (val: any) => {
        if (!val) return 0;
        if (typeof val === 'number') return val;
        if (typeof val === 'string' && /^\d+$/.test(val)) return parseInt(val, 10);
        const t = new Date(val).getTime();
        return isNaN(t) ? 0 : t;
      };
      valA = parseTime(a.createdAt);
      valB = parseTime(b.createdAt);
    } else if (sortField === 'lastActive') {
      const parseTime = (val: any) => {
        const t = val.lastLogin || val.lastActive;
        if (!t) return 0;
        if (typeof t === 'number') return t;
        if (typeof t === 'string' && /^\d+$/.test(t)) return parseInt(t, 10);
        const res = new Date(t).getTime();
        return isNaN(res) ? 0 : res;
      };
      valA = parseTime(a);
      valB = parseTime(b);
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });



  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'admin': return 'bg-rose-100 hover:bg-rose-200 text-rose-700 border-rose-200';
      case 'editor': return 'bg-amber-100 hover:bg-amber-200 text-amber-700 border-amber-200';
      case 'viewer': return 'bg-teal-100 hover:bg-teal-200 text-teal-700 border-teal-200';
      default: return 'bg-sky-100 text-sky-700 border-sky-200';
    }
  };

  const isSelf = (userId: string) => currentUserProfile?.id === userId;

  return (
    <div className="space-y-6 text-zinc-100">
      {!canModify && (
        <div className="bg-amber-955/15 border border-amber-900/40 p-4 rounded-2xl flex items-center gap-3 text-amber-400">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <div className="text-xs">
            <span className="font-bold">Read-Only View:</span> Your current role is <span className="font-bold underline">{currentUserProfile?.role || 'viewer'}</span>. Only administrators have permission to provision accounts, alter roles, toggle statuses, or delete users.
          </div>
        </div>
      )}

      {/* Search and Filters Header */}
      <div className="bg-[#111114] border border-[#27272a] p-5 rounded-2xl shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          
          {/* Leftside filters */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative flex-1 min-w-[240px] md:flex-initial">
              <span className="absolute inset-y-0 left-3 flex items-center text-zinc-500">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-[#27272a] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-550 bg-[#161619] text-[#fafafa]"
              />
            </div>

            {/* Role filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border border-[#27272a] rounded-xl text-sm bg-[#161619] text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Roles</option>
              {roles.map(r => (
                <option key={r.role} value={r.role}>{r.name}</option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-[#27272a] rounded-xl text-sm bg-[#161619] text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked / Banned</option>
            </select>

            {/* Email Verification Filter */}
            <select
              value={emailVerifiedFilter}
              onChange={(e) => setEmailVerifiedFilter(e.target.value)}
              className="px-3 py-2 border border-[#27272a] rounded-xl text-sm bg-[#161619] text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Email Statuses</option>
              <option value="verified">Verified Profile</option>
              <option value="unverified">Unverified Profile</option>
            </select>
          </div>


        </div>
      </div>

      {/* Database User Roster Table */}
      <div className="bg-[#111114] border border-[#27272a] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#161619] border-b border-[#27272a] text-xs font-semibold text-zinc-400 tracking-wider">
                <th className="px-6 py-4">
                  <div className="flex items-center flex-wrap py-1 gap-1.5">
                    <span className="text-zinc-500 mr-1 select-none font-bold uppercase tracking-wider">User Info</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center bg-[#202024] hover:bg-[#2e2e34] text-zinc-300 hover:text-white px-2 py-1 rounded-lg text-[10px] font-semibold border border-[#2d2d34] transition-all cursor-pointer focus:outline-none"
                      title="Sort by Name"
                    >
                      Name {renderSortIndicator('name')}
                    </button>
                    <button
                      onClick={() => handleSort('createdAt')}
                      className="inline-flex items-center bg-[#202024] hover:bg-[#2e2e34] text-zinc-300 hover:text-white px-2 py-1 rounded-lg text-[10px] font-semibold border border-[#2d2d34] transition-all cursor-pointer focus:outline-none"
                      title="Sort by Registered Date"
                    >
                      Joined {renderSortIndicator('createdAt')}
                    </button>
                  </div>
                </th>
                <th className="px-6 py-4">
                  <button
                    onClick={() => handleSort('role')}
                    className="inline-flex items-center gap-0.5 hover:text-white transition-all duration-150 font-semibold focus:outline-none cursor-pointer uppercase tracking-wider"
                  >
                    RBAC Role {renderSortIndicator('role')}
                  </button>
                </th>
                <th className="px-6 py-4">
                  <button
                    onClick={() => handleSort('status')}
                    className="inline-flex items-center gap-0.5 hover:text-white transition-all duration-150 font-semibold focus:outline-none cursor-pointer uppercase tracking-wider"
                  >
                    Account Status {renderSortIndicator('status')}
                  </button>
                </th>
                <th className="px-6 py-4">
                  <button
                    onClick={() => handleSort('emailVerified')}
                    className="inline-flex items-center gap-0.5 hover:text-white transition-all duration-150 font-semibold focus:outline-none cursor-pointer uppercase tracking-wider"
                  >
                    Email Verified {renderSortIndicator('emailVerified')}
                  </button>
                </th>
                <th className="px-6 py-4">
                  <div className="flex items-center flex-wrap py-1 gap-1.5">
                    <span className="text-zinc-500 mr-1 select-none font-bold uppercase tracking-wider">Activity</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => handleSort('hptsCount')}
                      className="inline-flex items-center bg-[#202024] hover:bg-[#2e2e34] text-zinc-300 hover:text-white px-2 py-1 rounded-lg text-[10px] font-semibold border border-[#2d2d34] transition-all cursor-pointer focus:outline-none"
                      title="Sort by HPTs Taken"
                    >
                      HPTs {renderSortIndicator('hptsCount')}
                    </button>
                    <button
                      onClick={() => handleSort('lastActive')}
                      className="inline-flex items-center bg-[#202024] hover:bg-[#2e2e34] text-zinc-300 hover:text-white px-2 py-1 rounded-lg text-[10px] font-semibold border border-[#2d2d34] transition-all cursor-pointer focus:outline-none"
                      title="Sort by Last Active/Login"
                    >
                      Last Active {renderSortIndicator('lastActive')}
                    </button>
                  </div>
                </th>
                <th className="px-6 py-4 text-center select-none uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272a] text-sm">
              {sortedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-zinc-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users className="h-8 w-8 text-zinc-650" />
                      <p>No user records match the selected filters.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedUsers.map((user, idx) => {
                  const uid = user.id || `temp_${idx}`;
                  const name = user.name || user.email?.split('@')[0] || `User ${uid.substring(0, 5)}`;
                  const email = user.email || 'No email provided';
                  const role = user.role || 'viewer';
                  const status = user.status || 'active';
                  const createdAtText = safeFormatDate(user.createdAt);
                  const hptsTakenCount = user.hptsCount ?? user.quizzesTakenCount ?? 0;
                  const avgScore = user.avgScore ?? 0;

                  return (
                    <tr key={uid} className="hover:bg-zinc-850/35 transition-colors duration-150">
                      
                      {/* User profile info */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`}
                            alt={name}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;
                            }}
                            className="h-10 w-10 rounded-xl object-cover bg-zinc-800 border border-[#27272a]"
                          />
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUserForProfile(user);
                                  setActiveProfileTab('hpt');
                                }}
                                className="font-semibold text-white hover:text-indigo-400 hover:underline transition-all animate-in fade-in duration-300 text-left focus:outline-none cursor-pointer flex items-center gap-1 group"
                                title="View Profile Dashboard & HPT History"
                              >
                                <span>{name}</span>
                                <Sparkles className="h-3 w-3 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                              </button>
                              
                              {isSelf(uid) && (
                                <span className="text-[10px] bg-[#1d1d22] text-zinc-400 border border-[#27272a] px-1.5 py-0.5 rounded-full font-medium">You</span>
                              )}
                              
                              {/* Onboarding Completed Badge */}
                              {user.onboardingComplete !== undefined && (
                                <span 
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md inline-flex items-center gap-0.5 border ${
                                    user.onboardingComplete 
                                      ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30' 
                                      : 'bg-zinc-950/40 text-zinc-400 border-zinc-900/30'
                                  }`}
                                >
                                  {user.onboardingComplete ? 'Onboarded' : 'Pending Onboard'}
                                </span>
                              )}
                            </div>
                            
                            <div className="flex flex-col text-xs text-zinc-400 gap-0.5">
                              <span className="flex items-center gap-1"><Mail className="h-3 w-3 text-zinc-500" /> {email}</span>
                              <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-zinc-500" /> Registered: {createdAtText}</span>
                              
                              {user.licenseType && (
                                <span className="inline-flex items-center gap-1 bg-[#1e1e24] text-amber-400 border border-amber-900/30 text-[10px] px-1.5 py-0.5 rounded-md font-mono mt-1 max-w-max">
                                  <Award className="h-3 w-3" />
                                  {user.licenseType}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* RBAC Role Column */}
                      <td className="px-6 py-4">
                        {editingUserId === uid && canModify ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={role}
                              onChange={(e) => {
                                updateUserRole(uid, e.target.value as UserRole);
                                setEditingUserId(null);
                              }}
                              className="text-xs border border-[#27272a] bg-[#161619] text-zinc-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            >
                              <option value="admin">Admin</option>
                              <option value="editor">Editor</option>
                              <option value="viewer">Viewer</option>
                            </select>
                            <button
                              onClick={() => setEditingUserId(null)}
                              className="p-1 hover:bg-[#1a1a1f] text-zinc-450 hover:text-white rounded"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${getRoleBadgeColor(role)}`}>
                              <Shield className="h-3 w-3" />
                              {role.toUpperCase()}
                            </span>
                            {!isSelf(uid) && canModify && (
                              <button
                                onClick={() => setEditingUserId(uid)}
                                className="p-1 hover:bg-[#1a1a1f] rounded-lg text-zinc-455 hover:text-white transition-colors"
                                title="Edit role assignment"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Account Status Column */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                          status === 'active' 
                            ? 'bg-emerald-950/30 text-emerald-400 border border-emerald-990/60' 
                            : 'bg-rose-950/40 text-rose-400 border border-rose-990/60'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          {status === 'active' ? 'Active' : 'Blocked / Banned'}
                        </span>
                      </td>

                      {/* Email Verified Column */}
                      <td className="px-6 py-4">
                        <button
                          disabled={!canModify}
                          onClick={() => updateUserEmailVerified(uid, !user.emailVerified)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150 inline-flex items-center gap-1.5 ${
                            !canModify ? 'opacity-80 cursor-default' : 'cursor-pointer'
                          } ${
                            user.emailVerified 
                              ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-400 border border-zinc-700/60'
                          }`}
                          title={!canModify ? 'Verified Status' : (user.emailVerified ? 'Click to mark as Unverified' : 'Click to mark as Verified')}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${user.emailVerified ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
                          {user.emailVerified ? 'Verified' : 'Unverified'}
                        </button>
                      </td>

                      {/* Performance / Activity history */}
                      <td className="px-6 py-4 text-zinc-300">
                        <div className="text-xs space-y-1">
                          <div className="flex max-w-[130px] gap-2">
                            <span className="text-zinc-500">HPTs taken:</span>
                            <span className="font-semibold text-zinc-200">{hptsTakenCount}</span>
                          </div>                        
                          {user.examDate && (
                            <div className="flex max-w-[170px] gap-2">
                              <span className="text-zinc-500 inline-flex items-center gap-0.5">Exam Date:</span>
                              <span className="font-bold text-sky-400">{user.examDate}</span>
                            </div>
                          )}
                          
                          <div className="text-zinc-500 mt-1">
                            Last Login: {safeFormatDate(user.lastLogin || user.lastActive)}
                          </div>
                        </div>
                      </td>

                      {/* Action buttons list */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          {!canModify ? (
                            <span className="text-xs text-zinc-500 flex items-center gap-1 justify-center whitespace-nowrap bg-zinc-900/40 py-1 px-2 border border-zinc-800/40 rounded-lg">
                              <Shield className="h-3.5 w-3.5 text-zinc-500" />
                              <span>Read-Only</span>
                            </span>
                          ) : isSelf(uid) ? (
                            <span className="text-xs text-zinc-500 italic">Protected</span>
                          ) : (
                            <>
                              {/* Ban Status Toggle */}
                              <button
                                onClick={() => updateUserStatus(uid, status === 'active' ? 'blocked' : 'active')}
                                className={`p-2 rounded-xl border transition-all duration-150 cursor-pointer ${
                                  status === 'active'
                                    ? 'bg-amber-950/40 border-amber-900/60 text-amber-400 hover:bg-amber-900/30'
                                    : 'bg-emerald-950/40 border-emerald-900/60 text-emerald-400 hover:bg-emerald-900/30'
                                }`}
                                title={status === 'active' ? 'Suspend user account' : 'Restore user access'}
                              >
                                {status === 'active' ? <Ban className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                              </button>

                              {/* Email Verification Toggle */}
                              <button
                                onClick={() => updateUserEmailVerified(uid, !user.emailVerified)}
                                className={`p-2 rounded-xl border transition-all duration-150 cursor-pointer ${
                                  user.emailVerified
                                    ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-400 hover:bg-emerald-900/30'
                                    : 'bg-indigo-950/40 border-indigo-900/60 text-indigo-400 hover:bg-indigo-900/30'
                                }`}
                                title={user.emailVerified ? 'Mark user email as unverified' : 'Mark user email as verified'}
                              >
                                {user.emailVerified ? <MailMinus className="h-4 w-4" /> : <MailCheck className="h-4 w-4" />}
                              </button>

                              {/* Detonation button */}
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you absolutely sure you want to delete ${name}? This removes their historical telemetry.`)) {
                                    deleteUser(uid);
                                  }
                                }}
                                className="p-2 rounded-xl bg-rose-950/40 hover:bg-[#2a161a] border border-rose-900/60 text-rose-400 hover:text-rose-355 transition-all duration-150 cursor-pointer"
                                title="Delete user account"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>



      {/* Profile Dashboard Modal Overlay */}
      {selectedUserForProfile && (() => {
        const u = selectedUserForProfile;
        const name = u.name || u.email?.split('@')[0] || `User ${u.id?.substring(0, 5)}`;
        const email = u.email || 'No email provided';
        const rawHistory = u.hpthistory || u.hptHistory || {};
        
        // Convert hpthistory object to array
        const hptAttempts = Object.entries(rawHistory).map(([key, value]: [string, any]) => {
          return {
            id: key,
            clipId: value?.clipId || 'N/A',
            Daily: value?.Daily !== undefined ? !!value.Daily : false,
            date: value?.date || null,
            dateKey: value?.dateKey || 'N/A',
            score: value?.score !== undefined ? Number(value.score) : 0,
            tapTime: value?.tapTime !== undefined ? Number(value.tapTime) : 0
          };
        }).sort((a, b) => {
          const timeA = a.date || 0;
          const timeB = b.date || 0;
          return timeB - timeA; // newest first
        });

        const rawExamHistory = u.examhistory || u.examHistory || {};
        const examAttempts = (
          Array.isArray(rawExamHistory)
            ? rawExamHistory
            : typeof rawExamHistory === 'object' && rawExamHistory !== null
              ? Object.entries(rawExamHistory).map(([key, value]: [string, any]) => ({
                  id: key,
                  ...(typeof value === 'object' ? value : {})
                }))
              : []
        ).map((value: any, index: number) => {
          return {
            id: value.id || `exam-${index}`,
            date: value?.date || null,
            examType: value?.examType || 'N/A',
            passed: value?.passed !== undefined ? !!value.passed : false,
            percentage: value?.percentage !== undefined ? Number(value.percentage) : 0,
            score: value?.score !== undefined ? Number(value.score) : 0,
            total: value?.total !== undefined ? Number(value.total) : 5
          };
        }).sort((a, b) => {
          const timeA = a.date || 0;
          const timeB = b.date || 0;
          return timeB - timeA; // newest first
        });

        const trophyCount = u.trophyCount !== undefined ? u.trophyCount : 0;
        const maxStreak = u.maxStreak !== undefined ? u.maxStreak : 0;
        const masteredQuestionsMap = u.masteredQuestions || {};
        const masteredQuestionsCount = typeof masteredQuestionsMap === 'object' && masteredQuestionsMap !== null
          ? Object.entries(masteredQuestionsMap).filter(([_, val]) => val === true).length
          : 0;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 overflow-y-auto">
            <div className="bg-[#111114] border border-[#27272a] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-zinc-200">
              
              {/* Modal Header */}
              <div className="bg-[#161619] border-b border-[#27272a] px-6 py-5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={u.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`}
                    alt={name}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;
                    }}
                    className="h-14 w-14 rounded-2xl object-cover bg-zinc-805 border-2 border-indigo-500/20 shadow-md"
                  />
                  <div>
                    <h3 className="font-bold text-lg text-white flex items-center gap-2">
                      {name}
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getRoleBadgeColor(u.role || 'viewer')}`}>
                        {u.role || 'viewer'}
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1">
                      <Mail className="h-3 w-3 text-zinc-500" />
                      {email}
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-1 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Joined: {safeFormatDate(u.createdAt)} | Last Active: {safeFormatDateTime(u.lastActive)}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedUserForProfile(null)}
                  className="text-zinc-400 hover:text-white p-1.5 rounded-xl hover:bg-zinc-800 transition-colors border border-transparent hover:border-zinc-700/50 cursor-pointer focus:outline-none placeholder:"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                
                {/* Metrics Dashboard Grid */}
                <div>
                  <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3 select-none">Personal Achievements</h4>
                  <div className="grid grid-cols-3 gap-3">
                    
                    {/* Trophies Widget */}
                    <div className="bg-[#161619] border border-[#27272a] rounded-2xl p-4 flex flex-col items-center text-center justify-between relative group hover:border-[#38383f] transition-all duration-150">
                      <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 mb-2 border border-amber-500/15">
                        <Trophy className="h-5 w-5 animate-pulse" />
                      </div>
                      <span className="text-2xl font-black text-white font-mono tracking-tight">{trophyCount}</span>
                      <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mt-1">Trophy Count</span>
                    </div>

                    {/* Streak Widget */}
                    <div className="bg-[#161619] border border-[#27272a] rounded-2xl p-4 flex flex-col items-center text-center justify-between relative group hover:border-[#38383f] transition-all duration-150">
                      <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-500 mb-2 border border-orange-500/15">
                        <Flame className="h-5 w-5" />
                      </div>
                      <span className="text-2xl font-black text-white font-mono tracking-tight">{maxStreak}d</span>
                      <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mt-1">Max Streak</span>
                    </div>

                    {/* Mastered Questions Widget */}
                    <div className="bg-[#161619] border border-[#27272a] rounded-2xl p-4 flex flex-col items-center text-center justify-between relative group hover:border-[#38383f] transition-all duration-150">
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 mb-2 border border-emerald-500/15">
                        <Award className="h-5 w-5" />
                      </div>
                      <span className="text-2xl font-black text-white font-mono tracking-tight">{masteredQuestionsCount}</span>
                      <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mt-1">Mastered Qs</span>
                    </div>

                  </div>
                </div>

                {/* Tab switcher */}
                <div className="space-y-4">
                  <div className="flex border-b border-[#27272a] gap-2 select-none">
                    <button
                      type="button"
                      onClick={() => setActiveProfileTab('hpt')}
                      className={`pb-2.5 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 focus:outline-none cursor-pointer ${
                        activeProfileTab === 'hpt'
                          ? 'border-indigo-500 text-white font-black'
                          : 'border-transparent text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <History className="h-4 w-4" />
                      HPT History ({hptAttempts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveProfileTab('exam')}
                      className={`pb-2.5 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 focus:outline-none cursor-pointer ${
                        activeProfileTab === 'exam'
                          ? 'border-indigo-500 text-white font-black'
                          : 'border-transparent text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <BookOpen className="h-4 w-4" />
                      Exam History ({examAttempts.length})
                    </button>
                  </div>

                  {activeProfileTab === 'hpt' ? (
                    <div>
                      {hptAttempts.length === 0 ? (
                        <div className="text-center py-10 bg-[#161619]/40 rounded-2xl border border-dashed border-[#27272a] p-6 text-zinc-500 animate-in fade-in duration-200">
                          <History className="h-8 w-8 text-zinc-500 mx-auto mb-2 opacity-50" />
                          <p className="text-xs font-semibold">No hazard perception telemetry registered for this profile.</p>
                          <p className="text-[10px] text-zinc-650 mt-1">When user attempts Hazard Perception clips, progress writes here automatically.</p>
                        </div>
                      ) : (
                        <div className="border border-[#27272a] rounded-2xl overflow-hidden bg-[#161619]/60 max-h-[300px] overflow-y-auto custom-scrollbar animate-in fade-in duration-200">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#161619]/80 text-zinc-400 font-semibold border-b border-[#27272a] select-none">
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Clip Taken</th>
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Mode Type</th>
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Registered Date</th>
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Score</th>
                                <th className="px-4 py-3 text-right font-medium uppercase tracking-wider">Tap Delay</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#27272a]/70 text-zinc-300">
                              {hptAttempts.map((attempt) => {
                                const dateLabel = attempt.date ? safeFormatDate(attempt.date) : attempt.dateKey;
                                const tapDelayedText = attempt.tapTime > 100 ? `${(attempt.tapTime / 1000).toFixed(2)}s` : `${attempt.tapTime}s`;
                                
                                return (
                                  <tr key={attempt.id} className="hover:bg-zinc-850/40 transition-colors">
                                    <td className="px-4 py-3 font-semibold text-zinc-100 flex items-center gap-1.5 font-mono">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                      {attempt.clipId.toUpperCase()}
                                    </td>
                                    <td className="px-4 py-3">
                                      {attempt.Daily ? (
                                        <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md font-medium text-[10px]">
                                          Daily Challenge
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-md font-medium text-[10px]">
                                          Practice Test
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-zinc-400 font-mono">
                                      {dateLabel}
                                    </td>
                                    <td className="px-4 py-3 font-semibold">
                                      <div className="flex items-center gap-2">
                                        <div className="h-1.5 w-12 bg-zinc-805 rounded-full overflow-hidden border border-[#27272a]">
                                          <div 
                                            className={`h-full rounded-full ${
                                              attempt.score === 5 
                                                ? 'bg-emerald-500' 
                                                : attempt.score >= 3 
                                                  ? 'bg-indigo-505' 
                                                    : attempt.score > 0 
                                                      ? 'bg-amber-500' 
                                                      : 'bg-rose-500'
                                            }`}
                                            style={{ width: `${(attempt.score / 5) * 100}%` }}
                                          />
                                        </div>
                                        <span className="font-bold text-zinc-200 font-mono">{attempt.score}/5</span>
                                      </div>
                                    </td>
                                    <td className="px-4 py-3 text-right text-zinc-400 font-mono">
                                      {tapDelayedText}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      {examAttempts.length === 0 ? (
                        <div className="text-center py-10 bg-[#161619]/40 rounded-2xl border border-dashed border-[#27272a] p-6 text-zinc-500 animate-in fade-in duration-200">
                          <BookOpen className="h-8 w-8 text-zinc-500 mx-auto mb-2 opacity-50" />
                          <p className="text-xs font-semibold">No exam history registered for this profile.</p>
                          <p className="text-[10px] text-zinc-650 mt-1">When user completes an Exam section, progress logs write here automatically.</p>
                        </div>
                      ) : (
                        <div className="border border-[#27272a] rounded-2xl overflow-hidden bg-[#161619]/60 max-h-[300px] overflow-y-auto custom-scrollbar animate-in fade-in duration-200">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#161619]/80 text-zinc-400 font-semibold border-b border-[#27272a] select-none">
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Exam Topic</th>
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Outcome</th>
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Attempt Date</th>
                                <th className="px-4 py-3 font-medium uppercase tracking-wider">Score</th>
                                <th className="px-4 py-3 text-right font-medium uppercase tracking-wider">Passing Grade</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#27272a]/70 text-zinc-300">
                              {examAttempts.map((attempt) => {
                                const examDateLabel = attempt.date ? safeFormatDate(attempt.date) : 'N/A';
                                return (
                                  <tr key={attempt.id} className="hover:bg-zinc-850/40 transition-colors">
                                    <td className="px-4 py-3 font-semibold text-zinc-100 flex items-center gap-1.5 font-sans">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                      {attempt.examType}
                                    </td>
                                    <td className="px-4 py-3">
                                      {attempt.passed ? (
                                        <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-md font-bold text-[10px] uppercase">
                                          <CheckCircle className="h-3 w-3 text-emerald-450" />
                                          Passed
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-0.5 rounded-md font-bold text-[10px] uppercase">
                                          <XCircle className="h-3 w-3 text-rose-450" />
                                          Failed
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-zinc-400 font-mono">
                                      {examDateLabel}
                                    </td>
                                    <td className="px-4 py-3 font-bold text-zinc-200 font-mono">
                                      {attempt.score} / {attempt.total}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      <span className={`font-black font-mono select-none ${attempt.passed ? 'text-emerald-400' : 'text-zinc-400'}`}>
                                        {attempt.percentage}%
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="bg-[#161619] border-t border-[#27272a] px-6 py-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedUserForProfile(null)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-[#27272a] text-zinc-300 hover:text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer select-none focus:outline-none"
                >
                  Close Dashboard
                </button>
              </div>

            </div>
          </div>
        );
      })()}
    </div>
  );
};
