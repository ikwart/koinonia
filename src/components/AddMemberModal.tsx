import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useChurch, STANDARD_SERVICE_GROUP_PRESETS } from '../context/ChurchContext';
import {
  X,
  UserPlus,
  AlertCircle,
  Loader2,
  FolderPlus,
  Plus,
  Calendar,
  Layers,
  Trash2,
  Edit2,
  Camera,
  Upload,
} from 'lucide-react';
import { ChurchMember, ServiceGroup } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { AppleModal } from './MotionPrimitives';
import { MEMBER_PHOTO_ACCEPT, processMemberPhotoFile } from '../lib/imageUpload';

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({ isOpen, onClose }) => {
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
    addMember,
    checkInMember,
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

  const [fullName, setFullName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [joinedYear, setJoinedYear] = useState<number>(currentYear);
  const [groupId, setGroupId] = useState('');
  const [roleInGroup, setRoleInGroup] = useState<ChurchMember['roleInGroup']>('Member');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [autoCheckIn, setAutoCheckIn] = useState(true);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selected custom section values for the new member: { [sectionId]: optionId }
  const [selectedSectionValues, setSelectedSectionValues] = useState<Record<string, string>>({});

  // Quick inline "+ Add option", rename, and delete confirmation state per existing section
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
  const [newSectionDefaultSelect, setNewSectionDefaultSelect] = useState('');

  // Inline custom Sunday Service Group / Department creation state
  const [isCreatingDept, setIsCreatingDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCategory, setNewDeptCategory] = useState<ServiceGroup['category']>('congregation');
  const [newDeptCallBuffer, setNewDeptCallBuffer] = useState<number>(30);
  const [isSavingDept, setIsSavingDept] = useState(false);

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
    if (isOpen) {
      setErrorMsg(null);
      if (
        groupId &&
        !groupId.startsWith('preset:') &&
        serviceGroups.length > 0 &&
        !serviceGroups.some((g) => g.id === groupId)
      ) {
        setGroupId('');
      }
    }
  }, [isOpen, serviceGroups, groupId]);

  const isBusy = isSubmitting || isSavingDept || isMutatingSection || isProcessingPhoto;

  const handlePhotoFile = async (file: File | null | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setIsProcessingPhoto(true);
    try {
      const result = await processMemberPhotoFile(file);
      if (!result.ok) {
        setPhotoError(result.error);
        return;
      }
      setPhotoDataUrl(result.dataUrl);
    } finally {
      setIsProcessingPhoto(false);
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    }
  };

  const handleClose = () => {
    if (isBusy) return;
    setErrorMsg(null);
    setPhotoError(null);
    setPhotoDataUrl(null);
    setIsDraggingPhoto(false);
    setIsCreatingDept(false);
    setIsCreatingSection(false);
    setAddingOptionForSectionId(null);
    setEditingSectionId(null);
    setConfirmDeleteSectionId(null);
    setEditingOptionId(null);
    setConfirmDeleteOptionId(null);
    onClose();
  };

  const handleGroupSelectChange = (val: string) => {
    if (val === '__create_new__') {
      setIsCreatingDept(true);
      setErrorMsg(null);
      return;
    }
    setGroupId(val);
    setIsCreatingDept(false);
  };

  const handleCreateDepartment = async () => {
    if (!newDeptName.trim() || isBusy) return;
    setIsSavingDept(true);
    setErrorMsg(null);

    try {
      const res = await ensureServiceGroup({
        name: newDeptName.trim(),
        category: newDeptCategory,
        callTimeMinutesBefore: Number(newDeptCallBuffer) || 30,
      });

      if (!res.success || !res.group) {
        setErrorMsg(res.message || 'Unable to create department.');
        return;
      }

      setGroupId(res.group.id);
      setNewDeptName('');
      setNewDeptCategory('congregation');
      setNewDeptCallBuffer(30);
      setIsCreatingDept(false);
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
    const next = parseDraftOptions(newSectionOptionInput, newSectionOptions);
    setNewSectionOptions(next);
    if (!newSectionDefaultSelect && next.length > 0) {
      setNewSectionDefaultSelect(next[0]);
    }
    setNewSectionOptionInput('');
  };

  const handleSaveNewSection = async () => {
    if (isBusy) return;
    const title = newSectionTitle.trim();
    if (!title) {
      setErrorMsg('Please enter a section name (e.g. Class, Sunday School Class).');
      return;
    }

    const finalOptions = parseDraftOptions(newSectionOptionInput, newSectionOptions);
    if (finalOptions.length === 0) {
      setErrorMsg('Please add at least one option under this section (e.g. Class 1, Teens).');
      return;
    }

    setIsMutatingSection(true);
    setErrorMsg(null);
    try {
      const res = await createMemberSection(title, finalOptions);
      if (!res.success || !res.section) {
        setErrorMsg(res.message);
        return;
      }

      const chosenOptionLabel =
        newSectionDefaultSelect && finalOptions.includes(newSectionDefaultSelect)
          ? newSectionDefaultSelect
          : finalOptions[0];
      const matchedOpt =
        res.section.optionItems?.find(
          (o) => o.name.toLowerCase() === chosenOptionLabel.toLowerCase()
        ) || res.section.optionItems?.[0];

      if (matchedOpt) {
        setSelectedSectionValues((prev) => ({
          ...prev,
          [res.section!.id]: matchedOpt.id,
        }));
      }

      setNewSectionTitle('');
      setNewSectionOptionInput('');
      setNewSectionOptions([]);
      setNewSectionDefaultSelect('');
      setIsCreatingSection(false);
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleSaveInlineOption = async (sectionId: string) => {
    const trimmed = inlineOptionDraft.trim();
    if (!trimmed || isBusy) return;

    setIsMutatingSection(true);
    setErrorMsg(null);
    try {
      const res = await addOptionToMemberSection(sectionId, trimmed);
      if (!res.success) {
        setErrorMsg(res.message);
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
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleRenameSection = async (sectionId: string) => {
    const trimmed = editingSectionNameDraft.trim();
    if (!trimmed || isBusy) return;
    setIsMutatingSection(true);
    setErrorMsg(null);
    try {
      const res = await updateMemberSection(sectionId, trimmed);
      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }
      setEditingSectionId(null);
      setEditingSectionNameDraft('');
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (isBusy) return;
    setIsMutatingSection(true);
    setErrorMsg(null);
    try {
      const res = await removeMemberSection(sectionId);
      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }
      setSelectedSectionValues((prev) => {
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
      setConfirmDeleteSectionId(null);
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleRenameOption = async (sectionId: string, optionId: string) => {
    const trimmed = editingOptionNameDraft.trim();
    if (!trimmed || isBusy) return;
    setIsMutatingSection(true);
    setErrorMsg(null);
    try {
      const res = await updateMemberSectionOption(sectionId, optionId, trimmed);
      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }
      setEditingOptionId(null);
      setEditingOptionNameDraft('');
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleDeleteOption = async (sectionId: string, optionId: string) => {
    if (isBusy) return;
    setIsMutatingSection(true);
    setErrorMsg(null);
    try {
      const res = await removeMemberSectionOption(sectionId, optionId);
      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }
      setSelectedSectionValues((prev) => {
        if (prev[sectionId] !== optionId) return prev;
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
      setConfirmDeleteOptionId(null);
    } finally {
      setIsMutatingSection(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || isBusy) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      let resolvedGroupValue = groupId.trim() ? groupId.trim() : null;

      if (isCreatingDept && newDeptName.trim()) {
        const deptRes = await ensureServiceGroup({
          name: newDeptName.trim(),
          category: newDeptCategory,
          callTimeMinutesBefore: Number(newDeptCallBuffer) || 30,
        });
        if (!deptRes.success || !deptRes.group) {
          setErrorMsg(deptRes.message || 'Unable to create custom department.');
          return;
        }
        resolvedGroupValue = deptRes.group.id;
        setGroupId(deptRes.group.id);
        setIsCreatingDept(false);
        setNewDeptName('');
      }

      // Auto-save pending custom section draft if user typed one without clicking "Save Section"
      const nextAssignments = { ...selectedSectionValues };
      if (isCreatingSection && newSectionTitle.trim()) {
        const finalOptions = parseDraftOptions(newSectionOptionInput, newSectionOptions);
        if (finalOptions.length > 0) {
          const secRes = await createMemberSection(newSectionTitle.trim(), finalOptions);
          if (!secRes.success || !secRes.section) {
            setErrorMsg(secRes.message || 'Unable to save new custom section.');
            return;
          }
          const chosenLabel =
            newSectionDefaultSelect && finalOptions.includes(newSectionDefaultSelect)
              ? newSectionDefaultSelect
              : finalOptions[0];
          const matchedOpt =
            secRes.section.optionItems?.find(
              (o) => o.name.toLowerCase() === chosenLabel.toLowerCase()
            ) || secRes.section.optionItems?.[0];
          if (matchedOpt) {
            nextAssignments[secRes.section.id] = matchedOpt.id;
          }
        }
        setIsCreatingSection(false);
        setNewSectionTitle('');
        setNewSectionOptionInput('');
        setNewSectionOptions([]);
        setNewSectionDefaultSelect('');
      }

      const cleanedAssignments: Record<string, string> = {};
      for (const [secId, optId] of Object.entries(nextAssignments)) {
        if (secId.trim() && optId.trim()) {
          cleanedAssignments[secId.trim()] = optId.trim();
        }
      }

      const res = await addMember({
        fullName: fullName.trim(),
        preferredName: preferredName.trim() || undefined,
        dateOfBirth: dateOfBirth.trim() || null,
        joinedYear,
        groupId: resolvedGroupValue,
        roleInGroup,
        whatsappNumber: whatsappNumber.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        residentialAddress: residentialAddress.trim() || undefined,
        sectionAssignments: cleanedAssignments,
        notes: notes.trim() || undefined,
        avatarSeed: photoDataUrl,
      });

      if (!res.success || !res.member) {
        setErrorMsg(res.message || 'Unable to register member.');
        return;
      }

      let checkInFailedMsg: string | null = null;
      if (autoCheckIn) {
        const checkInRes = await checkInMember(res.member.id, {
          method: 'Usher Station',
          notes: 'First-time registration & check-in',
          memberOverride: res.member,
        });
        if (!checkInRes.success) {
          checkInFailedMsg = `${res.member.fullName} (${res.member.memberCode}) was registered, but today's check-in failed: ${checkInRes.message}`;
        }
      }

      setFullName('');
      setPreferredName('');
      setDateOfBirth('');
      setJoinedYear(currentYear);
      setGroupId('');
      setRoleInGroup('Member');
      setWhatsappNumber('');
      setPhone('');
      setEmail('');
      setResidentialAddress('');
      setSelectedSectionValues({});
      setNotes('');
      setPhotoDataUrl(null);
      setPhotoError(null);
      setIsCreatingDept(false);
      setNewDeptName('');
      setIsCreatingSection(false);
      setAddingOptionForSectionId(null);
      setEditingSectionId(null);
      setConfirmDeleteSectionId(null);
      setEditingOptionId(null);
      setConfirmDeleteOptionId(null);

      if (checkInFailedMsg) {
        setErrorMsg(checkInFailedMsg);
        return;
      }
      setErrorMsg(null);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const shouldRenderModal = isOpen && canManageMembers;

  return (
    <AppleModal
      isOpen={shouldRenderModal}
      onClose={handleClose}
      maxWidthClass="max-w-lg"
      ariaLabel="Register New Church Member"
      disableBackdropClose={isBusy}
    >
      <div className="p-6">
        <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Register New Church Member
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                A unique member code (KT-XXXXXX) will be generated automatically
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Member Profile Photo Upload */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isBusy) setIsDraggingPhoto(true);
            }}
            onDragLeave={() => setIsDraggingPhoto(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingPhoto(false);
              if (isBusy) return;
              const droppedFile = e.dataTransfer.files?.[0];
              void handlePhotoFile(droppedFile);
            }}
            className={`flex items-center gap-4 p-3.5 rounded-2xl border border-dashed transition-colors ${
              isDraggingPhoto
                ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                : 'border-black/[0.12] dark:border-white/[0.14] bg-slate-50/80 dark:bg-slate-800/40'
            }`}
          >
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isBusy}
              className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              title="Upload member photo"
            >
              <MemberAvatar
                fullName={fullName || 'New Member'}
                avatarSeed={photoDataUrl}
                size="xl"
              />
              <span className="absolute inset-0 rounded-full bg-slate-900/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {isProcessingPhoto ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Camera className="w-5 h-5" />
                )}
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Profile Picture <span className="font-normal text-slate-400">(optional)</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Upload or drop a JPG, PNG, or WebP photo. Automatically cropped and optimized.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept={MEMBER_PHOTO_ACCEPT}
                  disabled={isBusy}
                  onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-black/[0.08] dark:border-white/[0.1] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
                >
                  {isProcessingPhoto ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    </>
                  )}
                </button>
                {photoDataUrl && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setPhotoDataUrl(null);
                      setPhotoError(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              {photoError && (
                <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {photoError}
                </p>
              )}
            </div>
          </div>

          {/* Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                disabled={isSubmitting}
                placeholder="e.g. Grace Victoria Campbell"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Preferred Name
              </label>
              <input
                type="text"
                disabled={isSubmitting}
                placeholder="Optional nickname or preferred name"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Date of Birth & Year of Joining Church */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
            <div>
              <label
                htmlFor="add-member-dob"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Date of Birth</span>
              </label>
              <input
                id="add-member-dob"
                type="date"
                max={todayIso}
                disabled={isSubmitting}
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="add-member-joined-year"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Year of Joining Church</span>
              </label>
              <select
                id="add-member-joined-year"
                value={joinedYear}
                disabled={isSubmitting}
                onChange={(e) => setJoinedYear(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr === currentYear ? `${yr} (This Year)` : yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sunday Service Group / Department & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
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
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role in Group
              </label>
              <select
                value={roleInGroup}
                disabled={isSubmitting}
                onChange={(e) => setRoleInGroup(e.target.value as ChurchMember['roleInGroup'])}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
            <div className="p-3.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/30 space-y-3 text-xs">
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
                  className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Department / Group Name *
                </label>
                <input
                  type="text"
                  disabled={isBusy}
                  placeholder="e.g. Sanctuary Choir, Protocol, Welfare"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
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
                    Call Time (mins before)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    disabled={isBusy}
                    value={newDeptCallBuffer}
                    onChange={(e) => setNewDeptCallBuffer(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Saved to this church and immediately selectable.
                </span>
                <button
                  type="button"
                  disabled={!newDeptName.trim() || isBusy}
                  onClick={() => void handleCreateDepartment()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md shrink-0"
                >
                  {isSavingDept ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create &amp; Select</span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Church-Specific Custom Sections (e.g. Class, Sunday School Class, Fellowship Zone) */}
          <div className="p-3.5 rounded-lg border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-indigo-950 dark:text-indigo-200">
                  <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Church-Specific Member Sections</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  Create any additional sections your church uses (for example: Class, Sunday School Class, or Cell Zone) with options under each.
                </p>
              </div>

              {!isCreatingSection && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setIsCreatingSection(true);
                    setErrorMsg(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md shrink-0 disabled:opacity-50"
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
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Loading church sections...</span>
              </div>
            ) : memberSections.length > 0 && (
              <div className="space-y-2.5">
                {memberSections.map((sec) => {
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
                      className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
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
                              className="px-1.5 py-1 text-[11px] text-slate-500 hover:text-slate-800"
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
                              className="px-2 py-1 rounded font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50"
                            >
                              {isMutatingSection ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteSectionId(null)}
                              className="px-1.5 py-1 text-slate-600 dark:text-slate-300"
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
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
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
                            className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={!inlineOptionDraft.trim() || isBusy}
                            onClick={() => void handleSaveInlineOption(sec.id)}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-md shrink-0"
                          >
                            {isMutatingSection ? 'Saving...' : 'Save Option'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {isCreatingSection && (
              <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-950 dark:text-indigo-200">
                    Create a New Church Section
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setIsCreatingSection(false);
                      setNewSectionTitle('');
                      setNewSectionOptionInput('');
                      setNewSectionOptions([]);
                      setNewSectionDefaultSelect('');
                    }}
                    className="text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  >
                    Cancel
                  </button>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Section Name *
                  </label>
                  <input
                    type="text"
                    disabled={isBusy}
                    placeholder="e.g. Class, Sunday School Class, Home Cell, Fellowship"
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Options Under This Section *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      disabled={isBusy}
                      placeholder="Add option (or comma-separated e.g. Toddlers, Teens, Adult)"
                      value={newSectionOptionInput}
                      onChange={(e) => setNewSectionOptionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddDraftOptionChip();
                        }
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={!newSectionOptionInput.trim() || isBusy}
                      onClick={handleAddDraftOptionChip}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-md hover:bg-indigo-100 disabled:opacity-50 shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>

                  {newSectionOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {newSectionOptions.map((opt) => (
                        <span
                          key={opt}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px] font-medium text-indigo-900 dark:text-indigo-200"
                        >
                          <span>{opt}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setNewSectionOptions((prev) => prev.filter((item) => item !== opt));
                              if (newSectionDefaultSelect === opt) {
                                setNewSectionDefaultSelect('');
                              }
                            }}
                            className="text-indigo-500 hover:text-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={
                      !newSectionTitle.trim() ||
                      (newSectionOptions.length === 0 && !newSectionOptionInput.trim()) ||
                      isBusy
                    }
                    onClick={() => void handleSaveNewSection()}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-md"
                  >
                    {isMutatingSection ? 'Saving Section...' : 'Save Section'}
                  </button>
                </div>
              </div>
            )}

            {!isSectionsLoading && memberSections.length === 0 && !isCreatingSection && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                No custom sections created yet. Click &ldquo;New Section&rdquo; to add sections tailored to your church.
              </div>
            )}
          </div>

          {/* Contact & Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                WhatsApp Number
              </label>
              <input
                type="tel"
                disabled={isSubmitting}
                placeholder="Primary WhatsApp number"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Other Phone Number
              </label>
              <input
                type="tel"
                disabled={isSubmitting}
                placeholder="Optional alternate phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled={isSubmitting}
                placeholder="Optional email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Residential Address
              </label>
              <input
                type="text"
                disabled={isSubmitting}
                placeholder="Optional home / street address"
                value={residentialAddress}
                onChange={(e) => setResidentialAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Pastoral / Usher Notes
            </label>
            <textarea
              rows={2}
              disabled={isSubmitting}
              placeholder="Optional notes (e.g. ministry interests, family details, accessibility needs)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                disabled={isSubmitting}
                checked={autoCheckIn}
                onChange={(e) => setAutoCheckIn(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-600"
              />
              <span>Automatically check this member in for today's service now</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              disabled={isBusy}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy || !fullName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save &amp; Register</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppleModal>
  );
};
