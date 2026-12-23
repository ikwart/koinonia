import React, { useState, useEffect, useMemo } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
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
import { Navbar, WorkspaceSection } from './components/Navbar';
import { CheckInStation } from './components/CheckInStation';
import { GroupAttendanceView } from './components/GroupAttendanceView';
import { GroupManagementModule } from './components/GroupManagementModule';
import { CelebrationsModule } from './components/CelebrationsModule';
import { ReportingAnalyticsModule } from './components/ReportingAnalyticsModule';
import { LeadershipInsights } from './components/LeadershipInsights';
import { MemberDirectory } from './components/MemberDirectory';
import { KioskMode } from './components/KioskMode';
import { AddMemberModal } from './components/AddMemberModal';
import { MemberProfileModal } from './components/MemberProfileModal';
import { PrintReportModal } from './components/PrintReportModal';
import { PageTransition, APPLE_SNAP_SPRING } from './components/MotionPrimitives';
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
    () => (selectedMemberId ? members.find(m => m.id === selectedMemberId) || null : null),
    [members, selectedMemberId]
  );

  // Sub-views inside Groups and Reports so all existing modules remain accessible
  const [groupsSubView, setGroupsSubView] = useState<'turnout' | 'manage'>('turnout');
  const [reportsSubView, setReportsSubView] = useState<'analytics' | 'insights'>('analytics');

  useEffect(() => {
    setIsAddMemberOpen(false);
    setSelectedMemberId(null);
  }, [activeChurch?.id]);

  const targetChurch = useMemo(
    () => churches.find(c => c.slug === churchSlug),
    [churches, churchSlug]
  );

  useEffect(() => {
    if (!targetChurch || !authUser) return;
    const isAuthorizedTarget =
      isSuperAdmin ||
      (authUser.membership?.status === 'active' && authUser.membership.churchId === targetChurch.id);
    if (isAuthorizedTarget && activeChurch?.id !== targetChurch.id) {
      selectChurch(targetChurch.id, false);
    }
  }, [targetChurch, activeChurch, selectChurch, authUser, isSuperAdmin]);

  // Verify access strictly from Supabase DB authorization (super_admin or active single-church membership)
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Workspace Unavailable</h2>
          <p className="text-sm text-slate-600">
            The church workspace <span className="font-mono text-blue-600">/app/{churchSlug}</span> is not authorized for your account.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {isSuperAdmin ? (
              <button
                onClick={() => navigate('/platform')}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Open Platform Console
              </button>
            ) : authUser?.membership?.status === 'active' ? (
              <button
                onClick={() => navigate(`/app/${authUser.membership!.churchSlug}`)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Open My Church
              </button>
            ) : (
              <button
                onClick={() => navigate('/verify-email')}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Complete Account Setup
              </button>
            )}
            <button
              onClick={() => navigate('/')}
              className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Enforce role restriction: Attendance Officers cannot access /settings
  const effectiveSection: WorkspaceSection =
    section === 'settings' && !isChurchAdmin && !isSuperAdmin ? 'attendance' : section;

  if (effectiveSection === 'kiosk') {
    return (
      <div className="p-4 min-h-screen bg-slate-950 flex flex-col justify-center">
        <KioskMode onExitKiosk={() => navigate(`/app/${churchSlug}/attendance`)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#0b0d12] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar
        activeSection={effectiveSection}
        churchSlug={churchSlug}
        onOpenReportModal={() => setIsPrintModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <AnimatePresence mode="wait">
          <PageTransition routeKey={effectiveSection} className="space-y-6">
            {(effectiveSection === 'overview' || effectiveSection === 'attendance') && (
              <CheckInStation
                onOpenAddMember={() => {
                  if (canManageMembers) setIsAddMemberOpen(true);
                }}
                onOpenMemberProfile={(m) => setSelectedMemberId(m.id)}
              />
            )}

            {effectiveSection === 'members' && (
              <MemberDirectory
                onOpenAddMember={() => {
                  if (canManageMembers) setIsAddMemberOpen(true);
                }}
                onOpenMemberProfile={(m) => setSelectedMemberId(m.id)}
              />
            )}

            {effectiveSection === 'groups' && (
              <div className="space-y-5">
                {(isChurchAdmin || isSuperAdmin) && (
                  <div className="inline-flex items-center gap-1 p-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-black/[0.06] dark:border-white/[0.08] rounded-2xl text-xs shadow-xs">
                    {[
                      { id: 'turnout' as const, label: 'Group Attendance & Duty Punctuality' },
                      { id: 'manage' as const, label: 'Manage Groups & Member Assignments' },
                    ].map((tab) => {
                      const active = groupsSubView === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setGroupsSubView(tab.id)}
                          className={`relative px-3.5 py-1.5 font-semibold rounded-xl transition-colors ${
                            active
                              ? 'text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="groups-subview-pill"
                              transition={APPLE_SNAP_SPRING}
                              className="absolute inset-0 rounded-xl bg-blue-600 shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {groupsSubView === 'manage' && (isChurchAdmin || isSuperAdmin) ? (
                  <GroupManagementModule />
                ) : (
                  <GroupAttendanceView onOpenMemberProfile={(m) => setSelectedMemberId(m.id)} />
                )}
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
                  <div className="inline-flex items-center gap-1 p-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-black/[0.06] dark:border-white/[0.08] rounded-2xl text-xs shadow-xs">
                    {[
                      { id: 'analytics' as const, label: 'Multi-Period Analytics & Ledger' },
                      { id: 'insights' as const, label: 'Arrival Waves & Pastoral Insights' },
                    ].map((tab) => {
                      const active = reportsSubView === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setReportsSubView(tab.id)}
                          className={`relative px-3.5 py-1.5 font-semibold rounded-xl transition-colors ${
                            active
                              ? 'text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="reports-subview-pill"
                              transition={APPLE_SNAP_SPRING}
                              className="absolute inset-0 rounded-xl bg-blue-600 shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {reportsSubView === 'insights' && (isChurchAdmin || isSuperAdmin) ? (
                  <LeadershipInsights onOpenReportModal={() => setIsPrintModalOpen(true)} />
                ) : (
                  <ReportingAnalyticsModule onOpenMemberProfile={(m) => setSelectedMemberId(m.id)} />
                )}
              </div>
            )}

            {effectiveSection === 'settings' && (isChurchAdmin || isSuperAdmin) && (
              <ChurchSettingsModule />
            )}
          </PageTransition>
        </AnimatePresence>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-black/[0.06] dark:border-white/[0.07] bg-white/70 dark:bg-[#11131a]/70 backdrop-blur-md py-5 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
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
              className="flex items-center gap-1.5 hover:text-blue-600 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Preview Data</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{currentSession.date}</span>
          </div>
        </div>
      </footer>

      {/* Global Modals */}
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

  // Public & Auth Routes
  if (normalizedPath === '/') {
    return <PublicHomePage />;
  }
  if (normalizedPath === '/sign-in') {
    return <SignInPage />;
  }
  if (normalizedPath === '/register') {
    return <RegisterChurchPage />;
  }
  if (normalizedPath === '/verify-email') {
    return <VerifyEmailAndOnboardingPage />;
  }
  if (normalizedPath === '/accept-invite') {
    return <AcceptOfficerInvitePage />;
  }
  if (normalizedPath === '/forgot-password') {
    return <ForgotPasswordPage />;
  }
  if (normalizedPath === '/reset-password') {
    return <ResetPasswordPage />;
  }
  if (normalizedPath === '/sign-out') {
    return <SignOutPage />;
  }

  // Wait for Supabase session restoration before enforcing protected route guard
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-600">Restoring your session...</p>
        </div>
      </div>
    );
  }

  // Protected Route Guard
  if (!isAuthenticated || !authUser) {
    return <SignInPage />;
  }

  if (!authUser.isEmailVerified) {
    return <VerifyEmailAndOnboardingPage />;
  }

  if (!isSuperAdmin && (!authUser.membership || authUser.membership.status !== 'active')) {
    return <VerifyEmailAndOnboardingPage />;
  }

  if (normalizedPath === '/select-church') {
    if (isSuperAdmin) {
      return <SuperAdminConsole />;
    }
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
        return <ChurchWorkspaceShell churchSlug={authUser.membership.churchSlug} section="attendance" />;
      }
      return <VerifyEmailAndOnboardingPage />;
    }
    return <SuperAdminConsole />;
  }

  // Church-Scoped Workspace Routes: /app/:churchSlug[/section]
  if (normalizedPath.startsWith('/app/')) {
    const segments = normalizedPath.replace(/^\/app\//, '').split('/');
    const churchSlug = segments[0];
    const rawSection = segments[1] || 'overview';

    const validSections: WorkspaceSection[] = [
      'overview',
      'attendance',
      'members',
      'groups',
      'celebrations',
      'reports',
      'settings',
      'kiosk',
    ];
    const section: WorkspaceSection = validSections.includes(rawSection as WorkspaceSection)
      ? (rawSection as WorkspaceSection)
      : 'overview';

    return <ChurchWorkspaceShell churchSlug={churchSlug} section={section} />;
  }

  // Fallback for unknown routes
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Page not found</h2>
        <p className="text-sm text-slate-600">
          The route <span className="font-mono text-blue-600">{normalizedPath}</span> does not exist.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
        >
          Return to Homepage
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ChurchProvider>
        <AppRouter />
      </ChurchProvider>
    </MotionConfig>
  );
}
