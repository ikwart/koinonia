import React from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import {
  Clock,
  LayoutDashboard,
  Users,
  UserPlus,
  Cake,
  Layers,
  BarChart3,
  Settings,
  Tv,
  Sun,
  Moon,
  Calendar,
  Sparkles,
  LogOut,
  ArrowLeftRight,
  Plus,
} from 'lucide-react';

export type WorkspaceSection =
  | 'overview'
  | 'attendance'
  | 'members'
  | 'add-member'
  | 'celebrations'
  | 'groups'
  | 'reports'
  | 'settings'
  | 'kiosk';

interface NavItem {
  id: WorkspaceSection;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

export const PRIMARY_SIX_NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'members', label: 'Directory', shortLabel: 'Members', icon: Users },
  { id: 'add-member', label: 'Add Member', shortLabel: 'Add', icon: UserPlus },
  { id: 'celebrations', label: 'Celebrations', shortLabel: 'Events', icon: Cake },
  { id: 'groups', label: 'Groups', shortLabel: 'Groups', icon: Layers },
  { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: BarChart3 },
];

function getActivePrimaryIndex(section: WorkspaceSection): number {
  if (section === 'overview' || section === 'attendance') return 0;
  const idx = PRIMARY_SIX_NAV_ITEMS.findIndex((i) => i.id === section);
  return idx;
}

interface WorkspaceNavigationProps {
  activeSection: WorkspaceSection;
  churchSlug: string;
  onOpenReportModal: () => void;
}

