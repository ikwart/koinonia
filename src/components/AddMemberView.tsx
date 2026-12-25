import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Trash2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Clock,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { useChurch, STANDARD_SERVICE_GROUP_PRESETS } from '../context/ChurchContext';
import { ChurchMember } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { AnimatedCheckIcon, SoftToggle, SoftToast, SpotlightCard } from './SoftMotion';
import { MEMBER_PHOTO_ACCEPT, processMemberPhotoFile } from '../lib/imageUpload';

interface AddMemberViewProps {
  onSuccessNavigateDirectory: () => void;
}

const STEPS = [
  { id: 1, title: 'Identity & Photo', subtitle: 'Name, portrait & birth date' },
  { id: 2, title: 'Ministry & Contact', subtitle: 'Service group & phone details' },
  { id: 3, title: 'Review & Register', subtitle: 'Notes & Sunday check-in' },
];

export const AddMemberView: React.FC<AddMemberViewProps> = ({
  onSuccessNavigateDirectory,
}) => {
  const {
    activeChurch,
    serviceGroups,
    addMember,
    checkInMember,
    isChurchAdmin,
    isSuperAdmin,
  } = useChurch();

  const canManageMembers = isChurchAdmin || isSuperAdmin;
  const currentYear = new Date().getFullYear();

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [joinedYear, setJoinedYear] = useState(currentYear);
  const [groupId, setGroupId] = useState('');
  const [roleInGroup, setRoleInGroup] = useState<ChurchMember['roleInGroup']>('Member');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [autoCheckIn, setAutoCheckIn] = useState(true);

  // Photo state
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Submit & celebratory state
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<ChurchMember | null>(null);

  // 3D Live Card Tilt
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50 });

  const yearOptions = useMemo(() => {
    const out: number[] = [];
    for (let y = currentYear; y >= 1930; y -= 1) out.push(y);
    return out;
  }, [currentYear]);

  const serviceGroupOptions = useMemo(() => {
    const existingByLower = new Map(
      serviceGroups.map((g) => [g.name.trim().toLowerCase(), g])
    );
    const presetOptions = STANDARD_SERVICE_GROUP_PRESETS.map((preset) => {
      const existing = existingByLower.get(preset.name.toLowerCase());
      return {
        value: existing ? existing.id : preset.presetKey,
        label: existing ? existing.name : preset.name,
      };
    });
    const presetNames = new Set(
      STANDARD_SERVICE_GROUP_PRESETS.map((p) => p.name.toLowerCase())
    );
    const customOptions = serviceGroups
      .filter((g) => !presetNames.has(g.name.trim().toLowerCase()))
      .map((g) => ({ value: g.id, label: g.name }));
    return [...presetOptions, ...customOptions];
  }, [serviceGroups]);

  const selectedGroupLabel = useMemo(() => {
    if (!groupId) return 'General Congregation';
    return (
      serviceGroupOptions.find((o) => o.value === groupId)?.label ||
      'General Congregation'
    );
  }, [groupId, serviceGroupOptions]);

  const isNameValid = fullName.trim().length >= 2;
  const isEmailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isWhatsappValid = !whatsappNumber.trim() || whatsappNumber.replace(/\D/g, '').length >= 7;
  const isDobValid = !dateOfBirth.trim() || /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim());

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
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 13,
      glareX: px * 100,
      glareY: py * 100,
    });
  };

  const resetCardTilt = () => setCardTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50 });

  const resetForm = () => {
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
    setNotes('');
    setPhotoDataUrl(null);
    setPhotoError(null);
    setErrorMsg(null);
    setSaveState('idle');
    setLastCreated(null);
    setStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMembers || !isNameValid || saveState === 'saving') return;
    if (!isEmailValid) {
      setErrorMsg('Please enter a valid email address.');
      setStep(2);
      return;
    }

    setSaveState('saving');
    setErrorMsg(null);
    try {
      const res = await addMember({
        fullName: fullName.trim(),
        preferredName: preferredName.trim() || undefined,
        dateOfBirth: dateOfBirth.trim() || null,
        joinedYear,
        groupId: groupId.trim() || null,
        roleInGroup,
        whatsappNumber: whatsappNumber.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        residentialAddress: residentialAddress.trim() || undefined,
        notes: notes.trim() || undefined,
        avatarSeed: photoDataUrl,
      });

      if (!res.success || !res.member) {
        setErrorMsg(res.message || 'Unable to register member.');
        setSaveState('idle');
        return;
      }

      if (autoCheckIn) {
        await checkInMember(res.member.id, {
          method: 'Usher Station',
          notes: 'First-time registration & check-in',
          memberOverride: res.member,
        });
      }

      setLastCreated(res.member);
      setSaveState('saved');
      setToastMsg(`${res.member.fullName} registered (${res.member.memberCode})`);
      window.setTimeout(() => setToastMsg(null), 4200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected error registering member.');
      setSaveState('idle');
    }
  };

  if (!canManageMembers) {
    return (
      <div className="soft-card p-10 text-center space-y-3">
        <Users className="w-8 h-8 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Administrator Access Required
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Only Church Administrators can register new members. Contact your workspace administrator if you need to add someone.
        </p>
      </div>
    );
  }

  const progressPct = saveState === 'saved' ? 100 : (step / 3) * 100;

  return (
    <div className="space-y-6">
      {/* Header & Animated Progress Track */}
      <div className="soft-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#4f5bd5] dark:text-indigo-300">
              {activeChurch?.name || 'Church Workspace'} · Guided Onboarding
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Add a New Church Member
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Complete three calm steps while previewing their digital membership card live.
            </p>
          </div>
          <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            Step {step} of 3
          </div>
        </div>

        {/* Smooth Animated Progress Bar */}
        <div className="space-y-3">
          <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4f5bd5] to-[#2f8567]"
              style={{
                width: `${progressPct}%`,
                transition: 'width 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {STEPS.map((s) => {
              const isCurrent = step === s.id;
              const isComplete = step > s.id || saveState === 'saved';
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id === 1 || isNameValid) setStep(s.id);
                  }}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-all ${
                    isCurrent
                      ? 'bg-[#eef2ff] dark:bg-indigo-500/15 text-[#3e49c4] dark:text-indigo-200'
                      : isComplete
                      ? 'text-[#2f8567] dark:text-emerald-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isComplete
                        ? 'bg-[#2f8567] text-white'
                        : isCurrent
                        ? 'bg-[#4f5bd5] text-white'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isComplete ? <AnimatedCheckIcon className="w-3.5 h-3.5" /> : s.id}
                  </span>
                  <div className="min-w-0 hidden sm:block">
                    <div className="text-xs font-semibold truncate">{s.title}</div>
                    <div className="text-[11px] opacity-75 truncate">{s.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split: Progressive Form (7 cols) + Live 3D Membership Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 soft-card p-6 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200/80 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2 animate-soft-enter">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {saveState === 'saved' && lastCreated ? (
            <div className="py-8 text-center space-y-4 animate-soft-enter">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-[#2f8567] dark:text-emerald-300 flex items-center justify-center mx-auto">
                <AnimatedCheckIcon className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  Welcome to {activeChurch?.name}, {lastCreated.fullName}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Member code <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{lastCreated.memberCode}</span> has been issued
                  {autoCheckIn ? ' and checked in for today’s service.' : '.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl transition-colors"
                >
                  Add Another Member
                </button>
                <button
                  type="button"
                  onClick={onSuccessNavigateDirectory}
                  className="px-5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
                >
                  Open Directory
                </button>
              </div>
            </div>
          ) : (
            <div key={step} className="space-y-5 animate-soft-enter">
              {step === 1 && (
                <>
                  {/* Photo Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingPhoto(true);
                    }}
                    onDragLeave={() => setIsDraggingPhoto(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingPhoto(false);
                      void handlePhotoFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`flex items-center gap-4 p-4 rounded-2xl border border-dashed transition-colors ${
                      isDraggingPhoto
                        ? 'border-[#4f5bd5] bg-[#eef2ff]/60 dark:bg-indigo-950/30'
                        : 'border-slate-300/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/35'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="relative group shrink-0 rounded-full"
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
                        Member Portrait (Optional)
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Drop or upload JPG, PNG, or WebP. Automatically cropped to a crisp circle.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept={MEMBER_PHOTO_ACCEPT}
                          onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        </button>
                        {photoDataUrl && (
                          <button
                            type="button"
                            onClick={() => setPhotoDataUrl(null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                      {photoError && (
                        <p className="text-[11px] font-medium text-rose-600">{photoError}</p>
                      )}
                    </div>
                  </div>

                  {/* Floating Label Full Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="floating-field">
                      <input
                        id="add-full-name"
                        type="text"
                        required
                        placeholder=" "
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 pt-3.5 pb-2.5 pr-9 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      />
                      <label htmlFor="add-full-name" className="floating-label">
                        Full Name *
                      </label>
                      {isNameValid && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#2f8567] dark:text-emerald-400">
                          <AnimatedCheckIcon className="w-4 h-4" />
                        </span>
                      )}
                    </div>

                    <div className="floating-field">
                      <input
                        id="add-preferred-name"
                        type="text"
                        placeholder=" "
                        value={preferredName}
                        onChange={(e) => setPreferredName(e.target.value)}
                        className="w-full px-3.5 pt-3.5 pb-2.5 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      />
                      <label htmlFor="add-preferred-name" className="floating-label">
                        Preferred Name
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                        Date of Birth (for Celebrations)
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={dateOfBirth}
                          onChange={(e) => setDateOfBirth(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                        />
                        {dateOfBirth && isDobValid && (
                          <span className="absolute right-9 top-1/2 -translate-y-1/2 text-[#2f8567] dark:text-emerald-400 pointer-events-none">
                            <AnimatedCheckIcon className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                        Year Joined
                      </label>
                      <select
                        value={joinedYear}
                        onChange={(e) => setJoinedYear(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      >
                        {yearOptions.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                        Service Group / Ministry
                      </label>
                      <select
                        value={groupId}
                        onChange={(e) => setGroupId(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      >
                        <option value="">General Congregation</option>
                        {serviceGroupOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                        Role in Group
                      </label>
                      <select
                        value={roleInGroup}
                        onChange={(e) =>
                          setRoleInGroup(e.target.value as ChurchMember['roleInGroup'])
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      >
                        <option value="Member">Member</option>
                        <option value="Leader">Leader</option>
                        <option value="Assistant">Assistant</option>
                        <option value="Pastor">Pastor</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="floating-field">
                      <input
                        id="add-whatsapp"
                        type="tel"
                        placeholder=" "
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        className="w-full px-3.5 pt-3.5 pb-2.5 pr-9 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      />
                      <label htmlFor="add-whatsapp" className="floating-label">
                        WhatsApp Number
                      </label>
                      {whatsappNumber.trim() && isWhatsappValid && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#2f8567] dark:text-emerald-400">
                          <AnimatedCheckIcon className="w-4 h-4" />
                        </span>
                      )}
                    </div>

                    <div className="floating-field">
                      <input
                        id="add-phone"
                        type="tel"
                        placeholder=" "
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 pt-3.5 pb-2.5 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      />
                      <label htmlFor="add-phone" className="floating-label">
                        Alternative Phone
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="floating-field">
                      <input
                        id="add-email"
                        type="email"
                        placeholder=" "
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 pt-3.5 pb-2.5 pr-9 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      />
                      <label htmlFor="add-email" className="floating-label">
                        Email Address
                      </label>
                      {email.trim() && isEmailValid && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#2f8567] dark:text-emerald-400">
                          <AnimatedCheckIcon className="w-4 h-4" />
                        </span>
                      )}
                    </div>

                    <div className="floating-field">
                      <input
                        id="add-address"
                        type="text"
                        placeholder=" "
                        value={residentialAddress}
                        onChange={(e) => setResidentialAddress(e.target.value)}
                        className="w-full px-3.5 pt-3.5 pb-2.5 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                      />
                      <label htmlFor="add-address" className="floating-label">
                        Residential Address
                      </label>
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="floating-field pt-1">
                    <textarea
                      id="add-notes"
                      rows={3}
                      placeholder=" "
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3.5 pt-4 pb-2.5 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:border-[#4f5bd5] focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all"
                    />
                    <label htmlFor="add-notes" className="floating-label">
                      Pastoral or Welcome Notes
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Check in for today’s service automatically
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Logs their arrival timestamp right after registration finishes.
                      </div>
                    </div>
                    <SoftToggle
                      checked={autoCheckIn}
                      onChange={setAutoCheckIn}
                      label="Auto check-in for today's service"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Step Navigation Footer */}
          {saveState !== 'saved' && (
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              ) : (
                <span />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  disabled={step === 1 && !isNameValid}
                  onClick={() => setStep((s) => Math.min(3, s + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] disabled:opacity-45 transition-all shadow-sm"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!isNameValid || saveState === 'saving'}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#2f8567] hover:bg-[#266e55] disabled:opacity-50 transition-all shadow-sm"
                >
                  {saveState === 'saving' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Registering...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save &amp; Register Member</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </form>

        {/* Live 3D Tilt Digital Membership Card Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
            Live Digital Membership Card · Move cursor to tilt
          </div>

          <div
            onMouseMove={handleCardMove}
            onMouseLeave={resetCardTilt}
            style={{ perspective: '920px' }}
          >
            <div
              className="relative overflow-hidden rounded-3xl p-6 text-white bg-gradient-to-br from-[#3741a8] via-[#4f5bd5] to-[#2e7366] shadow-[0_24px_56px_-14px_rgba(55,65,168,0.4)] min-h-[248px] flex flex-col justify-between"
              style={{
                transform: `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Soft Specular Glare */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                  background: `radial-gradient(280px circle at ${cardTilt.glareX}% ${cardTilt.glareY}%, rgba(255,255,255,0.28), transparent 65%)`,
                }}
              />

              {/* Subtle SVG Accent Curve */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 180"
                className="absolute -bottom-8 -right-10 w-64 h-40 opacity-15 pointer-events-none"
              >
                <circle cx="280" cy="110" r="120" fill="none" stroke="white" strokeWidth="1.5" />
                <circle cx="280" cy="110" r="82" fill="none" stroke="white" strokeWidth="1.5" />
              </svg>

              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5 text-white" />
                  </span>
                  <span className="text-xs font-semibold truncate text-indigo-100">
                    {activeChurch?.name || 'Koinonia Church'}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-white/80 tabular-nums shrink-0">
                  {lastCreated?.memberCode || 'KT-AUTO'}
                </span>
              </div>

              <div className="relative flex items-center gap-4 my-5">
                <MemberAvatar
                  fullName={fullName || 'New Member'}
                  avatarSeed={photoDataUrl}
                  size="xl"
                  className="ring-2 ring-white/40"
                />
                <div className="min-w-0">
                  <div className="text-xl font-bold tracking-tight truncate">
                    {fullName.trim() || 'Member Full Name'}
                  </div>
                  {preferredName.trim() && (
                    <div className="text-xs text-indigo-100/90 truncate">
                      “{preferredName.trim()}”
                    </div>
                  )}
                  <div className="text-xs text-indigo-100 mt-1 truncate">
                    {selectedGroupLabel} · {roleInGroup}
                  </div>
                </div>
              </div>

              <div className="relative pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-indigo-100 tabular-nums">
                <span>Joined {joinedYear}</span>
                <span>{dateOfBirth ? `DOB ${dateOfBirth}` : 'Member Pass'}</span>
              </div>
            </div>
          </div>

          <SpotlightCard className="p-4 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Helpful Tip
            </div>
            <p className="leading-relaxed">
              Adding a portrait and date of birth lets your church recognize new faces at the kiosk and celebrate birthdays automatically.
            </p>
          </SpotlightCard>
        </div>
      </div>

      <SoftToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
};
