import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Search,
  UserPlus,
  Users,
  Mail,
  Phone,
  MessageCircle,
  MapPin,
  UserX,
  UserCheck,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { ChurchMember } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { SpotlightCard, SkeletonGrid, EmptyStateIllustration } from './SoftMotion';

interface MemberDirectoryProps {
  onOpenAddMember: () => void;
  onOpenMemberProfile: (member: ChurchMember) => void;
}

export const MemberDirectory: React.FC<MemberDirectoryProps> = ({
  onOpenAddMember,
  onOpenMemberProfile,
}) => {
  const {
    members,
    serviceGroups,
    todayRecords,
    isMembersLoading,
    membersError,
    refreshMembers,
    setMemberActiveStatus,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canModifyMembers = isChurchAdmin || isSuperAdmin;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [confirmToggleId, setConfirmToggleId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const checkedInIds = useMemo(() => {
    return new Set(todayRecords.map(r => r.memberId));
  }, [todayRecords]);

  const activeCount = useMemo(() => members.filter(m => m.isActive).length, [members]);
  const inactiveCount = members.length - activeCount;

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      if (statusFilter === 'active' && !m.isActive) return false;
      if (statusFilter === 'inactive' && m.isActive) return false;
      if (selectedGroup === 'unassigned' && m.groupId !== null) return false;
      if (selectedGroup !== 'all' && selectedGroup !== 'unassigned' && m.groupId !== selectedGroup) {
        return false;
      }
      if (selectedRole !== 'all' && m.roleInGroup !== selectedRole) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        (m.preferredName || '').toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        (m.whatsappNumber || '').toLowerCase().includes(q) ||
        (m.phone || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.residentialAddress || '').toLowerCase().includes(q) ||
        (m.joinedDate || '').toLowerCase().includes(q) ||
        (m.dateOfBirth || '').toLowerCase().includes(q) ||
        Object.entries(m.customSections || {}).some(
          ([sec, val]) => sec.toLowerCase().includes(q) || val.toLowerCase().includes(q)
        )
      );
    });
  }, [members, statusFilter, selectedGroup, selectedRole, searchQuery]);

  const handleToggleActiveStatus = async (member: ChurchMember) => {
    if (!canModifyMembers || togglingId) return;
    setTogglingId(member.id);
    setActionFeedback(null);

    try {
      const res = await setMemberActiveStatus(member.id, !member.isActive);
      setConfirmToggleId(null);
      setActionFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="apple-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Church Roster</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeCount} Active · {inactiveCount} Inactive ({members.length} Total)
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Member Directory &amp; Service Group Assignments
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {canModifyMembers
                ? 'Manage member profiles, department affiliations, and active membership status.'
                : 'View authorized church member details, group assignments, and attendance history.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshMembers()}
              disabled={isMembersLoading}
              title="Refresh church members"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isMembersLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {canModifyMembers && (
              <button
                onClick={onOpenAddMember}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Church Member</span>
              </button>
            )}
          </div>
        </div>

        {actionFeedback && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium flex items-center justify-between gap-2 border ${
              actionFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            }`}
          >
            <span>{actionFeedback.text}</span>
            <button onClick={() => setActionFeedback(null)} className="hover:underline shrink-0">
              Dismiss
            </button>
          </div>
        )}

        {membersError && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Failed to load members: {membersError}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshMembers()}
              className="font-semibold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="apple-card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, code, WhatsApp, phone, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/40 transition-shadow"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/40"
            >
              <option value="all">All Service Groups</option>
              <option value="unassigned">General Congregation (Unassigned)</option>
              {serviceGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/40"
            >
              <option value="all">All Roles</option>
              <option value="Leader">Leader</option>
              <option value="Assistant">Assistant</option>
              <option value="Pastor">Pastor</option>
              <option value="Member">Member</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center">
            <div
              role="group"
              aria-label="Filter by membership status"
              className="relative grid grid-cols-3 w-full p-0.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 text-xs"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-[10px] bg-white dark:bg-slate-900 shadow-xs"
                style={{
                  transform: `translateX(${
                    statusFilter === 'all' ? 0 : statusFilter === 'active' ? 100 : 200
                  }%)`,
                  transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {(['all', 'active', 'inactive'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`relative z-10 py-1.5 px-2 rounded-[10px] font-semibold capitalize transition-colors ${
                    statusFilter === st
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span>Displaying {filteredMembers.length} members</span>
          <span className="font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
            {filteredMembers.filter(m => checkedInIds.has(m.id)).length} checked in today
          </span>
        </div>
      </div>

      {/* Loading / Empty / Members Grid */}
      {isMembersLoading && members.length === 0 ? (
        <SkeletonGrid count={6} />
      ) : filteredMembers.length === 0 ? (
        <div className="soft-card p-10 text-center space-y-2.5">
          <EmptyStateIllustration variant="people" className="w-28 h-24" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {members.length === 0 ? 'No church members registered yet' : 'No matching members found'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {members.length === 0
              ? canModifyMembers
                ? 'Register your first church member to generate their member code and begin tracking attendance.'
                : 'Your church administrator has not added any members yet.'
              : 'Try adjusting your search query, group, role, or active status filters.'}
          </p>
          {members.length === 0 && canModifyMembers && (
            <button
              onClick={onOpenAddMember}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#424dc2] rounded-xl transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add First Member</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((member, idx) => {
            const group = member.groupId ? serviceGroups.find(g => g.id === member.groupId) : undefined;
            const isPresent = checkedInIds.has(member.id);
            const isConfirming = confirmToggleId === member.id;
            const isToggling = togglingId === member.id;

            return (
              <SpotlightCard
                key={member.id}
                style={{ '--stagger-idx': Math.min(idx, 12) } as React.CSSProperties}
                className={`stagger-item p-4 flex flex-col justify-between ${
                  member.isActive ? '' : 'opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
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
                        <h3
                          onClick={() => onOpenMemberProfile(member)}
                          className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors truncate"
                        >
                          {member.fullName}
                        </h3>
                        {member.preferredName && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Preferred: {member.preferredName}
                          </div>
                        )}
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {member.memberCode} · {member.roleInGroup}
                          {member.joinedDate ? ` · Joined ${member.joinedDate.slice(0, 4)}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          member.isActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>

                      {member.isActive && (
                        <span
                          className={`text-[11px] font-semibold ${
                            isPresent
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {isPresent ? 'Present Today' : 'Pending'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {group?.name || 'General Congregation'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className={member.whatsappNumber ? '' : 'italic text-slate-400'}>
                        {member.whatsappNumber
                          ? `WhatsApp: ${member.whatsappNumber}`
                          : member.phone
                          ? 'No WhatsApp on file'
                          : 'No WhatsApp / phone on file'}
                      </span>
                    </div>

                    {member.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Other: {member.phone}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className={`truncate ${member.email ? '' : 'italic text-slate-400'}`}>
                        {member.email || 'No email on file'}
                      </span>
                    </div>

                    {member.residentialAddress && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{member.residentialAddress}</span>
                      </div>
                    )}

                    {member.customSections && Object.keys(member.customSections).length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {Object.entries(member.customSections).map(([secName, secVal]) => (
                          <span
                            key={secName}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/60 text-[11px] text-indigo-800 dark:text-indigo-200"
                          >
                            <span className="font-medium">{secName}:</span>
                            <span className="font-semibold">{secVal}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onOpenMemberProfile(member)}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {canModifyMembers ? 'View & Edit Profile →' : 'View Attendance History →'}
                  </button>

                  {canModifyMembers && (
                    isConfirming ? (
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => void handleToggleActiveStatus(member)}
                          className={`px-2 py-1 rounded font-semibold text-white disabled:opacity-50 ${
                            member.isActive
                              ? 'bg-rose-600 hover:bg-rose-700'
                              : 'bg-emerald-600 hover:bg-emerald-700'
                          }`}
                        >
                          {isToggling
                            ? 'Saving...'
                            : member.isActive
                            ? 'Confirm Deactivate'
                            : 'Confirm Reactivate'}
                        </button>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => setConfirmToggleId(null)}
                          className="px-1.5 py-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmToggleId(member.id)}
                        title={member.isActive ? 'Deactivate member' : 'Reactivate member'}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                          member.isActive
                            ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                            : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                        }`}
                      >
                        {member.isActive ? (
                          <>
                            <UserX className="w-3.5 h-3.5" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Reactivate</span>
                          </>
                        )}
                      </button>
                    )
                  )}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
