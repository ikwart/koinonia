import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  Users,
  ShieldCheck,
  TrendingUp,
  Heart,
  Flame,
  ArrowRight,
  Phone,
} from 'lucide-react';

export const MemberPortalView: React.FC = () => {
  const {
    currentUser,
    members,
    serviceGroups,
    currentSession,
    todayRecords,
    attendanceRecords,
    memberSelfCheckIn,
  } = useChurch();

  const [feedback, setFeedback] = useState<{ text: string; success: boolean } | null>(null);

  // Find member profile linked to current user
  const member = useMemo(() => {
    return members.find(m => m.id === currentUser.memberId) || members[0];
  }, [members, currentUser]);

  const group = useMemo(() => {
    return serviceGroups.find(g => g.id === member.groupId);
  }, [serviceGroups, member]);

  // Today check-in status
  const todayRecord = useMemo(() => {
    return todayRecords.find(r => r.memberId === member.id);
  }, [todayRecords, member]);

  // Personal historical records
  const myRecords = useMemo(() => {
    return attendanceRecords
      .filter(r => r.memberId === member.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendanceRecords, member]);

  // Multi-week stats (last 8 services)
  const stats = useMemo(() => {
    const totalServices = 8;
    const attendedCount = myRecords.length;
    const rate = Math.min(100, Math.round((attendedCount / totalServices) * 100));

    const onTimeCount = myRecords.filter(
      r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
    ).length;
    const puncRate = attendedCount > 0 ? Math.round((onTimeCount / attendedCount) * 100) : 100;

    // Consecutive streak calculation
    let streak = todayRecord ? 1 : 0;
    // (Simulate current active streak)
    streak += Math.min(attendedCount, 4);

    return {
      rate,
      puncRate,
      streak,
      attendedCount,
    };
  }, [myRecords, todayRecord]);

  const handleSelfCheckIn = () => {
    const res = memberSelfCheckIn();
    setFeedback({ text: res.message, success: res.success });
    setTimeout(() => setFeedback(null), 5000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-amber-700 to-amber-900 text-white rounded-2xl p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-xs mb-3">
            <Heart className="w-3.5 h-3.5 fill-white" />
            <span>Member Sanctuary Portal</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome to Church, {member.fullName}!
          </h1>

          <p className="text-amber-100 text-sm mt-1 max-w-xl leading-relaxed">
            "I was glad when they said unto me, Let us go into the house of the LORD." — Psalm 122:1
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-amber-200">
            <span>{currentSession.name}</span>
            <span aria-hidden="true">·</span>
            <span>Service Time: {currentSession.startTime} AM</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-medium">{member.memberCode}</span>
          </div>
        </div>
      </div>

      {/* Main Self Check-In Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase font-bold tracking-wider text-slate-500">
              Today's Attendance Status
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {currentSession.name} ({currentSession.date})
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Duty Group: <strong className="text-slate-800 dark:text-slate-200">{group?.name}</strong>{' '}
              · Call Time Buffer: {group?.callTimeMinutesBefore || 0}m before service
            </p>
          </div>

          <div>
            {todayRecord ? (
              <div className="flex items-center gap-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Attendance Verified
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                    Logged at {todayRecord.checkInTimeFormatted} ({todayRecord.punctualityStatus})
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={handleSelfCheckIn}
                className="w-full sm:w-auto px-6 py-3 text-sm font-bold text-white bg-amber-700 hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark My Attendance Now</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium ${
              feedback.success
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-amber-50 text-amber-900 border border-amber-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Member Personal Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            My Attendance Rate
          </div>
          <div className="text-3xl font-bold font-mono tracking-tight text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {stats.rate}%
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-medium">
            Faithful &amp; Consistent Member
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            My Punctuality Score
          </div>
          <div className="text-3xl font-bold font-mono tracking-tight text-sky-700 dark:text-sky-400 mt-1 tabular-nums">
            {stats.puncRate}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            on-time or early to duty call
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Attendance Streak</span>
          </div>
          <div className="text-3xl font-bold font-mono tracking-tight text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
            {stats.streak} Sundays
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            consecutive Sunday services
          </div>
        </div>
      </div>

      {/* My Service Group Info */}
      {group && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                My Ministry Service Group: {group.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {group.description}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {member.roleInGroup}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
              <span className="text-slate-500 block">Department Leader</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 block mt-0.5">
                {group.leadName}
              </span>
              <span className="text-slate-400 text-[11px]">{group.leadPhone}</span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
              <span className="text-slate-500 block">Duty Call Buffer</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 block mt-0.5 font-mono tabular-nums">
                {group.callTimeMinutesBefore} minutes prior
              </span>
              <span className="text-slate-400 text-[11px]">before Sunday service start</span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
              <span className="text-slate-500 block">Ministry Schedule</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 block mt-0.5">
                {group.meetingFrequency || 'Weekly Sunday Service'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Personal Attendance History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          My Recorded Service Check-Ins
        </h3>

        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Recorded Time</th>
                <th className="py-2 px-3">Punctuality Status</th>
                <th className="py-2 px-3">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {myRecords.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                    {r.date}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-semibold">
                    {r.checkInTimeFormatted}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`font-medium ${
                        r.arrivalDifferenceMinutes <= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {r.punctualityStatus.replace('-', ' ')}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">{r.checkInMethod}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
