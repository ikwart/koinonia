import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Clock,
  Building2,
  Search,
  LogOut,
  Users,
  CheckCircle2,
  Settings,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import { ChurchAccountStatus } from '../types/church';

export const SuperAdminConsole: React.FC = () => {
  const {
    authUser,
    churches,
    allMembers,
    allAttendanceRecords,
    allGroups,
    platformSettings,
    updatePlatformSettings,
    updateChurchStatus,
    selectChurch,
    signOut,
    navigate,
  } = useChurch();

  const [activeTab, setActiveTab] = useState<'churches' | 'settings'>('churches');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ChurchAccountStatus>('all');
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const [formSettings, setFormSettings] = useState(platformSettings);

  const filteredChurches = useMemo(() => {
    return churches.filter(c => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.adminEmail.toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q)
      );
    });
  }, [churches, statusFilter, searchQuery]);

  const activeChurchesCount = churches.filter(c => c.status === 'active').length;
  const pendingCount = churches.filter(c => c.status === 'pending_verification').length;

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings(formSettings);
    setSettingsSavedMsg('Platform-wide configuration updated.');
    setTimeout(() => setSettingsSavedMsg(null), 3500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={() => navigate('/')} className="flex items-center gap-2.5 text-left">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white">
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
                Koinonia Time
              </span>
            </button>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="text-xs font-semibold text-blue-700 hidden sm:inline">
              Platform Super Administration
            </span>
          </div>

          <nav className="flex items-center gap-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('churches')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'churches'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Registered Churches
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Platform Settings
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0 text-xs">
            <div className="hidden md:block text-right">
              <div className="font-semibold text-slate-900">{authUser?.fullName}</div>
              <div className="text-[11px] text-blue-600 font-medium">Platform Super Admin</div>
            </div>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-slate-700 hover:text-rose-600 border border-slate-200 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Platform Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-medium text-slate-500">Registered Churches</div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
              {churches.length}
            </div>
            <div className="text-xs text-blue-700 mt-1 tabular-nums">
              {activeChurchesCount} active · {pendingCount} pending verification
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-medium text-slate-500">Total Platform Members</div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
              {allMembers.length}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              Across {allGroups.length} service groups
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-medium text-slate-500">Total Logged Check-Ins</div>
            <div className="text-2xl font-bold font-mono text-blue-700 mt-1 tabular-nums">
              {allAttendanceRecords.length}
            </div>
            <div className="text-xs text-slate-500 mt-1">All recorded services</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-medium text-slate-500">Self-Registration Policy</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {platformSettings.allowSelfRegistration ? 'Open' : 'Paused'}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {platformSettings.requireEmailVerification
                ? 'Email verification required'
                : 'Immediate activation'}
            </div>
          </div>
        </div>

        {activeTab === 'churches' ? (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Registered Church Workspaces
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review church onboarding status, inspect metrics, or activate/suspend accounts.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search church name, slug, or admin..."
                    className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-64"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-3">Church &amp; Workspace URL</th>
                    <th className="py-3 px-3">Administrator</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3 text-center">Members / Groups</th>
                    <th className="py-3 px-3">Account Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredChurches.map((church) => {
                    const mCount = allMembers.filter(m => m.churchId === church.id).length;
                    const gCount = allGroups.filter(g => g.churchId === church.id).length;

                    return (
                      <tr key={church.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900">{church.name}</div>
                          <div className="font-mono text-blue-600 text-[11px]">/app/{church.slug}</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium text-slate-800">{church.adminName}</div>
                          <div className="text-slate-500">{church.adminEmail}</div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">
                          {church.location || '—'}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono tabular-nums">
                          {mCount} / {gCount}
                        </td>
                        <td className="py-3.5 px-3">
                          <select
                            value={church.status}
                            onChange={(e) =>
                              updateChurchStatus(church.id, e.target.value as ChurchAccountStatus)
                            }
                            className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${
                              church.status === 'active'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : church.status === 'pending_verification'
                                ? 'bg-blue-50 border-blue-200 text-blue-800'
                                : 'bg-rose-50 border-rose-200 text-rose-800'
                            }`}
                          >
                            <option value="active">Active</option>
                            <option value="pending_verification">Pending Verification</option>
                            <option value="suspended">Suspended</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <button
                            onClick={() => selectChurch(church.id, true)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs max-w-2xl space-y-5">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Platform-Level Settings</h2>
                <p className="text-xs text-slate-500">
                  Control registration defaults, verification policy, and platform notices.
                </p>
              </div>
            </div>

            {settingsSavedMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{settingsSavedMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Platform Brand Name</label>
                  <input
                    type="text"
                    value={formSettings.platformName}
                    onChange={(e) => setFormSettings({ ...formSettings, platformName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={formSettings.supportEmail}
                    onChange={(e) => setFormSettings({ ...formSettings, supportEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-100 text-blue-900">
                Service times and worship schedules are managed exclusively by each registered church inside their own workspace.
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={formSettings.allowSelfRegistration}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, allowSelfRegistration: e.target.checked })
                    }
                    className="rounded text-blue-600 focus:ring-blue-600"
                  />
                  <span>Allow new churches to self-register on the public homepage</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={formSettings.requireEmailVerification}
                    onChange={(e) =>
                      setFormSettings({ ...formSettings, requireEmailVerification: e.target.checked })
                    }
                    className="rounded text-blue-600 focus:ring-blue-600"
                  />
                  <span>Require email verification step during church onboarding</span>
                </label>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Platform Notice Banner (optional)
                </label>
                <input
                  type="text"
                  placeholder="Leave empty when no maintenance notice is active"
                  value={formSettings.maintenanceNotice}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, maintenanceNotice: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  Save Platform Settings
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
