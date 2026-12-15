import React, { useState, useEffect } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  X,
  Phone,
  Mail,
  Calendar,
  FileText,
  Edit2,
  UserX,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { ChurchMember } from '../types/church';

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
    checkInMember,
    updateMember,
    setMemberActiveStatus,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canManageMembers = isChurchAdmin || isSuperAdmin;

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [fullName, setFullName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [groupId, setGroupId] = useState('');
  const [roleInGroup, setRoleInGroup] = useState<ChurchMember['roleInGroup']>('Member');
  const [notes, setNotes] = useState('');

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (member) {
      setFullName(member.fullName);
      setPreferredName(member.preferredName || '');
      setPhone(member.phone || '');
      setEmail(member.email || '');
      setGroupId(member.groupId || '');
      setRoleInGroup(member.roleInGroup);
      setNotes(member.notes || '');
      setIsEditingProfile(false);
      setIsEditingNotes(false);
      setConfirmDeactivate(false);
      setFeedback(null);
    }
  }, [member]);

  if (!member) return null;

  const group = member.groupId ? serviceGroups.find(g => g.id === member.groupId) : undefined;
  const todayRecord = todayRecords.find(r => r.memberId === member.id);
  const memberAllRecords = attendanceRecords.filter(r => r.memberId === member.id);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMembers || isSaving || !fullName.trim()) return;

    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await updateMember({
        id: member.id,
        fullName: fullName.trim(),
        preferredName: preferredName.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        groupId: groupId.trim() ? groupId.trim() : null,
        roleInGroup,
        notes: notes.trim() || null,
      });

      if (res.success) {
        setIsEditingProfile(false);
        setFeedback({ type: 'success', text: res.message });
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!canManageMembers || isSaving) return;
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await updateMember({
        id: member.id,
        notes: notes.trim() || null,
      });
      if (res.success) {
        setIsEditingNotes(false);
        setFeedback({ type: 'success', text: 'Member notes updated.' });
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!canManageMembers || isTogglingStatus) return;
    setIsTogglingStatus(true);
    setFeedback(null);

    try {
      const res = await setMemberActiveStatus(member.id, !member.isActive);
      setConfirmDeactivate(false);
      setFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleCheckIn = () => {
    const res = checkInMember(member.id);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.message,
    });
  };

  const totalLogged = memberAllRecords.length;
  const onTimeLogged = memberAllRecords.filter(
    r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
  ).length;
  const punctualityScore = totalLogged > 0 ? Math.round((onTimeLogged / totalLogged) * 100) : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-full font-bold text-sm flex items-center justify-center shrink-0 ${
                member.isActive
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-200'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {member.fullName
                .split(' ')
                .filter(Boolean)
                .map(n => n[0])
                .join('')
                .substring(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                  {member.fullName}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    member.isActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {member.preferredName && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Preferred Name: {member.preferredName}
                </div>
              )}
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-2 mt-0.5 flex-wrap">
                <span>{member.memberCode}</span>
                <span aria-hidden="true">·</span>
                <span>{group?.name || 'General Congregation'}</span>
                <span aria-hidden="true">·</span>
                <span>{member.roleInGroup}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canManageMembers && !isEditingProfile && (
              <button
                type="button"
                onClick={() => {
                  setIsEditingProfile(true);
                  setIsEditingNotes(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-md"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Admin Edit Profile Form */}
        {isEditingProfile && canManageMembers ? (
          <form
            onSubmit={handleSaveProfile}
            className="mt-4 p-4 rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-slate-100">Edit Member Details</h3>
              <span className="font-mono text-[11px] text-slate-500">
                Code: {member.memberCode} (immutable)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={isSaving}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Preferred Name
                </label>
                <input
                  type="text"
                  disabled={isSaving}
                  placeholder="Optional"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  disabled={isSaving}
                  placeholder="Optional"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled={isSaving}
                  placeholder="Optional"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Service Group
                </label>
                <select
                  value={groupId}
                  disabled={isSaving}
                  onChange={(e) => setGroupId(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="">General Congregation / Unassigned</option>
                  {serviceGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Role in Group
                </label>
                <select
                  value={roleInGroup}
                  disabled={isSaving}
                  onChange={(e) => setRoleInGroup(e.target.value as ChurchMember['roleInGroup'])}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="Member">Member</option>
                  <option value="Volunteer">Volunteer</option>
                  <option value="Assistant">Assistant</option>
                  <option value="Leader">Leader</option>
                  <option value="Pastor">Pastor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pastoral / Usher Notes
              </label>
              <textarea
                rows={3}
                disabled={isSaving}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes..."
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setIsEditingProfile(false);
                  setFullName(member.fullName);
                  setPreferredName(member.preferredName || '');
                  setPhone(member.phone || '');
                  setEmail(member.email || '');
                  setGroupId(member.groupId || '');
                  setRoleInGroup(member.roleInGroup);
                  setNotes(member.notes || '');
                }}
                className="px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || !fullName.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-md font-semibold"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Today's Status Banner */}
            <div className="mt-4 p-3.5 rounded-lg border bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Today's Sanctuary Status
                </div>
                {!member.isActive ? (
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                    Inactive member — check-ins are paused while historical records remain preserved.
                  </div>
                ) : todayRecord ? (
                  <div className="text-emerald-700 dark:text-emerald-400 mt-0.5">
                    Checked in at {todayRecord.checkInTimeFormatted} ({todayRecord.punctualityStatus})
                  </div>
                ) : (
                  <div className="text-blue-700 dark:text-blue-400 mt-0.5">
                    Not yet checked in for today's service
                  </div>
                )}
              </div>

              {member.isActive && !todayRecord && (
                <button
                  onClick={handleCheckIn}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-xs shrink-0"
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
                <span className="text-base font-bold text-blue-700 dark:text-blue-400 font-mono mt-0.5 block tabular-nums">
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
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Contact &amp; Affiliation
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className={member.phone ? '' : 'italic text-slate-400'}>
                    {member.phone || 'Not provided'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className={member.email ? '' : 'italic text-slate-400'}>
                    {member.email || 'Not provided'}
                  </span>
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
                  <span>Pastoral Shepherding &amp; Usher Notes</span>
                </div>
                {canManageMembers && !isEditingNotes && (
                  <button
                    onClick={() => setIsEditingNotes(true)}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    Edit Notes
                  </button>
                )}
              </div>

              {isEditingNotes && canManageMembers ? (
                <div className="space-y-2">
                  <textarea
                    value={notes}
                    disabled={isSaving}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Enter notes for pastoral review..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setIsEditingNotes(false);
                        setNotes(member.notes || '');
                      }}
                      className="px-2.5 py-1 text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveNotes()}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded font-medium"
                    >
                      {isSaving ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-slate-600 dark:text-slate-400 italic">
                  {member.notes || 'No specific notes recorded for this member.'}
                </p>
              )}
            </div>
          </>
        )}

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

        <div className="mt-6 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          {canManageMembers ? (
            confirmDeactivate ? (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={isTogglingStatus}
                  onClick={() => void handleToggleActive()}
                  className={`px-3 py-1.5 rounded-md font-semibold text-white disabled:opacity-50 ${
                    member.isActive
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isTogglingStatus
                    ? 'Updating...'
                    : member.isActive
                    ? 'Confirm Deactivation'
                    : 'Confirm Reactivation'}
                </button>
                <button
                  type="button"
                  disabled={isTogglingStatus}
                  onClick={() => setConfirmDeactivate(false)}
                  className="px-2 py-1.5 text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeactivate(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  member.isActive
                    ? 'text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                    : 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                }`}
              >
                {member.isActive ? (
                  <>
                    <UserX className="w-3.5 h-3.5" />
                    <span>Deactivate Member</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Reactivate Member</span>
                  </>
                )}
              </button>
            )
          ) : (
            <span />
          )}

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
