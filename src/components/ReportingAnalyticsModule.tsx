import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { AnalyticsPeriod, MemberAnalyticsSummary, ChurchMember } from '../types/church';
import { SpotlightCard, ProgressRing, useCountUp, EmptyStateIllustration } from './SoftMotion';

interface ReportingAnalyticsModuleProps {
  onOpenMemberProfile?: (member: ChurchMember) => void;
}

export const ReportingAnalyticsModule: React.FC<ReportingAnalyticsModuleProps> = ({
  onOpenMemberProfile: _onOpenMemberProfile,
}) => {
  const {
    serviceGroups,
    getAnalyticsForPeriod,
    exportAttendanceCSV,
    isChurchAdmin,
    isAttendanceOfficer,
    aiReport,
    aiReportError,
    isGeneratingReport,
    generateAIReport,
  } = useChurch();

  const canGenerateBrief = isChurchAdmin || isAttendanceOfficer;

  const [selectedPeriod, setSelectedPeriod] = useState<AnalyticsPeriod>('8w');
  const [customStart, setCustomStart] = useState<string>('2026-09-21');
  const [customEnd, setCustomEnd] = useState<string>('2026-11-10');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');

  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<'all' | 'consistent' | 'regular' | 'irregular' | 'at-risk'>('all');
  const [inspectedMember, setInspectedMember] = useState<MemberAnalyticsSummary | null>(null);

  const analytics = useMemo(() => {
    return getAnalyticsForPeriod(
      selectedPeriod,
      selectedPeriod === 'custom' ? customStart : undefined,
      selectedPeriod === 'custom' ? customEnd : undefined,
      selectedGroupFilter
    );
  }, [getAnalyticsForPeriod, selectedPeriod, customStart, customEnd, selectedGroupFilter]);

  const animatedAvgTurnout = useCountUp(analytics.avgWeeklyAttendance);
  const animatedPunctuality = useCountUp(analytics.overallPunctualityRate);
  const animatedServicesCount = useCountUp(analytics.totalServicesInPeriod);
  const animatedAtRisk = useCountUp(analytics.atRiskMembersCount);

  const filteredMemberSummaries = useMemo(() => {
    return analytics.memberSummaries.filter(m => {
      if (memberStatusFilter !== 'all' && m.status !== memberStatusFilter) return false;
      if (!memberSearch.trim()) return true;
      const q = memberSearch.toLowerCase();
      return (
        m.member.fullName.toLowerCase().includes(q) ||
        (m.member.preferredName || '').toLowerCase().includes(q) ||
        m.member.memberCode.toLowerCase().includes(q) ||
        m.groupName.toLowerCase().includes(q)
      );
    });
  }, [analytics.memberSummaries, memberStatusFilter, memberSearch]);

  const maxWeeklyAttendance = useMemo(() => {
    return Math.max(...analytics.overallAttendanceTrend.map(t => t.present), 1);
  }, [analytics.overallAttendanceTrend]);

  return (
    <div className="space-y-6">
      {/* Header & Controls Bar */}
      <div className="soft-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Executive Reporting &amp; Intelligence</span>
              <span aria-hidden="true">·</span>
              <span>Multi-Week Trends &amp; Member Attendance Rates</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Attendance Analytics &amp; Reporting Module
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Analyze multi-period attendance trends, group performance metrics, and individual consistency records.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportAttendanceCSV(selectedGroupFilter)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Analytics CSV</span>
            </button>
          </div>
        </div>

        {/* Period Selector & Group Filter */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs overflow-x-auto">
            {([
              { id: '4w', label: 'Last 4 Weeks' },
              { id: '8w', label: 'Last 8 Weeks' },
              { id: '12w', label: 'Quarter (12 Weeks)' },
              { id: 'ytd', label: 'All Recorded' },
              { id: 'custom', label: 'Custom Range' },
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedPeriod(item.id)}
                className={`px-3 py-1.5 font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedPeriod === item.id
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {selectedPeriod === 'custom' && (
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs"
                />
              </div>
            )}

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Group Scope:</span>
              <select
                value={selectedGroupFilter}
                onChange={(e) => setSelectedGroupFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="all">All Service Groups</option>
                {serviceGroups.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <SpotlightCard
          style={{ '--stagger-idx': 0 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Avg Weekly Turnout
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {animatedAvgTurnout}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            across {analytics.totalServicesInPeriod} services
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 1 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Attendance Growth Rate
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span
              className={`text-2xl font-bold font-mono tabular-nums ${
                analytics.attendanceGrowthRatePct >= 0
                  ? 'text-[#2f8567] dark:text-emerald-400'
                  : 'text-[#b46d25] dark:text-amber-400'
              }`}
            >
              {analytics.attendanceGrowthRatePct >= 0
                ? `+${analytics.attendanceGrowthRatePct}%`
                : `${analytics.attendanceGrowthRatePct}%`}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">compared to period start</div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 2 } as React.CSSProperties}
          className="stagger-item p-4 flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Period Punctuality
            </div>
            <div className="text-2xl font-bold font-mono text-[#4f5bd5] dark:text-indigo-400 mt-1 tabular-nums">
              {animatedPunctuality}%
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">on time / early</div>
          </div>
          <ProgressRing
            value={analytics.overallPunctualityRate}
            size={44}
            strokeWidth={4.5}
            colorClass="text-[#4f5bd5] dark:text-indigo-400"
          />
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 3 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Services Analyzed
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {animatedServicesCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {analytics.dateLabels[0]} - {analytics.dateLabels[analytics.dateLabels.length - 1]}
          </div>
        </SpotlightCard>

        <SpotlightCard
          style={{ '--stagger-idx': 4 } as React.CSSProperties}
          className="stagger-item p-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Members Needing Care
          </div>
          <div className="text-2xl font-bold font-mono text-[#c2556b] dark:text-rose-400 mt-1 tabular-nums">
            {animatedAtRisk}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">&lt;40% attendance rate</div>
        </SpotlightCard>
      </div>

      {/* Visual Chart 1: Multi-Week Overall Attendance Trend */}
      <div className="soft-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Overall Weekly Attendance Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Service turnout count and punctuality percentages week by week
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-blue-600" />
              <span>Present Members</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-indigo-500" />
              <span>Punctuality %</span>
            </div>
          </div>
        </div>

        {analytics.overallAttendanceTrend.length === 0 ? (
          <div className="py-8 text-center">
            <EmptyStateIllustration variant="chart" className="w-28 h-24" />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Record service attendance to visualize multi-week turnout trends.
            </p>
          </div>
        ) : (
        <div className="pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div
            className="grid gap-2 sm:gap-4 items-end h-52"
            style={{
              gridTemplateColumns: `repeat(${Math.max(analytics.overallAttendanceTrend.length, 1)}, minmax(0, 1fr))`,
            }}
          >
            {analytics.overallAttendanceTrend.map((item) => {
              const heightPct = Math.round((item.present / maxWeeklyAttendance) * 100);

              return (
                <div key={item.date} className="flex flex-col items-center h-full justify-end group">
                  <div className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200 mb-1 tabular-nums">
                    {item.present}
                  </div>

                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-md overflow-hidden flex flex-col justify-end h-40">
                    <div
                      className="w-full bg-gradient-to-t from-[#4f5bd5] to-indigo-400 hover:opacity-90 transition-all rounded-t"
                      style={{ height: `${heightPct}%` }}
                      title={`${item.present} present on ${item.date}`}
                    />
                  </div>

                  <div className="text-center mt-2 w-full">
                    <div className="text-[11px] font-mono font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.date.substring(5)}
                    </div>
                    <div className="text-[10px] text-[#4f5bd5] dark:text-indigo-400 font-mono tabular-nums">
                      {item.punctualityPct}% on-time
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>

      {/* Visual Section 2: Attendance & Punctuality by Service Group */}
      <div className="soft-card p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Attendance &amp; Punctuality by Service Group
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Average attendance rate, consistency index, and duty compliance over the selected period
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {analytics.groupSummaries.map((g) => (
            <div
              key={g.groupId}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    {g.groupName}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                    {g.totalMembers} Members
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Lead: {g.leadName} · Call: {g.callTimeMinutesBefore}m
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                      <span>Avg Attendance Rate</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {g.avgAttendanceRate}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${g.avgAttendanceRate}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                      <span>Punctuality Compliance</span>
                      <span className="font-bold text-indigo-700 dark:text-indigo-400 font-mono tabular-nums">
                        {g.avgPunctualityRate}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{ width: `${g.avgPunctualityRate}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>Consistency Score</span>
                <span className="font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {g.consistencyScore}% faithful
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Visual Section 3: Individual Member Attendance Rates Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Individual Member Attendance Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Attendance percentages, punctuality rates, streaks, and pastoral care indicators
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search member in ledger..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
          <button
            onClick={() => setMemberStatusFilter('all')}
            className={`px-3 py-1 font-medium rounded-md whitespace-nowrap transition-colors ${
              memberStatusFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            All Members ({analytics.memberSummaries.length})
          </button>
          <button
            onClick={() => setMemberStatusFilter('consistent')}
            className={`px-3 py-1 font-medium rounded-md whitespace-nowrap transition-colors ${
              memberStatusFilter === 'consistent'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Consistent (80%+)
          </button>
          <button
            onClick={() => setMemberStatusFilter('regular')}
            className={`px-3 py-1 font-medium rounded-md whitespace-nowrap transition-colors ${
              memberStatusFilter === 'regular'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Regular (60-79%)
          </button>
          <button
            onClick={() => setMemberStatusFilter('at-risk')}
            className={`px-3 py-1 font-medium rounded-md whitespace-nowrap transition-colors ${
              memberStatusFilter === 'at-risk'
                ? 'bg-rose-700 text-white'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            Needs Outreach (&lt;40%)
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                <th className="py-2.5 px-3">Member</th>
                <th className="py-2.5 px-3">Group</th>
                <th className="py-2.5 px-3 text-center">Services Attended</th>
                <th className="py-2.5 px-3 text-center">Attendance %</th>
                <th className="py-2.5 px-3 text-center">Punctuality %</th>
                <th className="py-2.5 px-3 text-center">Streak</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredMemberSummaries.map((m) => (
                <tr
                  key={m.member.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {m.member.fullName}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {m.member.memberCode} · {m.member.roleInGroup}
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                    {m.groupName}
                  </td>

                  <td className="py-2.5 px-3 text-center font-mono font-medium tabular-nums">
                    {m.servicesAttended} / {m.totalServicesInPeriod}
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        m.attendanceRate >= 80
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : m.attendanceRate >= 60
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {m.attendanceRate}%
                    </span>
                  </td>

                  <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                    {m.punctualityRate}%
                  </td>

                  <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                    {m.streakCount > 0 ? `${m.streakCount}w` : '0'}
                  </td>

                  <td className="py-2.5 px-3">
                    {m.status === 'consistent' && (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Consistent
                      </span>
                    )}
                    {m.status === 'regular' && (
                      <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                        Regular
                      </span>
                    )}
                    {m.status === 'irregular' && (
                      <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        Irregular
                      </span>
                    )}
                    {m.status === 'at-risk' && (
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                        Needs Outreach
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => setInspectedMember(m)}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      View Timeline →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Pastoral Leadership Brief Card (Admin view) */}
      {canGenerateBrief && (
        <div className="bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border border-blue-200/80 dark:border-slate-700 rounded-xl p-6 shadow-sm space-y-4">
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
      )}

      {/* Member Timeline Modal */}
      {inspectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-lg w-full shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {inspectedMember.member.fullName} Attendance Timeline
                </h3>
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  {inspectedMember.groupName} · {inspectedMember.member.memberCode}
                </div>
              </div>
              <button
                onClick={() => setInspectedMember(null)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 py-4 border-b border-slate-100 dark:border-slate-800 text-center text-xs">
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-slate-500 block">Attendance Rate</span>
                <span className="font-bold text-sm font-mono mt-0.5 block tabular-nums">
                  {inspectedMember.attendanceRate}%
                </span>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-slate-500 block">Punctuality Score</span>
                <span className="font-bold text-sm font-mono mt-0.5 block tabular-nums text-blue-700 dark:text-blue-400">
                  {inspectedMember.punctualityRate}%
                </span>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-slate-500 block">Current Streak</span>
                <span className="font-bold text-sm font-mono mt-0.5 block tabular-nums text-emerald-700 dark:text-emerald-400">
                  {inspectedMember.streakCount} Sundays
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Services in Period ({analytics.dateLabels.length} Total)
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 text-xs">
                {analytics.dateLabels.map((date) => {
                  const record = inspectedMember.recentRecords.find(r => r.date === date);

                  return (
                    <div
                      key={date}
                      className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                          {date}
                        </span>
                        <span className="text-slate-400 ml-2">Sunday Service</span>
                      </div>

                      {record ? (
                        <div className="text-right">
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {record.checkInTimeFormatted}
                          </span>
                          <span className="ml-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            ({record.punctualityStatus})
                          </span>
                        </div>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400 font-medium text-[11px]">
                          Absent / Not Logged
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setInspectedMember(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
