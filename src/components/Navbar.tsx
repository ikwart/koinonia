import React from 'react';
import { motion } from 'motion/react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import { APPLE_SNAP_SPRING } from './MotionPrimitives';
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
  Cake,
} from 'lucide-react';

export type WorkspaceSection =
  | 'overview'
  | 'attendance'
  | 'members'
  | 'groups'
  | 'celebrations'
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

  const navItems: {
    id: WorkspaceSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    visible: boolean;
  }[] = [
    { id: 'attendance', label: 'Attendance', icon: CheckCircle2, visible: true },
    { id: 'members', label: 'Members', icon: UserSquare2, visible: true },
    { id: 'groups', label: 'Groups', icon: Users, visible: true },
    { id: 'celebrations', label: 'Celebrations', icon: Cake, visible: true },
    { id: 'reports', label: 'Reports', icon: BarChart3, visible: true },
    { id: 'settings', label: 'Settings', icon: Settings, visible: isChurchAdmin || isSuperAdmin },
    { id: 'kiosk', label: 'Kiosk', icon: Tv, visible: true },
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
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#11131a]/80 backdrop-blur-xl saturate-150 border-b border-black/[0.06] dark:border-white/[0.08] transition-colors">
      {/* Primary Top Bar: Zone 1 (Church-First Brand) · Zone 2 (Sliding Routes) · Zone 3 (Actions) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Zone 1: Church Name Bold & Prominent, Koinonia Time Smaller Underneath */}
        <div className="flex items-center gap-3 min-w-0 shrink">
          <button
            onClick={() => goSection(isChurchAdmin ? 'overview' : 'attendance')}
            className="flex items-center gap-2.5 text-left min-w-0 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-sm sm:text-[15px] font-bold tracking-tight text-slate-900 dark:text-white truncate max-w-[180px] sm:max-w-[230px]">
                {activeChurch?.name || 'Koinonia Time'}
              </div>
              {activeChurch?.name && (
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tracking-normal whitespace-nowrap mt-0.5">
                  Koinonia Time
                </div>
              )}
            </div>
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => navigate('/platform')}
              title="Return to Platform Console"
              className="hidden xl:inline-flex items-center gap-1 pl-2.5 border-l border-black/[0.08] dark:border-white/[0.1] text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Platform</span>
            </button>
          )}
        </div>

        {/* Zone 2: Smooth Apple Segmented Navigation Links */}
        <nav className="hidden lg:flex items-center gap-0.5 p-1 rounded-2xl bg-slate-100/80 dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.05] shrink-0">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive =
                activeSection === item.id ||
                (activeSection === 'overview' && item.id === 'attendance');

              return (
                <button
                  key={item.id}
                  onClick={() => goSection(item.id)}
                  className={`relative flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="workspace-nav-pill"
                      transition={APPLE_SNAP_SPRING}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.08)] dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-3.5 h-3.5 transition-colors ${
                      isActive
                        ? item.id === 'celebrations'
                          ? 'text-rose-500'
                          : 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
        </nav>

        {/* Zone 3: Primary Actions, User Info & Sign Out */}
        <div className="flex items-center gap-2 shrink-0">
          {isSuperAdmin && (
            <button
              onClick={() => navigate('/platform')}
              className="xl:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 rounded-xl whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Platform</span>
            </button>
          )}

          {(isChurchAdmin || isSuperAdmin) && (
            <button
              onClick={onOpenReportModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sunday Brief</span>
            </button>
          )}

          <button
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-xl transition-colors border border-black/[0.08] dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08]"
          >
            <motion.span
              key={theme}
              initial={{ rotate: -20, opacity: 0, scale: 0.8 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              transition={APPLE_SNAP_SPRING}
              className="flex"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </motion.span>
          </button>

          {authUser && (
            <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-black/[0.08] dark:border-white/[0.1]">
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border border-black/[0.08] dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.04] rounded-xl transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Sub-bar for Service Session Context & Mobile Navigation */}
      <div className="bg-white/50 dark:bg-black/20 border-t border-black/[0.05] dark:border-white/[0.06] px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5 text-xs">
          {/* Service Session Selector */}
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Session:</span>
            <select
              value={currentSession.id}
              onChange={(e) => setCurrentSessionId(e.target.value)}
              className="bg-white/90 dark:bg-slate-800/90 border border-black/[0.08] dark:border-white/[0.1] rounded-lg px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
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
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50/90 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg border border-blue-200/70 dark:border-blue-800/70 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Add Timing</span>
              </button>
            )}
          </div>

          {/* Quick Context Stats */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="hidden md:inline font-mono text-blue-700 dark:text-blue-400 font-medium">
              /app/{churchSlug}
            </span>
            <span className="hidden md:inline" aria-hidden="true">·</span>
            <span>Doors: {formatTime12h(currentSession.doorsOpenTime)}</span>
            <span aria-hidden="true">·</span>
            <span>Service: {formatTime12h(currentSession.startTime)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              {todayRecords.length} Present
            </span>
          </div>

          {/* Mobile Tab Selector with sliding pill */}
          <div className="flex lg:hidden items-center gap-1 w-full pt-1.5 border-t border-black/[0.05] dark:border-white/[0.06] overflow-x-auto scrollbar-none text-[11px]">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const isActive =
                  activeSection === item.id ||
                  (activeSection === 'overview' && item.id === 'attendance');
                return (
                  <button
                    key={item.id}
                    onClick={() => goSection(item.id)}
                    className={`relative py-1.5 px-3 text-center font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="workspace-mobile-pill"
                        transition={APPLE_SNAP_SPRING}
                        className="absolute inset-0 rounded-xl bg-blue-600 shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
          </div>
        </div>
      </div>
    </header>
  );
};
