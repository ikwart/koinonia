import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useChurch, STANDARD_SERVICE_GROUP_PRESETS } from '../context/ChurchContext';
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
  MapPin,
  MessageCircle,
  FolderPlus,
  Plus,
  Layers,
  Trash2,
  Camera,
  Upload,
} from 'lucide-react';
import { ChurchMember, ServiceGroup } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { AppleModal } from './MotionPrimitives';
import { MEMBER_PHOTO_ACCEPT, processMemberPhotoFile } from '../lib/imageUpload';

interface MemberProfileModalProps {
  member: ChurchMember | null;
  onClose: () => void;
}

function parseJoinedYear(joinedDate: string | undefined, fallbackYear: number): number {
  if (!joinedDate) return fallbackYear;
  const parsed = Number(joinedDate.slice(0, 4));
  if (Number.isInteger(parsed) && parsed >= 1900 && parsed <= fallbackYear) {
    return parsed;
  }
  return fallbackYear;
}

export const MemberProfileModal: React.FC<MemberProfileModalProps> = ({
  member,
  onClose,
}) => {
  const {
    serviceGroups,
    ensureServiceGroup,
    memberSections,
    isSectionsLoading,
    sectionsError,
    createMemberSection,
    addOptionToMemberSection,
    updateMemberSection,
    updateMemberSectionOption,
    removeMemberSection,
    removeMemberSectionOption,
    todayRecords,
    attendanceRecords,
    checkInMember,
    updateMember,
    setMemberActiveStatus,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canManageMembers = isChurchAdmin || isSuperAdmin;
  const currentYear = new Date().getFullYear();
  const todayIso = new Date().toISOString().split('T')[0];

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear; y >= 1930; y -= 1) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [fullName, setFullName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [joinedYear, setJoinedYear] = useState<number>(currentYear);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [groupId, setGroupId] = useState('');
  const [roleInGroup, setRoleInGroup] = useState<ChurchMember['roleInGroup']>('Member');
  const [selectedSectionValues, setSelectedSectionValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>(undefined);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Quick inline "+ Add option", rename, and delete confirmation per existing section
  const [addingOptionForSectionId, setAddingOptionForSectionId] = useState<string | null>(null);
  const [inlineOptionDraft, setInlineOptionDraft] = useState('');
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionNameDraft, setEditingSectionNameDraft] = useState('');
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  const [editingOptionNameDraft, setEditingOptionNameDraft] = useState('');
  const [confirmDeleteOptionId, setConfirmDeleteOptionId] = useState<string | null>(null);
  const [isMutatingSection, setIsMutatingSection] = useState(false);

  // Create New Custom Section builder state
  const [isCreatingSection, setIsCreatingSection] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionOptionInput, setNewSectionOptionInput] = useState('');
  const [newSectionOptions, setNewSectionOptions] = useState<string[]>([]);

  // Inline custom department state
  const [isCreatingDept, setIsCreatingDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCategory, setNewDeptCategory] = useState<ServiceGroup['category']>('congregation');
  const [newDeptCallBuffer, setNewDeptCallBuffer] = useState<number>(30);
  const [isSavingDept, setIsSavingDept] = useState(false);

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const lastMemberIdRef = useRef<string | null>(null);

  const serviceGroupOptions = useMemo(() => {
    const existingByLowerName = new Map(
      serviceGroups.map((g) => [g.name.trim().toLowerCase(), g])
    );

    const standardOptions = STANDARD_SERVICE_GROUP_PRESETS.map((preset) => {
      const existing = existingByLowerName.get(preset.name.toLowerCase());
      return {
        value: existing ? existing.id : preset.presetKey,
        label: existing ? existing.name : preset.name,
      };
    });

    const presetNameSet = new Set(
      STANDARD_SERVICE_GROUP_PRESETS.map((p) => p.name.toLowerCase())
    );

    const customOptions = serviceGroups
      .filter((g) => !presetNameSet.has(g.name.trim().toLowerCase()))
      .map((g) => ({
        value: g.id,
        label: g.name,
      }));

    return [...standardOptions, ...customOptions];
  }, [serviceGroups]);

  useEffect(() => {
    if (!member) {
      lastMemberIdRef.current = null;
      return;
    }

    const isNewMemberSelection = lastMemberIdRef.current !== member.id;
    if (isNewMemberSelection) {
      lastMemberIdRef.current = member.id;
      setIsEditingProfile(false);
      setIsCreatingDept(false);
      setNewDeptName('');
      setIsCreatingSection(false);
      setNewSectionTitle('');
      setNewSectionOptionInput('');
      setNewSectionOptions([]);
      setAddingOptionForSectionId(null);
      setInlineOptionDraft('');
      setEditingSectionId(null);
      setConfirmDeleteSectionId(null);
      setEditingOptionId(null);
      setConfirmDeleteOptionId(null);
      setIsEditingNotes(false);
      setConfirmDeactivate(false);
      setFeedback(null);
    }

    if (isNewMemberSelection || (!isEditingProfile && !isEditingNotes)) {
      setFullName(member.fullName);
      setPreferredName(member.preferredName || '');
      setDateOfBirth(member.dateOfBirth || '');
      setJoinedYear(parseJoinedYear(member.joinedDate, currentYear));
      setWhatsappNumber(member.whatsappNumber || '');
      setPhone(member.phone || '');
      setEmail(member.email || '');
      setResidentialAddress(member.residentialAddress || '');
      setGroupId(member.groupId || '');
      setRoleInGroup(member.roleInGroup);
      setSelectedSectionValues(member.sectionAssignments ? { ...member.sectionAssignments } : {});
      setNotes(member.notes || '');
      setAvatarDraft(undefined);
    }
  }, [member, currentYear, isEditingProfile, isEditingNotes]);

  const isBusy = isSaving || isSavingDept || isMutatingSection || isProcessingPhoto;
  const group = member?.groupId ? serviceGroups.find(g => g.id === member.groupId) : undefined;
  const todayRecord = member ? todayRecords.find(r => r.memberId === member.id) : undefined;
  const memberAllRecords = member ? attendanceRecords.filter(r => r.memberId === member.id) : [];

  const handlePhotoSelect = async (file: File | null | undefined, saveImmediately = false) => {
    if (!file || !member || !canManageMembers) return;
    setIsProcessingPhoto(true);
    setFeedback(null);
    try {
      const res = await processMemberPhotoFile(file);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      if (saveImmediately && !isEditingProfile) {
        const updateRes = await updateMember({
          id: member.id,
          avatarSeed: res.dataUrl,
        });
        setFeedback({
          type: updateRes.success ? 'success' : 'error',
          text: updateRes.success ? 'Profile photo updated.' : updateRes.message,
        });
      } else {
        setAvatarDraft(res.dataUrl);
      }
    } finally {
      setIsProcessingPhoto(false);
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    }
  };

  if (!member) {
    return (
      <AppleModal isOpen={false} onClose={onClose} maxWidthClass="max-w-xl">
        <div />
      </AppleModal>
    );
  }

  const handleGroupSelectChange = (val: string) => {
    if (val === '__create_new__') {
      setIsCreatingDept(true);
      setFeedback(null);
      return;
    }
    setGroupId(val);
    setIsCreatingDept(false);
  };

  const handleCreateDepartment = async () => {
    if (!newDeptName.trim() || isBusy) return;
    setIsSavingDept(true);
    setFeedback(null);

    try {
      const res = await ensureServiceGroup({
        name: newDeptName.trim(),
        category: newDeptCategory,
        callTimeMinutesBefore: Number(newDeptCallBuffer) || 30,
      });

      if (!res.success || !res.group) {
        setFeedback({ type: 'error', text: res.message || 'Unable to create custom department.' });
        return;
      }

      setGroupId(res.group.id);
      setNewDeptName('');
      setNewDeptCategory('congregation');
      setNewDeptCallBuffer(30);
      setIsCreatingDept(false);
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsSavingDept(false);
    }
  };

  const parseDraftOptions = (rawInput: string, existingList: string[]): string[] => {
    const pieces = rawInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = [...existingList];
    for (const p of pieces) {
      if (!merged.some((item) => item.toLowerCase() === p.toLowerCase())) {
        merged.push(p);
      }
    }
    return merged;
  };

  const handleAddDraftOptionChip = () => {
    if (!newSectionOptionInput.trim()) return;
    setNewSectionOptions(parseDraftOptions(newSectionOptionInput, newSectionOptions));
    setNewSectionOptionInput('');
  };

  const handleSaveNewSection = async () => {
    if (isBusy) return;
    const title = newSectionTitle.trim();
    if (!title) {
      setFeedback({ type: 'error', text: 'Please enter a section name (e.g. Class, Sunday School Class).' });
      return;
    }

    const finalOptions = parseDraftOptions(newSectionOptionInput, newSectionOptions);
    if (finalOptions.length === 0) {
      setFeedback({ type: 'error', text: 'Please add at least one option under this section.' });
      return;
    }

    setIsMutatingSection(true);
    setFeedback(null);
    try {
      const res = await createMemberSection(title, finalOptions);
      if (!res.success || !res.section) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }

      const firstOption = res.section.optionItems?.[0];
      if (firstOption) {
        setSelectedSectionValues((prev) => ({
          ...prev,
          [res.section!.id]: firstOption.id,
        }));
      }

      setNewSectionTitle('');
      setNewSectionOptionInput('');
      setNewSectionOptions([]);
      setIsCreatingSection(false);
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleSaveInlineOption = async (sectionId: string) => {
    const trimmed = inlineOptionDraft.trim();
    if (!trimmed || isBusy) return;
    setIsMutatingSection(true);
    setFeedback(null);
    try {
      const res = await addOptionToMemberSection(sectionId, trimmed);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      const firstAdded = res.addedOptions?.[0];
      if (firstAdded) {
        setSelectedSectionValues((prev) => ({
          ...prev,
          [sectionId]: firstAdded.id,
        }));
      }
      setInlineOptionDraft('');
      setAddingOptionForSectionId(null);
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleRenameSection = async (sectionId: string) => {
    const trimmed = editingSectionNameDraft.trim();
    if (!trimmed || isBusy) return;
    setIsMutatingSection(true);
    setFeedback(null);
    try {
      const res = await updateMemberSection(sectionId, trimmed);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      setEditingSectionId(null);
      setEditingSectionNameDraft('');
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (isBusy) return;
    setIsMutatingSection(true);
    setFeedback(null);
    try {
      const res = await removeMemberSection(sectionId);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      setSelectedSectionValues((prev) => {
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
      setConfirmDeleteSectionId(null);
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleRenameOption = async (sectionId: string, optionId: string) => {
    const trimmed = editingOptionNameDraft.trim();
    if (!trimmed || isBusy) return;
    setIsMutatingSection(true);
    setFeedback(null);
    try {
      const res = await updateMemberSectionOption(sectionId, optionId, trimmed);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      setEditingOptionId(null);
      setEditingOptionNameDraft('');
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleDeleteOption = async (sectionId: string, optionId: string) => {
    if (isBusy) return;
    setIsMutatingSection(true);
    setFeedback(null);
    try {
      const res = await removeMemberSectionOption(sectionId, optionId);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      setSelectedSectionValues((prev) => {
        if (prev[sectionId] !== optionId) return prev;
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
      setConfirmDeleteOptionId(null);
      setFeedback({ type: 'success', text: res.message });
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMembers || isBusy || !fullName.trim()) return;

    setIsSaving(true);
    setFeedback(null);
    try {
      let resolvedGroupValue = groupId.trim() ? groupId.trim() : null;

      if (isCreatingDept && newDeptName.trim()) {
        const deptRes = await ensureServiceGroup({
          name: newDeptName.trim(),
          category: newDeptCategory,
          callTimeMinutesBefore: Number(newDeptCallBuffer) || 30,
        });
        if (!deptRes.success || !deptRes.group) {
          setFeedback({ type: 'error', text: deptRes.message || 'Unable to create custom department.' });
          return;
        }
        resolvedGroupValue = deptRes.group.id;
        setGroupId(deptRes.group.id);
        setIsCreatingDept(false);
        setNewDeptName('');
      }

      const nextAssignments = { ...selectedSectionValues };
      if (isCreatingSection && newSectionTitle.trim()) {
        const finalOptions = parseDraftOptions(newSectionOptionInput, newSectionOptions);
        if (finalOptions.length > 0) {
          const secRes = await createMemberSection(newSectionTitle.trim(), finalOptions);
          if (!secRes.success || !secRes.section) {
            setFeedback({ type: 'error', text: secRes.message || 'Unable to save custom section.' });
            return;
          }
          const firstOpt = secRes.section.optionItems?.[0];
          if (firstOpt) {
            nextAssignments[secRes.section.id] = firstOpt.id;
          }
        }
        setIsCreatingSection(false);
        setNewSectionTitle('');
        setNewSectionOptionInput('');
        setNewSectionOptions([]);
      }

      const cleanedAssignments: Record<string, string> = {};
      for (const [secId, optId] of Object.entries(nextAssignments)) {
        if (secId.trim() && optId.trim()) {
          cleanedAssignments[secId.trim()] = optId.trim();
        }
      }

      const res = await updateMember({
        id: member.id,
        fullName: fullName.trim(),
        preferredName: preferredName.trim() || null,
        dateOfBirth: dateOfBirth.trim() || undefined,
        whatsappNumber: whatsappNumber.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        residentialAddress: residentialAddress.trim() || null,
        groupId: resolvedGroupValue,
        roleInGroup,
        joinedYear,
        sectionAssignments: cleanedAssignments,
        notes: notes.trim() || null,
        ...(avatarDraft !== undefined ? { avatarSeed: avatarDraft } : {}),
      });

      if (res.success) {
        setAvatarDraft(undefined);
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

  const handleCheckIn = async () => {
    if (isCheckingIn) return;
    setIsCheckingIn(true);
    setFeedback(null);
    try {
      const res = await checkInMember(member.id);
      setFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message,
      });
    } finally {
      setIsCheckingIn(false);
    }
  };

  const totalLogged = memberAllRecords.length;
  const onTimeLogged = memberAllRecords.filter(
    r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
  ).length;
  const punctualityScore = totalLogged > 0 ? Math.round((onTimeLogged / totalLogged) * 100) : 100;
  const memberSectionEntries = Object.entries(member.customSections || {});

  const displayedAvatarSeed = avatarDraft !== undefined ? avatarDraft : member.avatarSeed;

  return (
    <AppleModal
      isOpen={Boolean(member)}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      ariaLabel={`${member.fullName} profile`}
      disableBackdropClose={isBusy}
    >
      <div className="p-6">
        <input
          ref={photoInputRef}
          type="file"
          accept={MEMBER_PHOTO_ACCEPT}
          disabled={isBusy}
          onChange={(e) => void handlePhotoSelect(e.target.files?.[0], !isEditingProfile)}
          className="hidden"
        />

        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.08] gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {canManageMembers ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => photoInputRef.current?.click()}
                title="Click to upload or change profile photo"
                className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <MemberAvatar
                  fullName={member.fullName}
                  avatarSeed={displayedAvatarSeed}
                  churchId={member.churchId}
                  memberId={member.id}
                  isActive={member.isActive}
                  size="lg"
                />
                <span className="absolute inset-0 rounded-full bg-slate-900/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {isProcessingPhoto ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </span>
              </button>
            ) : (
              <MemberAvatar
                fullName={member.fullName}
                avatarSeed={displayedAvatarSeed}
                churchId={member.churchId}
                memberId={member.id}
                isActive={member.isActive}
                size="lg"
              />
            )}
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

            {/* Profile Photo Controls */}
            <div className="flex items-center gap-3.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-black/[0.06] dark:border-white/[0.08]">
              <MemberAvatar
                fullName={fullName || member.fullName}
                avatarSeed={displayedAvatarSeed}
                churchId={member.churchId}
                memberId={member.id}
                size="lg"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 disabled:opacity-50 transition-colors"
                >
                  {isProcessingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{displayedAvatarSeed ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                {displayedAvatarSeed && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setAvatarDraft(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={isBusy}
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
                  disabled={isBusy}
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
                  Date of Birth
                </label>
                <input
                  type="date"
                  max={todayIso}
                  disabled={isBusy}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Year of Joining Church
                </label>
                <select
                  value={joinedYear}
                  disabled={isBusy}
                  onChange={(e) => setJoinedYear(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr === currentYear ? `${yr} (This Year)` : yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  disabled={isBusy}
                  placeholder="Primary WhatsApp number"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Other Phone Number
                </label>
                <input
                  type="tel"
                  disabled={isBusy}
                  placeholder="Optional alternate phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled={isBusy}
                  placeholder="Optional"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Residential Address
                </label>
                <input
                  type="text"
                  disabled={isBusy}
                  placeholder="Optional home / street address"
                  value={residentialAddress}
                  onChange={(e) => setResidentialAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Sunday Service Group / Department
                  </label>
                  {!isCreatingDept && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setIsCreatingDept(true)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Dept</span>
                    </button>
                  )}
                </div>
                <select
                  value={isCreatingDept ? '__create_new__' : groupId}
                  disabled={isBusy}
                  onChange={(e) => handleGroupSelectChange(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="">General Congregation / Unassigned</option>
                  {serviceGroupOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="__create_new__">+ Create New Department...</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Role in Group
                </label>
                <select
                  value={roleInGroup}
                  disabled={isBusy}
                  onChange={(e) => setRoleInGroup(e.target.value as ChurchMember['roleInGroup'])}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="Member">Member</option>
                  <option value="Leader">Leader</option>
                  <option value="Assistant">Assistant</option>
                  <option value="Pastor">Pastor</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {isCreatingDept && (
              <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-semibold text-blue-900 dark:text-blue-200">
                    <FolderPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Add New Sunday Service Department / Group</span>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingDept}
                    onClick={() => {
                      setIsCreatingDept(false);
                      setNewDeptName('');
                    }}
                    className="text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  >
                    Cancel
                  </button>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    disabled={isBusy}
                    placeholder="e.g. Sanctuary Choir, Protocol, Welfare"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Category
                    </label>
                    <select
                      value={newDeptCategory}
                      disabled={isBusy}
                      onChange={(e) =>
                        setNewDeptCategory(e.target.value as ServiceGroup['category'])
                      }
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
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
                      Call Time (mins)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={180}
                      disabled={isBusy}
                      value={newDeptCallBuffer}
                      onChange={(e) => setNewDeptCallBuffer(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!newDeptName.trim() || isBusy}
                    onClick={() => void handleCreateDepartment()}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded font-semibold"
                  >
                    {isSavingDept ? 'Creating...' : 'Create & Select'}
                  </button>
                </div>
              </div>
            )}

            {/* Church-Specific Member Sections */}
            <div className="p-3 rounded-lg border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-950 dark:text-indigo-200">
                  <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Church-Specific Member Sections</span>
                </div>
                {!isCreatingSection && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setIsCreatingSection(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Section</span>
                  </button>
                )}
              </div>

              {sectionsError && (
                <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-200">
                  {sectionsError}
                </div>
              )}

              {isSectionsLoading && memberSections.length === 0 ? (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading church sections...</span>
                </div>
              ) : (
                memberSections.map((sec) => {
                  const isAddingOption = addingOptionForSectionId === sec.id;
                  const isEditingThisSection = editingSectionId === sec.id;
                  const isConfirmingDeleteSection = confirmDeleteSectionId === sec.id;
                  const selectedOptId = selectedSectionValues[sec.id] || '';
                  const selectedOpt = sec.optionItems?.find((o) => o.id === selectedOptId);
                  const isEditingThisOpt = selectedOpt && editingOptionId === selectedOpt.id;
                  const isConfirmingDeleteOpt =
                    selectedOpt && confirmDeleteOptionId === selectedOpt.id;

                  return (
                    <div
                      key={sec.id}
                      className="p-2.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {isEditingThisSection ? (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              disabled={isBusy}
                              value={editingSectionNameDraft}
                              onChange={(e) => setEditingSectionNameDraft(e.target.value)}
                              className="flex-1 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="button"
                              disabled={!editingSectionNameDraft.trim() || isBusy}
                              onClick={() => void handleRenameSection(sec.id)}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setEditingSectionId(null)}
                              className="px-1.5 py-1 text-[11px] text-slate-500"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <label className="font-semibold text-slate-800 dark:text-slate-200">
                              {sec.name}
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setAddingOptionForSectionId(isAddingOption ? null : sec.id);
                                  setInlineOptionDraft('');
                                  setConfirmDeleteSectionId(null);
                                }}
                                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add Option</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingSectionId(sec.id);
                                  setEditingSectionNameDraft(sec.name);
                                  setConfirmDeleteSectionId(null);
                                }}
                                title={`Rename "${sec.name}"`}
                                className="p-0.5 text-slate-400 hover:text-indigo-600"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setConfirmDeleteSectionId(
                                    isConfirmingDeleteSection ? null : sec.id
                                  );
                                  setEditingSectionId(null);
                                }}
                                title={`Delete "${sec.name}" section`}
                                className="p-0.5 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {isConfirmingDeleteSection && (
                        <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-rose-800 dark:text-rose-200">
                            Delete &ldquo;{sec.name}&rdquo; and all its options?
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteSection(sec.id)}
                              className="px-2 py-0.5 rounded font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50"
                            >
                              {isMutatingSection ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteSectionId(null)}
                              className="px-1 text-slate-600 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      <select
                        value={selectedOptId}
                        disabled={isBusy}
                        onChange={(e) => {
                          setEditingOptionId(null);
                          setConfirmDeleteOptionId(null);
                          setSelectedSectionValues((prev) => ({
                            ...prev,
                            [sec.id]: e.target.value,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                      >
                        <option value="">-- Not Selected --</option>
                        {(sec.optionItems || []).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name}
                          </option>
                        ))}
                      </select>

                      {selectedOpt && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          {isEditingThisOpt ? (
                            <div className="flex items-center gap-1.5 w-full">
                              <input
                                type="text"
                                disabled={isBusy}
                                value={editingOptionNameDraft}
                                onChange={(e) => setEditingOptionNameDraft(e.target.value)}
                                className="flex-1 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                              />
                              <button
                                type="button"
                                disabled={!editingOptionNameDraft.trim() || isBusy}
                                onClick={() => void handleRenameOption(sec.id, selectedOpt.id)}
                                className="px-2 py-1 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingOptionId(null)}
                                className="px-1.5 py-1 text-slate-500"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : isConfirmingDeleteOpt ? (
                            <div className="flex items-center justify-between gap-2 w-full p-1.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                              <span className="text-rose-800 dark:text-rose-200">
                                Remove option &ldquo;{selectedOpt.name}&rdquo;?
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteOption(sec.id, selectedOpt.id)}
                                  className="px-2 py-0.5 font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteOptionId(null)}
                                  className="px-1 text-slate-600 dark:text-slate-300"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingOptionId(selectedOpt.id);
                                  setEditingOptionNameDraft(selectedOpt.name);
                                  setConfirmDeleteOptionId(null);
                                }}
                                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium"
                              >
                                Rename &ldquo;{selectedOpt.name}&rdquo;
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setConfirmDeleteOptionId(selectedOpt.id);
                                  setEditingOptionId(null);
                                }}
                                className="hover:text-rose-600 font-medium"
                              >
                                Delete Option
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {isAddingOption && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            disabled={isBusy}
                            placeholder={`New option(s) under ${sec.name} (comma-separated)...`}
                            value={inlineOptionDraft}
                            onChange={(e) => setInlineOptionDraft(e.target.value)}
                            className="flex-1 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={!inlineOptionDraft.trim() || isBusy}
                            onClick={() => void handleSaveInlineOption(sec.id)}
                            className="px-2 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded"
                          >
                            {isMutatingSection ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {isCreatingSection && (
                <div className="p-2.5 rounded-md bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-indigo-950 dark:text-indigo-200">
                      Create New Section
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setIsCreatingSection(false);
                        setNewSectionTitle('');
                        setNewSectionOptionInput('');
                        setNewSectionOptions([]);
                      }}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                  <input
                    type="text"
                    disabled={isBusy}
                    placeholder="Section name (e.g. Class, Sunday School Class)"
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      disabled={isBusy}
                      placeholder="Options (comma-separated or add one by one)"
                      value={newSectionOptionInput}
                      onChange={(e) => setNewSectionOptionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddDraftOptionChip();
                        }
                      }}
                      className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={!newSectionOptionInput.trim() || isBusy}
                      onClick={handleAddDraftOptionChip}
                      className="px-2.5 py-1.5 font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded"
                    >
                      Add
                    </button>
                  </div>
                  {newSectionOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {newSectionOptions.map((opt) => (
                        <span
                          key={opt}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px]"
                        >
                          <span>{opt}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setNewSectionOptions((prev) => prev.filter((item) => item !== opt))
                            }
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={
                        !newSectionTitle.trim() ||
                        (newSectionOptions.length === 0 && !newSectionOptionInput.trim()) ||
                        isBusy
                      }
                      onClick={() => void handleSaveNewSection()}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded font-semibold"
                    >
                      {isMutatingSection ? 'Saving...' : 'Save Section'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pastoral / Usher Notes
              </label>
              <textarea
                rows={3}
                disabled={isBusy}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes..."
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setIsEditingProfile(false);
                  setIsCreatingDept(false);
                  setNewDeptName('');
                  setIsCreatingSection(false);
                  setNewSectionTitle('');
                  setNewSectionOptionInput('');
                  setNewSectionOptions([]);
                  setAddingOptionForSectionId(null);
                  setEditingSectionId(null);
                  setConfirmDeleteSectionId(null);
                  setEditingOptionId(null);
                  setConfirmDeleteOptionId(null);
                  setFullName(member.fullName);
                  setPreferredName(member.preferredName || '');
                  setDateOfBirth(member.dateOfBirth || '');
                  setJoinedYear(parseJoinedYear(member.joinedDate, currentYear));
                  setWhatsappNumber(member.whatsappNumber || '');
                  setPhone(member.phone || '');
                  setEmail(member.email || '');
                  setResidentialAddress(member.residentialAddress || '');
                  setGroupId(member.groupId || '');
                  setRoleInGroup(member.roleInGroup);
                  setSelectedSectionValues(
                    member.sectionAssignments ? { ...member.sectionAssignments } : {}
                  );
                  setNotes(member.notes || '');
                }}
                className="px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy || !fullName.trim()}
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
                  disabled={isCheckingIn}
                  onClick={() => void handleCheckIn()}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md shadow-xs shrink-0"
                >
                  {isCheckingIn ? 'Checking In...' : 'Check In Now'}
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
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className={member.whatsappNumber ? '' : 'italic text-slate-400'}>
                    WhatsApp: {member.whatsappNumber || 'Not provided'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className={member.phone ? '' : 'italic text-slate-400'}>
                    Other Phone: {member.phone || 'Not provided'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className={`truncate ${member.email ? '' : 'italic text-slate-400'}`}>
                    {member.email || 'Not provided'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Year Joined Church: {member.joinedDate ? member.joinedDate.slice(0, 4) : '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className={member.dateOfBirth ? '' : 'italic text-slate-400'}>
                    Date of Birth: {member.dateOfBirth || 'Not provided'}
                  </span>
                </div>
                <div className="sm:col-span-2 flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className={member.residentialAddress ? '' : 'italic text-slate-400'}>
                    Address: {member.residentialAddress || 'Not provided'}
                  </span>
                </div>
              </div>
            </div>

            {/* Custom Church Sections Display */}
            {memberSectionEntries.length > 0 && (
              <div className="mt-4 p-3.5 rounded-lg border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-indigo-950/15 space-y-2 text-xs">
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Church-Specific Member Sections</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {memberSectionEntries.map(([secName, secVal]) => (
                    <div
                      key={secName}
                      className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        {secName}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {secVal}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </AppleModal>
  );
};
