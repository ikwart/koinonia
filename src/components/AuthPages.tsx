import React, { useState, useMemo } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Mail,
  Lock,
  Building2,
  User,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  LogOut,
  ShieldCheck,
  Plus,
  Trash2,
} from 'lucide-react';
import { ChurchServiceTiming } from '../types/church';

const AuthShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ title, subtitle, children, maxWidthClass = 'max-w-md' }) => {
  const { navigate } = useChurch();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/60 via-white to-slate-50 flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-xs">
            <Clock className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
            Koinonia Time
          </span>
        </button>

        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Homepage</span>
        </button>
      </div>

      <main className={`${maxWidthClass} w-full mx-auto my-8`}>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xl shadow-blue-950/5">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>

      <footer className="text-center text-xs text-slate-500 py-4">
        Koinonia Time · Church Attendance &amp; Service Group Platform
      </footer>
    </div>
  );
};

export const SignInPage: React.FC = () => {
  const { signIn, navigate } = useChurch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = signIn(email, password);
    if (!res.success) {
      setError(res.message);
    }
  };

  const fillCredential = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <AuthShell
      title="Sign in to Koinonia Time"
      subtitle="Access your church workspace, attendance desk, or platform console."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@yourchurch.org"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-700">Password</label>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs"
        >
          <span>Sign In</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Preview Account Helper for Testing the 3 Roles & Multi-Church Flow */}
      <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Preview Accounts (Frontend Interface)
        </div>
        <div className="grid grid-cols-1 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => fillCredential('admin@koinoniacentral.org', 'Church2026!')}
            className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left transition-colors"
          >
            <div>
              <span className="font-semibold text-slate-800 block">Church Administrator (2 Churches)</span>
              <span className="text-[11px] text-slate-500 font-mono">admin@koinoniacentral.org</span>
            </div>
            <span className="text-[11px] font-semibold text-blue-600">Fill</span>
          </button>

          <button
            type="button"
            onClick={() => fillCredential('officer@koinoniacentral.org', 'Officer2026!')}
            className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left transition-colors"
          >
            <div>
              <span className="font-semibold text-slate-800 block">Attendance Officer</span>
              <span className="text-[11px] text-slate-500 font-mono">officer@koinoniacentral.org</span>
            </div>
            <span className="text-[11px] font-semibold text-blue-600">Fill</span>
          </button>

          <button
            type="button"
            onClick={() => fillCredential('superadmin@koinoniatime.org', 'Platform2026!')}
            className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left transition-colors"
          >
            <div>
              <span className="font-semibold text-slate-800 block">Platform Super Administrator</span>
              <span className="text-[11px] text-slate-500 font-mono">superadmin@koinoniatime.org</span>
            </div>
            <span className="text-[11px] font-semibold text-blue-600">Fill</span>
          </button>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
        Setting up a new congregation?{' '}
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="font-semibold text-blue-600 hover:underline"
        >
          Register Your Church
        </button>
      </div>
    </AuthShell>
  );
};