/* Desktop Sidebar with Gliding Active Pill */
export const WorkspaceSidebar: React.FC<WorkspaceNavigationProps> = ({
  activeSection,
  churchSlug,
}) => {
  const {
    activeChurch,
    authUser,
    isSuperAdmin,
    isChurchAdmin,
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

  const activeIdx = getActivePrimaryIndex(activeSection);
  const canManageMembers = isChurchAdmin || isSuperAdmin;
  const roleLabel =
    authUser?.role === 'super_admin'
      ? 'Super Admin'
      : authUser?.role === 'church_admin'
      ? 'Church Admin'
      : authUser?.role === 'attendance_officer'
      ? 'Attendance Officer'
      : 'Member';

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-[268px] shrink-0 sticky top-0 h-screen bg-[#fbfbf9] dark:bg-[#121720] border-r border-slate-900/[0.06] dark:border-white/[0.07] px-4 py-5 justify-between select-none">
      <div className="space-y-6">
        {/* Church-First Brand Lockup */}
        <button
          type="button"
          onClick={() => goSection(canManageMembers ? 'overview' : 'attendance')}
          className="w-full flex items-center gap-3 px-2 text-left group"
        >
          <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4f5bd5] to-[#6a76e5] flex items-center justify-center text-white shadow-[0_6px_18px_-6px_rgba(79,91,213,0.5)] shrink-0 transition-transform duration-200 group-hover:scale-[1.04]">
            <Clock className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {activeChurch?.name || 'Koinonia Time'}
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Koinonia Time
            </div>
          </div>
        </button>

        {/* Primary 6 Sections with Gliding Active Pill */}
        <nav aria-label="Workspace navigation" className="relative space-y-0">
          {activeIdx >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 h-11 rounded-2xl bg-[#eef2ff] dark:bg-indigo-500/18 border border-[#4f5bd5]/12 dark:border-indigo-400/20 shadow-[0_2px_10px_rgba(79,91,213,0.06)]"
              style={{
                transform: `translateY(${activeIdx * 48}px)`,
                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          )}

          {PRIMARY_SIX_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isDisabled = item.id === 'add-member' && !canManageMembers;
            const isActive =
              activeSection === item.id ||
              (activeSection === 'attendance' && item.id === 'overview');

            return (
              <button
                key={item.id}
                type="button"
                disabled={isDisabled}
                onClick={() => goSection(item.id)}
                title={isDisabled ? 'Only Church Admins can register members' : undefined}
                className={`relative z-10 w-full h-11 mb-1 px-3.5 rounded-2xl flex items-center gap-3 text-[13px] font-semibold transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                  isActive
                    ? 'text-[#3e49c4] dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                    isActive
                      ? item.id === 'celebrations'
                        ? 'text-[#c2556b] dark:text-rose-300'
                        : 'text-[#4f5bd5] dark:text-indigo-300'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Secondary Utilities */}
        <div className="pt-4 border-t border-slate-900/[0.06] dark:border-white/[0.07] space-y-1">
          <button
            type="button"
            onClick={() => goSection('kiosk')}
            className="w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors"
          >
            <Tv className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Foyer Kiosk</span>
          </button>

          {(isChurchAdmin || isSuperAdmin) && (
            <button
              type="button"
              onClick={() => goSection('settings')}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-xs font-medium transition-colors ${
                activeSection === 'settings'
                  ? 'bg-slate-900/[0.05] dark:bg-white/[0.08] text-slate-900 dark:text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]'
              }`}
            >
              <Settings className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Church Settings</span>
            </button>
          )}

          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => navigate('/platform')}
              className="w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-xs font-medium text-[#4f5bd5] dark:text-indigo-300 hover:bg-[#eef2ff] dark:hover:bg-indigo-500/15 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              <span>Platform Console</span>
            </button>
          )}
        </div>
      </div>

      {/* Signed-in Profile & Sign Out */}
      <div className="pt-4 border-t border-slate-900/[0.06] dark:border-white/[0.07] space-y-3">
        {authUser && (
          <div className="px-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {authUser.fullName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {roleLabel}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={signOut}
          className="w-full px-3.5 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-900/[0.07] dark:border-white/[0.09] bg-white/80 dark:bg-white/[0.03] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

/* Refined Sticky Top Context Bar */
export const Navbar: React.FC<WorkspaceNavigationProps> = ({
  activeSection,
  churchSlug,
  onOpenReportModal,
}) => {
  const {
    activeChurch,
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

  const currentLabel =
    activeSection === 'settings'
      ? 'Settings'
      : activeSection === 'attendance'
      ? 'Overview'
      : PRIMARY_SIX_NAV_ITEMS.find((i) => i.id === activeSection)?.label || 'Overview';

  return (
    <header
      className="sticky top-0 z-30 bg-[#f8fafc]/80 dark:bg-[#0f131a]/80 border-b border-slate-900/[0.055] dark:border-white/[0.07]"
      style={{ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
    >
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Mobile Brand / Desktop Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(`/app/${churchSlug}`)}
            className="flex lg:hidden items-center gap-2.5 text-left min-w-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4f5bd5] to-[#6a76e5] flex items-center justify-center text-white shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-[160px]">
                {activeChurch?.name || 'Koinonia Time'}
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Koinonia Time
              </div>
            </div>
          </button>

          <div className="hidden lg:flex items-center gap-2.5 text-sm min-w-0">
            <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
              {currentLabel}
            </span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-[#4f5bd5] dark:text-indigo-400 shrink-0" />
              <select
                aria-label="Active service session"
                value={currentSession.id}
                onChange={(e) => setCurrentSessionId(e.target.value)}
                className="bg-white/85 dark:bg-slate-800/80 border border-slate-900/[0.08] dark:border-white/[0.1] rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-100 max-w-[260px]"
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
                  type="button"
                  onClick={() => navigate(`/app/${churchSlug}/settings`)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#4f5bd5] dark:text-indigo-300 hover:bg-[#eef2ff] dark:hover:bg-indigo-500/15 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  <span>Timing</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mr-1">
            <span>Service {formatTime12h(currentSession.startTime)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#2f8567] dark:text-emerald-400">
              {todayRecords.length} Present
            </span>
          </div>

          {(isChurchAdmin || isSuperAdmin) && (
            <button
              type="button"
              onClick={onOpenReportModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl transition-all shadow-sm whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sunday Brief</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-xl border border-slate-900/[0.08] dark:border-white/[0.1] bg-white/80 dark:bg-white/[0.04] transition-colors"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={signOut}
            aria-label="Sign Out"
            className="lg:hidden p-2 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 rounded-xl border border-slate-900/[0.08] dark:border-white/[0.1] bg-white/80 dark:bg-white/[0.04] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

/* Floating Mobile Bottom Bar with Gliding Active Pill */
export const MobileFloatingNav: React.FC<{
  activeSection: WorkspaceSection;
  churchSlug: string;
}> = ({ activeSection, churchSlug }) => {
  const { navigate, isChurchAdmin, isSuperAdmin } = useChurch();
  const canManageMembers = isChurchAdmin || isSuperAdmin;
  const activeIdx = getActivePrimaryIndex(activeSection);

  const goSection = (section: WorkspaceSection) => {
    if (section === 'overview') {
      navigate(`/app/${churchSlug}`);
    } else {
      navigate(`/app/${churchSlug}/${section}`);
    }
  };

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="lg:hidden fixed bottom-3 inset-x-3 z-40 rounded-2xl bg-white/88 dark:bg-[#151b26]/90 border border-slate-900/[0.08] dark:border-white/[0.1] shadow-[0_14px_38px_-10px_rgba(15,23,42,0.18)] p-1.5"
      style={{ backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}
    >
      <div className="relative grid grid-cols-6 items-center">
        {activeIdx >= 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-xl bg-[#eef2ff] dark:bg-indigo-500/20"
            style={{
              width: `calc(100% / 6)`,
              transform: `translateX(${activeIdx * 100}%)`,
              transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}

        {PRIMARY_SIX_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isDisabled = item.id === 'add-member' && !canManageMembers;
          const isActive =
            activeSection === item.id ||
            (activeSection === 'attendance' && item.id === 'overview');

          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              onClick={() => goSection(item.id)}
              className={`relative z-10 flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold transition-colors disabled:opacity-40 ${
                isActive
                  ? item.id === 'celebrations'
                    ? 'text-[#c2556b] dark:text-rose-300'
                    : 'text-[#4f5bd5] dark:text-indigo-200'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="leading-none truncate max-w-full px-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
