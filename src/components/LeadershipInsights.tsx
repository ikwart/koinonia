import React, { useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import {
  Sparkles,
  Download,
  Printer,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { SpotlightCard, ProgressRing, useCountUp } from './SoftMotion';

interface LeadershipInsightsProps {
  onOpenReportModal: () => void;
}

export const LeadershipInsights: React.FC<LeadershipInsightsProps> = ({
  onOpenReportModal,
}) => {
  const {
    todayRecords,
    members,
    serviceGroups,
    currentSession,
    historicalSundays,
    aiReport,
    aiReportError,
    isGeneratingReport,
    generateAIReport,
    exportAttendanceCSV,
  } = useChurch();

  const totalRostered = members.filter(m => m.isActive).length;
  const totalPresent = todayRecords.length;
  const attendanceRate = totalRostered > 0 ? Math.round((totalPresent / totalRostered) * 100) : 0;

  const earlyRecords = todayRecords.filter(r => r.punctualityStatus === 'early');
  const onTimeRecords = todayRecords.filter(r => r.punctualityStatus === 'on-time');
  const mildLateRecords = todayRecords.filter(r => r.punctualityStatus === 'late-mild');
  const severeLateRecords = todayRecords.filter(r => r.punctualityStatus === 'late-severe');

  const onTimeOrEarlyCount = earlyRecords.length + onTimeRecords.length;
  const punctualityRate = totalPresent > 0 ? Math.round((onTimeOrEarlyCount / totalPresent) * 100) : 0;

  const animatedPresent = useCountUp(totalPresent);
  const animatedPunctuality = useCountUp(punctualityRate);
  const animatedEarly = useCountUp(earlyRecords.length);
  const animatedLate = useCountUp(mildLateRecords.length + severeLateRecords.length);

  const arrivalWaves = useMemo(() => {
    const [startH, startM] = currentSession.startTime.split(':').map(Number);
    const serviceStartMins = (Number.isNaN(startH) ? 8 : startH) * 60 + (Number.isNaN(startM) ? 0 : startM);

    const minsToLabel = (totalMins: number) => {
      const normalized = ((totalMins % 1440) + 1440) % 1440;
      const h = Math.floor(normalized / 60);
      const m = normalized % 60;
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      return `${String(displayHour).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
    };

    const buckets = [
      { id: 'b1', label: `Before ${minsToLabel(serviceStartMins - 45)}`, sublabel: 'Early Setup Crew', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b2', label: `${minsToLabel(serviceStartMins - 45)} - ${minsToLabel(serviceStartMins - 30)}`, sublabel: 'Choir & Protocols', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b3', label: `${minsToLabel(serviceStartMins - 30)} - ${minsToLabel(serviceStartMins - 15)}`, sublabel: 'Elders & Early Arrivers', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b4', label: `${minsToLabel(serviceStartMins - 15)} - ${minsToLabel(serviceStartMins)}`, sublabel: 'Main Congregational Wave', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b5', label: `${minsToLabel(serviceStartMins)} - ${minsToLabel(serviceStartMins + 15)}`, sublabel: 'Opening Praise / Welcome', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b6', label: `${minsToLabel(serviceStartMins + 15)} - ${minsToLabel(serviceStartMins + 30)}`, sublabel: 'Sermon Transition', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b7', label: `After ${minsToLabel(serviceStartMins + 30)}`, sublabel: 'Late Arrivals', count: 0, volunteers: 0, congregation: 0 },
    ];

    todayRecords.forEach(r => {
      const parts = r.checkInTimeFormatted.split(' ');
      const timeParts = parts[0].split(':').map(Number);
      const isPM = parts[1] === 'PM';
      let hour = timeParts[0];
      const min = timeParts[1];
      if (isPM && hour !== 12) hour += 12;
      if (!isPM && hour === 12) hour = 0;

      const totalMins = hour * 60 + min;
      const isVolunteer = r.groupId !== 'general' && !r.groupId.endsWith('-general');

      let bucketIdx = 0;
      if (totalMins < serviceStartMins - 45) bucketIdx = 0;
      else if (totalMins < serviceStartMins - 30) bucketIdx = 1;
      else if (totalMins < serviceStartMins - 15) bucketIdx = 2;
      else if (totalMins < serviceStartMins) bucketIdx = 3;
      else if (totalMins < serviceStartMins + 15) bucketIdx = 4;
      else if (totalMins < serviceStartMins + 30) bucketIdx = 5;
      else bucketIdx = 6;

      buckets[bucketIdx].count += 1;
      if (isVolunteer) {
        buckets[bucketIdx].volunteers += 1;
      } else {
        buckets[bucketIdx].congregation += 1;
      }
    });

    const maxCount = Math.max(...buckets.map(b => b.count), 1);
    return buckets.map(b => ({
      ...b,
      heightPct: Math.round((b.count / maxCount) * 100),
    }));
  }, [todayRecords, currentSession.startTime]);

  const groupRankings = useMemo(() => {
    return serviceGroups
      .map(group => {
        const gMembers = members.filter(m => m.groupId === group.id && m.isActive);
        const gRecords = todayRecords.filter(r => r.groupId === group.id);
        const onTime = gRecords.filter(
          r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
        );
        const attendancePct =
          gMembers.length > 0 ? Math.round((gRecords.length / gMembers.length) * 100) : 0;
        const punctualityPct =
          gRecords.length > 0 ? Math.round((onTime.length / gRecords.length) * 100) : 0;

        return {
          group,
          total: gMembers.length,
          present: gRecords.length,
          attendancePct,
          punctualityPct,
        };
      })
      .sort((a, b) => b.punctualityPct - a.punctualityPct);
  }, [serviceGroups, members, todayRecords]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="soft-card p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Executive Pastoral Review</span>
              <span aria-hidden="true">·</span>
              <span>Sunday Trends &amp; Punctuality Intelligence</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Sanctuary Attendance &amp; Arrival Insights
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Comprehensive analytics for the Senior Pastor, Executive Board, and Department Heads.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportAttendanceCSV()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sunday Brief</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SpotlightCard
          style={{ '--stagger-idx': 0 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sanctuary Turnout
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {animatedPresent}{' '}
            <span className="text-sm text-slate-400 font-sans font-normal">/ {totalRostered}</span>
          </div>
          <div className="text-xs text-[#2f8567] dark:text-emerald-400 font-medium mt-1">
            {attendanceRate}% roster attendance
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 1 } as React.CSSProperties}
          className="stagger-item p-4 flex items-center justify-between gap-2"
        >
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Duty Punctuality Rate
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#4f5bd5] dark:text-indigo-400 mt-1 tabular-nums">
              {animatedPunctuality}%
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {onTimeOrEarlyCount} on-time or early
            </div>
          </div>
          <ProgressRing
            value={punctualityRate}
            size={50}
            strokeWidth={5}
            colorClass="text-[#4f5bd5] dark:text-indigo-400"
            label={`${punctualityRate}%`}
          />
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 2 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Early Sanctuary Arrivals
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#2f8567] dark:text-emerald-400 mt-1 tabular-nums">
            {animatedEarly}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            &gt;10 min prior to duty buffer
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 3 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Late Arrivals
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#b46d25] dark:text-amber-400 mt-1 tabular-nums">
            {animatedLate}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {severeLateRecords.length} more than 15m after start
          </div>
        </SpotlightCard>
      </div>

      {/* Arrival Wave Distribution Chart */}
      <div className="soft-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Sanctuary Arrival Timeline &amp; Inflow Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tracks the time waves when church members and ministry volunteers enter the church.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-indigo-600" />
              <span>Ministry Volunteers</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-blue-500" />
              <span>General Congregation</span>
            </div>
          </div>
        </div>

        <div className="pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-48">
            {arrivalWaves.map((wave) => (
              <div key={wave.id} className="flex flex-col items-center h-full justify-end group">
                <div className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mb-1 tabular-nums">
                  {wave.count > 0 ? wave.count : ''}
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-md overflow-hidden flex flex-col justify-end h-36">
                  {wave.count > 0 && (
                    <div
                      className="w-full transition-all duration-500 flex flex-col justify-end"
                      style={{ height: `${wave.heightPct}%` }}
                    >
                      {wave.volunteers > 0 && (
                        <div
                          className="w-full bg-indigo-600 hover:bg-indigo-500 transition-colors"
                          style={{ height: `${(wave.volunteers / wave.count) * 100}%` }}
                          title={`${wave.volunteers} volunteers`}
                        />
                      )}
                      {wave.congregation > 0 && (
                        <div
                          className="w-full bg-blue-500 hover:opacity-90 transition-opacity"
                          style={{ height: `${(wave.congregation / wave.count) * 100}%` }}
                          title={`${wave.congregation} congregation members`}
                        />
                      )}
                    </div>
                  )}
                </div>

                <div className="text-center mt-2 w-full">
                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {wave.label}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate hidden sm:block">
                    {wave.sublabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1">
          <span>Service Opening at {formatTime12h(currentSession.startTime)}</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Evaluated relative to church service start
          </span>
        </div>
      </div>

      {/* Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Service Groups Punctuality Ranking
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Evaluated against each group's required call-time buffer
            </p>
          </div>

          <div className="space-y-3">
            {groupRankings.map((gr, idx) => (
              <div
                key={gr.group.id}
                className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 font-mono font-bold text-slate-400 text-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {gr.group.name}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                      Call buffer: {gr.group.callTimeMinutesBefore}m before service
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-right">
                  <div>
                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {gr.present}/{gr.total}
                    </div>
                    <div className="text-[11px] text-slate-400">{gr.attendancePct}% present</div>
                  </div>

                  <div className="w-20 text-right">
                    <div
                      className={`font-mono font-bold tabular-nums ${
                        gr.punctualityPct >= 80
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : gr.punctualityPct >= 60
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {gr.punctualityPct}%
                    </div>
                    <div className="text-[11px] text-slate-400">Punctual</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Punctuality Breakdown
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                <div className="text-emerald-800 dark:text-emerald-300 font-medium">Early Arrivals</div>
                <div className="text-xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1 tabular-nums">
                  {earlyRecords.length}
                </div>
                <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400 mt-0.5">
                  &gt;10m before call time
                </div>
              </div>

              <div className="p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40">
                <div className="text-blue-800 dark:text-blue-300 font-medium">On-Time Arrivals</div>
                <div className="text-xl font-bold font-mono text-blue-900 dark:text-blue-100 mt-1 tabular-nums">
                  {onTimeRecords.length}
                </div>
                <div className="text-[11px] text-blue-700/80 dark:text-blue-400 mt-0.5">
                  Within ±10m of call time
                </div>
              </div>

              <div className="p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40">
                <div className="text-amber-800 dark:text-amber-300 font-medium">Mild Delay</div>
                <div className="text-xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1 tabular-nums">
                  {mildLateRecords.length}
                </div>
                <div className="text-[11px] text-amber-700/80 dark:text-amber-400 mt-0.5">
                  11 to 25 mins behind
                </div>
              </div>

              <div className="p-3 rounded-lg bg-rose-50/60 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40">
                <div className="text-rose-800 dark:text-rose-300 font-medium">Significant Delay</div>
                <div className="text-xl font-bold font-mono text-rose-900 dark:text-rose-100 mt-1 tabular-nums">
                  {severeLateRecords.length}
                </div>
                <div className="text-[11px] text-rose-700/80 dark:text-rose-400 mt-0.5">
                  &gt;25 mins behind
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Past Sundays Trend Review
              </h2>
              <span className="text-xs text-slate-400">Last 5 Services</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {historicalSundays.map((h) => (
                <div key={h.date} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{h.date}</div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      {h.serviceName}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {h.totalPresent}/{h.totalExpected} present (
                      {Math.round((h.totalPresent / h.totalExpected) * 100)}%)
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {h.punctualityRate}% punctuality
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pastoral Leadership Brief */}
      <div className="bg-gradient-to-br from-blue-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border border-blue-200/80 dark:border-slate-700 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Pastoral Leadership Brief
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Automated synthesis of group punctuality dynamics, arrival bottlenecks, and pastoral recommendations.
              </p>
            </div>
          </div>

          <button
            onClick={generateAIReport}
            disabled={isGeneratingReport}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-all shadow-xs whitespace-nowrap shrink-0"
          >
            {isGeneratingReport ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Synthesizing Insights...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-blue-100" />
                <span>{aiReport ? 'Regenerate Brief' : 'Generate Pastoral Brief'}</span>
              </>
            )}
          </button>
        </div>

        {aiReportError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{aiReportError}</span>
          </div>
        )}

        {aiReport ? (
          <div className="mt-4 pt-4 border-t border-blue-100 dark:border-slate-800 space-y-4 text-xs">
            <div className="bg-white/90 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 leading-relaxed">
              <strong className="text-slate-900 dark:text-white block mb-1 text-sm">
                Executive Synthesis
              </strong>
              {aiReport.summary}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/90 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Key Strengths &amp; Commendations</span>
                </div>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600 dark:text-slate-300">
                  {aiReport.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-white/90 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-sm">
                  <AlertCircle className="w-4 h-4 text-blue-600" />
                  <span>Identified Arrival Bottlenecks</span>
                </div>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600 dark:text-slate-300">
                  {aiReport.bottlenecks.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-blue-50/70 dark:bg-slate-800/90 p-4 rounded-lg border border-blue-200/60 dark:border-slate-700 space-y-2">
              <div className="font-bold text-blue-950 dark:text-blue-200 text-sm">
                Pastoral Action Steps for Department Leaders
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {aiReport.pastoralRecommendations.map((rec, i) => (
                  <div
                    key={i}
                    className="p-3 bg-white dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  >
                    <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">
                      Action #{i + 1}
                    </span>
                    {rec}
                  </div>
                ))}
              </div>
            </div>

            <div className="text-right text-[11px] text-slate-400">
              Brief generated at {aiReport.generatedAt}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-slate-800/40 rounded-lg border border-dashed border-blue-200 dark:border-slate-700">
            Click "Generate Pastoral Brief" to run an automated attendance evaluation for today's service.
          </div>
        )}
      </div>
    </div>
  );
};
