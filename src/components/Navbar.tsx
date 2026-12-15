import React from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Clock,
  Users,
  BarChart3,
  CheckCircle2,
  Tv,
  Sun,
  Moon,
  Download,
  Calendar,
  Sparkles,
  Shield,
  FolderTree,
  UserCheck,
} from 'lucide-react';

export type NavigationTab =
  | 'checkin'
  | 'groups'
  | 'group-mgmt'
  | 'analytics'
  | 'insights'
  | 'members'
  | 'member-portal'
  | 'kiosk';

interface NavbarProps {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  onOpenReportModal: () => void;
  onOpenRoleSwitcher: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenReportModal,
  onOpenRoleSwitcher,
}) => {
  const {
    currentSession,
    sessions,
    setCurrentSessionId,
    todayRecords,
    theme,
    toggleTheme,
    exportAttendanceCSV,
    currentUser,
    isAdministrator,
    isGroupLeader,
    isRegularMember,
  } = useChurch();

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Primary Top Bar Contract: Zone 1 (Wordmark) - Zone 2 (Nav links) - Zone 3 (Action) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single Text Element Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-amber-700 dark:bg-amber-600 flex items-center justify-center text-white shadow-xs">
            <Clock className="w-4 h-4 text-amber-50" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Koinonia Time
          </span>
        </div>

        {/* Zone 2: Navigation Links (concise, role-aware, single-line) */}
        <nav className="hidden lg:flex items-center gap-1">
          {/* Member Role view */}
          {isRegularMember ? (
            <>
              <button
                onClick={() => setActiveTab('member-portal')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'member-portal'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>My Attendance</span>
              </button>
              <button
                onClick={() => setActiveTab('kiosk')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'kiosk'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Tv className="w-3.5 h-3.5 text-amber-600" />
                <span>Foyer Kiosk</span>
              </button>
            </>
          ) : (
            /* Admin & Group Leader Views */
            <>
              <button
                onClick={() => setActiveTab('checkin')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'checkin'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isGroupLeader ? 'Group Check-In' : 'Live Check-In'}</span>
              </button>

              <button
                onClick={() => setActiveTab('groups')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'groups'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Service Groups</span>
              </button>

              {isAdministrator && (
                <button
                  onClick={() => setActiveTab('group-mgmt')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'group-mgmt'
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <FolderTree className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Group Management</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'analytics'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-sky-600" />
                <span>Reporting &amp; Analytics</span>
              </button>

              {isAdministrator && (
                <button
                  onClick={() => setActiveTab('insights')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'insights'
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>AI Insights</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('members')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'members'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>Roster</span>
              </button>

              <button
                onClick={() => setActiveTab('kiosk')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'kiosk'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Tv className="w-3.5 h-3.5 text-amber-600" />
                <span>Foyer Kiosk</span>
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Primary Action + Role Switcher Trigger + Theme */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Active Role Switcher Button */}
          <button
            onClick={onOpenRoleSwitcher}
            title="Switch User Role & Test Permissions"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-left"
          >
            <div className="w-6 h-6 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
              {currentUser.name
                .split(' ')
                .map(n => n[0])
                .join('')
                .substring(0, 2)}
            </div>
            <div className="hidden sm:block">
              <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate max-w-[110px]">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-amber-800 dark:text-amber-400 font-semibold uppercase leading-none">
                {currentUser.role}
              </div>
            </div>
          </button>

          <button
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {isAdministrator && (
            <button
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sunday Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-bar for Service Context and Mobile Nav */}
      <div className="bg-slate-50/80 dark:bg-slate-950/40 border-t border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Service Session Selector */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Service:</span>
            <select
              value={currentSession.id}
              onChange={(e) => setCurrentSessionId(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.startTime} AM - {s.date})
                </option>
              ))}
            </select>
          </div>

          {/* Quick Context Stats */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 tabular-nums">
            <span>Doors: {currentSession.doorsOpenTime} AM</span>
            <span aria-hidden="true">·</span>
            <span>Service: {currentSession.startTime} AM</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {todayRecords.length} Present Today
            </span>
          </div>

          {/* Mobile Tab Selector */}
          <div className="flex lg:hidden items-center gap-1 w-full pt-1 border-t border-slate-200 dark:border-slate-800 overflow-x-auto text-[11px]">
            {isRegularMember ? (
              <>
                <button
                  onClick={() => setActiveTab('member-portal')}
                  className={`flex-1 py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                    activeTab === 'member-portal' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                  }`}
                >
                  My Portal
                </button>
                <button
                  onClick={() => setActiveTab('kiosk')}
                  className={`flex-1 py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                    activeTab === 'kiosk' ? 'bg-amber-100 text-amber-900' : 'text-slate-600'
                  }`}
                >
                  Kiosk
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setActiveTab('checkin')}
                  className={`py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                    activeTab === 'checkin' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                  }`}
                >
                  Check-In
                </button>
                <button
                  onClick={() => setActiveTab('groups')}
                  className={`py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                    activeTab === 'groups' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                  }`}
                >
                  Groups
                </button>
                {isAdministrator && (
                  <button
                    onClick={() => setActiveTab('group-mgmt')}
                    className={`py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                      activeTab === 'group-mgmt' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                    }`}
                  >
                    Manage
                  </button>
                )}
                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                    activeTab === 'analytics' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                  }`}
                >
                  Analytics
                </button>
                {isAdministrator && (
                  <button
                    onClick={() => setActiveTab('insights')}
                    className={`py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                      activeTab === 'insights' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                    }`}
                  >
                    AI Brief
                  </button>
                )}
                <button
                  onClick={() => setActiveTab('members')}
                  className={`py-1 text-center font-medium rounded whitespace-nowrap px-2 ${
                    activeTab === 'members' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600'
                  }`}
                >
                  Roster
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
