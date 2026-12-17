import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
  CheckCircle2,
  AlertCircle,
  KeyRound,
  LogOut,
  ShieldCheck,
  RefreshCw,
  Loader2,
  UserCheck,
  MapPin,
} from 'lucide-react';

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await signIn(email, password);
      if (!res.success) {
        setError(res.message);
      }
    } finally {
      setIsSubmitting(false);
    }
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
              disabled={isSubmitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@yourchurch.org"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all disabled:opacity-60"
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
              disabled={isSubmitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all disabled:opacity-60"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg transition-colors shadow-xs"
        >
          <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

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
  const {
    authUser,
    isAuthenticated,
    isAuthLoading,
    isSuperAdmin,
    registerChurch,
    completeRegistrationFromSession,
    signOut,
    navigate,
  } = useChurch();

  const [adminFullName, setAdminFullName] = useState(authUser?.fullName || '');
  const [churchName, setChurchName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState(authUser?.phone || '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const previewSlug = useMemo(() => {
    const base = churchName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    return base || 'your-church-slug';
  }, [churchName]);

  if (isAuthLoading) {
    return (
      <AuthShell
        title="Register your church"
        subtitle="Checking your current account session..."
      >
        <div className="py-8 flex flex-col items-center gap-3 text-xs text-slate-600">
          <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          <span>Please wait...</span>
        </div>
      </AuthShell>
    );
  }

  // Strictly block ordinary accounts with an existing church membership (and super admins) from registering another church
  if (isAuthenticated && authUser && isSuperAdmin) {
    return (
      <AuthShell
        title="Platform Administrator Session"
        subtitle="Platform Super Administrators manage churches from the Platform Console."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            You are currently signed in as <span className="font-semibold">{authUser.email}</span> (Platform Super Administrator). Sign out to register an independent Church Administrator account.
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate('/platform')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <span>Open Platform Console</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => void signOut()}
              className="py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (isAuthenticated && authUser && authUser.membership) {
    return (
      <AuthShell
        title="Church Account Already Linked"
        subtitle="Each Koinonia Time account belongs to one church workspace."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1.5">
            <div className="font-semibold">
              Signed in as {authUser.fullName} ({authUser.email})
            </div>
            <p>
              This account is already assigned to{' '}
              <span className="font-semibold">{authUser.membership.churchName}</span>. Ordinary accounts cannot register a second church.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {authUser.membership.status === 'active' ? (
              <button
                onClick={() => navigate(`/app/${authUser.membership!.churchSlug}`)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <span>Open My Church Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => navigate('/verify-email')}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <span>View Account Status</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => void signOut()}
              className="py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Sign Out to Register New
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  // Authenticated user with confirmed email and no church yet can finalize directly without password
  if (isAuthenticated && authUser && !authUser.membership) {
    if (!authUser.isEmailVerified) {
      return (
        <AuthShell
          title="Confirm your email first"
          subtitle="Verify your email address before creating your church workspace."
        >
          <div className="space-y-4 text-xs text-slate-600">
            <p>
              Signed in as <span className="font-semibold text-slate-900">{authUser.email}</span>. Continue to the verification screen to confirm your email.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/verify-email')}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Go to Verification
              </button>
              <button
                onClick={() => void signOut()}
                className="py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Sign Out
              </button>
            </div>
          </div>
        </AuthShell>
      );
    }

    const handleCompleteSessionRegistration = async (e: React.FormEvent) => {
      e.preventDefault();
      if (isSubmitting) return;
      setError(null);
      if (!adminFullName.trim() || !churchName.trim()) {
        setError('Please enter both your full name and church name.');
        return;
      }
      setIsSubmitting(true);
      try {
        const res = await completeRegistrationFromSession({
          adminFullName,
          churchName,
          phone,
        });
        if (!res.success) {
          setError(res.message);
        }
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <AuthShell
        title="Complete your church registration"
        subtitle={`Create your dedicated church workspace for ${authUser.email}.`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCompleteSessionRegistration} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-blue-900">Your Dedicated Workspace URL</span>
            <span className="font-mono text-blue-700 font-semibold break-all">
              koinoniatime.org/app/{previewSlug}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Administrator Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={adminFullName}
                onChange={(e) => setAdminFullName(e.target.value)}
                placeholder="Pastor / Lead Administrator"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Church Name *
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={churchName}
                onChange={(e) => setChurchName(e.target.value)}
                placeholder="e.g. Redeemer City Sanctuary"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                disabled={isSubmitting}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 234-8000"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl transition-colors shadow-sm"
          >
            <span>{isSubmitting ? 'Creating Church Workspace...' : 'Create Church Workspace'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              Sign out and use another email
            </button>
          </div>
        </form>
      </AuthShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!adminFullName.trim() || !churchName.trim() || !email.trim()) {
      setError('Please complete all required registration fields.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerChurch({
        adminFullName,
        churchName,
        email,
        password,
        phone,
      });

      if (!res.success) {
        setError(res.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Register your church"
      subtitle="Create your Church Administrator account and launch your congregation’s private workspace."
      maxWidthClass="max-w-xl"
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
                disabled={isSubmitting}
                value={adminFullName}
                onChange={(e) => setAdminFullName(e.target.value)}
                placeholder="Pastor / Lead Administrator"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Church Name *
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={churchName}
                onChange={(e) => setChurchName(e.target.value)}
                placeholder="e.g. Redeemer City Sanctuary"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourchurch.org"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                disabled={isSubmitting}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 234-8000"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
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
                disabled={isSubmitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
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
                disabled={isSubmitting}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          You can configure your church’s Sunday and midweek service timings inside Church Settings immediately after your workspace is activated.
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl transition-colors shadow-sm"
        >
          <span>{isSubmitting ? 'Registering Church...' : 'Create Church Account'}</span>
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
    authUser,
    isAuthenticated,
    isAuthLoading,
    isSuperAdmin,
    authContextError,
    pendingRegistration,
    isFinalizingRegistration,
    registrationFinalizationError,
    resendConfirmationEmail,
    refreshAuthSession,
    retryPendingRegistration,
    completeRegistrationFromSession,
    clearPendingRegistration,
    inspectPendingOfficerInvitation,
    signOut,
    navigate,
  } = useChurch();

  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isCheckingInvite, setIsCheckingInvite] = useState(false);
  const [pendingInviteFound, setPendingInviteFound] = useState<{
    churchName: string;
    assignedStation: string;
    invitedEmail: string;
  } | null>(null);

  const [fallbackAdminName, setFallbackAdminName] = useState(authUser?.fullName || '');
  const [fallbackChurchName, setFallbackChurchName] = useState('');
  const [fallbackPhone, setFallbackPhone] = useState(authUser?.phone || '');

  useEffect(() => {
    let active = true;
    const shouldCheckInvite =
      isAuthenticated &&
      Boolean(authUser) &&
      !authUser?.membership &&
      !isSuperAdmin &&
      Boolean(authUser?.isEmailVerified) &&
      !pendingRegistration;

    if (!shouldCheckInvite) {
      setPendingInviteFound(null);
      setIsCheckingInvite(false);
      return;
    }

    setIsCheckingInvite(true);
    void inspectPendingOfficerInvitation()
      .then((res) => {
        if (!active) return;
        if (res.success && res.hasPending && res.invitation) {
          setPendingInviteFound({
            churchName: res.invitation.churchName,
            assignedStation: res.invitation.assignedStation,
            invitedEmail: res.invitation.invitedEmail,
          });
        } else {
          setPendingInviteFound(null);
        }
      })
      .finally(() => {
        if (active) setIsCheckingInvite(false);
      });

    return () => {
      active = false;
    };
  }, [
    isAuthenticated,
    authUser,
    isSuperAdmin,
    pendingRegistration,
    inspectPendingOfficerInvitation,
  ]);

  const handleResend = async () => {
    if (isBusy) return;
    setNotice(null);
    setActionError(null);
    setIsBusy(true);
    try {
      const res = await resendConfirmationEmail();
      if (res.success) {
        setNotice(res.message);
      } else {
        setActionError(res.message);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRefresh = async () => {
    if (isBusy) return;
    setNotice(null);
    setActionError(null);
    setIsBusy(true);
    try {
      const res = await refreshAuthSession();
      if (res.success) {
        setNotice(res.message);
      } else {
        setActionError(res.message);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRetrySetup = async () => {
    if (isBusy) return;
    setNotice(null);
    setActionError(null);
    setIsBusy(true);
    try {
      const res = await retryPendingRegistration();
      if (!res.success) {
        setActionError(res.message);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleCompleteFromSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setNotice(null);
    setActionError(null);
    if (!fallbackAdminName.trim() || !fallbackChurchName.trim()) {
      setActionError('Please enter your administrator name and church name.');
      return;
    }
    setIsBusy(true);
    try {
      const res = await completeRegistrationFromSession({
        adminFullName: fallbackAdminName,
        churchName: fallbackChurchName,
        phone: fallbackPhone,
      });
      if (!res.success) {
        setActionError(res.message);
      }
    } finally {
      setIsBusy(false);
    }
  };

  if (isAuthLoading || isFinalizingRegistration) {
    return (
      <AuthShell
        title={isFinalizingRegistration ? 'Activating your church workspace' : 'Checking account session'}
        subtitle={
          isFinalizingRegistration
            ? 'Creating your church record and assigning your Church Administrator workspace...'
            : 'Verifying your authentication and church membership status...'
        }
      >
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs font-medium text-slate-600">
            {isFinalizingRegistration
              ? 'Setting up your isolated church workspace in Supabase...'
              : 'Restoring your session...'}
          </p>
        </div>
      </AuthShell>
    );
  }

  if (isAuthenticated && isSuperAdmin) {
    return (
      <AuthShell
        title="Platform Super Administrator"
        subtitle="Your account has platform-wide administrative access."
      >
        <div className="space-y-4">
          <button
            onClick={() => navigate('/platform')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            <span>Open Platform Console</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </AuthShell>
    );
  }

  if (isAuthenticated && authUser?.membership) {
    const membership = authUser.membership;

    if (membership.status === 'active') {
      return (
        <AuthShell
          title="Your church workspace is ready"
          subtitle={`Signed in as ${authUser.fullName} for ${membership.churchName}.`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">{membership.churchName}</div>
                <p className="mt-0.5 text-emerald-800">
                  Your workspace <span className="font-mono">/app/{membership.churchSlug}</span> is active.
                </p>
              </div>
            </div>
            <button
              onClick={() =>
                navigate(
                  membership.role === 'attendance_officer'
                    ? `/app/${membership.churchSlug}/attendance`
                    : `/app/${membership.churchSlug}`
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <span>Enter Church Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </AuthShell>
      );
    }

    return (
      <AuthShell
        title="Membership Inactive"
        subtitle={`Your membership for ${membership.churchName} is currently ${membership.status}.`}
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Workspace access requires an active church membership. Contact your Church Administrator or Koinonia Time support for assistance.
          </div>
          <button
            onClick={() => void signOut()}
            className="w-full py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            Sign Out
          </button>
        </div>
      </AuthShell>
    );
  }

  // Case: Authenticated user with confirmed email and NO church membership yet
  if (isAuthenticated && authUser && !authUser.membership) {
    if (!authUser.isEmailVerified) {
      return (
        <AuthShell
          title="Confirm your email address"
          subtitle={`A confirmation link was sent to ${authUser.email}.`}
        >
          <div className="space-y-4">
            {(actionError || authContextError) && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{actionError || authContextError}</span>
              </div>
            )}
            {notice && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {notice}
              </div>
            )}

            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900 space-y-1.5">
              <div className="font-semibold">Waiting for Email Confirmation</div>
              <p className="text-blue-800">
                Open the confirmation link sent to <span className="font-semibold">{authUser.email}</span>, then click Continue below.
              </p>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleRefresh}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg"
            >
              <RefreshCw className={`w-4 h-4 ${isBusy ? 'animate-spin' : ''}`} />
              <span>I’ve Confirmed My Email — Continue</span>
            </button>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleResend}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Resend Confirmation Email
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                Sign Out
              </button>
            </div>
          </div>
        </AuthShell>
      );
    }

    // Confirmed email with a pending church draft that encountered an error or needs retry
    if (pendingRegistration && pendingRegistration.email.toLowerCase() === authUser.email.toLowerCase()) {
      return (
        <AuthShell
          title="Finalize your church workspace"
          subtitle={`Your email ${authUser.email} is confirmed. Complete setup for ${pendingRegistration.churchName}.`}
        >
          <div className="space-y-4">
            {(actionError || registrationFinalizationError || authContextError) && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{actionError || registrationFinalizationError || authContextError}</span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <div>
                <span className="font-semibold text-slate-900">Church:</span>{' '}
                {pendingRegistration.churchName}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Administrator:</span>{' '}
                {pendingRegistration.adminFullName}
              </div>
              {pendingRegistration.phone && (
                <div>
                  <span className="font-semibold text-slate-900">Phone:</span>{' '}
                  {pendingRegistration.phone}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleRetrySetup}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg"
            >
              <span>{isBusy ? 'Creating Workspace...' : 'Create Church Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={clearPendingRegistration}
                className="font-semibold text-slate-600 hover:text-blue-600"
              >
                Edit Church Details
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="font-semibold text-slate-500 hover:text-rose-600"
              >
                Sign Out
              </button>
            </div>
          </div>
        </AuthShell>
      );
    }

    // Confirmed email without local pending draft: check if this user has a pending Attendance Officer invitation
    if (isCheckingInvite) {
      return (
        <AuthShell
          title="Checking your account invitations"
          subtitle={`Verifying whether ${authUser.email} has a pending church invitation...`}
        >
          <div className="py-10 flex flex-col items-center gap-3 text-center">
            <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
            <p className="text-xs font-medium text-slate-600">Checking church invitations...</p>
          </div>
        </AuthShell>
      );
    }

    if (pendingInviteFound) {
      return (
        <AuthShell
          title="Attendance Officer invitation found"
          subtitle={`You have been invited to join ${pendingInviteFound.churchName}.`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-2">
              <div className="font-semibold flex items-center gap-1.5 text-blue-900">
                <UserCheck className="w-4 h-4 text-blue-600" />
                <span>Pending Church Invitation</span>
              </div>
              <div>
                <span className="font-semibold">Church:</span> {pendingInviteFound.churchName}
              </div>
              <div>
                <span className="font-semibold">Role:</span> Attendance Officer
              </div>
              <div>
                <span className="font-semibold">Assigned Station:</span> {pendingInviteFound.assignedStation}
              </div>
              <div>
                <span className="font-semibold">Verified Email:</span> {authUser.email}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/accept-invite')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <span>Review &amp; Accept Invitation</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                Sign Out
              </button>
            </div>
          </div>
        </AuthShell>
      );
    }

    // Confirmed email without local pending draft (e.g., confirmed from a different device/browser)
    return (
      <AuthShell
        title="Complete church workspace setup"
        subtitle={`Your account (${authUser.email}) is verified, but does not belong to a church yet.`}
      >
        <form onSubmit={handleCompleteFromSession} className="space-y-4">
          {(actionError || registrationFinalizationError || authContextError) && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError || registrationFinalizationError || authContextError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Administrator Full Name *
            </label>
            <input
              type="text"
              required
              disabled={isBusy}
              value={fallbackAdminName}
              onChange={(e) => setFallbackAdminName(e.target.value)}
              placeholder="Pastor / Lead Administrator"
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Church Name *
            </label>
            <input
              type="text"
              required
              disabled={isBusy}
              value={fallbackChurchName}
              onChange={(e) => setFallbackChurchName(e.target.value)}
              placeholder="e.g. Redeemer City Sanctuary"
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="tel"
              disabled={isBusy}
              value={fallbackPhone}
              onChange={(e) => setFallbackPhone(e.target.value)}
              placeholder="(555) 234-8000"
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg"
          >
            <span>{isBusy ? 'Creating Church Workspace...' : 'Create Church Workspace'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => void signOut()}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              Sign Out
            </button>
          </div>
        </form>
      </AuthShell>
    );
  }

  // Unauthenticated user awaiting Supabase confirmation email after submitting registration
  if (pendingRegistration) {
    return (
      <AuthShell
        title="Check your email to confirm"
        subtitle={`We sent a confirmation link to ${pendingRegistration.email}.`}
      >
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900 space-y-2">
            <div className="font-semibold">
              Pending Workspace: {pendingRegistration.churchName}
            </div>
            <p className="text-blue-800">
              Click the confirmation link in your email inbox. Once confirmed, your church workspace and Church Administrator access will be activated automatically.
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleRefresh}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isBusy ? 'animate-spin' : ''}`} />
            <span>I’ve Confirmed My Email — Continue</span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleResend}
              className="font-semibold text-blue-600 hover:underline"
            >
              Resend Confirmation Email
            </button>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/sign-in')}
                className="font-semibold text-slate-600 hover:text-blue-600"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  clearPendingRegistration();
                  navigate('/register');
                }}
                className="font-semibold text-slate-500 hover:text-rose-600"
              >
                Start Over
              </button>
            </div>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirm your administrator email address to activate your church workspace."
    >
      <div className="space-y-4 text-sm text-slate-600">
        <p>
          No pending church verification was found in this browser session. Register a church or sign in to continue.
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

export const AcceptOfficerInvitePage: React.FC = () => {
  const {
    authUser,
    isAuthenticated,
    isAuthLoading,
    isSuperAdmin,
    isInviteCallbackFlow,
    inspectPendingOfficerInvitation,
    acceptOfficerInvitation,
    updateAccountPassword,
    signOut,
    navigate,
  } = useChurch();

  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectResult, setInspectResult] = useState<Awaited<
    ReturnType<typeof inspectPendingOfficerInvitation>
  > | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);

  const runInspection = useCallback(async () => {
    if (!isAuthenticated || !authUser || isSuperAdmin || !authUser.isEmailVerified) {
      return;
    }
    setIsInspecting(true);
    setActionError(null);
    try {
      const res = await inspectPendingOfficerInvitation();
      setInspectResult(res);
      if (!res.success && res.message) {
        setActionError(res.message);
      }
    } finally {
      setIsInspecting(false);
    }
  }, [isAuthenticated, authUser, isSuperAdmin, inspectPendingOfficerInvitation]);

  useEffect(() => {
    void runInspection();
  }, [runInspection]);

  const handleAcceptInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAccepting) return;
    setActionError(null);

    if (newPassword || confirmPassword) {
      if (newPassword.length < 8) {
        setActionError('Password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setActionError('Password and confirmation do not match.');
        return;
      }
      setIsAccepting(true);
      try {
        const pwdRes = await updateAccountPassword(newPassword);
        if (!pwdRes.success) {
          setActionError(pwdRes.message);
          setIsAccepting(false);
          return;
        }
      } catch {
        setActionError('Unable to update password before activating invitation.');
        setIsAccepting(false);
        return;
      }
    } else {
      setIsAccepting(true);
    }

    try {
      const res = await acceptOfficerInvitation();
      if (!res.success) {
        setActionError(res.message);
      }
    } finally {
      setIsAccepting(false);
    }
  };

  if (isAuthLoading) {
    return (
      <AuthShell
        title="Verifying your invitation"
        subtitle="Restoring your secure invitation session..."
      >
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
          <p className="text-xs font-medium text-slate-600">Checking authentication status...</p>
        </div>
      </AuthShell>
    );
  }

  if (!isAuthenticated || !authUser) {
    return (
      <AuthShell
        title="Accept Attendance Officer Invitation"
        subtitle="Open the invitation link from your email, or sign in with the invited email address."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-1.5">
            <div className="font-semibold">Secure Invitation Verification Required</div>
            <p className="text-blue-800">
              For security, you must open your personal invitation link from your email inbox or sign in with the invited email address before activating Attendance Officer access.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => navigate('/sign-in')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Homepage
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (isSuperAdmin) {
    return (
      <AuthShell
        title="Platform Administrator Session"
        subtitle="Platform Super Administrators manage churches from the Platform Console."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            Signed in as <span className="font-semibold">{authUser.email}</span> (Platform Super Administrator). Sign out before opening an Attendance Officer invitation for a separate account.
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => navigate('/platform')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <span>Open Platform Console</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (!authUser.isEmailVerified) {
    return (
      <AuthShell
        title="Verify your email address"
        subtitle={`Email confirmation is required for ${authUser.email} before accepting an invitation.`}
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Please open the confirmation link sent to <span className="font-semibold">{authUser.email}</span> and then return to this page.
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => navigate('/verify-email')}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Email Verification Page
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (isInspecting || !inspectResult) {
    return (
      <AuthShell
        title="Checking your invitation"
        subtitle={`Looking up pending Attendance Officer invitations for ${authUser.email}...`}
      >
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
          <p className="text-xs font-medium text-slate-600">Validating invitation status...</p>
        </div>
      </AuthShell>
    );
  }

  if (inspectResult.alreadyMember && inspectResult.existingMembership) {
    const existing = inspectResult.existingMembership;
    return (
      <AuthShell
        title="Account Already Linked to a Church"
        subtitle="Each Koinonia Time account can belong to only one church."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
            <div className="font-semibold">One-Church-Per-User Policy</div>
            <p>
              <span className="font-semibold">{authUser.email}</span> is already linked to{' '}
              <span className="font-semibold">{existing.churchName}</span> ({existing.role.replace('_', ' ')} · {existing.status}).
              To accept an invitation for another church, sign out and use a separate email address.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {existing.status === 'active' && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    existing.role === 'attendance_officer'
                      ? `/app/${existing.churchSlug}/attendance`
                      : `/app/${existing.churchSlug}`
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <span>Open My Church</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (inspectResult.hasPending && inspectResult.invitation) {
    const invitation = inspectResult.invitation;
    return (
      <AuthShell
        title="Activate Attendance Officer Access"
        subtitle={`You have been invited to serve at ${invitation.churchName}.`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAcceptInvitation} className="space-y-5">
          {actionError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-200/70">
              <span className="font-bold text-blue-950 text-sm flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>{invitation.churchName}</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                Pending Invitation
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
              <div className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  <span className="font-semibold">Role:</span> Attendance Officer
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  <span className="font-semibold">Station:</span> {invitation.assignedStation}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-slate-700">
              <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                <span className="font-semibold">Verified Email:</span> {authUser.email}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div>
              <div className="text-xs font-bold text-slate-900">
                {isInviteCallbackFlow
                  ? 'Set a Password for Future Sign-Ins'
                  : 'Set or Update Password (Optional)'}
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {isInviteCallbackFlow
                  ? 'First-time invited officers can set a password below to sign in anytime with email and password. Leave blank if you already have a Koinonia Time password.'
                  : 'Leave blank to keep your existing password, or enter a new password below.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    minLength={8}
                    disabled={isAccepting}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    minLength={8}
                    disabled={isAccepting}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isAccepting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl transition-colors shadow-sm"
          >
            {isAccepting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Activating Attendance Officer Access...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Accept Invitation &amp; Open Check-In Desk</span>
              </>
            )}
          </button>

          <div className="text-center">
            <button
              type="button"
              disabled={isAccepting}
              onClick={() => void signOut()}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              Sign Out &amp; Use Another Account
            </button>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="No Pending Invitation Found"
      subtitle={`No pending Attendance Officer invitation was found for ${authUser.email}.`}
    >
      <div className="space-y-4">
        {actionError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
          <p>
            If your Church Administrator recently sent you an invitation, verify that you are signed in with the exact invited email address (<span className="font-semibold">{authUser.email}</span>), or ask your administrator to resend the invitation.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => void runInspection()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Check Again</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            Register a Church
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="py-2.5 px-4 text-xs font-semibold text-slate-600 hover:text-rose-600"
          >
            Sign Out
          </button>
        </div>
      </div>
    </AuthShell>
  );
};
