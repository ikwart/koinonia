import React, { useState, useEffect, useMemo } from 'react';
import { ChurchProvider, useChurch } from './context/ChurchContext';
import { PublicHomePage } from './components/PublicHomePage';
import {
  SignInPage,
  RegisterChurchPage,
  VerifyEmailAndOnboardingPage,
  AcceptOfficerInvitePage,
  ForgotPasswordPage,
  ResetPasswordPage,
  SignOutPage,
} from './components/AuthPages';
import { SuperAdminConsole } from './components/SuperAdminConsole';
import { ChurchSettingsModule } from './components/ChurchSettingsModule';
import {
  Navbar,
  WorkspaceSidebar,
  MobileFloatingNav,
  WorkspaceSection,
} from './components/Navbar';
import { CheckInStation } from './components/CheckInStation';
import { GroupAttendanceView } from './components/GroupAttendanceView';
import { GroupManagementModule } from './components/GroupManagementModule';
import { CelebrationsModule } from './components/CelebrationsModule';
import { ReportingAnalyticsModule } from './components/ReportingAnalyticsModule';
import { LeadershipInsights } from './components/LeadershipInsights';
import { MemberDirectory } from './components/MemberDirectory';
import { AddMemberView } from './components/AddMemberView';
import { KioskMode } from './components/KioskMode';
import { AddMemberModal } from './components/AddMemberModal';
import { MemberProfileModal } from './components/MemberProfileModal';
import { PrintReportModal } from './components/PrintReportModal';
import { RotateCcw } from 'lucide-react';

