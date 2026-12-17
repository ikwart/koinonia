import React from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import {
  Clock,
  Users,
  BarChart3,
  CheckCircle2,
  Tv,
  Sun,
  Moon,
  Calendar,
  Sparkles,
  Settings,
  LogOut,
  Building2,
  ArrowLeftRight,
  UserSquare2,
  Plus,
} from 'lucide-react';

export type WorkspaceSection =
  | 'overview'
  | 'attendance'
  | 'members'
  | 'groups'
  | 'reports'
  | 'settings'
  | 'kiosk';

interface NavbarProps {
  activeSection: WorkspaceSection;
  churchSlug: string;
  onOpenReportModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  churchSlug,
  onOpenReportModal,
}) => {
  const {
    activeChurch,
    authUser,
    isSuperAdmin,
    isChurchAdmin,
    currentSession,
    sessions,
    setCurrentSessionId,
    todayRecords,
    theme,
    toggleTheme,
    signOut,
    navigate,
  } = useChurch();

  const goSection = (section: WorkspaceSection) => {
    if (section === 'overview') {
      navigate(`/app/${churchSlug}`);
    } else {
      navigate(`/app/${churchSlug}/${section}`);
    }
  };

  const navItems: { id: WorkspaceSection; label: string; icon: React.FC<{ className?: string }>; visible: boolean }[] = [
    { id: 'attendance', label: 'Attendance', icon: CheckCircle2, visible: true },
    { id: 'members', label: 'Members', icon: UserSquare2, visible: true },
    { id: 'groups', label: 'Groups', icon: Users, visible: true },
    { id: 'reports', label: 'Reports', icon: BarChart3, visible: true },
    { id: 'settings', label: 'Settings', icon: Settings, visible: isChurchAdmin || isSuperAdmin },
    { id: 'kiosk', label: 'Foyer Kiosk', icon: Tv, visible: true },
  ];

  const roleLabel =
    authUser?.role === 'super_admin'
      ? 'Super Admin'
      : authUser?.role === 'church_admin'
      ? 'Church Admin'
      : authUser?.role === 'attendance_officer'
      ? 'Attendance Officer'
      : 'Pending Setup';

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Primary Top Bar: Zone 1 (Brand + Active Church) · Zone 2 (Routes) · Zone 3 (Actions & Sign Out) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark & Active Church Context */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => goSection(isChurchAdmin ? 'overview' : 'attendance')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-xs">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Koinonia Time
            </span>
          </button>

          {activeChurch && (
            <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[170px]">
                {activeChurch.name}
              </span>
              {isSuperAdmin && (
                <button
                  onClick={() => navigate('/platform')}
                  title="Return to Platform Console"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Platform</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Zone 2: Church-Scoped Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {navItems
            .filter(item => item.visible)
            .map(item => {
              const Icon = item.icon;
              const isActive =
                activeSection === item.id || (activeSection === 'overview' && item.id === 'attendance');

              return (
                <button
                  key={item.id}
                  onClick={() => goSection(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        {/* Zone 3: Primary Actions, User Info & Sign Out */}
        <div className="flex items-center gap-2 shrink-0">
          {isSuperAdmin && (
            <button
              onClick={() => navigate('/platform')}
              className="xl:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 rounded-lg whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Platform</span>
            </button>
          )}

          {(isChurchAdmin || isSuperAdmin) && (
            <button
              onClick={onOpenReportModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sunday Brief</span>
            </button>
          )}

          <button
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {authUser && (
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
              <div className="text-right">
                <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate max-w-[120px]">
                  {authUser.fullName}
                </div>
                <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 leading-none">
                  {roleLabel}
                </div>
              </div>
            </div>
          )}

          <button
            onClick={signOut}
            title="Sign Out"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Sub-bar for Service Session Context & Mobile Navigation */}
      <div className="bg-slate-50/90 dark:bg-slate-950/40 border-t border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Service Session Selector */}
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Session:</span>
            <select
              value={currentSession.id}
              onChange={(e) => setCurrentSessionId(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              {sessions.length === 0 ? (
                <option value={currentSession.id}>
                  {currentSession.name} ({formatTime12h(currentSession.startTime)} · {currentSession.date})
                </option>
              ) : (
                sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatTime12h(s.startTime)} · {s.date})
                  </option>
                ))
              )}
            </select>
            {isChurchAdmin && (
              <button
                onClick={() => navigate(`/app/${churchSlug}/settings`)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 rounded border border-blue-200/80 dark:border-blue-800 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Add Timing</span>
              </button>
            )}
          </div>

          {/* Quick Context Stats */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="hidden sm:inline font-mono text-blue-700 dark:text-blue-400 font-medium">
              /app/{churchSlug}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span>Doors: {formatTime12h(currentSession.doorsOpenTime)}</span>
            <span aria-hidden="true">·</span>
            <span>Service: {formatTime12h(currentSession.startTime)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              {todayRecords.length} Present
            </span>
          </div>

          {/* Mobile Tab Selector */}
          <div className="flex lg:hidden items-center gap-1 w-full pt-1.5 border-t border-slate-200 dark:border-slate-800 overflow-x-auto text-[11px]">
            {navItems
              .filter(item => item.visible)
              .map(item => {
                const isActive =
                  activeSection === item.id || (activeSection === 'overview' && item.id === 'attendance');
                return (
                  <button
                    key={item.id}
                    onClick={() => goSection(item.id)}
                    className={`py-1 px-2.5 text-center font-semibold rounded whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
          </div>
        </div>
      </div>
    </header>
  );
};
