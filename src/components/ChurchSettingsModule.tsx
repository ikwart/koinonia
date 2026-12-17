import React, { useState, useEffect } from 'react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import { ChurchServiceTiming } from '../types/church';
import {
  Building2,
  UserPlus,
  CheckCircle2,
  Trash2,
  Shield,
  Clock,
  AlertCircle,
  Plus,
  Edit3,
  Play,
  Star,
} from 'lucide-react';

export const ChurchSettingsModule: React.FC = () => {
  const {
    activeChurch,
    isChurchAdmin,
    updateChurchSettings,
    addChurchTiming,
    updateChurchTiming,
    deleteChurchTiming,
    setPrimaryChurchTiming,
    startSessionFromTiming,
    officers,
    addOfficer,
    updateOfficerStatus,
    removeOfficer,
    navigate,
  } = useChurch();

  const [name, setName] = useState(activeChurch?.name || '');
  const [slug, setSlug] = useState(activeChurch?.slug || '');
  const [email, setEmail] = useState(activeChurch?.email || '');
  const [phone, setPhone] = useState(activeChurch?.phone || '');
  const [location, setLocation] = useState(activeChurch?.location || '');
  const [settingsFeedback, setSettingsFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Church Service Timings form state
  const [isAddingTiming, setIsAddingTiming] = useState(false);
  const [editingTimingId, setEditingTimingId] = useState<string | null>(null);
  const [timingLabel, setTimingLabel] = useState('');
  const [timingDay, setTimingDay] = useState('Sunday');
  const [timingStart, setTimingStart] = useState('10:30');
  const [timingDoors, setTimingDoors] = useState('09:45');
  const [timingLocation, setTimingLocation] = useState(activeChurch?.location || 'Main Sanctuary');
  const [timingIsPrimary, setTimingIsPrimary] = useState(false);
  const [openSessionImmediately, setOpenSessionImmediately] = useState(true);
  const [timingFeedback, setTimingFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Officer invitation form
  const [officerName, setOfficerName] = useState('');
  const [officerEmail, setOfficerEmail] = useState('');
  const [officerPhone, setOfficerPhone] = useState('');
  const [officerStation, setOfficerStation] = useState('Main Sanctuary North Doors');
  const [officerFeedback, setOfficerFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (activeChurch) {
      setName(activeChurch.name);
      setSlug(activeChurch.slug);
      setEmail(activeChurch.email);
      setPhone(activeChurch.phone || '');
      setLocation(activeChurch.location || '');
      setTimingLocation(activeChurch.location || 'Main Sanctuary');
    }
  }, [activeChurch]);

  if (!activeChurch) return null;

  const timings = activeChurch.serviceTimings || [];

  const handleSaveChurchSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateChurchSettings(activeChurch.id, {
      name,
      slug,
      email,
      phone,
      location,
    });

    if (res.success) {
      setSettingsFeedback({ text: res.message, type: 'success' });
      if (res.updatedSlug && res.updatedSlug !== activeChurch.slug) {
        navigate(`/app/${res.updatedSlug}/settings`, true);
      }
    } else {
      setSettingsFeedback({ text: res.message, type: 'error' });
    }
    setTimeout(() => setSettingsFeedback(null), 4000);
  };

  const resetTimingForm = () => {
    setIsAddingTiming(false);
    setEditingTimingId(null);
    setTimingLabel('');
    setTimingDay('Sunday');
    setTimingStart('10:30');
    setTimingDoors('09:45');
    setTimingLocation(activeChurch.location || 'Main Sanctuary');
    setTimingIsPrimary(false);
    setOpenSessionImmediately(true);
  };

  const startEditTiming = (t: ChurchServiceTiming) => {
    setIsAddingTiming(true);
    setEditingTimingId(t.id);
    setTimingLabel(t.label);
    setTimingDay(t.dayOfWeek);
    setTimingStart(t.startTime);
    setTimingDoors(t.doorsOpenTime);
    setTimingLocation(t.location || activeChurch.location || 'Main Sanctuary');
    setTimingIsPrimary(!!t.isPrimary);
  };

  const handleSaveTiming = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isChurchAdmin) return;
    if (!timingLabel.trim() || !timingStart || !timingDoors) return;

    if (editingTimingId) {
      const res = updateChurchTiming(activeChurch.id, {
        id: editingTimingId,
        label: timingLabel.trim(),
        dayOfWeek: timingDay,
        startTime: timingStart,
        doorsOpenTime: timingDoors,
        location: timingLocation.trim() || 'Main Sanctuary',
        isPrimary: timingIsPrimary,
      });
      setTimingFeedback({ text: res.message, type: res.success ? 'success' : 'error' });
    } else {
      const res = await addChurchTiming(
        activeChurch.id,
        {
          label: timingLabel.trim(),
          dayOfWeek: timingDay,
          startTime: timingStart,
          doorsOpenTime: timingDoors,
          location: timingLocation.trim() || 'Main Sanctuary',
          isPrimary: timingIsPrimary,
        },
        openSessionImmediately
      );
      setTimingFeedback({
        text: res.success && openSessionImmediately
          ? `${res.message} Active session switched to this timing.`
          : res.message,
        type: res.success ? 'success' : 'error',
      });
    }

    resetTimingForm();
    setTimeout(() => setTimingFeedback(null), 4500);
  };

  const handleDeleteTiming = (timingId: string) => {
    const res = deleteChurchTiming(activeChurch.id, timingId);
    setTimingFeedback({ text: res.message, type: res.success ? 'success' : 'error' });
    setTimeout(() => setTimingFeedback(null), 4000);
  };

  const handleActivateTimingSession = async (t: ChurchServiceTiming) => {
    const res = await startSessionFromTiming(t.id);
    if (res.success && res.session) {
      setTimingFeedback({
        text: `Active attendance session set to "${res.session.name}" (${formatTime12h(res.session.startTime)}).`,
        type: 'success',
      });
    } else {
      setTimingFeedback({
        text: res.message || 'Unable to activate service session.',
        type: 'error',
      });
    }
    setTimeout(() => setTimingFeedback(null), 4000);
  };

  const handleAddOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officerName.trim() || !officerEmail.trim()) return;
    const res = addOfficer({
      fullName: officerName,
      email: officerEmail,
      phone: officerPhone,
      assignedStation: officerStation,
    });
    if (res.success) {
      setOfficerFeedback(`${res.message} (Default preview password: Officer2026!)`);
      setOfficerName('');
      setOfficerEmail('');
      setOfficerPhone('');
      setTimeout(() => setOfficerFeedback(null), 6000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Church Workspace Administration</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-blue-600 dark:text-blue-400">/app/{activeChurch.slug}</span>
        </div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
          Church Settings, Service Timings &amp; Attendance Officers
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Manage your church profile, configure or add church service timings, and assign authorized attendance officers.
        </p>
      </div>

      {/* Church Service Timings Section (Managed exclusively by the signed-in church) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Church Service Timings ({timings.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Only your church chooses and adds service timings for check-in, call buffers, and attendance sessions.
              </p>
            </div>
          </div>

          {isChurchAdmin ? (
            <button
              type="button"
              onClick={() => {
                resetTimingForm();
                setIsAddingTiming(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Service Timing</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
              Managed by Church Administrator
            </span>
          )}
        </div>

        {timingFeedback && (
          <div
            className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 border ${
              timingFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {timingFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{timingFeedback.text}</span>
          </div>
        )}

        {/* Add / Edit Service Timing Form */}
        {isAddingTiming && isChurchAdmin && (
          <form
            onSubmit={handleSaveTiming}
            className="p-4 rounded-xl bg-blue-50/50 dark:bg-slate-800/60 border border-blue-200 dark:border-slate-700 space-y-4 text-xs"
          >
            <div className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              {editingTimingId ? 'Edit Service Timing' : 'Add a New Church Service Timing'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Service Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sunday Second Service, Midweek Prayer"
                  value={timingLabel}
                  onChange={(e) => setTimingLabel(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Day
                </label>
                <select
                  value={timingDay}
                  onChange={(e) => setTimingDay(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="Sunday">Sunday</option>
                  <option value="Wednesday">Wednesday</option>
                  <option value="Friday">Friday</option>
                  <option value="Saturday">Saturday</option>
                  <option value="Special">Special</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Doors Open *
                </label>
                <input
                  type="time"
                  required
                  value={timingDoors}
                  onChange={(e) => setTimingDoors(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Service Start *
                </label>
                <input
                  type="time"
                  required
                  value={timingStart}
                  onChange={(e) => setTimingStart(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={timingLocation}
                  onChange={(e) => setTimingLocation(e.target.value)}
                  placeholder="Main Sanctuary"
                  className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                <input
                  type="checkbox"
                  checked={timingIsPrimary}
                  onChange={(e) => setTimingIsPrimary(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-600"
                />
                <span>Set as primary church service timing</span>
              </label>

              {!editingTimingId && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                  <input
                    type="checkbox"
                    checked={openSessionImmediately}
                    onChange={(e) => setOpenSessionImmediately(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-600"
                  />
                  <span>Start an attendance session with this timing now</span>
                </label>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={resetTimingForm}
                className="px-3.5 py-2 font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                {editingTimingId ? 'Save Timing Changes' : 'Save New Church Timing'}
              </button>
            </div>
          </form>
        )}

        {/* Service Timings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {timings.map((t) => (
            <div
              key={t.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 text-xs ${
                t.isPrimary
                  ? 'bg-blue-50/40 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/70'
                  : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      {t.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.dayOfWeek} · {t.location || activeChurch.location || 'Main Sanctuary'}
                    </div>
                  </div>
                  {t.isPrimary && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded shrink-0">
                      <Star className="w-3 h-3" />
                      Primary
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Doors Open
                    </div>
                    <div className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-0.5 tabular-nums">
                      {formatTime12h(t.doorsOpenTime)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Service Start
                    </div>
                    <div className="font-mono font-bold text-blue-700 dark:text-blue-400 mt-0.5 tabular-nums">
                      {formatTime12h(t.startTime)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleActivateTimingSession(t)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-900 hover:bg-blue-50 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors"
                >
                  <Play className="w-3 h-3" />
                  <span>Open Session</span>
                </button>

                {isChurchAdmin && (
                  <div className="flex items-center gap-1.5">
                    {!t.isPrimary && (
                      <button
                        type="button"
                        onClick={() => setPrimaryChurchTiming(activeChurch.id, t.id)}
                        className="px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600"
                      >
                        Make Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditTiming(t)}
                      title="Edit timing"
                      className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {timings.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTiming(t.id)}
                        title="Delete timing"
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 cols: Church Profile */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Church Workspace Profile
              </h2>
              <p className="text-xs text-slate-500">Identity, URL slug, and contact details</p>
            </div>
          </div>

          {settingsFeedback && (
            <div
              className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 border ${
                settingsFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {settingsFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{settingsFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveChurchSettings} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Church Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Workspace URL Slug
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-r-0 border-slate-200 dark:border-slate-700 rounded-l-lg text-slate-500 font-mono">
                  /app/
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Church Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Telephone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location / Campus Address
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs"
              >
                Save Church Profile
              </button>
            </div>
          </form>
        </div>

        {/* Right 6 cols: Attendance Officers Management */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Attendance Officers ({officers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Officers can record Sunday attendance, manage sessions, and view reports
              </p>
            </div>
          </div>

          {officerFeedback && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {officerFeedback}
            </div>
          )}

          {/* Add Officer Form */}
          <form onSubmit={handleAddOfficer} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-blue-600" />
              <span>Add Attendance Officer</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Officer full name"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <input
                type="email"
                required
                placeholder="Officer email address"
                value={officerEmail}
                onChange={(e) => setOfficerEmail(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={officerPhone}
                onChange={(e) => setOfficerPhone(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Assigned door / station"
                value={officerStation}
                onChange={(e) => setOfficerStation(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Add Officer to {activeChurch.name}
            </button>
          </form>

          {/* Officers List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
            {officers.length === 0 ? (
              <div className="p-6 text-center text-slate-400">
                No attendance officers assigned to this church yet.
              </div>
            ) : (
              officers.map((officer) => (
                <div
                  key={officer.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {officer.fullName}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {officer.email} · {officer.assignedStation}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={officer.status}
                      onChange={(e) =>
                        updateOfficerStatus(officer.id, e.target.value as any)
                      }
                      className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                        officer.status === 'active'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      <option value="active">Active</option>
                      <option value="invited">Invited</option>
                      <option value="inactive">Inactive</option>
                    </select>

                    <button
                      onClick={() => removeOfficer(officer.id)}
                      title="Remove officer"
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
