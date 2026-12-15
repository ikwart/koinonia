import React, { useState, useEffect, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Search,
  CheckCircle2,
  Clock,
  UserCheck,
  UserPlus,
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  Sparkles,
  AlertCircle,
  Building2,
} from 'lucide-react';
import { ChurchMember, PunctualityStatus } from '../types/church';

interface CheckInStationProps {
  onOpenAddMember: () => void;
  onOpenMemberProfile: (member: ChurchMember) => void;
}

export const CheckInStation: React.FC<CheckInStationProps> = ({
  onOpenAddMember,
  onOpenMemberProfile,
}) => {
  const {
    members,
    serviceGroups,
    currentSession,
    todayRecords,
    checkInMember,
    undoCheckIn,
  } = useChurch();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [feedbackMessage, setFeedbackMessage] = useState<{
    text: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  // Custom check-in time modal state
  const [customTimeTargetMember, setCustomTimeTargetMember] = useState<ChurchMember | null>(null);
  const [customTimeInput, setCustomTimeInput] = useState('');
  const [customTimeNotes, setCustomTimeNotes] = useState('');

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Format current live clock
  const timeFormatted = useMemo(() => {
    return currentTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [currentTime]);

  // Calculate service start delta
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

  // Map of checked-in member IDs for O(1) lookups
  const checkedInMap = useMemo(() => {
    const map = new Map<string, typeof todayRecords[0]>();
    todayRecords.forEach(r => map.set(r.memberId, r));
    return map;
  }, [todayRecords]);

  // Filtered members list
  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      if (!m.isActive) return false;
      if (selectedGroupFilter !== 'all' && m.groupId !== selectedGroupFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [members, selectedGroupFilter, searchQuery]);

  // Stats for the active filter
  const filterStats = useMemo(() => {
    const total = filteredMembers.length;
    const checked = filteredMembers.filter(m => checkedInMap.has(m.id)).length;
    return {
      total,
      checked,
      percentage: total > 0 ? Math.round((checked / total) * 100) : 0,
    };
  }, [filteredMembers, checkedInMap]);

  // Handle instant 1-tap check-in
  const handleQuickCheckIn = (member: ChurchMember) => {
    const res = checkInMember(member.id, {
      method: 'Usher Station',
    });

    if (res.success) {
      setFeedbackMessage({ text: res.message, type: 'success' });
    } else {
      setFeedbackMessage({ text: res.message, type: 'info' });
    }

    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // Handle custom retroactive check-in
  const handleCustomCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTimeTargetMember || !customTimeInput) return;

    const res = checkInMember(customTimeTargetMember.id, {
      customTimeStr: customTimeInput,
      method: 'Admin Manual',
      notes: customTimeNotes,
    });

    if (res.success) {
      setFeedbackMessage({ text: res.message, type: 'success' });
    } else {
      setFeedbackMessage({ text: res.message, type: 'info' });
    }

    setCustomTimeTargetMember(null);
    setCustomTimeInput('');
    setCustomTimeNotes('');
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // Helper for punctuality styling (Clean text labels paired with subtle dot indicator)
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
          <span className="text-xs font-medium text-sky-700 dark:text-sky-300 tabular-nums">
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Sanctuary Door Usher Station</span>
              <span aria-hidden="true">·</span>
              <span>{currentSession.name}</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Member Arrival & Check-In Desk
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Record real-time arrivals. Punctuality is benchmarked against group duty call times.
            </p>
          </div>

          {/* Sanctuary Digital Clock & Service Countdown */}
          <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 shrink-0">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Sanctuary Time</span>
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-50 tracking-tight tabular-nums">
                {timeFormatted}
              </div>
            </div>
            <div className="h-9 w-px bg-slate-200 dark:bg-slate-700" />
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Service {currentSession.startTime} AM
              </div>
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                {serviceStartStatus.label}
              </div>
            </div>
          </div>
        </div>

        {/* Feedback Alert if active */}
        {feedbackMessage && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium flex items-center justify-between ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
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

      {/* Main Two-Column Layout: Search & Member Roster (Left 8 cols) + Live Arrivals Feed (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Filter Controls & Members Grid */}
        <div className="lg:col-span-8 space-y-4">
          {/* Search Bar & Action Buttons */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search member name, code (e.g. KP-1006), or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 dark:focus:ring-amber-400 transition-all"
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

              <button
                onClick={onOpenAddMember}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Member</span>
              </button>
            </div>

            {/* Service Group Segmented Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              <button
                onClick={() => setSelectedGroupFilter('all')}
                className={`px-3 py-1.5 font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  selectedGroupFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All Groups ({members.length})
              </button>
              {serviceGroups.map((g) => {
                const groupCount = members.filter(m => m.groupId === g.id).length;
                return (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGroupFilter(g.id)}
                    className={`px-3 py-1.5 font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      selectedGroupFilter === g.id
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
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
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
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
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
                <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No church members found
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Try adjusting your search criteria or register this individual as a new church member.
                </p>
                <button
                  onClick={onOpenAddMember}
                  className="mt-4 px-3.5 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-lg hover:bg-amber-100 transition-colors"
                >
                  Register New Member
                </button>
              </div>
            ) : (
              filteredMembers.map((member) => {
                const record = checkedInMap.get(member.id);
                const isChecked = !!record;
                const group = serviceGroups.find(g => g.id === member.groupId);

                return (
                  <div
                    key={member.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isChecked
                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {/* Member Details */}
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                          isChecked
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {member.fullName
                          .split(' ')
                          .map(n => n[0])
                          .join('')
                          .substring(0, 2)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => onOpenMemberProfile(member)}
                            className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-700 dark:hover:text-amber-400 transition-colors text-left truncate"
                          >
                            {member.fullName}
                          </button>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {member.memberCode}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {group?.name || 'General'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{member.roleInGroup}</span>
                          <span aria-hidden="true">·</span>
                          <span>Call: {group?.callTimeMinutesBefore || 0}m before</span>
                        </div>
                      </div>
                    </div>

                    {/* Check-In Status & Action Buttons */}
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
                            onClick={() => undoCheckIn(record.id)}
                            title="Undo this check-in"
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          {/* Retroactive Time Option Button */}
                          <button
                            onClick={() => {
                              setCustomTimeTargetMember(member);
                              const now = new Date();
                              const hh = String(now.getHours()).padStart(2, '0');
                              const mm = String(now.getMinutes()).padStart(2, '0');
                              setCustomTimeInput(`${hh}:${mm}`);
                            }}
                            title="Set retroactive arrival time"
                            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>

                          {/* Instant 1-Tap Check-In */}
                          <button
                            onClick={() => handleQuickCheckIn(member)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Check In</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Live Arrival Stream & Door Queue Log */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Live Arrival Log
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest members entering the sanctuary
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {todayRecords.length} Logged
              </span>
            </div>

            {/* List of checked in records */}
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
      {customTimeTargetMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-md w-full shadow-xl">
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
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Optional Pastoral or Usher Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Arrived early for sound check setup..."
                  value={customTimeNotes}
                  onChange={(e) => setCustomTimeNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCustomTimeTargetMember(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 rounded-lg shadow-sm"
                >
                  Save Check-In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
