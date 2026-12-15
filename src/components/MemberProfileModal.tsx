import React, { useState } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  X,
  User,
  Clock,
  ShieldCheck,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { ChurchMember, AttendanceRecord } from '../types/church';

interface MemberProfileModalProps {
  member: ChurchMember | null;
  onClose: () => void;
}

export const MemberProfileModal: React.FC<MemberProfileModalProps> = ({
  member,
  onClose,
}) => {
  const {
    serviceGroups,
    todayRecords,
    attendanceRecords,
    historicalSundays,
    checkInMember,
    updateMember,
  } = useChurch();

  if (!member) return null;

  const group = serviceGroups.find(g => g.id === member.groupId);
  const todayRecord = todayRecords.find(r => r.memberId === member.id);
  const memberAllRecords = attendanceRecords.filter(r => r.memberId === member.id);

  const [notes, setNotes] = useState(member.notes || '');
  const [isEditingNotes, setIsEditingNotes] = useState(false);

  const handleSaveNotes = () => {
    updateMember({
      ...member,
      notes,
    });
    setIsEditingNotes(false);
  };

  // Punctuality rate estimation across records
  const totalLogged = memberAllRecords.length;
  const onTimeLogged = memberAllRecords.filter(
    r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
  ).length;
  const punctualityScore = totalLogged > 0 ? Math.round((onTimeLogged / totalLogged) * 100) : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm flex items-center justify-center">
              {member.fullName
                .split(' ')
                .map(n => n[0])
                .join('')
                .substring(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {member.fullName}
              </h2>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                <span>{member.memberCode}</span>
                <span aria-hidden="true">·</span>
                <span>{group?.name}</span>
                <span aria-hidden="true">·</span>
                <span>{member.roleInGroup}</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Today's Status Banner */}
        <div className="mt-4 p-3.5 rounded-lg border bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs">
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Today's Sanctuary Status
            </div>
            {todayRecord ? (
              <div className="text-emerald-700 dark:text-emerald-400 mt-0.5">
                Checked in at {todayRecord.checkInTimeFormatted} ({todayRecord.punctualityStatus})
              </div>
            ) : (
              <div className="text-amber-700 dark:text-amber-400 mt-0.5">
                Not yet checked in for today's service
              </div>
            )}
          </div>

          {!todayRecord && (
            <button
              onClick={() => checkInMember(member.id)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 rounded-md shadow-xs"
            >
              Check In Now
            </button>
          )}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 block">Duty Buffer</span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono mt-0.5 block tabular-nums">
              {group?.callTimeMinutesBefore || 0}m before
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 block">Punctuality Score</span>
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-400 font-mono mt-0.5 block tabular-nums">
              {punctualityScore}%
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 block">Total Attendances</span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono mt-0.5 block tabular-nums">
              {totalLogged} Recorded
            </span>
          </div>
        </div>

        {/* Contact Info */}
        <div className="mt-4 p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
          <div className="font-semibold text-slate-900 dark:text-slate-100">Contact & Affiliation</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>{member.phone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{member.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Member Since: {member.joinedDate}</span>
            </div>
          </div>
        </div>

        {/* Pastoral & Leadership Notes */}
        <div className="mt-4 p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Pastoral Shepherding & Usher Notes</span>
            </div>
            {!isEditingNotes && (
              <button
                onClick={() => setIsEditingNotes(true)}
                className="text-amber-800 dark:text-amber-400 hover:underline"
              >
                Edit Notes
              </button>
            )}
          </div>

          {isEditingNotes ? (
            <div className="space-y-2">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Enter confidential notes for pastoral review..."
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setIsEditingNotes(false)}
                  className="px-2.5 py-1 text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveNotes}
                  className="px-3 py-1 bg-slate-900 dark:bg-amber-600 text-white rounded font-medium"
                >
                  Save Note
                </button>
              </div>
            </div>
          ) : (
            <p className="text-slate-600 dark:text-slate-400 italic">
              {notes || 'No specific notes recorded for this member.'}
            </p>
          )}
        </div>

        {/* Recent Attendance Logs */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 mb-2">
            Recorded Service Check-Ins
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
            {memberAllRecords.length === 0 ? (
              <div className="text-slate-400 italic py-2">No past records found.</div>
            ) : (
              memberAllRecords.map((r) => (
                <div
                  key={r.id}
                  className="p-2 rounded bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between"
                >
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {r.date}
                    </span>
                    <span className="text-slate-400 ml-2">via {r.checkInMethod}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {r.checkInTimeFormatted}
                    </span>
                    <span
                      className={`ml-2 font-medium ${
                        r.arrivalDifferenceMinutes <= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      ({r.punctualityStatus})
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
