import React from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  X,
  Shield,
  ShieldCheck,
  UserCheck,
  User,
  Users,
  Check,
  Minus,
} from 'lucide-react';
import { ActiveUser, UserRole } from '../types/church';

interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { currentUser, availableUsers, setCurrentUser, serviceGroups } = useChurch();

  if (!isOpen) return null;

  const handleSelectUser = (user: ActiveUser) => {
    setCurrentUser(user);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-700 dark:text-amber-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                User Roles &amp; Permissions Switcher
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch between Administrator, Group Leader, and Member roles to test specific privileges and interfaces.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Account Selection Grid */}
        <div className="mt-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Select Active Profile
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {availableUsers.map((u) => {
              const isSelected = currentUser.id === u.id;
              const group = serviceGroups.find(g => g.id === u.assignedGroupId);

              return (
                <div
                  key={u.id}
                  onClick={() => handleSelectUser(u)}
                  className={`cursor-pointer p-3.5 rounded-xl border text-xs transition-all flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50/30 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {u.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          u.role === 'admin'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                            : u.role === 'leader'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>

                    <div className="text-slate-500 dark:text-slate-400 mt-1">
                      {u.title}
                    </div>

                    {u.role === 'leader' && group && (
                      <div className="text-amber-700 dark:text-amber-400 font-medium text-[11px] mt-0.5">
                        Assigned: {group.name}
                      </div>
                    )}
                  </div>

                  {isSelected && (
                    <span className="text-amber-700 dark:text-amber-400 shrink-0 font-bold">
                      Active
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Defined Role Permissions Matrix */}
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Role Permission Matrix
          </div>

          <div className="overflow-x-auto text-xs border rounded-lg">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
                  <th className="py-2 px-3">System Capability</th>
                  <th className="py-2 px-3 text-center">Administrator</th>
                  <th className="py-2 px-3 text-center">Group Leader</th>
                  <th className="py-2 px-3 text-center">Member</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="py-2 px-3">Mark Arrival Attendance</td>
                  <td className="py-2 px-3 text-center text-emerald-700 dark:text-emerald-400 font-semibold">
                    All Church
                  </td>
                  <td className="py-2 px-3 text-center text-amber-700 dark:text-amber-400 font-semibold">
                    Own Group
                  </td>
                  <td className="py-2 px-3 text-center text-slate-600 dark:text-slate-400">
                    Self Only
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3">Attendance &amp; Trends Analytics</td>
                  <td className="py-2 px-3 text-center text-emerald-700 dark:text-emerald-400 font-semibold">
                    Global Multi-Week
                  </td>
                  <td className="py-2 px-3 text-center text-amber-700 dark:text-amber-400 font-semibold">
                    Group Scoped
                  </td>
                  <td className="py-2 px-3 text-center text-slate-400">
                    Personal Streak
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3">Create &amp; Delete Service Groups</td>
                  <td className="py-2 px-3 text-center text-emerald-700 font-bold">✓ Full Access</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-2 px-3">Assign &amp; Transfer Members</td>
                  <td className="py-2 px-3 text-center text-emerald-700 font-bold">✓ Full Access</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-2 px-3">Adjust Duty Call Buffers</td>
                  <td className="py-2 px-3 text-center text-emerald-700 font-bold">✓ All Groups</td>
                  <td className="py-2 px-3 text-center text-amber-700 font-semibold">Own Group</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-2 px-3">AI Pastoral Executive Brief</td>
                  <td className="py-2 px-3 text-center text-emerald-700 font-bold">✓ Full Brief</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                  <td className="py-2 px-3 text-center text-slate-400">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 rounded-lg"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
