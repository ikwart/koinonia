import React from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import {
  Clock,
  Building2,
  MapPin,
  ArrowRight,
  Users,
  LogOut,
  Plus,
} from 'lucide-react';

export const ChurchSelectorPage: React.FC = () => {
  const {
    authUser,
    userChurches,
    allMembers,
    allGroups,
    selectChurch,
    signOut,
    navigate,
  } = useChurch();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/50 via-white to-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <button onClick={() => navigate('/')} className="flex items-center gap-2.5 text-left">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">Koinonia Time</span>
          </button>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-600 hidden sm:inline">
              Signed in as <strong className="text-slate-900">{authUser?.fullName}</strong>
            </span>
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

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Multi-Church Access
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Select a church workspace
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Your account is connected to {userChurches.length} independent church workspaces. Choose one to open its attendance dashboard.
            </p>
          </div>

          <button
            onClick={() => navigate('/register')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Another Church</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {userChurches.map((church) => {
            const memberCount = allMembers.filter(m => m.churchId === church.id).length;
            const groupCount = allGroups.filter(g => g.churchId === church.id).length;
            const isSuspended = church.status === 'suspended';

            return (
              <div
                key={church.id}
                className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        church.status === 'active'
                          ? 'text-emerald-700'
                          : church.status === 'pending_verification'
                          ? 'text-blue-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {church.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{church.name}</h2>
                    <div className="text-xs font-mono text-blue-600 mt-0.5">/app/{church.slug}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    {church.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {church.location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {memberCount} Members · {groupCount} Groups
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    Primary: {formatTime12h(church.defaultServiceStartTime)}
                    {(church.serviceTimings?.length || 0) > 1 && (
                      <span className="font-sans text-blue-600 ml-2">
                        · {church.serviceTimings.length} timings
                      </span>
                    )}
                  </div>
                  <button
                    disabled={isSuspended}
                    onClick={() => selectChurch(church.id, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg transition-colors"
                  >
                    <span>{isSuspended ? 'Workspace Suspended' : 'Enter Workspace'}</span>
                    {!isSuspended && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