function ChurchWorkspaceShell({
  churchSlug,
  section,
}: {
  churchSlug: string;
  section: WorkspaceSection;
}) {
  const {
    churches,
    activeChurch,
    selectChurch,
    authUser,
    isSuperAdmin,
    isChurchAdmin,
    members,
    currentSession,
    resetToDefaultData,
    navigate,
  } = useChurch();

  const canManageMembers = isChurchAdmin || isSuperAdmin;

  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const selectedMember = useMemo(
    () => (selectedMemberId ? members.find((m) => m.id === selectedMemberId) || null : null),
    [members, selectedMemberId]
  );

  const [groupsSubView, setGroupsSubView] = useState<'turnout' | 'manage'>('turnout');
  const [reportsSubView, setReportsSubView] = useState<'analytics' | 'insights'>('analytics');

  useEffect(() => {
    setIsAddMemberOpen(false);
    setSelectedMemberId(null);
  }, [activeChurch?.id]);

  const targetChurch = useMemo(
    () => churches.find((c) => c.slug === churchSlug),
    [churches, churchSlug]
  );

  useEffect(() => {
    if (!targetChurch || !authUser) return;
    const isAuthorizedTarget =
      isSuperAdmin ||
      (authUser.membership?.status === 'active' &&
        authUser.membership.churchId === targetChurch.id);
    if (isAuthorizedTarget && activeChurch?.id !== targetChurch.id) {
      selectChurch(targetChurch.id, false);
    }
  }, [targetChurch, activeChurch, selectChurch, authUser, isSuperAdmin]);

  const hasAccessToChurch = useMemo(() => {
    if (!targetChurch || !authUser) return false;
    if (isSuperAdmin) return true;
    return Boolean(
      authUser.membership &&
        authUser.membership.status === 'active' &&
        authUser.membership.churchId === targetChurch.id &&
        targetChurch.slug === churchSlug &&
        targetChurch.status !== 'suspended'
    );
  }, [targetChurch, authUser, isSuperAdmin, churchSlug]);

  if (!targetChurch || !hasAccessToChurch) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="soft-card p-8 max-w-md w-full text-center space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Workspace Unavailable</h2>
          <p className="text-sm text-slate-600">
            The church workspace <span className="font-mono text-[#4f5bd5]">/app/{churchSlug}</span> is not authorized for your account.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {isSuperAdmin ? (
              <button
                onClick={() => navigate('/platform')}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl"
              >
                Open Platform Console
              </button>
            ) : authUser?.membership?.status === 'active' ? (
              <button
                onClick={() => navigate(`/app/${authUser.membership!.churchSlug}`)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl"
              >
                Open My Church
              </button>
            ) : (
              <button
                onClick={() => navigate('/verify-email')}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl"
              >
                Complete Account Setup
              </button>
            )}
            <button
              onClick={() => navigate('/')}
              className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-xl"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const effectiveSection: WorkspaceSection =
    section === 'settings' && !isChurchAdmin && !isSuperAdmin ? 'overview' : section;

  if (effectiveSection === 'kiosk') {
    return (
      <div className="p-4 min-h-screen bg-[#0f131a] flex flex-col justify-center">
        <KioskMode onExitKiosk={() => navigate(`/app/${churchSlug}`)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f131a] text-[#1e293b] dark:text-[#e8edf4] flex transition-colors">
      {/* Desktop Sidebar with Gliding Active Pill */}
      <WorkspaceSidebar
        activeSection={effectiveSection}
        churchSlug={churchSlug}
        onOpenReportModal={() => setIsPrintModalOpen(true)}
      />

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <Navbar
          activeSection={effectiveSection}
          churchSlug={churchSlug}
          onOpenReportModal={() => setIsPrintModalOpen(true)}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
          <div key={effectiveSection} className="space-y-6 animate-soft-enter">
            {(effectiveSection === 'overview' || effectiveSection === 'attendance') && (
              <CheckInStation
                onOpenAddMember={() => {
                  if (canManageMembers) navigate(`/app/${churchSlug}/add-member`);
                }}
                onOpenMemberProfile={(m) => setSelectedMemberId(m.id)}
              />
            )}

            {effectiveSection === 'members' && (
              <MemberDirectory
                onOpenAddMember={() => {
                  if (canManageMembers) navigate(`/app/${churchSlug}/add-member`);
                }}
                onOpenMemberProfile={(m) => setSelectedMemberId(m.id)}
              />
            )}

            {effectiveSection === 'add-member' && (
              <AddMemberView
                onSuccessNavigateDirectory={() => navigate(`/app/${churchSlug}/members`)}
              />
            )}

            {effectiveSection === 'groups' && (
              <div className="space-y-5">
                {(isChurchAdmin || isSuperAdmin) && (
                  <div className="relative inline-grid grid-cols-2 p-1 rounded-2xl bg-slate-200/60 dark:bg-slate-800/70 border border-slate-900/[0.05] dark:border-white/[0.07] text-xs">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-xl bg-white dark:bg-slate-900 shadow-xs"
                      style={{
                        width: 'calc((100% - 8px) / 2)',
                        transform: groupsSubView === 'turnout' ? 'translateX(0%)' : 'translateX(100%)',
                        transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                    <button
                      onClick={() => setGroupsSubView('turnout')}
                      className={`relative z-10 px-4 py-1.5 font-semibold rounded-xl transition-colors whitespace-nowrap ${
                        groupsSubView === 'turnout'
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      Group Attendance &amp; Readiness
                    </button>
                    <button
                      onClick={() => setGroupsSubView('manage')}
                      className={`relative z-10 px-4 py-1.5 font-semibold rounded-xl transition-colors whitespace-nowrap ${
                        groupsSubView === 'manage'
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      Manage Groups &amp; Transfers
                    </button>
                  </div>
                )}

                <div key={groupsSubView} className="animate-soft-enter">
                  {groupsSubView === 'manage' && (isChurchAdmin || isSuperAdmin) ? (
                    <GroupManagementModule />
                  ) : (
                    <GroupAttendanceView onOpenMemberProfile={(m) => setSelectedMemberId(m.id)} />
                  )}
                </div>
              </div>
            )}

            {effectiveSection === 'celebrations' && (
              <CelebrationsModule
                onOpenMemberProfile={(m) => setSelectedMemberId(m.id)}
                onNavigateToMembers={() => navigate(`/app/${churchSlug}/members`)}
              />
            )}

            {effectiveSection === 'reports' && (
              <div className="space-y-5">
                {(isChurchAdmin || isSuperAdmin) && (
                  <div className="relative inline-grid grid-cols-2 p-1 rounded-2xl bg-slate-200/60 dark:bg-slate-800/70 border border-slate-900/[0.05] dark:border-white/[0.07] text-xs">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-xl bg-white dark:bg-slate-900 shadow-xs"
                      style={{
                        width: 'calc((100% - 8px) / 2)',
                        transform: reportsSubView === 'analytics' ? 'translateX(0%)' : 'translateX(100%)',
                        transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                    <button
                      onClick={() => setReportsSubView('analytics')}
                      className={`relative z-10 px-4 py-1.5 font-semibold rounded-xl transition-colors whitespace-nowrap ${
                        reportsSubView === 'analytics'
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      Analytics &amp; Ledger
                    </button>
                    <button
                      onClick={() => setReportsSubView('insights')}
                      className={`relative z-10 px-4 py-1.5 font-semibold rounded-xl transition-colors whitespace-nowrap ${
                        reportsSubView === 'insights'
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      Arrival Waves &amp; Briefs
                    </button>
                  </div>
                )}

                <div key={reportsSubView} className="animate-soft-enter">
                  {reportsSubView === 'insights' && (isChurchAdmin || isSuperAdmin) ? (
                    <LeadershipInsights onOpenReportModal={() => setIsPrintModalOpen(true)} />
                  ) : (
                    <ReportingAnalyticsModule onOpenMemberProfile={(m) => setSelectedMemberId(m.id)} />
                  )}
                </div>
              </div>
            )}

            {effectiveSection === 'settings' && (isChurchAdmin || isSuperAdmin) && (
              <ChurchSettingsModule />
            )}
          </div>
        </main>

        {/* Quiet Footer */}
        <footer className="hidden lg:block border-t border-slate-900/[0.055] dark:border-white/[0.06] bg-[#fbfbf9] dark:bg-[#121720] py-4 px-8 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">{targetChurch.name}</span>
              <span aria-hidden="true">·</span>
              <span>Koinonia Time</span>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.confirm('Reset all preview workspace data back to defaults?')) {
                    resetToDefaultData();
                  }
                }}
                className="flex items-center gap-1.5 hover:text-[#4f5bd5] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Preview Data</span>
              </button>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{currentSession.date}</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Floating Mobile Bottom Navigation */}
      <MobileFloatingNav activeSection={effectiveSection} churchSlug={churchSlug} />

      {/* Quick Modal & Frosted Slide-Over Profile Drawer */}
      <AddMemberModal
        isOpen={isAddMemberOpen && canManageMembers}
        onClose={() => setIsAddMemberOpen(false)}
      />
      <MemberProfileModal member={selectedMember} onClose={() => setSelectedMemberId(null)} />
      <PrintReportModal isOpen={isPrintModalOpen} onClose={() => setIsPrintModalOpen(false)} />
    </div>
  );
}

function AppRouter() {
  const {
    currentPath,
    navigate,
    isAuthenticated,
    isAuthLoading,
    authUser,
    isSuperAdmin,
  } = useChurch();

  const normalizedPath = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

  if (normalizedPath === '/') return <PublicHomePage />;
  if (normalizedPath === '/sign-in') return <SignInPage />;
  if (normalizedPath === '/register') return <RegisterChurchPage />;
  if (normalizedPath === '/verify-email') return <VerifyEmailAndOnboardingPage />;
  if (normalizedPath === '/accept-invite') return <AcceptOfficerInvitePage />;
  if (normalizedPath === '/forgot-password') return <ForgotPasswordPage />;
  if (normalizedPath === '/reset-password') return <ResetPasswordPage />;
  if (normalizedPath === '/sign-out') return <SignOutPage />;

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#4f5bd5] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-600">Restoring your session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !authUser) return <SignInPage />;
  if (!authUser.isEmailVerified) return <VerifyEmailAndOnboardingPage />;
  if (!isSuperAdmin && (!authUser.membership || authUser.membership.status !== 'active')) {
    return <VerifyEmailAndOnboardingPage />;
  }

  if (normalizedPath === '/select-church') {
    if (isSuperAdmin) return <SuperAdminConsole />;
    if (authUser.membership?.status === 'active') {
      return (
        <ChurchWorkspaceShell
          churchSlug={authUser.membership.churchSlug}
          section={authUser.membership.role === 'attendance_officer' ? 'attendance' : 'overview'}
        />
      );
    }
    return <VerifyEmailAndOnboardingPage />;
  }

  if (normalizedPath === '/platform') {
    if (!isSuperAdmin) {
      if (authUser.membership?.status === 'active') {
        return <ChurchWorkspaceShell churchSlug={authUser.membership.churchSlug} section="overview" />;
      }
      return <VerifyEmailAndOnboardingPage />;
    }
    return <SuperAdminConsole />;
  }

  if (normalizedPath.startsWith('/app/')) {
    const segments = normalizedPath.replace(/^\/app\//, '').split('/');
    const churchSlug = segments[0];
    const rawSection = segments[1] || 'overview';

    const validSections: WorkspaceSection[] = [
      'overview',
      'attendance',
      'members',
      'add-member',
      'celebrations',
      'groups',
      'reports',
      'settings',
      'kiosk',
    ];
    const section: WorkspaceSection = validSections.includes(rawSection as WorkspaceSection)
      ? (rawSection as WorkspaceSection)
      : 'overview';

    return <ChurchWorkspaceShell churchSlug={churchSlug} section={section} />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
      <div className="soft-card p-8 max-w-md w-full text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Page not found</h2>
        <p className="text-sm text-slate-600">
          The route <span className="font-mono text-[#4f5bd5]">{normalizedPath}</span> does not exist.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl"
        >
          Return to Homepage
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ChurchProvider>
      <AppRouter />
    </ChurchProvider>
  );
}
