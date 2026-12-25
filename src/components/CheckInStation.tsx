import React, { useState, useEffect, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import {
  Search,
  CheckCircle2,
  Clock,
  UserCheck,
  UserPlus,
  RotateCcw,
  SlidersHorizontal,
  CalendarPlus,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { ChurchMember, PunctualityStatus } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { AppleModal } from './MotionPrimitives';
import {
  useCountUp,
  SpotlightCard,
  ProgressRing,
  EmptyStateIllustration,
} from './SoftMotion';

interface CheckInStationProps {
  onOpenAddMember: () => void;
  onOpenMemberProfile: (member: ChurchMember) => void;
}

export const CheckInStation: React.FC<CheckInStationProps> = ({
  onOpenAddMember,
  onOpenMemberProfile,
}) => {
  const {
    activeChurch,
    members,
    serviceGroups,
    currentSession,
    todayRecords,
    attendanceError,
    refreshAttendance,
    checkInMember,
    undoCheckIn,
    createSession,
    addChurchTiming,
    isChurchAdmin,
    isSuperAdmin,
    isAttendanceOfficer,
  } = useChurch();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [feedbackMessage, setFeedbackMessage] = useState<{
    text: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);
  const [checkingInMemberId, setCheckingInMemberId] = useState<string | null>(null);
  const [undoingRecordId, setUndoingRecordId] = useState<string | null>(null);
  const [isSubmittingCustomCheckIn, setIsSubmittingCustomCheckIn] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  // Custom check-in time modal state
  const [customTimeTargetMember, setCustomTimeTargetMember] = useState<ChurchMember | null>(null);
  const [customTimeInput, setCustomTimeInput] = useState('');
  const [customTimeNotes, setCustomTimeNotes] = useState('');

  // Attendance Session Creation Modal
  const [isNewSessionOpen, setIsNewSessionOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState('Sunday Morning Worship Service');
  const [newSessionDate, setNewSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [newSessionStart, setNewSessionStart] = useState(activeChurch?.defaultServiceStartTime || '08:00');
  const [newSessionDoors, setNewSessionDoors] = useState(activeChurch?.defaultDoorsOpenTime || '07:00');
  const [newSessionLocation, setNewSessionLocation] = useState(activeChurch?.location || 'Main Sanctuary');
  const [saveAsChurchTiming, setSaveAsChurchTiming] = useState(false);

  useEffect(() => {
    if (activeChurch) {
      const primary = activeChurch.serviceTimings?.find(t => t.isPrimary) || activeChurch.serviceTimings?.[0];
      setNewSessionName(primary?.label || 'Sunday Morning Worship Service');
      setNewSessionStart(primary?.startTime || activeChurch.defaultServiceStartTime || '08:00');
      setNewSessionDoors(primary?.doorsOpenTime || activeChurch.defaultDoorsOpenTime || '07:00');
      setNewSessionLocation(primary?.location || activeChurch.location || 'Main Sanctuary');
    }
  }, [activeChurch]);

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeFormatted = useMemo(() => {
    return currentTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [currentTime]);

  const serviceStartStatus = useMemo(() => {
    const [h, m] = currentSession.startTime.split(':').map(Number);
    const serviceDate = new Date();
    serviceDate.setHours(h, m, 0, 0);

    const diffMinutes = Math.round((currentTime.getTime() - serviceDate.getTime()) / 60000);

    if (diffMinutes < 0) {
      return {
        label: `${Math.abs(diffMinutes)} mins until service start`,
        isBefore: true,
      };
    } else {
      return {
        label: `Service started ${diffMinutes} mins ago`,
        isBefore: false,
      };
    }
  }, [currentTime, currentSession.startTime]);

  const checkedInMap = useMemo(() => {
    const map = new Map<string, typeof todayRecords[0]>();
    todayRecords.forEach(r => map.set(r.memberId, r));
    return map;
  }, [todayRecords]);

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      if (!m.isActive) return false;
      if (selectedGroupFilter !== 'all' && m.groupId !== selectedGroupFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        (m.preferredName || '').toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        (m.whatsappNumber || '').toLowerCase().includes(q) ||
        (m.phone || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q)
      );
    });
  }, [members, selectedGroupFilter, searchQuery]);

  const filterStats = useMemo(() => {
    const total = filteredMembers.length;
    const checked = filteredMembers.filter(m => checkedInMap.has(m.id)).length;
    return {
      total,
      checked,
      percentage: total > 0 ? Math.round((checked / total) * 100) : 0,
    };
  }, [filteredMembers, checkedInMap]);

  const overviewStats = useMemo(() => {
    const totalActive = members.filter(m => m.isActive).length;
    const presentToday = todayRecords.length;
    const remaining = Math.max(totalActive - presentToday, 0);
    const onTimeCount = todayRecords.filter(
      r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
    ).length;
    const punctualityPct = presentToday > 0 ? Math.round((onTimeCount / presentToday) * 100) : 100;
    const attendancePct = totalActive > 0 ? Math.round((presentToday / totalActive) * 100) : 0;
    return { totalActive, presentToday, remaining, punctualityPct, attendancePct, onTimeCount };
  }, [members, todayRecords]);

  const animatedRoster = useCountUp(overviewStats.totalActive);
  const animatedPresent = useCountUp(overviewStats.presentToday);
  const animatedRemaining = useCountUp(overviewStats.remaining);
  const animatedPunctuality = useCountUp(overviewStats.punctualityPct);

  const handleQuickCheckIn = async (member: ChurchMember) => {
    if (checkingInMemberId) return;
    setCheckingInMemberId(member.id);
    try {
      const res = await checkInMember(member.id, {
        method: isAttendanceOfficer ? 'Attendance Officer' : 'Usher Station',
      });

      if (res.success) {
        setFeedbackMessage({ text: res.message, type: 'success' });
      } else {
        setFeedbackMessage({
          text: res.message,
          type: res.record ? 'info' : 'error',
        });
      }

      setTimeout(() => setFeedbackMessage(null), 5000);
    } finally {
      setCheckingInMemberId(null);
    }
  };

  const handleUndoCheckIn = async (recordId: string) => {
    if (undoingRecordId) return;
    setUndoingRecordId(recordId);
    try {
      const res = await undoCheckIn(recordId);
      setFeedbackMessage({
        text: res.message,
        type: res.success ? 'info' : 'error',
      });
      setTimeout(() => setFeedbackMessage(null), 4000);
    } finally {
      setUndoingRecordId(null);
    }
  };

  const handleCustomCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTimeTargetMember || !customTimeInput || isSubmittingCustomCheckIn) return;

    setIsSubmittingCustomCheckIn(true);
    try {
      const res = await checkInMember(customTimeTargetMember.id, {
        customTimeStr: customTimeInput,
        method: isAttendanceOfficer ? 'Attendance Officer' : 'Admin Manual',
        notes: customTimeNotes,
      });

      if (res.success) {
        setFeedbackMessage({ text: res.message, type: 'success' });
        setCustomTimeTargetMember(null);
        setCustomTimeInput('');
        setCustomTimeNotes('');
      } else {
        setFeedbackMessage({
          text: res.message,
          type: res.record ? 'info' : 'error',
        });
        if (res.record) {
          setCustomTimeTargetMember(null);
        }
      }

      setTimeout(() => setFeedbackMessage(null), 5000);
    } finally {
      setIsSubmittingCustomCheckIn(false);
    }
  };

  const handleCreateSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionName.trim() || isCreatingSession) return;

    setIsCreatingSession(true);
    try {
      if (saveAsChurchTiming && isChurchAdmin && activeChurch) {
        await addChurchTiming(
          activeChurch.id,
          {
            label: newSessionName.trim(),
            dayOfWeek: 'Sunday',
            startTime: newSessionStart,
            doorsOpenTime: newSessionDoors,
            location: newSessionLocation.trim() || 'Main Sanctuary',
            isPrimary: false,
          },
          false
        );
      }

      const createdRes = await createSession({
        name: newSessionName.trim(),
        date: newSessionDate,
        startTime: newSessionStart,
        doorsOpenTime: newSessionDoors,
        location: newSessionLocation.trim() || 'Main Sanctuary',
        targetAttendance: Math.max(members.filter(m => m.isActive).length, 50),
      });

      if (!createdRes.success || !createdRes.session) {
        setFeedbackMessage({
          text: createdRes.message || 'Unable to create service session in Supabase.',
          type: 'error',
        });
        return;
      }

      const created = createdRes.session;
      setIsNewSessionOpen(false);
      setSaveAsChurchTiming(false);
      setFeedbackMessage({
        text: `Active attendance session switched to "${created.name}" (${created.date} · ${formatTime12h(created.startTime)}).`,
        type: 'success',
      });
      setTimeout(() => setFeedbackMessage(null), 5000);
    } finally {
      setIsCreatingSession(false);
    }
  };

  const getPunctualityBadge = (status: PunctualityStatus, diffMinutes: number) => {
    const diffStr = diffMinutes <= 0 ? `${Math.abs(diffMinutes)}m early` : `${diffMinutes}m late`;

    switch (status) {
      case 'early':
        return (
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
            Early ({diffStr})
          </span>
        );
      case 'on-time':
        return (
          <span className="text-xs font-medium text-blue-700 dark:text-blue-300 tabular-nums">
            On Time ({diffStr})
          </span>
        );
      case 'late-mild':
        return (
          <span className="text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums">
            Late ({diffStr})
          </span>
        );
      case 'late-severe':
        return (
          <span className="text-xs font-medium text-rose-700 dark:text-rose-300 tabular-nums">
            Very Late ({diffStr})
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Station Header & Clock Banner */}
      <div className="apple-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{activeChurch?.name || 'Sanctuary'} Attendance Desk</span>
              <span aria-hidden="true">·</span>
              <span className="text-blue-600 dark:text-blue-400 font-medium">{currentSession.name}</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Member Arrival &amp; Check-In Desk
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Record real-time Sunday arrivals. Punctuality is benchmarked against each group's call time.
            </p>
          </div>

          {/* Sanctuary Digital Clock & Session Action */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setIsNewSessionOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>New Session</span>
            </button>

            <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Sanctuary Time</span>
                </div>
                <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-slate-50 tracking-tight tabular-nums">
                  {timeFormatted}
                </div>
              </div>
              <div className="h-9 w-px bg-slate-200 dark:bg-slate-700" />
              <div className="text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Service {formatTime12h(currentSession.startTime)}
                </div>
                <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                  {serviceStartStatus.label}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance Load Error Banner */}
        {attendanceError && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Attendance sync error: {attendanceError}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshAttendance()}
              className="font-semibold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Feedback Alert */}
        {feedbackMessage && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-medium flex items-center justify-between animate-soft-enter ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : feedbackMessage.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackMessage.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="hover:underline text-xs"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Animated Overview KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <SpotlightCard
          style={{ '--stagger-idx': 0 } as React.CSSProperties}
          className="stagger-item p-4 flex flex-col justify-between"
        >
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Active Roster
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {animatedRoster}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {serviceGroups.length} groups
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 1 } as React.CSSProperties}
          className="stagger-item p-4 flex flex-col justify-between"
        >
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Present Today
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#2f8567] dark:text-emerald-400 tabular-nums">
              {animatedPresent}
            </span>
            <span className="text-[11px] font-semibold text-[#2f8567] dark:text-emerald-400 tabular-nums">
              {overviewStats.attendancePct}% turnout
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 2 } as React.CSSProperties}
          className="stagger-item p-4 flex flex-col justify-between"
        >
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Remaining
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {animatedRemaining}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              awaiting arrival
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 3 } as React.CSSProperties}
          className="stagger-item p-4 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Punctuality Rate
            </span>
            <span className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#4f5bd5] dark:text-indigo-400 tabular-nums block">
              {animatedPunctuality}%
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {overviewStats.onTimeCount} on time
            </span>
          </div>
          <ProgressRing
            value={overviewStats.punctualityPct}
            size={54}
            strokeWidth={5}
            colorClass="text-[#4f5bd5] dark:text-indigo-400"
            label={`${overviewStats.punctualityPct}%`}
          />
        </SpotlightCard>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Filter Controls & Members Grid */}
        <div className="lg:col-span-8 space-y-4">
          <div className="apple-card p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search member name, code (e.g. KP-1006), or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                  >
                    Clear
                  </button>
                )}
              </div>

              {(isChurchAdmin || isSuperAdmin) && (
                <button
                  onClick={onOpenAddMember}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add Member</span>
                </button>
              )}
            </div>

            {/* Service Group Segmented Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              <button
                onClick={() => setSelectedGroupFilter('all')}
                className={`px-3 py-1.5 font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  selectedGroupFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All Groups ({members.filter(m => m.isActive).length})
              </button>
              {serviceGroups.map((g) => {
                const groupCount = members.filter(m => m.isActive && m.groupId === g.id).length;
                return (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGroupFilter(g.id)}
                    className={`px-3 py-1.5 font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      selectedGroupFilter === g.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {g.name} ({groupCount})
                  </button>
                );
              })}
            </div>

            {/* Filter Progress Strip */}
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 tabular-nums">
                <span>Showing {filteredMembers.length} members</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-blue-700 dark:text-blue-400">
                  {filterStats.checked} Present ({filterStats.percentage}%)
                </span>
                <span aria-hidden="true">·</span>
                <span>{filterStats.total - filterStats.checked} Remaining</span>
              </div>
            </div>
          </div>

          {/* Members List Cards */}
          <div className="space-y-2">
            {filteredMembers.length === 0 ? (
              <div className="soft-card p-8 text-center">
                <EmptyStateIllustration variant="people" className="w-24 h-20 mb-2" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No church members found
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Try adjusting your search criteria or check with a Church Administrator to register a new member.
                </p>
                {(isChurchAdmin || isSuperAdmin) && (
                  <button
                    onClick={onOpenAddMember}
                    className="mt-4 px-3.5 py-1.5 text-xs font-semibold text-[#4f5bd5] dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    Register New Member
                  </button>
                )}
              </div>
            ) : (
              filteredMembers.map((member, idx) => {
                const record = checkedInMap.get(member.id);
                const isChecked = !!record;
                const group = serviceGroups.find(g => g.id === member.groupId);

                return (
                  <SpotlightCard
                    key={member.id}
                    style={{ '--stagger-idx': Math.min(idx, 10) } as React.CSSProperties}
                    className={`stagger-item p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isChecked
                        ? '!bg-indigo-50/45 dark:!bg-indigo-950/25 !border-indigo-200/80 dark:!border-indigo-900/60'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenMemberProfile(member)}
                        className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      >
                        <MemberAvatar
                          fullName={member.fullName}
                          avatarSeed={member.avatarSeed}
                          churchId={member.churchId}
                          memberId={member.id}
                          isActive={member.isActive}
                          size="md"
                        />
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => onOpenMemberProfile(member)}
                            className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left truncate"
                          >
                            {member.fullName}
                          </button>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {member.memberCode}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {group?.name || 'General Congregation'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{member.roleInGroup}</span>
                          <span aria-hidden="true">·</span>
                          <span>Call: {group?.callTimeMinutesBefore || 0}m before</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {isChecked ? (
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                              {record.checkInTimeFormatted}
                            </div>
                            {getPunctualityBadge(record.punctualityStatus, record.arrivalDifferenceMinutes)}
                          </div>
                          <button
                            disabled={undoingRecordId === record.id}
                            onClick={() => void handleUndoCheckIn(record.id)}
                            title="Undo this check-in"
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors disabled:opacity-50"
                          >
                            {undoingRecordId === record.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            disabled={checkingInMemberId === member.id}
                            onClick={() => {
                              setCustomTimeTargetMember(member);
                              const now = new Date();
                              const hh = String(now.getHours()).padStart(2, '0');
                              const mm = String(now.getMinutes()).padStart(2, '0');
                              setCustomTimeInput(`${hh}:${mm}`);
                            }}
                            title="Set retroactive arrival time"
                            className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors disabled:opacity-50"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>

                          <button
                            disabled={checkingInMemberId === member.id}
                            onClick={() => void handleQuickCheckIn(member)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                          >
                            {checkingInMemberId === member.id ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Saving...</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Check In</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </SpotlightCard>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Live Arrival Stream */}
        <div className="lg:col-span-4 space-y-4">
          <div className="apple-card p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Live Arrival Log
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest members entering the sanctuary
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                {todayRecords.length} Logged
              </span>
            </div>

            <div className="mt-3 space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
              {todayRecords.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No arrival records logged for this session yet.
                </div>
              ) : (
                todayRecords.map((r) => {
                  const group = serviceGroups.find(g => g.id === r.groupId);

                  return (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {r.memberName}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span>{group?.name || r.groupName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{r.checkInMethod}</span>
                        </div>
                        {r.notes && (
                          <div className="text-slate-600 dark:text-slate-400 italic text-[11px] mt-1 bg-white/70 dark:bg-slate-900/60 p-1 rounded border border-slate-200 dark:border-slate-700">
                            "{r.notes}"
                          </div>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {r.checkInTimeFormatted}
                        </div>
                        <div className="mt-0.5">
                          {getPunctualityBadge(r.punctualityStatus, r.arrivalDifferenceMinutes)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Retroactive Custom Time Modal */}
      <AppleModal
        isOpen={Boolean(customTimeTargetMember)}
        onClose={() => {
          if (!isSubmittingCustomCheckIn) setCustomTimeTargetMember(null);
        }}
        maxWidthClass="max-w-md"
        ariaLabel="Custom Check-In Time"
        disableBackdropClose={isSubmittingCustomCheckIn}
      >
        {customTimeTargetMember && (
          <div className="p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Custom Check-In Time
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Log accurate arrival time for{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {customTimeTargetMember.fullName}
              </strong>{' '}
              ({customTimeTargetMember.memberCode}).
            </p>

            <form onSubmit={handleCustomCheckInSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Recorded Arrival Time (24h)
                </label>
                <input
                  type="time"
                  required
                  value={customTimeInput}
                  onChange={(e) => setCustomTimeInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Optional Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Arrived early for sound check setup..."
                  value={customTimeNotes}
                  onChange={(e) => setCustomTimeNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingCustomCheckIn}
                  onClick={() => setCustomTimeTargetMember(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCustomCheckIn}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-xs"
                >
                  {isSubmittingCustomCheckIn ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Check-In</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </AppleModal>

      {/* Create Attendance Session Modal */}
      <AppleModal
        isOpen={isNewSessionOpen}
        onClose={() => {
          if (!isCreatingSession) setIsNewSessionOpen(false);
        }}
        maxWidthClass="max-w-lg"
        ariaLabel="Create Attendance Session"
        disableBackdropClose={isCreatingSession}
      >
        <div className="p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Create Attendance Session
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Choose one of {activeChurch?.name}&apos;s saved church timings or configure a custom session time.
          </p>

            {/* Saved Church Timings Presets */}
            {(activeChurch?.serviceTimings || []).length > 0 && (
              <div className="mt-3 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Saved Church Timings
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeChurch?.serviceTimings.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setNewSessionName(t.label);
                        setNewSessionStart(t.startTime);
                        setNewSessionDoors(t.doorsOpenTime);
                        setNewSessionLocation(t.location || activeChurch.location || 'Main Sanctuary');
                        setSaveAsChurchTiming(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        newSessionName === t.label && newSessionStart === t.startTime
                          ? 'bg-blue-50 border-blue-300 text-blue-700'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-200'
                      }`}
                    >
                      {t.label} · {formatTime12h(t.startTime)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleCreateSessionSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Session Name *
                </label>
                <input
                  type="text"
                  required
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newSessionDate}
                    onChange={(e) => setNewSessionDate(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Doors Open
                  </label>
                  <input
                    type="time"
                    required
                    value={newSessionDoors}
                    onChange={(e) => setNewSessionDoors(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Service Start
                  </label>
                  <input
                    type="time"
                    required
                    value={newSessionStart}
                    onChange={(e) => setNewSessionStart(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sanctuary / Location
                </label>
                <input
                  type="text"
                  value={newSessionLocation}
                  onChange={(e) => setNewSessionLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              {isChurchAdmin && (
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium pt-1">
                  <input
                    type="checkbox"
                    checked={saveAsChurchTiming}
                    onChange={(e) => setSaveAsChurchTiming(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-600"
                  />
                  <span>Also save this timing to my church&apos;s recurring service timings</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isCreatingSession}
                  onClick={() => setIsNewSessionOpen(false)}
                  className="px-3.5 py-2 font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 rounded-lg disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-xs"
                >
                  {isCreatingSession ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create &amp; Activate</span>
                  )}
                </button>
              </div>
            </form>
        </div>
      </AppleModal>
    </div>
  );
};
