import React, { useState, useEffect } from 'react';
import { ChurchProvider, useChurch } from './context/ChurchContext';
import { Navbar, NavigationTab } from './components/Navbar';
import { CheckInStation } from './components/CheckInStation';
import { GroupAttendanceView } from './components/GroupAttendanceView';
import { GroupManagementModule } from './components/GroupManagementModule';
import { ReportingAnalyticsModule } from './components/ReportingAnalyticsModule';
import { LeadershipInsights } from './components/LeadershipInsights';
import { MemberDirectory } from './components/MemberDirectory';
import { MemberPortalView } from './components/MemberPortalView';
import { KioskMode } from './components/KioskMode';
import { AddMemberModal } from './components/AddMemberModal';
import { MemberProfileModal } from './components/MemberProfileModal';
import { PrintReportModal } from './components/PrintReportModal';
import { RoleSwitcherModal } from './components/RoleSwitcherModal';
import { ChurchMember } from './types/church';
import { RotateCcw, Shield } from 'lucide-react';

function ChurchAppContent() {
  const {
    resetToDefaultData,
    currentSession,
    currentUser,
    isAdministrator,
    isGroupLeader,
    isRegularMember,
  } = useChurch();

  const [activeTab, setActiveTab] = useState<NavigationTab>('checkin');
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<ChurchMember | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isRoleSwitcherOpen, setIsRoleSwitcherOpen] = useState(false);

  // Sync active tab when user switches role
  useEffect(() => {
    if (isRegularMember) {
      setActiveTab('member-portal');
    } else if (activeTab === 'member-portal') {
      setActiveTab('checkin');
    }
  }, [currentUser.role]);

  if (activeTab === 'kiosk') {
    return (
      <div className="p-4 min-h-screen bg-slate-900 flex flex-col justify-center">
        <KioskMode onExitKiosk={() => setActiveTab(isRegularMember ? 'member-portal' : 'checkin')} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenReportModal={() => setIsPrintModalOpen(true)}
        onOpenRoleSwitcher={() => setIsRoleSwitcherOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'checkin' && (
          <CheckInStation
            onOpenAddMember={() => setIsAddMemberOpen(true)}
            onOpenMemberProfile={(m) => setSelectedMember(m)}
          />
        )}

        {activeTab === 'groups' && (
          <GroupAttendanceView
            onOpenMemberProfile={(m) => setSelectedMember(m)}
          />
        )}

        {activeTab === 'group-mgmt' && isAdministrator && (
          <GroupManagementModule />
        )}

        {activeTab === 'analytics' && (
          <ReportingAnalyticsModule
            onOpenMemberProfile={(m) => setSelectedMember(m)}
          />
        )}

        {activeTab === 'insights' && isAdministrator && (
          <LeadershipInsights
            onOpenReportModal={() => setIsPrintModalOpen(true)}
          />
        )}

        {activeTab === 'members' && (
          <MemberDirectory
            onOpenAddMember={() => setIsAddMemberOpen(true)}
            onOpenMemberProfile={(m) => setSelectedMember(m)}
          />
        )}

        {activeTab === 'member-portal' && (
          <MemberPortalView />
        )}
      </main>

      {/* Clean Footer (Quiet copyright and reset option, no telemetry) */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Koinonia Time</span>
            <span aria-hidden="true">·</span>
            <span>Church Member Arrival &amp; Service Group Attendance Intelligence</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsRoleSwitcherOpen(true)}
              className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400 font-medium hover:underline"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Current Role: {currentUser.role} ({currentUser.name})</span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => {
                if (window.confirm('Reset all sample data back to standard demo defaults?')) {
                  resetToDefaultData();
                }
              }}
              className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Seed Data</span>
            </button>
            <span aria-hidden="true">·</span>
            <span>{currentSession.date}</span>
          </div>
        </div>
      </footer>

      {/* Global Modals */}
      <AddMemberModal
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
      />

      <MemberProfileModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />

      <PrintReportModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />

      <RoleSwitcherModal
        isOpen={isRoleSwitcherOpen}
        onClose={() => setIsRoleSwitcherOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ChurchProvider>
      <ChurchAppContent />
    </ChurchProvider>
  );
}
