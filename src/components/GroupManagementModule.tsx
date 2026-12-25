import React, { useState, useEffect, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  FolderPlus,
  Edit2,
  Trash2,
  UserCheck,
  Search,
  Sparkles,
  Clock,
  Phone,
  Users,
  X,
  Plus,
  Play,
  CalendarDays,
  Check,
  UserMinus,
} from 'lucide-react';
import { ServiceGroup } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { AppleModal } from './MotionPrimitives';
import { SlideOverDrawer, EmptyStateIllustration, SoftToast } from './SoftMotion';
import {
  getGroupVisualTheme,
  GroupSvgScene,
  GroupAvatarStack,
  GroupSceneKind,
  GROUP_THEME_PRESETS,
} from './GroupVisuals';

const THEME_OPTIONS: Array<{ id: GroupSceneKind | 'auto'; label: string }> = [
  { id: 'auto', label: 'Auto Match' },
  { id: 'choir', label: 'Choir / Music' },
  { id: 'media', label: 'Media / Tech' },
  { id: 'logistics', label: 'Logistics / Usher' },
  { id: 'hospitality', label: 'Care / Welcome' },
  { id: 'youth', label: 'Youth' },
  { id: 'education', label: 'Kids / Study' },
  { id: 'prayer', label: 'Prayer / Outreach' },
  { id: 'constellation', label: 'Constellation' },
];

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

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [drawerGroup, setDrawerGroup] = useState<ServiceGroup | null>(null);
  const [editingGroup, setEditingGroup] = useState<ServiceGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<ServiceGroup | null>(null);
  const [reassignTargetGroupId, setReassignTargetGroupId] = useState<string>('');

  const [pulsingGroupIds, setPulsingGroupIds] = useState<Set<string>>(new Set());
  const [filterQuery, setFilterQuery] = useState('');
  const [transferSearch, setTransferSearch] = useState('');
  const [selectedMemberIdsToTransfer, setSelectedMemberIdsToTransfer] = useState<string[]>([]);
  const [transferActionFeedback, setTransferActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);

  // Sync open detail drawer if groups update
  useEffect(() => {
    if (!drawerGroup) return;
    const latest = serviceGroups.find((g) => g.id === drawerGroup.id);
    if (latest) {
      setDrawerGroup(latest);
    } else {
      setDrawerGroup(null);
    }
  }, [serviceGroups, drawerGroup]);

  // New Group Form State
  const [newGroupName, setNewGroupName] = useState('');
  const [newCategory, setNewCategory] = useState<ServiceGroup['category']>('hospitality');
  const [newThemeOverride, setNewThemeOverride] = useState<GroupSceneKind | 'auto'>('auto');
  const [newDescription, setNewDescription] = useState('');
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newCallBuffer, setNewCallBuffer] = useState<number>(30);
  const [newMeetingFrequency, setNewMeetingFrequency] = useState('Sundays · Weekly');
  const [previewPulse, setPreviewPulse] = useState(false);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 2800);
  };

  const toggleCardPulse = (groupId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPulsingGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const liveCreateTheme = useMemo(
    () => getGroupVisualTheme(newGroupName || 'New Ministry Group', newCategory, newThemeOverride),
    [newGroupName, newCategory, newThemeOverride]
  );

  const filteredGroups = useMemo(() => {
    if (!filterQuery.trim()) return serviceGroups;
    const q = filterQuery.trim().toLowerCase();
    return serviceGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.leadName.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
    );
  }, [serviceGroups, filterQuery]);

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !newLeadName.trim() || isCreatingGroup) return;

    setIsCreatingGroup(true);
    try {
      const chosenTheme = liveCreateTheme;
      const res = await ensureServiceGroup({
        name: newGroupName.trim(),
        category: newCategory,
        description:
          newDescription.trim() ||
          'Ministry service group dedicated to fellowship and sanctuary excellence.',
        leadName: newLeadName.trim(),
        leadPhone: newLeadPhone.trim() || '',
        callTimeMinutesBefore: Number(newCallBuffer),
        colorTheme: newThemeOverride === 'auto' ? chosenTheme.id : newThemeOverride,
        accentHex: chosenTheme.accent,
        meetingFrequency: newMeetingFrequency.trim() || 'Sundays · Weekly',
      });

      if (!res.success || !res.group) {
        setTransferActionFeedback({
          type: 'error',
          text: res.message || 'Unable to create service group.',
        });
        return;
      }

      setIsCreateOpen(false);
      setNewGroupName('');
      setNewDescription('');
      setNewLeadName('');
      setNewLeadPhone('');
      setNewThemeOverride('auto');
      setPreviewPulse(false);
      setDrawerGroup(res.group);
      setTransferActionFeedback({
        type: 'success',
        text: `Service group "${res.group.name}" created.`,
      });
      showToast(`Created "${res.group.name}"`);
      window.setTimeout(() => setTransferActionFeedback(null), 4000);
    } finally {
      setIsCreatingGroup(false);
    }
  };

  const handleEditGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;

    const refreshedTheme = getGroupVisualTheme(editingGroup.name, editingGroup.category);
    updateGroup({
      ...editingGroup,
      accentHex: refreshedTheme.accent,
      colorTheme: refreshedTheme.id,
    });
    setEditingGroup(null);
    showToast(`Updated "${editingGroup.name}"`);
    setTransferActionFeedback({
      type: 'success',
      text: `Group "${editingGroup.name}" updated successfully.`,
    });
    window.setTimeout(() => setTransferActionFeedback(null), 4000);
  };

  const handleDeleteGroupSubmit = () => {
    if (!deletingGroup) return;

    const res = deleteGroup(deletingGroup.id, reassignTargetGroupId || undefined);
    if (res.success) {
      const deletedId = deletingGroup.id;
      setDeletingGroup(null);
      setReassignTargetGroupId('');
      if (drawerGroup?.id === deletedId) {
        setDrawerGroup(null);
      }
      showToast('Group removed and members reassigned');
      setTransferActionFeedback({ type: 'success', text: res.message });
    } else {
      setTransferActionFeedback({ type: 'error', text: res.message });
    }
  };

  const handleExecuteTransfer = async () => {
    if (!drawerGroup || selectedMemberIdsToTransfer.length === 0 || isAssigning) return;

    setIsAssigning(true);
    try {
      const count = selectedMemberIdsToTransfer.length;
      const res = await bulkAssignMembers(selectedMemberIdsToTransfer, drawerGroup.id);
      if (res.success) {
        setSelectedMemberIdsToTransfer([]);
        showToast(`Added ${count} member${count === 1 ? '' : 's'} to ${drawerGroup.name}`);
      }
      setTransferActionFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
      window.setTimeout(() => setTransferActionFeedback(null), 4000);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleSingleAssign = async (
    memberId: string,
    targetGroupId: string | null,
    label?: string
  ) => {
    if (isAssigning) return;
    setIsAssigning(true);
    try {
      const res = await assignMemberToGroup(memberId, targetGroupId);
      if (res.success && label) {
        showToast(label);
      }
      setTransferActionFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
      window.setTimeout(() => setTransferActionFeedback(null), 4000);
    } finally {
      setIsAssigning(false);
    }
  };

  const membersInDrawerGroup = useMemo(
    () =>
      drawerGroup ? members.filter((m) => m.groupId === drawerGroup.id && m.isActive) : [],
    [drawerGroup, members]
  );

  const candidateMembers = useMemo(() => {
    if (!drawerGroup) return [];
    return members
      .filter((m) => m.groupId !== drawerGroup.id && m.isActive)
      .filter((m) => {
        if (!transferSearch.trim()) return true;
        const q = transferSearch.toLowerCase();
        return (
          m.fullName.toLowerCase().includes(q) ||
          (m.preferredName || '').toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          (m.phone || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q)
        );
      });
  }, [drawerGroup, members, transferSearch]);

  const totalAssigned = useMemo(
    () => members.filter((m) => m.isActive && m.groupId).length,
    [members]
  );

  const resolveThemeForGroup = (group: ServiceGroup) => {
    const validOverride =
      group.colorTheme && group.colorTheme in GROUP_THEME_PRESETS
        ? (group.colorTheme as GroupSceneKind)
        : group.colorTheme === 'constellation'
        ? 'constellation'
        : 'auto';
    return getGroupVisualTheme(group.name, group.category, validOverride);
  };

  const drawerTheme = drawerGroup ? resolveThemeForGroup(drawerGroup) : null;

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="soft-card p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Groups &amp; Departments</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {serviceGroups.length} {serviceGroups.length === 1 ? 'Team' : 'Teams'} · {totalAssigned} Assigned
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Ministry Groups &amp; Service Departments
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Hover any card to bring its department illustration to life, or click to manage rosters and leaders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search groups..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="w-44 sm:w-52 pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/[0.08] rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/35"
              />
            </div>

            {canAdminGroups && (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#424dc2] rounded-xl transition-colors whitespace-nowrap shadow-xs"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create Group</span>
              </button>
            )}
          </div>
        </div>

        {transferActionFeedback && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-medium flex items-center justify-between border animate-soft-enter ${
              transferActionFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{transferActionFeedback.text}</span>
            <button
              type="button"
              onClick={() => setTransferActionFeedback(null)}
              className="text-xs hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Bespoke Interactive Group Cards Grid */}
      {filteredGroups.length === 0 ? (
        <div className="soft-card p-12 text-center space-y-3">
          <EmptyStateIllustration variant="groups" className="w-28 h-24" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {serviceGroups.length === 0
              ? 'Create your first ministry group'
              : 'No groups match your search'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {serviceGroups.length === 0
              ? 'Each group automatically receives its own softly tinted color palette and custom interactive SVG scene based on its purpose.'
              : 'Try searching by group name, leader, or ministry category.'}
          </p>
          {serviceGroups.length === 0 && canAdminGroups && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#424dc2] rounded-xl transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Create Service Group</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredGroups.map((group, idx) => {
            const theme = resolveThemeForGroup(group);
            const groupMembers = members.filter(
              (m) => m.groupId === group.id && m.isActive
            );
            const isPulsing = pulsingGroupIds.has(group.id);

            return (
              <article
                key={group.id}
                onClick={() => {
                  setDrawerGroup(group);
                  setSelectedMemberIdsToTransfer([]);
                  setTransferSearch('');
                }}
                style={{ '--stagger-idx': Math.min(idx, 10) } as React.CSSProperties}
                className="grp-card stagger-item group cursor-pointer rounded-[20px] overflow-hidden bg-white dark:bg-[#171d27] border border-slate-200/75 dark:border-white/[0.08] shadow-[0_8px_30px_rgba(15,23,42,0.04)] hover:shadow-[0_18px_46px_-14px_rgba(15,23,42,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                {/* Top Bespoke Inline SVG Visual Stage */}
                <div className="relative h-[142px] w-full overflow-hidden border-b border-slate-900/[0.05] dark:border-white/[0.06]">
                  <GroupSvgScene theme={theme} active={isPulsing} />

                  {/* Subtle top-left category pill */}
                  <span
                    className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.78)',
                      color: theme.accentText,
                      borderColor: theme.borderTint,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: theme.accent }}
                    />
                    {theme.label}
                  </span>

                  {/* Subtle motion preview toggle */}
                  <button
                    type="button"
                    onClick={(e) => toggleCardPulse(group.id, e)}
                    title={isPulsing ? 'Pause animation' : theme.actionLabel}
                    aria-pressed={isPulsing}
                    className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold backdrop-blur-md border transition-all hover:scale-105"
                    style={{
                      backgroundColor: isPulsing ? theme.accent : 'rgba(255, 255, 255, 0.82)',
                      color: isPulsing ? '#ffffff' : theme.accentText,
                      borderColor: theme.borderTint,
                    }}
                  >
                    <Play className={`w-2.5 h-2.5 ${isPulsing ? 'fill-current' : ''}`} />
                    <span>{isPulsing ? 'Live' : theme.actionLabel}</span>
                  </button>

                  {/* Admin Quick Edit/Delete in Top Right */}
                  {canAdminGroups && (
                    <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingGroup(group);
                        }}
                        title="Edit group details"
                        className="p-1.5 rounded-full bg-white/85 text-slate-600 hover:text-slate-900 shadow-xs border border-black/[0.06]"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      {serviceGroups.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingGroup(group);
                            const fallback = serviceGroups.find((g) => g.id !== group.id);
                            setReassignTargetGroupId(fallback ? fallback.id : '');
                          }}
                          title="Delete group"
                          className="p-1.5 rounded-full bg-white/85 text-slate-600 hover:text-rose-600 shadow-xs border border-black/[0.06]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
                        {group.name}
                      </h2>
                      <span
                        className="shrink-0 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg tabular-nums"
                        style={{
                          backgroundColor: theme.accentSoft,
                          color: theme.accent,
                        }}
                      >
                        -{group.callTimeMinutesBefore}m
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300"
                      >
                        <CalendarDays className="w-3 h-3 opacity-70" />
                        <span>{group.meetingFrequency || 'Sundays · Weekly'}</span>
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Lead: {group.leadName}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {group.description}
                    </p>
                  </div>

                  {/* Overlapping Avatar Stack & Live Member Count */}
                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <GroupAvatarStack members={groupMembers} theme={theme} maxVisible={4} />
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
                      <Users className="w-3.5 h-3.5 opacity-60" />
                      <span>
                        {groupMembers.length}{' '}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {groupMembers.length === 1 ? 'member' : 'members'}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Interactive Group Detail Slide-Over Drawer */}
      <SlideOverDrawer
        isOpen={Boolean(drawerGroup)}
        onClose={() => setDrawerGroup(null)}
        maxWidthClass="max-w-xl"
        ariaLabel={drawerGroup ? `${drawerGroup.name} details` : 'Group details'}
      >
        {drawerGroup && drawerTheme && (
          <div className="flex flex-col min-h-full">
            {/* Full-Width Animated SVG Banner */}
            <div className="relative h-48 w-full shrink-0 border-b border-slate-200/60 dark:border-white/[0.08]">
              <GroupSvgScene theme={drawerTheme} active={true} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />

              <button
                type="button"
                onClick={() => setDrawerGroup(null)}
                aria-label="Close drawer"
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/85 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:bg-white shadow-sm backdrop-blur-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 left-5 right-5 z-20 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold backdrop-blur-md mb-1.5"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.88)',
                      color: drawerTheme.accentText,
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    {drawerTheme.label}
                  </span>
                  <h2 className="text-xl font-bold text-white drop-shadow-sm truncate">
                    {drawerGroup.name}
                  </h2>
                </div>

                {canAdminGroups && (
                  <button
                    type="button"
                    onClick={() => setEditingGroup(drawerGroup)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/90 text-slate-800 hover:bg-white shadow-sm backdrop-blur-md transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>

            {/* Drawer Body */}
            <div className="p-5 sm:p-6 space-y-6 flex-1">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {drawerGroup.description}
              </p>

              {/* Leadership & Metadata Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div
                  className="p-3 rounded-2xl border"
                  style={{
                    backgroundColor: drawerTheme.accentSoft,
                    borderColor: drawerTheme.borderTint,
                  }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Department Lead
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1 truncate">
                    {drawerGroup.leadName}
                  </div>
                  {drawerGroup.leadPhone && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                      <Phone className="w-2.5 h-2.5" />
                      <span className="truncate">{drawerGroup.leadPhone}</span>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/[0.06]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Duty Call Time
                  </div>
                  <div className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{drawerGroup.callTimeMinutesBefore}m before service</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {drawerGroup.meetingFrequency || 'Sundays · Weekly'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/[0.06]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Active Roster
                  </div>
                  <div className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                    {membersInDrawerGroup.length}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    assigned members
                  </div>
                </div>
              </div>

              {/* Current Assigned Roster */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Assigned Members ({membersInDrawerGroup.length})
                  </h3>
                </div>

                {membersInDrawerGroup.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No active members assigned yet. Use quick-assign below to add your team.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.07] divide-y divide-slate-100 dark:divide-white/[0.05] max-h-60 overflow-y-auto bg-white dark:bg-slate-900/50">
                    {membersInDrawerGroup.map((member) => (
                      <div
                        key={member.id}
                        className="p-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MemberAvatar
                            fullName={member.fullName}
                            avatarSeed={member.avatarSeed}
                            churchId={member.churchId}
                            memberId={member.id}
                            isActive={member.isActive}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {member.fullName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              {member.memberCode} · {member.roleInGroup}
                            </div>
                          </div>
                        </div>

                        {canAdminGroups && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <select
                              value={member.groupId || ''}
                              disabled={isAssigning}
                              onChange={(e) =>
                                void handleSingleAssign(
                                  member.id,
                                  e.target.value || null,
                                  e.target.value
                                    ? `Transferred ${member.fullName}`
                                    : `Removed ${member.fullName} from group`
                                )
                              }
                              className="px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 disabled:opacity-50"
                            >
                              <option value="">General Congregation</option>
                              {serviceGroups.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={isAssigning}
                              title="Remove from group"
                              onClick={() =>
                                void handleSingleAssign(
                                  member.id,
                                  null,
                                  `Removed ${member.fullName} from ${drawerGroup.name}`
                                )
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-50"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Quick-Assign Member Search */}
              {canAdminGroups && (
                <section className="pt-4 border-t border-slate-100 dark:border-white/[0.06] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Quick-Assign Members
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Search to add members from General Congregation or another group.
                      </p>
                    </div>

                    {selectedMemberIdsToTransfer.length > 0 && (
                      <button
                        type="button"
                        disabled={isAssigning}
                        onClick={() => void handleExecuteTransfer()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition-colors shadow-xs disabled:opacity-50 shrink-0"
                        style={{ backgroundColor: drawerTheme.accent }}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Add ({selectedMemberIdsToTransfer.length})</span>
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search member name, code, or phone..."
                      value={transferSearch}
                      onChange={(e) => setTransferSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/35"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.07] divide-y divide-slate-100 dark:divide-white/[0.05] max-h-60 overflow-y-auto">
                    {candidateMembers.length === 0 ? (
                      <div className="p-5 text-center text-xs text-slate-400">
                        {transferSearch.trim()
                          ? 'No matching members found.'
                          : 'Every active member is already in this group.'}
                      </div>
                    ) : (
                      candidateMembers.slice(0, 18).map((member) => {
                        const isSelected = selectedMemberIdsToTransfer.includes(member.id);
                        const currentGroupName =
                          serviceGroups.find((g) => g.id === member.groupId)?.name || 'General';

                        return (
                          <div
                            key={member.id}
                            onClick={() =>
                              setSelectedMemberIdsToTransfer((prev) =>
                                prev.includes(member.id)
                                  ? prev.filter((id) => id !== member.id)
                                  : [...prev, member.id]
                              )
                            }
                            className={`p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-indigo-50/55 dark:bg-indigo-950/30'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'border-transparent text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                                style={isSelected ? { backgroundColor: drawerTheme.accent } : undefined}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {member.fullName}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {currentGroupName} · {member.memberCode}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isAssigning}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleSingleAssign(
                                  member.id,
                                  drawerGroup.id,
                                  `Added ${member.fullName} to ${drawerGroup.name}`
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-50 shrink-0"
                              style={{
                                backgroundColor: drawerTheme.accentSoft,
                                color: drawerTheme.accent,
                              }}
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              )}

              {/* Drawer Footer Danger Action */}
              {canAdminGroups && serviceGroups.length > 1 && (
                <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDeletingGroup(drawerGroup);
                      const fallback = serviceGroups.find((g) => g.id !== drawerGroup.id);
                      setReassignTargetGroupId(fallback ? fallback.id : '');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Group</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Interactive Create / Add Group Slide-Over Drawer with Live Real-Time Preview */}
      <SlideOverDrawer
        isOpen={isCreateOpen}
        onClose={() => {
          if (!isCreatingGroup) setIsCreateOpen(false);
        }}
        maxWidthClass="max-w-xl"
        ariaLabel="Create New Group"
        disableBackdropClose={isCreatingGroup}
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Create Service Group
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Watch your custom SVG illustration and color palette adapt as you type the group name.
              </p>
            </div>
            <button
              type="button"
              disabled={isCreatingGroup}
              onClick={() => setIsCreateOpen(false)}
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* LIVE REAL-TIME CARD PREVIEW */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Live Card Preview</span>
              <button
                type="button"
                onClick={() => setPreviewPulse((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full normal-case tracking-normal text-[11px] font-semibold transition-colors"
                style={{
                  backgroundColor: previewPulse ? liveCreateTheme.accent : liveCreateTheme.accentSoft,
                  color: previewPulse ? '#ffffff' : liveCreateTheme.accentText,
                }}
              >
                <Play className={`w-2.5 h-2.5 ${previewPulse ? 'fill-current' : ''}`} />
                <span>{previewPulse ? 'Animating' : 'Test Motion'}</span>
              </button>
            </div>

            <div className="grp-card rounded-[20px] overflow-hidden bg-white dark:bg-[#171d27] border border-slate-200/80 dark:border-white/[0.08] shadow-[0_12px_36px_-10px_rgba(15,23,42,0.1)]">
              <div className="relative h-[138px] w-full overflow-hidden border-b border-slate-900/[0.05] dark:border-white/[0.06]">
                <GroupSvgScene theme={liveCreateTheme} active={previewPulse} />
                <span
                  className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.82)',
                    color: liveCreateTheme.accentText,
                    borderColor: liveCreateTheme.borderTint,
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: liveCreateTheme.accent }}
                  />
                  {liveCreateTheme.label}
                </span>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {newGroupName.trim() || 'Youth Choir / Media Team...'}
                  </div>
                  <span
                    className="shrink-0 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg tabular-nums"
                    style={{
                      backgroundColor: liveCreateTheme.accentSoft,
                      color: liveCreateTheme.accent,
                    }}
                  >
                    -{newCallBuffer}m
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                    {newMeetingFrequency.trim() || 'Sundays · Weekly'}
                  </span>
                  <span className="truncate">
                    Lead: {newLeadName.trim() || 'Team Leader'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {newDescription.trim() ||
                    'A welcoming department dedicated to fellowship and Sunday excellence.'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleCreateGroupSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Group Name *
              </label>
              <input
                type="text"
                required
                placeholder="Try 'Youth Choir', 'Media Team', 'Ushers', or 'Welfare'..."
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/35"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Illustration Theme
              </label>
              <div className="flex flex-wrap gap-1.5">
                {THEME_OPTIONS.map((opt) => {
                  const selected = newThemeOverride === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewThemeOverride(opt.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                        selected
                          ? 'text-white border-transparent shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                      }`}
                      style={selected ? { backgroundColor: liveCreateTheme.accent } : undefined}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Department Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ServiceGroup['category'])}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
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
                  Call Buffer (Minutes)
                </label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  required
                  value={newCallBuffer}
                  onChange={(e) => setNewCallBuffer(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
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
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Leader Phone
                </label>
                <input
                  type="tel"
                  placeholder="(555) 234-5678"
                  value={newLeadPhone}
                  onChange={(e) => setNewLeadPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Meeting Day / Rhythm
              </label>
              <input
                type="text"
                placeholder="e.g. Thursdays 6:30 PM & Sundays"
                value={newMeetingFrequency}
                onChange={(e) => setNewMeetingFrequency(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
              />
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
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
              <button
                type="button"
                disabled={isCreatingGroup}
                onClick={() => setIsCreateOpen(false)}
                className="px-4 py-2 font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingGroup}
                className="px-5 py-2 font-semibold text-white rounded-xl shadow-xs transition-colors disabled:opacity-50"
                style={{ backgroundColor: liveCreateTheme.accent }}
              >
                {isCreatingGroup ? 'Creating...' : 'Create Group'}
              </button>
            </div>
          </form>
        </div>
      </SlideOverDrawer>

      {/* Edit Group Modal */}
      <AppleModal
        isOpen={Boolean(editingGroup)}
        onClose={() => setEditingGroup(null)}
        maxWidthClass="max-w-lg"
        ariaLabel="Edit Service Group Details"
      >
        {editingGroup && (
          <div className="p-6">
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
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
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
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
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
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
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
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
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
                  className="px-4 py-2 font-semibold text-white bg-[#4f5bd5] hover:bg-[#424dc2] rounded-xl shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}
      </AppleModal>

      {/* Delete Group Modal */}
      <AppleModal
        isOpen={Boolean(deletingGroup)}
        onClose={() => setDeletingGroup(null)}
        maxWidthClass="max-w-md"
        ariaLabel="Delete Service Group"
      >
        {deletingGroup && (
          <div className="p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Delete Service Group
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Are you sure you want to delete{' '}
              <strong className="text-slate-900 dark:text-white">{deletingGroup.name}</strong>?
            </p>

            {members.filter((m) => m.groupId === deletingGroup.id).length > 0 && (
              <div className="mt-4 p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs space-y-2">
                <div className="font-semibold text-indigo-900 dark:text-indigo-200">
                  Member Reassignment Required
                </div>
                <p className="text-indigo-800 dark:text-indigo-300">
                  This group currently has{' '}
                  <strong>{members.filter((m) => m.groupId === deletingGroup.id).length} members</strong>.
                  Please select where to transfer them so attendance history stays intact:
                </p>
                <select
                  value={reassignTargetGroupId}
                  onChange={(e) => setReassignTargetGroupId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                >
                  {serviceGroups
                    .filter((g) => g.id !== deletingGroup.id)
                    .map((g) => (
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
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-xl shadow-xs"
              >
                Confirm Delete &amp; Transfer
              </button>
            </div>
          </div>
        )}
      </AppleModal>

      <SoftToast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
};
