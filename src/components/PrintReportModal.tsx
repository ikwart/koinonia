import React from 'react';
import { useChurch } from '../context/ChurchContext';
import { X, Printer, Download, Sparkles } from 'lucide-react';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    currentSession,
    serviceGroups,
    members,
    todayRecords,
    aiReport,
    exportAttendanceCSV,
  } = useChurch();

  if (!isOpen) return null;

  const totalMembers = members.filter(m => m.isActive).length;
  const totalChecked = todayRecords.length;
  const overallAttendancePct = totalMembers > 0 ? Math.round((totalChecked / totalMembers) * 100) : 0;
  const onTimeCount = todayRecords.filter(
    r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
  ).length;
  const overallPunctualityPct = totalChecked > 0 ? Math.round((onTimeCount / totalChecked) * 100) : 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs print:p-0 print:bg-white">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl max-h-[95vh] overflow-y-auto print:border-none print:shadow-none print:max-w-none print:p-0 print:bg-white print:text-black">
        {/* Modal Controls (Hidden in print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Sunday Executive Attendance Brief
            </h3>
            <span className="text-xs text-slate-400">· Ready for Board Review</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportAttendanceCSV()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Brief</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Church Brief Document */}
        <div className="mt-6 space-y-6 text-slate-900 dark:text-slate-100 print:text-black">
          {/* Document Header */}
          <div className="border-b-2 border-slate-900 dark:border-slate-700 pb-4">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Koinonia Church Attendance & Arrival Report
                </h1>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>Session: {currentSession.name}</span>
                  <span className="mx-2">·</span>
                  <span>Date: {currentSession.date}</span>
                  <span className="mx-2">·</span>
                  <span>Service Time: {currentSession.startTime} AM</span>
                </div>
              </div>
              <div className="text-right text-xs text-slate-500 dark:text-slate-400 font-mono">
                <div>Generated: {new Date().toLocaleDateString()}</div>
                <div>Status: Verified Official</div>
              </div>
            </div>
          </div>

          {/* Executive KPI Summary */}
          <div className="grid grid-cols-4 gap-3 text-center border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/50 dark:bg-slate-800/40 print:border print:bg-white">
            <div>
              <div className="text-xs text-slate-500 font-medium">Sanctuary Attendance</div>
              <div className="text-xl font-bold font-mono mt-0.5 tabular-nums">
                {totalChecked} / {totalMembers}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                {overallAttendancePct}% Roster Rate
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 font-medium">Duty Punctuality</div>
              <div className="text-xl font-bold font-mono mt-0.5 tabular-nums text-slate-900 dark:text-white">
                {overallPunctualityPct}%
              </div>
              <div className="text-[11px] text-slate-500">
                {onTimeCount} on-time/early
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 font-medium">Early Volunteers</div>
              <div className="text-xl font-bold font-mono mt-0.5 tabular-nums text-emerald-700 dark:text-emerald-400">
                {todayRecords.filter(r => r.punctualityStatus === 'early').length}
              </div>
              <div className="text-[11px] text-slate-500">&gt;10m before duty</div>
            </div>

            <div>
              <div className="text-xs text-slate-500 font-medium">Late Inflow</div>
              <div className="text-xl font-bold font-mono mt-0.5 tabular-nums text-amber-700 dark:text-amber-400">
                {todayRecords.filter(r => r.punctualityStatus === 'late-mild' || r.punctualityStatus === 'late-severe').length}
              </div>
              <div className="text-[11px] text-slate-500">Requires follow-up</div>
            </div>
          </div>

          {/* AI Executive Summary if available */}
          {aiReport && (
            <div className="p-4 rounded-lg bg-amber-50/60 dark:bg-slate-800/60 border border-amber-200/60 dark:border-slate-700 text-xs space-y-2 print:border">
              <div className="font-bold text-slate-900 dark:text-white text-sm">
                Executive Synthesis
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {aiReport.summary}
              </p>
            </div>
          )}

          {/* Service Group Attendance Table */}
          <div>
            <h3 className="text-sm font-bold mb-2 uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Departmental Service Groups Breakdown
            </h3>
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                  <th className="py-2 px-2">Service Group</th>
                  <th className="py-2 px-2">Leader</th>
                  <th className="py-2 px-2">Duty Call</th>
                  <th className="py-2 px-2 text-center">Turnout</th>
                  <th className="py-2 px-2 text-center">Attendance %</th>
                  <th className="py-2 px-2 text-right">Punctuality %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {serviceGroups.map((g) => {
                  const gMembers = members.filter(m => m.groupId === g.id && m.isActive);
                  const gRecords = todayRecords.filter(r => r.groupId === g.id);
                  const onTime = gRecords.filter(r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time');
                  const attPct = gMembers.length > 0 ? Math.round((gRecords.length / gMembers.length) * 100) : 0;
                  const puncPct = gRecords.length > 0 ? Math.round((onTime.length / gRecords.length) * 100) : 0;

                  return (
                    <tr key={g.id}>
                      <td className="py-2 px-2 font-semibold">{g.name}</td>
                      <td className="py-2 px-2 text-slate-600 dark:text-slate-400">{g.leadName}</td>
                      <td className="py-2 px-2 text-slate-500 font-mono">
                        {g.callTimeMinutesBefore}m before service
                      </td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums">
                        {gRecords.length} / {gMembers.length}
                      </td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums font-semibold">
                        {attPct}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold">
                        {puncPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Individual Arrivals Table */}
          <div>
            <h3 className="text-sm font-bold mb-2 uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Sanctuary Check-In Roster ({todayRecords.length} Records)
            </h3>
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                  <th className="py-1.5 px-2">Member</th>
                  <th className="py-1.5 px-2">Group</th>
                  <th className="py-1.5 px-2">Arrival Time</th>
                  <th className="py-1.5 px-2">Punctuality</th>
                  <th className="py-1.5 px-2">Method</th>
                  <th className="py-1.5 px-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {todayRecords.map((r) => (
                  <tr key={r.id}>
                    <td className="py-1.5 px-2 font-medium">{r.memberName} ({r.memberCode})</td>
                    <td className="py-1.5 px-2 text-slate-600 dark:text-slate-400">{r.groupName}</td>
                    <td className="py-1.5 px-2 font-mono tabular-nums">{r.checkInTimeFormatted}</td>
                    <td className="py-1.5 px-2 capitalize">{r.punctualityStatus.replace('-', ' ')}</td>
                    <td className="py-1.5 px-2 text-slate-500">{r.checkInMethod}</td>
                    <td className="py-1.5 px-2 text-slate-500 italic">{r.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Signature / Certification Block */}
          <div className="pt-8 mt-6 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-8 text-xs">
            <div>
              <div className="border-b border-slate-400 pb-1 mb-1 w-48" />
              <div className="font-semibold">Head Usher / Deacon in Charge</div>
              <div className="text-slate-500 text-[11px]">Sanctuary Reception Desk</div>
            </div>
            <div>
              <div className="border-b border-slate-400 pb-1 mb-1 w-48" />
              <div className="font-semibold">Executive Pastor / Church Administrator</div>
              <div className="text-slate-500 text-[11px]">Pastoral Oversight</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
