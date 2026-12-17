import React, { useState, useEffect } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  FolderPlus,
  Edit2,
  Trash2,
  UserCheck,
  Search,
} from 'lucide-react';
import { ServiceGroup } from '../types/church';

export const GroupManagementModule: React.FC = () => {
  const {
    serviceGroups,
    members,
    ensureServiceGroup,
    updateGroup,
    deleteGroup,
    assignMemberToGroup,
    bulkAssignMembers,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canAdminGroups = isChurchAdmin || isSuperAdmin;

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ServiceGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<ServiceGroup | null>(null);
  const [reassignTargetGroupId, setReassignTargetGroupId] = useState<string>('');

  const [activeManageGroup, setActiveManageGroup] = useState<ServiceGroup | null>(serviceGroups[0] || null);
  const [transferSearch, setTransferSearch] = useState('');
  const [selectedMemberIdsToTransfer, setSelectedMemberIdsToTransfer] = useState<string[]>([]);
  const [transferActionFeedback, setTransferActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    if (serviceGroups.length === 0) {
      setActiveManageGroup(null);
    } else if (!activeManageGroup || !serviceGroups.some(g => g.id === activeManageGroup.id)) {
      setActiveManageGroup(serviceGroups[0]);
    }
  }, [serviceGroups, activeManageGroup]);

  // New Group Form State
  const [newGroupName, setNewGroupName] = useState('');
  const [newCategory, setNewCategory] = useState<ServiceGroup['category']>('hospitality');
  const [newDescription, setNewDescription] = useState('');
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newCallBuffer, setNewCallBuffer] = useState<number>(30);
  const [newMeetingFrequency, setNewMeetingFrequency] = useState('Weekly Sunday morning service');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !newLeadName.trim() || isCreatingGroup) return;

    setIsCreatingGroup(true);
    try {
      const res = await ensureServiceGroup({
        name: newGroupName.trim(),
        category: newCategory,
        description: newDescription.trim() || 'Ministry service group dedicated to sanctuary excellence.',
        leadName: newLeadName.trim(),
        leadPhone: newLeadPhone.trim() || '',
        callTimeMinutesBefore: Number(newCallBuffer),
        colorTheme: 'blue',
        accentHex: '#2563EB',
        meetingFrequency: newMeetingFrequency.trim(),
      });

      if (!res.success || !res.group) {
        setTransferActionFeedback({
          type: 'error',
          text: res.message || 'Unable to create service group.',
        });
        return;
      }

      setIsCreateModalOpen(false);
      setNewGroupName('');
      setNewDescription('');
      setNewLeadName('');
      setNewLeadPhone('');
      setActiveManageGroup(res.group);
      setTransferActionFeedback({
        type: 'success',
        text: `Service group "${res.group.name}" created successfully.`,
      });
      setTimeout(() => setTransferActionFeedback(null), 4000);
    } finally {
      setIsCreatingGroup(false);
    }
  };

  const handleEditGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;

    updateGroup(editingGroup);
    setEditingGroup(null);
    setTransferActionFeedback({
      type: 'success',
      text: `Group "${editingGroup.name}" updated successfully.`,
    });
    setTimeout(() => setTransferActionFeedback(null), 4000);
  };

  const handleDeleteGroupSubmit = () => {
    if (!deletingGroup) return;

    const res = deleteGroup(deletingGroup.id, reassignTargetGroupId || undefined);
    if (res.success) {
      setDeletingGroup(null);
      setReassignTargetGroupId('');
      if (activeManageGroup?.id === deletingGroup.id) {
        setActiveManageGroup(serviceGroups.find(g => g.id !== deletingGroup.id) || null);
      }
      setTransferActionFeedback({ type: 'success', text: res.message });
    } else {
      setTransferActionFeedback({ type: 'error', text: res.message });
    }
  };

  const handleExecuteTransfer = async () => {
    if (!activeManageGroup || selectedMemberIdsToTransfer.length === 0 || isAssigning) return;

    setIsAssigning(true);
    try {
      const res = await bulkAssignMembers(selectedMemberIdsToTransfer, activeManageGroup.id);
      if (res.success) {
        setSelectedMemberIdsToTransfer([]);
      }
      setTransferActionFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
      setTimeout(() => setTransferActionFeedback(null), 4000);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleSingleAssign = async (memberId: string, targetGroupId: string | null) => {
    if (isAssigning) return;
    setIsAssigning(true);
    try {
      const res = await assignMemberToGroup(memberId, targetGroupId);
      setTransferActionFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
      setTimeout(() => setTransferActionFeedback(null), 4000);
    } finally {
      setIsAssigning(false);
    }
  };

  const membersInActiveGroup = activeManageGroup
    ? members.filter(m => m.groupId === activeManageGroup.id && m.isActive)
    : [];

  const membersNotInActiveGroup = activeManageGroup
    ? members.filter(m => m.groupId !== activeManageGroup.id && m.isActive).filter(m => {
        if (!transferSearch.trim()) return true;
        const q = transferSearch.toLowerCase();
        return (
          m.fullName.toLowerCase().includes(q) ||
          (m.preferredName || '').toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          (m.whatsappNumber || '').toLowerCase().includes(q) ||
          (m.phone || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q)
        );
      })
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Departmental Administration</span>
              <span aria-hidden="true">·</span>
              <span>{serviceGroups.length} Active Sunday Service Groups</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Service Group Management &amp; Member Assignments
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Create service groups, configure required call time buffers, and assign church members to their ministry teams.
            </p>
          </div>

          {canAdminGroups && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create Service Group</span>
            </button>
          )}
        </div>

        {transferActionFeedback && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs font-medium flex items-center justify-between border ${
              transferActionFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{transferActionFeedback.text}</span>
            <button onClick={() => setTransferActionFeedback(null)} className="text-xs hover:underline">
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Main Two-Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Service Ministry Groups
            </h2>
            <span className="text-xs text-slate-400">{serviceGroups.length} Groups</span>
          </div>

          <div className="space-y-2.5">
            {serviceGroups.length === 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No Supabase service groups found for this church yet. Members can still be registered as General Congregation (Unassigned).
              </div>
            )}
            {serviceGroups.map((group) => {
              const groupMemberCount = members.filter(m => m.groupId === group.id && m.isActive).length;
              const isSelected = activeManageGroup?.id === group.id;

              return (
                <div
                  key={group.id}
                  onClick={() => setActiveManageGroup(group)}
                  className={`cursor-pointer p-4 rounded-xl border transition-all text-left flex flex-col justify-between ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {group.name}
                        </h3>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Lead: {group.leadName} · {group.leadPhone}
                        </div>
                      </div>

                      <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                        {groupMemberCount} members
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                      {group.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="font-mono text-blue-700 dark:text-blue-400 font-medium">
                      Call Buffer: {group.callTimeMinutesBefore}m before service
                    </span>

                    {canAdminGroups && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingGroup(group);
                          }}
                          className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-slate-200 rounded"
                          title="Edit group details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {serviceGroups.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingGroup(group);
                              const fallback = serviceGroups.find(g => g.id !== group.id);
                              setReassignTargetGroupId(fallback ? fallback.id : '');
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Delete group"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Member Assignment & Roster Tool */}
        <div className="lg:col-span-7 space-y-4">
          {activeManageGroup ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {activeManageGroup.name}
                    </h2>
                    <span className="text-xs text-slate-500 font-mono">
                      ({membersInActiveGroup.length} Assigned Members)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Call time buffer: {activeManageGroup.callTimeMinutesBefore} minutes prior to service start
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Current Assigned Roster ({membersInActiveGroup.length})
                </div>

                {membersInActiveGroup.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 border border-dashed rounded-lg">
                    No church members are currently assigned to this service group.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg overflow-hidden text-xs max-h-56 overflow-y-auto">
                    {membersInActiveGroup.map((member) => (
                      <div
                        key={member.id}
                        className="p-2.5 flex items-center justify-between hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {member.fullName}
                          </span>
                          <span className="text-slate-400 ml-2 font-mono">
                            {member.memberCode} · {member.roleInGroup}
                          </span>
                        </div>

                        {canAdminGroups && (
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={member.groupId || ''}
                              disabled={isAssigning}
                              onChange={(e) =>
                                void handleSingleAssign(member.id, e.target.value || null)
                              }
                              className="px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-300 disabled:opacity-50"
                            >
                              <option value="">Unassign (General Congregation)</option>
                              {serviceGroups.map(g => (
                                <option key={g.id} value={g.id}>
                                  Transfer to {g.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canAdminGroups && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Assign Existing Members into {activeManageGroup.name}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Select church members from other groups or general congregation to transfer here
                      </p>
                    </div>

                    {selectedMemberIdsToTransfer.length > 0 && (
                      <button
                        type="button"
                        disabled={isAssigning}
                        onClick={() => void handleExecuteTransfer()}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-xs flex items-center gap-1.5"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>
                          {isAssigning
                            ? 'Assigning...'
                            : `Transfer Selected (${selectedMemberIdsToTransfer.length})`}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search candidate members to assign..."
                      value={transferSearch}
                      onChange={(e) => setTransferSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-lg max-h-56 overflow-y-auto text-xs">
                    {membersNotInActiveGroup.slice(0, 15).map((member) => {
                      const isSelected = selectedMemberIdsToTransfer.includes(member.id);
                      const currentGroupName = serviceGroups.find(g => g.id === member.groupId)?.name || 'General';

                      return (
                        <div
                          key={member.id}
                          onClick={() => {
                            setSelectedMemberIdsToTransfer(prev =>
                              prev.includes(member.id)
                                ? prev.filter(id => id !== member.id)
                                : [...prev, member.id]
                            );
                          }}
                          className={`p-2.5 flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50/50 dark:bg-blue-950/20'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="rounded text-blue-600 focus:ring-blue-600"
                            />
                            <div>
                              <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {member.fullName}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Current: {currentGroupName} · {member.memberCode}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isAssigning}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleSingleAssign(member.id, activeManageGroup.id);
                            }}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 disabled:opacity-50"
                          >
                            Assign Now →
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border rounded-xl p-8 text-center text-xs text-slate-400">
              Select a service group from the left to view roster and manage assignments.
            </div>
          )}
        </div>
      </div>

      {/* Create New Group Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-lg w-full shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Create New Sunday Service Group
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure group profile and duty arrival buffer for attendance tracking.
            </p>

            <form onSubmit={handleCreateGroupSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Service Group Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Altar Counseling & Intercession Team"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Department Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="worship">Worship</option>
                    <option value="hospitality">Hospitality</option>
                    <option value="technical">Technical</option>
                    <option value="pastoral">Pastoral</option>
                    <option value="teaching">Teaching</option>
                    <option value="youth">Youth</option>
                    <option value="outreach">Outreach</option>
                    <option value="congregation">Congregation</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Call Buffer (Minutes Before Service)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    required
                    value={newCallBuffer}
                    onChange={(e) => setNewCallBuffer(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Group Leader Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deaconess Ruth King"
                    value={newLeadName}
                    onChange={(e) => setNewLeadName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Leader Contact Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="(555) 234-5678"
                    value={newLeadPhone}
                    onChange={(e) => setNewLeadPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ministry Description &amp; Scope
                </label>
                <textarea
                  rows={2}
                  placeholder="Outline roles, sanctuary responsibilities, and team objectives..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isCreatingGroup}
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-slate-500 hover:text-slate-800 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingGroup}
                  className="px-4 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-xs"
                >
                  {isCreatingGroup ? 'Creating...' : 'Create Service Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Group Modal */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-lg w-full shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Edit Service Group Details
            </h3>

            <form onSubmit={handleEditGroupSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Group Name
                </label>
                <input
                  type="text"
                  required
                  value={editingGroup.name}
                  onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Leader Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingGroup.leadName}
                    onChange={(e) => setEditingGroup({ ...editingGroup, leadName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Call Buffer (Minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    required
                    value={editingGroup.callTimeMinutesBefore}
                    onChange={(e) =>
                      setEditingGroup({
                        ...editingGroup,
                        callTimeMinutesBefore: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editingGroup.description}
                  onChange={(e) => setEditingGroup({ ...editingGroup, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="px-4 py-2 text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Group Modal */}
      {deletingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Delete Service Group
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Are you sure you want to delete <strong className="text-slate-900 dark:text-white">{deletingGroup.name}</strong>?
            </p>

            {members.filter(m => m.groupId === deletingGroup.id).length > 0 && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg text-xs space-y-2">
                <div className="font-semibold text-blue-900 dark:text-blue-200">
                  Member Reassignment Required
                </div>
                <p className="text-blue-800 dark:text-blue-300">
                  This group currently has{' '}
                  <strong>{members.filter(m => m.groupId === deletingGroup.id).length} members</strong>.
                  Please select where to transfer these members so their attendance history remains intact:
                </p>
                <select
                  value={reassignTargetGroupId}
                  onChange={(e) => setReassignTargetGroupId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-xs"
                >
                  {serviceGroups
                    .filter(g => g.id !== deletingGroup.id)
                    .map(g => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setDeletingGroup(null)}
                className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteGroupSubmit}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg shadow-xs"
              >
                Confirm Delete &amp; Transfer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