export const RegisterChurchPage: React.FC = () => {
  const { registerChurch, navigate } = useChurch();

  const [churchName, setChurchName] = useState('');
  const [churchEmail, setChurchEmail] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [serviceTimings, setServiceTimings] = useState<Omit<ChurchServiceTiming, 'id'>[]>([
    {
      label: 'Sunday Morning Worship Service',
      dayOfWeek: 'Sunday',
      startTime: '08:00',
      doorsOpenTime: '07:00',
      isPrimary: true,
    },
  ]);
  const [error, setError] = useState<string | null>(null);

  const previewSlug = useMemo(() => {
    const base = churchName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    return base || 'your-church-slug';
  }, [churchName]);

  const addDraftTiming = () => {
    setServiceTimings(prev => [
      ...prev,
      {
        label: `Service ${prev.length + 1}`,
        dayOfWeek: 'Sunday',
        startTime: '10:30',
        doorsOpenTime: '09:45',
        isPrimary: false,
      },
    ]);
  };

  const updateDraftTiming = (index: number, patch: Partial<Omit<ChurchServiceTiming, 'id'>>) => {
    setServiceTimings(prev =>
      prev.map((item, idx) => {
        if (idx === index) return { ...item, ...patch };
        if (patch.isPrimary) return { ...item, isPrimary: false };
        return item;
      })
    );
  };

  const removeDraftTiming = (index: number) => {
    setServiceTimings(prev => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some(t => t.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }
    if (serviceTimings.some(t => !t.startTime || !t.doorsOpenTime || !t.label.trim())) {
      setError('Please complete the service name, start time, and doors open time for each timing.');
      return;
    }

    const res = registerChurch({
      churchName,
      churchEmail,
      adminFullName,
      adminEmail,
      password,
      phone,
      location,
      serviceTimings: serviceTimings.map(t => ({
        ...t,
        location: location.trim() || 'Main Sanctuary',
      })),
    });

    if (!res.success) {
      setError(res.message);
    }
  };

  return (
    <AuthShell
      title="Register your church"
      subtitle="Create a dedicated church workspace, reserve your unique URL slug, and choose your church service timings."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Workspace URL Preview */}
        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-blue-900">Your Dedicated Workspace URL</span>
          <span className="font-mono text-blue-700 font-semibold break-all">
            koinoniatime.org/app/{previewSlug}
          </span>
        </div>

        {/* Section 1: Church Information */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Church Details
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Church Name *
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={churchName}
                  onChange={(e) => setChurchName(e.target.value)}
                  placeholder="e.g. Redeemer City Sanctuary"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Church Official Email *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={churchEmail}
                  onChange={(e) => setChurchEmail(e.target.value)}
                  placeholder="office@yourchurch.org"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telephone Number <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 234-8000"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Church Location <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, State or Campus Address"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Primary Administrator Account */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Church Administrator Account
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrator Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                  placeholder="Pastor / Lead Administrator"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrator Email *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@yourchurch.org"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Church Service Timings */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Church Service Timings *
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose your church’s worship service schedule. You can add multiple services now or anytime later.
              </p>
            </div>
            <button
              type="button"
              onClick={addDraftTiming}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors self-start sm:self-auto shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Timing</span>
            </button>
          </div>

          <div className="space-y-3">
            {serviceTimings.map((timing, index) => (
              <div
                key={index}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span>Service Timing #{index + 1}</span>
                    {timing.isPrimary && (
                      <span className="text-[11px] font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                        Primary
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {!timing.isPrimary && (
                      <button
                        type="button"
                        onClick={() => updateDraftTiming(index, { isPrimary: true })}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Set as Primary
                      </button>
                    )}
                    {serviceTimings.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDraftTiming(index)}
                        title="Remove service timing"
                        className="text-slate-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-5">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Service Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={timing.label}
                      onChange={(e) => updateDraftTiming(index, { label: e.target.value })}
                      placeholder="e.g. Sunday First Service"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Day
                    </label>
                    <select
                      value={timing.dayOfWeek}
                      onChange={(e) => updateDraftTiming(index, { dayOfWeek: e.target.value })}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="Sunday">Sunday</option>
                      <option value="Wednesday">Wednesday</option>
                      <option value="Friday">Friday</option>
                      <option value="Saturday">Saturday</option>
                      <option value="Special">Special / Other</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Doors Open *
                    </label>
                    <input
                      type="time"
                      required
                      value={timing.doorsOpenTime}
                      onChange={(e) => updateDraftTiming(index, { doorsOpenTime: e.target.value })}
                      className="w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Service Start *
                    </label>
                    <input
                      type="time"
                      required
                      value={timing.startTime}
                      onChange={(e) => updateDraftTiming(index, { startTime: e.target.value })}
                      className="w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-sm"
        >
          <span>Create Church Workspace</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
        Already registered your church?{' '}
        <button
          type="button"
          onClick={() => navigate('/sign-in')}
          className="font-semibold text-blue-600 hover:underline"
        >
          Sign In
        </button>
      </div>
    </AuthShell>
  );
};

export const VerifyEmailAndOnboardingPage: React.FC = () => {
  const {
    pendingVerification,
    activeChurch,
    verifyEmail,
    resendVerificationCode,
    completeOnboarding,
    navigate,
  } = useChurch();

  const [code, setCode] = useState(pendingVerification?.verificationCode || '482910');
  const [error, setError] = useState<string | null>(null);
  const [resentNotice, setResentNotice] = useState<string | null>(null);

  const [onboardingTimings, setOnboardingTimings] = useState<ChurchServiceTiming[]>(() => {
    if (activeChurch?.serviceTimings && activeChurch.serviceTimings.length > 0) {
      return activeChurch.serviceTimings;
    }
    return [
      {
        id: 'timing-onboard-1',
        label: 'Sunday Morning Worship Service',
        dayOfWeek: 'Sunday',
        startTime: activeChurch?.defaultServiceStartTime || '08:00',
        doorsOpenTime: activeChurch?.defaultDoorsOpenTime || '07:00',
        location: activeChurch?.location || 'Main Sanctuary',
        isPrimary: true,
      },
    ];
  });
  const [campusLocation, setCampusLocation] = useState(activeChurch?.location || 'Main Sanctuary');

  if (!pendingVerification) {
    return (
      <AuthShell
        title="Email verification"
        subtitle="Confirm your administrator email address to activate your church workspace."
      >
        <div className="space-y-4 text-sm text-slate-600">
          <p>
            No active verification request was found in this browser session. Register a church or sign in to continue.
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/register')}
              className="flex-1 py-2.5 px-4 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg text-center"
            >
              Register Your Church
            </button>
            <button
              onClick={() => navigate('/sign-in')}
              className="flex-1 py-2.5 px-4 font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg text-center"
            >
              Sign In
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = verifyEmail(code);
    if (!res.success) {
      setError(res.message);
    } else if (activeChurch?.serviceTimings && activeChurch.serviceTimings.length > 0) {
      setOnboardingTimings(activeChurch.serviceTimings);
    }
  };

  const handleAddOnboardingTiming = () => {
    setOnboardingTimings(prev => [
      ...prev,
      {
        id: `timing-onboard-${Date.now().toString(36)}`,
        label: `Service ${prev.length + 1}`,
        dayOfWeek: 'Sunday',
        startTime: '10:30',
        doorsOpenTime: '09:45',
        location: campusLocation || 'Main Sanctuary',
        isPrimary: false,
      },
    ]);
  };

  const handleUpdateOnboardingTiming = (index: number, patch: Partial<ChurchServiceTiming>) => {
    setOnboardingTimings(prev =>
      prev.map((item, idx) => {
        if (idx === index) return { ...item, ...patch };
        if (patch.isPrimary) return { ...item, isPrimary: false };
        return item;
      })
    );
  };

  const handleRemoveOnboardingTiming = (index: number) => {
    setOnboardingTimings(prev => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some(t => t.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleOnboardingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const primary = onboardingTimings.find(t => t.isPrimary) || onboardingTimings[0];
    completeOnboarding({
      defaultServiceStartTime: primary.startTime,
      defaultDoorsOpenTime: primary.doorsOpenTime,
      location: campusLocation,
      serviceTimings: onboardingTimings.map(t => ({
        ...t,
        location: t.location || campusLocation || 'Main Sanctuary',
      })),
    });
  };

  return (
    <AuthShell
      title={pendingVerification.isVerified ? 'Complete church onboarding' : 'Verify your administrator email'}
      subtitle={
        pendingVerification.isVerified
          ? `Review or add service timings for ${pendingVerification.churchName}.`
          : `We prepared a 6-digit verification code for ${pendingVerification.email}.`
      }
      maxWidthClass="max-w-xl"
    >
      {/* 2-step indicator */}
      <div className="flex items-center gap-3 pb-5 mb-5 border-b border-slate-100 text-xs font-semibold">
        <span className={pendingVerification.isVerified ? 'text-emerald-700' : 'text-blue-600'}>
          1. Email Verification
        </span>
        <span className="text-slate-300">/</span>
        <span className={pendingVerification.isVerified ? 'text-blue-600' : 'text-slate-400'}>
          2. Church Service Timings
        </span>
      </div>

      {!pendingVerification.isVerified ? (
        <form onSubmit={handleVerifySubmit} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900 space-y-1">
            <div className="font-semibold">Frontend Verification Preview</div>
            <p className="text-blue-800">
              Your workspace <span className="font-mono font-semibold">/app/{pendingVerification.churchSlug}</span> is reserved. Enter code{' '}
              <span className="font-mono font-bold text-blue-950">{pendingVerification.verificationCode}</span> below to verify.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {resentNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {resentNotice}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              6-Digit Verification Code
            </label>
            <input
              type="text"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-4 py-3 text-center text-lg font-mono font-bold tracking-[0.35em] bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <span>Verify Email &amp; Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                resendVerificationCode();
                setResentNotice(`Verification code ${pendingVerification.verificationCode} refreshed.`);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              Resend verification code
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleOnboardingSubmit} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Email verified. Four starter service groups and your workspace{' '}
              <span className="font-mono font-semibold">/app/{pendingVerification.churchSlug}</span> are ready.
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Confirm or Add Church Service Timings
            </div>
            <button
              type="button"
              onClick={handleAddOnboardingTiming}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Timing</span>
            </button>
          </div>

          <div className="space-y-3">
            {onboardingTimings.map((t, idx) => (
              <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">
                    {t.isPrimary ? 'Primary Service Timing' : `Additional Service #${idx + 1}`}
                  </span>
                  <div className="flex items-center gap-3">
                    {!t.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOnboardingTiming(idx, { isPrimary: true })}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Make Primary
                      </button>
                    )}
                    {onboardingTimings.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOnboardingTiming(idx)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label className="block font-semibold text-slate-700 mb-1">Service Name</label>
                    <input
                      type="text"
                      required
                      value={t.label}
                      onChange={(e) => handleUpdateOnboardingTiming(idx, { label: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">Day</label>
                    <select
                      value={t.dayOfWeek}
                      onChange={(e) => handleUpdateOnboardingTiming(idx, { dayOfWeek: e.target.value })}
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900"
                    >
                      <option value="Sunday">Sunday</option>
                      <option value="Wednesday">Wednesday</option>
                      <option value="Friday">Friday</option>
                      <option value="Saturday">Saturday</option>
                      <option value="Special">Special</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Doors</label>
                    <input
                      type="time"
                      required
                      value={t.doorsOpenTime}
                      onChange={(e) => handleUpdateOnboardingTiming(idx, { doorsOpenTime: e.target.value })}
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Start</label>
                    <input
                      type="time"
                      required
                      value={t.startTime}
                      onChange={(e) => handleUpdateOnboardingTiming(idx, { startTime: e.target.value })}
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Primary Sanctuary / Campus Location
            </label>
            <input
              type="text"
              value={campusLocation}
              onChange={(e) => setCampusLocation(e.target.value)}
              placeholder="e.g. Main Sanctuary"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors"
          >
            <span>Enter Church Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset, navigate } = useChurch();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = requestPasswordReset(email);
    if (res.success) {
      setSubmitted(res.message);
    } else {
      setError(res.message);
    }
  };

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email and we will prepare a password reset link."
    >
      {submitted ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Reset Link Prepared</span>
            </div>
            <p>{submitted}</p>
          </div>

          <button
            onClick={() => navigate('/reset-password')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            <span>Continue to Reset Password</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => navigate('/sign-in')}
            className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Return to Sign In
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Registered Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourchurch.org"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            Send Reset Instructions
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => navigate('/sign-in')}
              className="text-xs font-semibold text-slate-600 hover:text-blue-600"
            >
              Back to Sign In
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { resetTargetEmail, resetPassword, navigate } = useChurch();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const res = resetPassword(newPassword);
    if (res.success) {
      setCompleted(true);
    } else {
      setError(res.message);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle={
        resetTargetEmail
          ? `Choose a new password for ${resetTargetEmail}.`
          : 'Enter and confirm your new Koinonia Time password.'
      }
    >
      {completed ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Your password has been updated. You may now sign in with your new credentials.</span>
          </div>
          <button
            onClick={() => navigate('/sign-in')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            Update Password
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export const SignOutPage: React.FC = () => {
  const { navigate } = useChurch();

  return (
    <AuthShell
      title="You have signed out"
      subtitle="Your Koinonia Time session has been safely closed."
    >
      <div className="space-y-5">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-sm text-slate-700">
          <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4" />
          </div>
          <span>Sign back in anytime to continue managing your church attendance workspace.</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate('/sign-in')}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            <span>Sign In Again</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            Public Homepage
          </button>
        </div>
      </div>
    </AuthShell>
  );
};
