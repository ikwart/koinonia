import React, { useState, useMemo, useEffect } from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import { Sliders } from 'lucide-react';
import { ServiceGroup, ChurchMember } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { AppleModal } from './MotionPrimitives';
import { ProgressRing, EmptyStateIllustration } from './SoftMotion';
import { getGroupVisualTheme, GroupSvgScene, GroupSceneKind, GROUP_THEME_PRESETS } from './GroupVisuals';

interface GroupAttendanceViewProps {
  onOpenMemberProfile: (member: ChurchMember) => void;
}

export const GroupAttendanceView: React.FC<GroupAttendanceViewProps> = ({
  onOpenMemberProfile,
}) => {
  const {
    serviceGroups,
    members,
    todayRecords,
    currentSession,
    updateGroupCallTime,
    checkInMember,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canManageGroups = isChurchAdmin || isSuperAdmin;

  const [selectedGroupId, setSelectedGroupId] = useState<string>(serviceGroups[0]?.id || '');
  const [editingCallTimeGroup, setEditingCallTimeGroup] = useState<ServiceGroup | null>(null);
  const [newCallMinutes, setNewCallMinutes] = useState<number>(30);
  const [checkingInMemberId, setCheckingInMemberId] = useState<string | null>(null);
  const [groupFeedback, setGroupFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!serviceGroups.some(g => g.id === selectedGroupId) && serviceGroups[0]) {
      setSelectedGroupId(serviceGroups[0].id);
    }
  }, [serviceGroups, selectedGroupId]);

  const groupMetrics = useMemo(() => {
    const [sH, sM] = currentSession.startTime.split(':').map(Number);
    const serviceMinutes = sH * 60 + sM;

    return serviceGroups.map((group) => {
      const groupMembers = members.filter(m => m.groupId === group.id && m.isActive);
      const records = todayRecords.filter(r => r.groupId === group.id);

      const targetDutyMinutes = serviceMinutes - group.callTimeMinutesBefore;
      const targetDutyH = Math.floor(targetDutyMinutes / 60);
      const targetDutyM = targetDutyMinutes % 60;
      const ampm = targetDutyH >= 12 ? 'PM' : 'AM';
      const displayH = targetDutyH % 12 === 0 ? 12 : targetDutyH % 12;
      const targetCallFormatted = `${String(displayH).padStart(2, '0')}:${String(targetDutyM).padStart(2, '0')} ${ampm}`;

      const total = groupMembers.length;
      const checkedCount = records.length;
      const attendancePct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;

      const earlyCount = records.filter(r => r.punctualityStatus === 'early').length;
      const onTimeCount = records.filter(r => r.punctualityStatus === 'on-time').length;
      const lateCount = records.filter(
        r => r.punctualityStatus === 'late-mild' || r.punctualityStatus === 'late-severe'
      ).length;

      const onTimeTotal = earlyCount + onTimeCount;
      const punctualityPct = checkedCount > 0 ? Math.round((onTimeTotal / checkedCount) * 100) : 0;

      let avgTimeFormatted = 'N/A';
      let avgDiffMins = 0;
      if (checkedCount > 0) {
        avgDiffMins = Math.round(
          records.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / checkedCount
        );
        const avgActualMinutes = targetDutyMinutes + avgDiffMins;
        const avgH = Math.floor(avgActualMinutes / 60);
        const avgM = Math.abs(avgActualMinutes % 60);
        const avgAmpm = avgH >= 12 ? 'PM' : 'AM';
        const avgDisplayH = avgH % 12 === 0 ? 12 : avgH % 12;
        avgTimeFormatted = `${String(avgDisplayH).padStart(2, '0')}:${String(avgM).padStart(2, '0')} ${avgAmpm}`;
      }

      return {
        group,
        total,
        checkedCount,
        attendancePct,
        targetCallFormatted,
        earlyCount,
        onTimeCount,
        lateCount,
        punctualityPct,
        avgTimeFormatted,
        avgDiffMins,
      };
    });
  }, [serviceGroups, members, todayRecords, currentSession]);

  const activeGroupData = useMemo(() => {
    return groupMetrics.find(g => g.group.id === selectedGroupId) || groupMetrics[0];
  }, [groupMetrics, selectedGroupId]);

  const activeGroupMembers = useMemo(() => {
    const activeId = activeGroupData?.group.id;
    return activeId ? members.filter(m => m.groupId === activeId && m.isActive) : [];
  }, [members, activeGroupData]);

  const handleSaveCallTime = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCallTimeGroup) return;
    updateGroupCallTime(editingCallTimeGroup.id, Number(newCallMinutes));
    setEditingCallTimeGroup(null);
  };

  const handleGroupMemberCheckIn = async (memberId: string) => {
    if (checkingInMemberId) return;
    setCheckingInMemberId(memberId);
    setGroupFeedback(null);
    try {
      const res = await checkInMember(memberId);
      setGroupFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
      setTimeout(() => setGroupFeedback(null), 4000);
    } finally {
      setCheckingInMemberId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="apple-card p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Departmental Categorization</span>
              <span aria-hidden="true">·</span>
              <span>{serviceGroups.length} Service Ministry Groups</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Service Groups Attendance &amp; Duty Punctuality
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Review group-specific attendance quotas, duty call buffer adherence, and roster readiness.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Service Start:</span>
            <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold">
              {formatTime12h(currentSession.startTime)}
            </span>
            <span aria-hidden="true">·</span>
            <span>Total Rostered: {members.length}</span>
          </div>
        </div>

        {groupFeedback && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium border flex items-center justify-between ${
              groupFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            }`}
          >
            <span>{groupFeedback.text}</span>
            <button onClick={() => setGroupFeedback(null)} className="hover:underline">
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Grid of Service Group Performance Cards */}
      {groupMetrics.length === 0 ? (
        <div className="soft-card p-10 text-center space-y-2.5">
          <EmptyStateIllustration variant="groups" className="w-28 h-24" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            No service groups configured yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Create ministry teams in Manage Groups to track call times and departmental turnout.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {groupMetrics.map((gm, idx) => {
            const isSelected = gm.group.id === activeGroupData?.group.id;
            const validOverride =
              gm.group.colorTheme && gm.group.colorTheme in GROUP_THEME_PRESETS
                ? (gm.group.colorTheme as GroupSceneKind)
                : gm.group.colorTheme === 'constellation'
                ? 'constellation'
                : 'auto';
            const theme = getGroupVisualTheme(gm.group.name, gm.group.category, validOverride);

            return (
              <div
                key={gm.group.id}
                onClick={() => setSelectedGroupId(gm.group.id)}
                style={
                  {
                    '--stagger-idx': Math.min(idx, 8),
                    ...(isSelected
                      ? {
                          borderColor: theme.accent,
                          boxShadow: `0 12px 32px -12px ${theme.accent}45`,
                        }
                      : {}),
                  } as React.CSSProperties
                }
                className={`grp-card stagger-item cursor-pointer rounded-[20px] overflow-hidden transition-all duration-300 border text-left flex flex-col justify-between hover:-translate-y-0.5 bg-white dark:bg-[#171d27] ${
                  isSelected
                    ? 'shadow-lg'
                    : 'border-slate-200/80 dark:border-white/[0.08] shadow-[0_8px_30px_rgba(15,23,42,0.03)]'
                }`}
              >
                <div className="relative h-[78px] w-full overflow-hidden border-b border-slate-900/[0.05] dark:border-white/[0.06]">
                  <GroupSvgScene theme={theme} active={isSelected} />
                  {canManageGroups && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCallTimeGroup(gm.group);
                        setNewCallMinutes(gm.group.callTimeMinutesBefore);
                      }}
                      title="Adjust duty arrival call time"
                      className="absolute top-2 right-2 z-20 p-1.5 rounded-full bg-white/85 text-slate-600 hover:text-slate-900 shadow-xs transition-colors"
                    >
                      <Sliders className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm tracking-tight leading-snug text-slate-900 dark:text-slate-100 truncate">
                      {gm.group.name}
                    </h3>
                    <div className="text-[11px] mt-0.5 text-slate-500 dark:text-slate-400">
                      Call: {gm.targetCallFormatted} ({gm.group.callTimeMinutesBefore}m)
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xl font-bold font-mono tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
                          {gm.checkedCount}/{gm.total}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {gm.punctualityPct}% on time
                        </div>
                      </div>

                      <ProgressRing
                        value={gm.attendancePct}
                        size={44}
                        strokeWidth={4.5}
                        colorClass="text-[#4f5bd5] dark:text-indigo-400"
                        label={`${gm.attendancePct}%`}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] text-[11px] flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span className="truncate">Lead: {gm.group.leadName}</span>
                    <span className="font-mono tabular-nums">{gm.avgTimeFormatted}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Group Detail Section */}
      {activeGroupData && (
        <div className="apple-card p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {activeGroupData.group.name} Roster &amp; Duty Performance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeGroupData.group.description}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Department Lead: </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activeGroupData.group.leadName}
              </span>
              <span className="text-slate-400 ml-1.5">({activeGroupData.group.leadPhone})</span>
            </div>
          </div>

          {/* Group Specific KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Duty Call Requirement</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {activeGroupData.targetCallFormatted}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {activeGroupData.group.callTimeMinutesBefore} min buffer
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Turnout Rate</div>
              <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {activeGroupData.checkedCount} / {activeGroupData.total} ({activeGroupData.attendancePct}%)
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {activeGroupData.total - activeGroupData.checkedCount} absent/pending
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Average Arrival Time</div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums font-mono">
                {activeGroupData.avgTimeFormatted}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {activeGroupData.avgDiffMins <= 0
                  ? `${Math.abs(activeGroupData.avgDiffMins)}m ahead of duty`
                  : `${activeGroupData.avgDiffMins}m behind duty`}
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Punctuality Score</div>
              <div className="text-base font-bold text-blue-700 dark:text-blue-400 mt-1 tabular-nums font-mono">
                {activeGroupData.punctualityPct}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {activeGroupData.earlyCount} early · {activeGroupData.onTimeCount} on time · {activeGroupData.lateCount} late
              </div>
            </div>
          </div>

          {/* Group Roster Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                  <th className="py-2.5 px-3">Member</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Ministry Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Recorded Arrival</th>
                  <th className="py-2.5 px-3">Variance</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {activeGroupMembers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-400">
                      No active members currently assigned to this service group.
                    </td>
                  </tr>
                ) : (
                  activeGroupMembers.map((member) => {
                    const record = todayRecords.find(r => r.memberId === member.id);
                    const isPresent = !!record;

                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100">
                          <button
                            onClick={() => onOpenMemberProfile(member)}
                            className="inline-flex items-center gap-2.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                          >
                            <MemberAvatar
                              fullName={member.fullName}
                              avatarSeed={member.avatarSeed}
                              churchId={member.churchId}
                              memberId={member.id}
                              isActive={member.isActive}
                              size="xs"
                            />
                            <span>{member.fullName}</span>
                          </button>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 tabular-nums">
                          {member.memberCode}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                          {member.roleInGroup}
                        </td>
                        <td className="py-3 px-3">
                          {isPresent ? (
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Present
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Pending Arrival</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-900 dark:text-slate-100 font-medium">
                          {record ? record.checkInTimeFormatted : '—'}
                        </td>
                        <td className="py-3 px-3">
                          {record ? (
                            <span
                              className={`font-medium tabular-nums ${
                                record.arrivalDifferenceMinutes <= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {record.arrivalDifferenceMinutes <= 0
                                ? `${Math.abs(record.arrivalDifferenceMinutes)}m early`
                                : `+${record.arrivalDifferenceMinutes}m late`}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-500">
                          {record ? record.checkInMethod : '—'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {!isPresent ? (
                            <button
                              disabled={checkingInMemberId === member.id}
                              onClick={() => void handleGroupMemberCheckIn(member.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors"
                            >
                              {checkingInMemberId === member.id ? 'Checking In...' : 'Check In'}
                            </button>
                          ) : (
                            <button
                              onClick={() => onOpenMemberProfile(member)}
                              className="px-2.5 py-1 text-xs font-medium text-blue-600 hover:underline"
                            >
                              View Record
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Group Call Time Modal */}
      <AppleModal
        isOpen={Boolean(editingCallTimeGroup)}
        onClose={() => setEditingCallTimeGroup(null)}
        maxWidthClass="max-w-md"
        ariaLabel="Configure Duty Arrival Buffer"
      >
        {editingCallTimeGroup && (
          <div className="p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Configure Duty Arrival Buffer
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Set expected minutes before service start ({formatTime12h(currentSession.startTime)}) for{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {editingCallTimeGroup.name}
              </strong>
              .
            </p>

            <form onSubmit={handleSaveCallTime} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Minutes Before Service Start
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="120"
                    required
                    value={newCallMinutes}
                    onChange={(e) => setNewCallMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span className="text-xs text-slate-500 shrink-0 font-medium">Minutes</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Example: a 45-minute buffer expects this team 45 minutes prior to {formatTime12h(currentSession.startTime)}.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCallTimeGroup(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Save Call Time
                </button>
              </div>
            </form>
          </div>
        )}
      </AppleModal>
    </div>
  );
};
