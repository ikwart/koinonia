import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Sparkles,
  Users,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Download,
  Printer,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { HistoricalSundaySummary, AIInsightReport } from '../types/church';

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
    isGeneratingReport,
    generateAIReport,
    exportAttendanceCSV,
  } = useChurch();

  const [selectedHistoricalDate, setSelectedHistoricalDate] = useState<string | null>(null);

  // Overall attendance calculations
  const totalRostered = members.filter(m => m.isActive).length;
  const totalPresent = todayRecords.length;
  const attendanceRate = totalRostered > 0 ? Math.round((totalPresent / totalRostered) * 100) : 0;

  const earlyRecords = todayRecords.filter(r => r.punctualityStatus === 'early');
  const onTimeRecords = todayRecords.filter(r => r.punctualityStatus === 'on-time');
  const mildLateRecords = todayRecords.filter(r => r.punctualityStatus === 'late-mild');
  const severeLateRecords = todayRecords.filter(r => r.punctualityStatus === 'late-severe');

  const onTimeOrEarlyCount = earlyRecords.length + onTimeRecords.length;
  const punctualityRate = totalPresent > 0 ? Math.round((onTimeOrEarlyCount / totalPresent) * 100) : 0;

  // Arrival Wave Intervals (15-min buckets based on checkInTimestamp)
  const arrivalWaves = useMemo(() => {
    // 7 intervals: <07:15, 07:15-07:30, 07:30-07:45, 07:45-08:00, 08:00-08:15, 08:15-08:30, >08:30
    const buckets = [
      { id: 'b1', label: 'Before 07:15 AM', sublabel: 'Early Setup Crew', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b2', label: '07:15 - 07:30 AM', sublabel: 'Choir & Protocols', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b3', label: '07:30 - 07:45 AM', sublabel: 'Elders & Early Arrivers', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b4', label: '07:45 - 08:00 AM', sublabel: 'Main Congregational Wave', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b5', label: '08:00 - 08:15 AM', sublabel: 'Opening Praise / Welcome', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b6', label: '08:15 - 08:30 AM', sublabel: 'Sermon Transition', count: 0, volunteers: 0, congregation: 0 },
      { id: 'b7', label: 'After 08:30 AM', sublabel: 'Late Arrivals', count: 0, volunteers: 0, congregation: 0 },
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
      const isVolunteer = r.groupId !== 'general';

      let bucketIdx = 0;
      if (totalMins < 7 * 60 + 15) bucketIdx = 0;
      else if (totalMins < 7 * 60 + 30) bucketIdx = 1;
      else if (totalMins < 7 * 60 + 45) bucketIdx = 2;
      else if (totalMins < 8 * 60) bucketIdx = 3;
      else if (totalMins < 8 * 60 + 15) bucketIdx = 4;
      else if (totalMins < 8 * 60 + 30) bucketIdx = 5;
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
  }, [todayRecords]);

  // Group Rankings for Leadership
  const groupRankings = useMemo(() => {
    return serviceGroups.map(group => {
      const gMembers = members.filter(m => m.groupId === group.id && m.isActive);
      const gRecords = todayRecords.filter(r => r.groupId === group.id);
      const onTime = gRecords.filter(r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time');
      const attendancePct = gMembers.length > 0 ? Math.round((gRecords.length / gMembers.length) * 100) : 0;
      const punctualityPct = gRecords.length > 0 ? Math.round((onTime.length / gRecords.length) * 100) : 0;

      return {
        group,
        total: gMembers.length,
        present: gRecords.length,
        attendancePct,
        punctualityPct,
      };
    }).sort((a, b) => b.punctualityPct - a.punctualityPct);
  }, [serviceGroups, members, todayRecords]);

  return (
    <div className="space-y-6">
      {/* Leadership Insights Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Executive Pastoral Review</span>
              <span aria-hidden="true">·</span>
              <span>Sunday Trends & Punctuality Intelligence</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Sanctuary Attendance & Arrival Insights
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sunday Brief</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* KPI 1: Total Attendance */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sanctuary Turnout
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {totalPresent} <span className="text-sm text-slate-400 font-sans font-normal">/ {totalRostered}</span>
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-1">
            {attendanceRate}% roster attendance
          </div>
        </div>

        {/* KPI 2: Overall Punctuality */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Duty Punctuality Rate
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {punctualityRate}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {onTimeOrEarlyCount} on-time or early arrivers
          </div>
        </div>

        {/* KPI 3: Early Volunteer Readiness */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Early Sanctuary Arrivals
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {earlyRecords.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            &gt;10 min prior to duty buffer
          </div>
        </div>

        {/* KPI 4: Late Arrivals */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Late Arrivals
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
            {mildLateRecords.length + severeLateRecords.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {severeLateRecords.length} more than 15m after start
          </div>
        </div>
      </div>

      {/* Arrival Wave Distribution Chart (Histogram Timeline) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Sanctuary Arrival Timeline & Inflow Distribution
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
              <span className="w-3 h-3 rounded-xs bg-slate-300 dark:bg-slate-700" />
              <span>General Congregation</span>
            </div>
          </div>
        </div>

        {/* Histogram Visualization */}
        <div className="pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-48">
            {arrivalWaves.map((wave) => (
              <div key={wave.id} className="flex flex-col items-center h-full justify-end group">
                {/* Floating tooltip count on hover */}
                <div className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mb-1 tabular-nums">
                  {wave.count > 0 ? wave.count : ''}
                </div>

                {/* Stacked bar */}
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-md overflow-hidden flex flex-col justify-end h-36">
                  {wave.count > 0 && (
                    <div
                      className="w-full transition-all duration-500 flex flex-col justify-end"
                      style={{ height: `${wave.heightPct}%` }}
                    >
                      {/* Volunteer portion */}
                      {wave.volunteers > 0 && (
                        <div
                          className="w-full bg-indigo-600 hover:bg-indigo-500 transition-colors"
                          style={{
                            height: `${(wave.volunteers / wave.count) * 100}%`,
                          }}
                          title={`${wave.volunteers} volunteers`}
                        />
                      )}
                      {/* Congregation portion */}
                      {wave.congregation > 0 && (
                        <div
                          className="w-full bg-amber-700 dark:bg-amber-600 hover:opacity-90 transition-opacity"
                          style={{
                            height: `${(wave.congregation / wave.count) * 100}%`,
                          }}
                          title={`${wave.congregation} congregation members`}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Bar label */}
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
          <span>Service Opening at {currentSession.startTime} AM</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Peak wave: 07:15 - 08:00 AM
          </span>
        </div>
      </div>

      {/* Two-Column Grid: Group Readiness Standings (Left) + Punctuality Breakdown (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Service Group Standings */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Service Groups Punctuality Ranking
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Evaluated against each group's required call-time buffer
              </p>
            </div>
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
                    <div className="text-[11px] text-slate-400">
                      {gr.attendancePct}% present
                    </div>
                  </div>

                  <div className="w-20 text-right">
                    <div
                      className={`font-mono font-bold tabular-nums ${
                        gr.punctualityPct >= 80
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : gr.punctualityPct >= 60
                          ? 'text-sky-700 dark:text-sky-400'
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

        {/* Right 5 cols: Punctuality Breakdown & Multi-Week Historical Overview */}
        <div className="lg:col-span-5 space-y-6">
          {/* Punctuality Quadrant */}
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

              <div className="p-3 rounded-lg bg-sky-50/60 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40">
                <div className="text-sky-800 dark:text-sky-300 font-medium">On-Time Arrivals</div>
                <div className="text-xl font-bold font-mono text-sky-900 dark:text-sky-100 mt-1 tabular-nums">
                  {onTimeRecords.length}
                </div>
                <div className="text-[11px] text-sky-700/80 dark:text-sky-400 mt-0.5">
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

          {/* Multi-Week Trend List */}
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
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {h.date}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      {h.serviceName}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {h.totalPresent}/{h.totalExpected} present ({Math.round((h.totalPresent / h.totalExpected) * 100)}%)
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

      {/* AI Pastoral Intelligence Brief Card */}
      <div className="bg-gradient-to-br from-amber-50/50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border border-amber-200/80 dark:border-slate-700 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-700 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  AI Pastoral Leadership Brief
                </h2>
                <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  Gemini Intelligence
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Automated synthesis of group punctuality dynamics, arrival bottlenecks, and pastoral recommendations.
              </p>
            </div>
          </div>

          <button
            onClick={generateAIReport}
            disabled={isGeneratingReport}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 disabled:opacity-50 rounded-lg transition-all shadow-xs whitespace-nowrap shrink-0"
          >
            {isGeneratingReport ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Synthesizing Insights...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{aiReport ? 'Regenerate Brief' : 'Generate Pastoral Brief'}</span>
              </>
            )}
          </button>
        </div>

        {/* Report Content */}
        {aiReport ? (
          <div className="mt-4 pt-4 border-t border-amber-100 dark:border-slate-800 space-y-4 text-xs">
            {/* Executive Summary */}
            <div className="bg-white/80 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 leading-relaxed">
              <strong className="text-slate-900 dark:text-white block mb-1 text-sm">
                Executive Synthesis
              </strong>
              {aiReport.summary}
            </div>

            {/* Highlights Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/80 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Key Strengths & Commendations</span>
                </div>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600 dark:text-slate-300">
                  {aiReport.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-white/80 dark:bg-slate-800/80 p-4 rounded-lg border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-sm">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Identified Arrival Bottlenecks</span>
                </div>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600 dark:text-slate-300">
                  {aiReport.bottlenecks.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Pastoral Action Recommendations */}
            <div className="bg-amber-100/40 dark:bg-slate-800/90 p-4 rounded-lg border border-amber-200/60 dark:border-slate-700 space-y-2">
              <div className="font-bold text-amber-950 dark:text-amber-200 text-sm">
                Pastoral Action Steps for Department Leaders
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {aiReport.pastoralRecommendations.map((rec, i) => (
                  <div
                    key={i}
                    className="p-3 bg-white dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  >
                    <span className="font-bold text-amber-800 dark:text-amber-400 block mb-1">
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
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-white/60 dark:bg-slate-800/40 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
            Click "Generate Pastoral Brief" to run an automated attendance evaluation for today's service.
          </div>
        )}
      </div>
    </div>
  );
};
