import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Search,
  UserPlus,
  Users,
  Mail,
  Phone,
  Trash2,
} from 'lucide-react';
import { ChurchMember } from '../types/church';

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
    deleteMember,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canModifyMembers = isChurchAdmin || isSuperAdmin;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');

  const checkedInIds = useMemo(() => {
    return new Set(todayRecords.map(r => r.memberId));
  }, [todayRecords]);

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      if (selectedGroup !== 'all' && m.groupId !== selectedGroup) return false;
      if (selectedRole !== 'all' && m.roleInGroup !== selectedRole) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [members, selectedGroup, selectedRole, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Church Roster</span>
              <span aria-hidden="true">·</span>
              <span>{members.length} Total Church Members</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Member Directory &amp; Service Group Assignments
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {canModifyMembers
                ? 'Manage member profiles, department affiliations, and view individual arrival history.'
                : 'View authorized church member details, group assignments, and attendance history.'}
            </p>
          </div>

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

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search member by name, ID code, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Service Groups</option>
              {serviceGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Ministry Roles</option>
              <option value="Leader">Leader</option>
              <option value="Assistant">Assistant</option>
              <option value="Volunteer">Volunteer</option>
              <option value="Pastor">Pastor</option>
              <option value="Member">Member</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span>Displaying {filteredMembers.length} members</span>
          <span className="font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
            {filteredMembers.filter(m => checkedInIds.has(m.id)).length} checked in today
          </span>
        </div>
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMembers.map((member) => {
          const group = serviceGroups.find(g => g.id === member.groupId);
          const isPresent = checkedInIds.has(member.id);

          return (
            <div
              key={member.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:border-blue-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                      {member.fullName
                        .split(' ')
                        .map(n => n[0])
                        .join('')
                        .substring(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3
                        onClick={() => onOpenMemberProfile(member)}
                        className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
                      >
                        {member.fullName}
                      </h3>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {member.memberCode} · {member.roleInGroup}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-semibold ${
                      isPresent
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {isPresent ? 'Present Today' : 'Pending'}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {group?.name || 'General Congregation'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{member.phone}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{member.email}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => onOpenMemberProfile(member)}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  View Attendance History →
                </button>

                {canModifyMembers && (
                  <button
                    onClick={() => {
                      if (window.confirm(`Remove ${member.fullName} from directory?`)) {
                        deleteMember(member.id);
                      }
                    }}
                    title="Remove Member"
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
