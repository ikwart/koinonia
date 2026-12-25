import React, { useState, useRef } from 'react';
import { useChurch } from '../context/ChurchContext';
import {
  Clock,
  ArrowRight,
  Users,
  BarChart3,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Tv,
  Sparkles,
  Menu,
  X,
  Calendar,
  UserPlus,
  Cake,
  LayoutDashboard,
} from 'lucide-react';
import {
  SpotlightCard,
  ProgressRing,
  useScrollReveal,
  usePrefersReducedMotion,
} from './SoftMotion';

type ShowcaseKey = 'overview' | 'directory' | 'add-member' | 'celebrations' | 'groups' | 'reports';

const SHOWCASE_MODULES: {
  id: ShowcaseKey;
  label: string;
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  accent: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'Calm Sunday morning command desk',
    summary:
      'Live arrival counters, punctuality rings, and one-tap check-in built to keep foyers peaceful and organized.',
    metricLabel: 'On-Time Rate',
    metricValue: '91%',
    accent: 'text-[#4f5bd5]',
    icon: LayoutDashboard,
  },
  {
    id: 'directory',
    label: 'Directory',
    title: 'Staggered member directory with slide-over profiles',
    summary:
      'Search by name, code, or ministry group. Click any member to open a frosted-glass profile drawer without losing your place.',
    metricLabel: 'Active Roster',
    metricValue: '342',
    accent: 'text-[#2f8567]',
    icon: Users,
  },
  {
    id: 'add-member',
    label: 'Add Member',
    title: 'Guided registration with live digital membership card',
    summary:
      'Progressive 3-step onboarding with focus-glow validation, photo cropping, and an interactive card preview as you type.',
    metricLabel: 'Avg. Sign-Up',
    metricValue: '35s',
    accent: 'text-[#4f5bd5]',
    icon: UserPlus,
  },
  {
    id: 'celebrations',
    label: 'Celebrations',
    title: 'Warm birthdays, anniversaries & one-click wishes',
    summary:
      'Spotlight today’s celebrants, track upcoming milestones by month, and send warm WhatsApp or saved greetings instantly.',
    metricLabel: 'This Month',
    metricValue: '18',
    accent: 'text-[#c2556b]',
    icon: Cake,
  },
  {
    id: 'groups',
    label: 'Groups',
    title: 'Ministry team readiness on each team’s schedule',
    summary:
      'Evaluate Choir, Ushers, Media, and Elders against their unique pre-service call times with animated readiness rings.',
    metricLabel: 'Ministry Teams',
    metricValue: '8',
    accent: 'text-[#2f8567]',
    icon: Calendar,
  },
  {
    id: 'reports',
    label: 'Reports',
    title: 'Executive attendance trends & pastoral briefs',
    summary:
      'Inspect multi-week curves, arrival waves, and consistency summaries with clean print-ready and CSV exports.',
    metricLabel: 'Trend Window',
    metricValue: '12 wks',
    accent: 'text-[#4f5bd5]',
    icon: BarChart3,
  },
];

export const PublicHomePage: React.FC = () => {
  const { navigate, isAuthenticated, authUser, isSuperAdmin } = useChurch();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseKey>('overview');
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const platformReveal = useScrollReveal<HTMLElement>();
  const showcaseReveal = useScrollReveal<HTMLElement>();
  const rolesReveal = useScrollReveal<HTMLElement>();

  const activeIndex = SHOWCASE_MODULES.findIndex((m) => m.id === activeShowcase);
  const currentModule = SHOWCASE_MODULES[activeIndex] || SHOWCASE_MODULES[0];

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 24, y: ny * 18 });
  };

  const handleOpenWorkspace = () => {
    if (!isAuthenticated || !authUser) {
      navigate('/sign-in');
      return;
    }
    if (isSuperAdmin || authUser.isPlatformSuperAdmin) {
      navigate('/platform');
      return;
    }
    if (authUser.membership?.status === 'active') {
      navigate(
        authUser.membership.role === 'attendance_officer'
          ? `/app/${authUser.membership.churchSlug}/attendance`
          : `/app/${authUser.membership.churchSlug}`
      );
      return;
    }
    navigate('/verify-email');
  };

  return (
    <div className="min-h-screen bg-[#fbfbf9] text-[#1e293b] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header
        className="sticky top-0 z-40 bg-[#fbfbf9]/82 border-b border-slate-900/[0.06]"
        style={{ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => navigate('/')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4f5bd5] to-[#6d78e6] flex items-center justify-center text-white shadow-sm">
              <Clock className="w-4 h-4" />
            </span>
            <span>Koinonia Time</span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#showcase" className="hover:text-[#4f5bd5] transition-colors whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#platform" className="hover:text-[#4f5bd5] transition-colors whitespace-nowrap shrink-0">
              Sanctuary
            </a>
            <a href="#roles" className="hover:text-[#4f5bd5] transition-colors whitespace-nowrap shrink-0">
              Roles
            </a>
            <a href="#multi-church" className="hover:text-[#4f5bd5] transition-colors whitespace-nowrap shrink-0">
              Multi-Church
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                onClick={handleOpenWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl transition-all shadow-sm whitespace-nowrap shrink-0"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/sign-in')}
                  className="px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-xl transition-all shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>Register Church</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-xl border border-slate-900/[0.08] bg-white/80"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-900/[0.06] bg-white/95 px-4 py-4 space-y-3 text-sm animate-soft-enter">
            <div className="flex flex-col gap-1.5 font-medium text-slate-700">
              <a href="#showcase" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#4f5bd5]">
                Modules
              </a>
              <a href="#platform" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#4f5bd5]">
                Sanctuary
              </a>
              <a href="#roles" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#4f5bd5]">
                Roles
              </a>
              <a href="#multi-church" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#4f5bd5]">
                Multi-Church
              </a>
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/sign-in');
                }}
                className="w-full py-2.5 text-center font-semibold text-slate-700 border border-slate-200 rounded-xl"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/register');
                }}
                className="w-full py-2.5 text-center font-semibold text-white bg-[#4f5bd5] rounded-xl"
              >
                Register Church
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Living Ambient Hero with SVG Organic Mesh & Parallax Orbs */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden border-b border-slate-900/[0.05] bg-gradient-to-b from-[#f3f5fb] via-[#fbfbf9] to-[#f8fafc]"
      >
        {/* Subtle Animated Inline SVG Organic Mesh */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
        >
          <defs>
            <radialGradient id="meshIndigo" cx="25%" cy="28%" r="55%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="meshSage" cx="78%" cy="32%" r="50%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="meshRose" cx="60%" cy="80%" r="45%">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1440" height="720" fill="url(#meshIndigo)" />
          <rect width="1440" height="720" fill="url(#meshSage)" />
          <rect width="1440" height="720" fill="url(#meshRose)" />
          <path
            d="M-80 420 C 260 320, 480 540, 820 400 C 1100 290, 1280 460, 1520 350"
            fill="none"
            stroke="#4f5bd5"
            strokeOpacity="0.08"
            strokeWidth="1.5"
          />
          <path
            d="M-80 490 C 300 390, 560 610, 900 470 C 1180 355, 1320 520, 1520 430"
            fill="none"
            stroke="#2f8567"
            strokeOpacity="0.07"
            strokeWidth="1.5"
          />
        </svg>

        {/* Breathing Parallax Orbs */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-200/40 blur-3xl pointer-events-none animate-orb-a"
          style={{
            transform: `translate3d(${parallax.x * -0.6}px, ${parallax.y * -0.5}px, 0)`,
            transition: 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute top-12 right-0 w-[26rem] h-[26rem] rounded-full bg-emerald-200/35 blur-3xl pointer-events-none animate-orb-b"
          style={{
            transform: `translate3d(${parallax.x * 0.7}px, ${parallax.y * 0.6}px, 0)`,
            transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6 animate-soft-enter">
              <div className="text-xs font-semibold text-[#4f5bd5] tracking-wide">
                Church Attendance · Member Care · Multi-Campus Clarity
              </div>

              <h1
                className="font-bold tracking-tight text-slate-900 leading-[1.07]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
              >
                Calm, tactile membership care for thriving Sunday ministries.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Koinonia Time brings check-in timestamps, member directories, birthday celebrations, service group readiness, and pastoral reporting into one serene, effortless workspace.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#4f5bd5] hover:bg-[#434ec0] rounded-2xl transition-all shadow-[0_12px_30px_-8px_rgba(79,91,213,0.45)]"
                >
                  <span>Register Your Church</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/sign-in')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-slate-700 bg-white/90 hover:bg-white border border-slate-900/[0.08] rounded-2xl transition-all shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
                >
                  <span>Sign In</span>
                </button>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2f8567]" />
                  Dedicated Church URL
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2f8567]" />
                  Birthday &amp; Anniversary Hub
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2f8567]" />
                  Foyer Self Check-In Kiosk
                </span>
              </div>
            </div>

            {/* Hero Live Workspace Preview with Gentle Parallax */}
            <div
              className="lg:col-span-5"
              style={{
                transform: `translate3d(${parallax.x * 0.25}px, ${parallax.y * 0.2}px, 0)`,
                transition: 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <SpotlightCard className="p-0 overflow-hidden bg-white/95">
                <div className="px-5 py-3.5 bg-[#f8fafc] border-b border-slate-900/[0.06] flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">/app/koinonia-central</span>
                  <span className="font-mono text-slate-500 tabular-nums">08:00 AM Service</span>
                </div>

                <div className="p-5 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="grid grid-cols-2 gap-4 flex-1">
                      <div>
                        <div className="text-[11px] font-medium text-slate-500">Checked In</div>
                        <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                          30<span className="text-sm font-normal text-slate-400">/38</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-slate-500">Birthdays</div>
                        <div className="text-2xl font-bold font-mono text-[#c2556b] tabular-nums mt-0.5">
                          4
                        </div>
                      </div>
                    </div>
                    <ProgressRing
                      value={89}
                      size={66}
                      strokeWidth={6}
                      colorClass="text-[#4f5bd5]"
                      label="89%"
                    />
                  </div>

                  <div className="space-y-3 text-xs pt-2 border-t border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Sunday Ministry Readiness
                    </div>
                    {[
                      { name: 'Ushering & Protocol', call: '07:15 AM', pct: 80, bar: 'bg-[#4f5bd5]' },
                      { name: 'Praise & Worship Choir', call: '07:20 AM', pct: 88, bar: 'bg-[#2f8567]' },
                      { name: 'Media & Broadcast', call: '07:15 AM', pct: 75, bar: 'bg-[#4f5bd5]' },
                      { name: 'Pastoral Care & Elders', call: '07:30 AM', pct: 92, bar: 'bg-[#2f8567]' },
                    ].map((row) => (
                      <div key={row.name} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-700">{row.name}</span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {row.pct}% · {row.call}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${row.bar}`}
                            style={{
                              width: `${row.pct}%`,
                              transition: 'width 650ms cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SpotlightCard>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 6-Module Feature Showcase */}
      <section
        id="showcase"
        ref={showcaseReveal.ref}
        className={`py-16 lg:py-24 bg-[#f8fafc] reveal-section ${
          showcaseReveal.isVisible ? 'is-visible' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold text-[#4f5bd5]">Six Connected Modules</div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
              Explore every section before you step inside.
            </h2>
            <p className="text-base text-slate-600">
              Switch between modules to see how Koinonia Time keeps Sunday operations gentle, clear, and responsive.
            </p>
          </div>

          {/* Sliding Pill Switcher */}
          <div className="relative overflow-x-auto scrollbar-none pb-1">
            <div className="relative inline-grid grid-cols-6 min-w-[600px] sm:min-w-0 sm:w-full max-w-3xl p-1.5 rounded-2xl bg-slate-200/55 border border-slate-900/[0.05]">
              <div
                aria-hidden="true"
                className="absolute top-1.5 bottom-1.5 left-1.5 rounded-xl bg-white shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
                style={{
                  width: `calc((100% - 12px) / 6)`,
                  transform: `translateX(${activeIndex * 100}%)`,
                  transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {SHOWCASE_MODULES.map((mod) => {
                const isSelected = mod.id === activeShowcase;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveShowcase(mod.id)}
                    className={`relative z-10 py-2.5 px-3 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                      isSelected ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mod.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Morphing Live Preview Card */}
          <SpotlightCard className="p-6 sm:p-10 bg-white">
            <div
              key={currentModule.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-soft-enter"
            >
              <div className="lg:col-span-5 space-y-5">
                <div className="w-11 h-11 rounded-2xl bg-[#eef2ff] text-[#4f5bd5] flex items-center justify-center">
                  <currentModule.icon className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold tracking-tight text-slate-900">
                    {currentModule.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {currentModule.summary}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-baseline gap-3">
                  <span className={`text-3xl font-bold font-mono tabular-nums ${currentModule.accent}`}>
                    {currentModule.metricValue}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {currentModule.metricLabel}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl bg-[#f8fafc] border border-slate-900/[0.06] p-5 sm:p-6 space-y-4">
                  {currentModule.id === 'overview' && (
                    <>
                      <div className="grid grid-cols-3 gap-3 tabular-nums">
                        {[
                          { label: 'Total Active', val: '184' },
                          { label: 'Present Today', val: '142' },
                          { label: 'Avg. Variance', val: '-9m' },
                        ].map((k) => (
                          <div key={k.label} className="p-3.5 rounded-xl bg-white border border-slate-900/[0.05]">
                            <div className="text-[11px] text-slate-500">{k.label}</div>
                            <div className="text-xl font-bold font-mono text-slate-900 mt-1">{k.val}</div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2.5 text-xs">
                        {['Grace Mensah · Worship Choir · 07:18 AM', 'Daniel Osei · Ushering · 07:22 AM', 'Hannah Boateng · Media · 07:29 AM'].map((line) => (
                          <div key={line} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-slate-900/[0.05]">
                            <span className="font-medium text-slate-700">{line}</span>
                            <span className="text-[#2f8567] font-semibold">Early</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {currentModule.id === 'directory' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {[
                        { initials: 'GM', name: 'Grace Mensah', meta: 'Worship Choir · Leader', tone: 'bg-indigo-100 text-indigo-700' },
                        { initials: 'DO', name: 'Daniel Osei', meta: 'Ushering · Assistant', tone: 'bg-emerald-100 text-emerald-700' },
                        { initials: 'HB', name: 'Hannah Boateng', meta: 'Media Team · Member', tone: 'bg-rose-100 text-rose-700' },
                        { initials: 'KA', name: 'Kwame Asante', meta: 'Elders · Pastor', tone: 'bg-amber-100 text-amber-800' },
                      ].map((m) => (
                        <div key={m.name} className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-slate-900/[0.05]">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 ${m.tone}`}>
                            {m.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">{m.name}</div>
                            <div className="text-slate-500 truncate">{m.meta}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {currentModule.id === 'add-member' && (
                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      <div className="flex-1 w-full space-y-2.5 text-xs">
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full w-2/3 bg-[#4f5bd5] rounded-full" />
                        </div>
                        {['Full Name: Naomi Addo', 'Ministry: Praise & Worship', 'Joined: 2026'].map((field) => (
                          <div key={field} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-indigo-200/70 text-slate-700">
                            <span>{field}</span>
                            <CheckCircle2 className="w-4 h-4 text-[#2f8567]" />
                          </div>
                        ))}
                      </div>
                      <div className="w-full sm:w-52 p-4 rounded-2xl bg-gradient-to-br from-[#3b47b8] to-[#5b67db] text-white shadow-lg space-y-4">
                        <div className="flex items-center justify-between text-[11px] text-indigo-100">
                          <span>Member Pass</span>
                          <span className="font-mono">KT-000185</span>
                        </div>
                        <div>
                          <div className="text-base font-bold">Naomi Addo</div>
                          <div className="text-xs text-indigo-100">Praise &amp; Worship · 2026</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentModule.id === 'celebrations' && (
                    <div className="space-y-3 text-xs">
                      <div className="p-4 rounded-xl bg-gradient-to-r from-[#fff1f2] via-white to-[#fffbeb] border border-rose-200/60 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-semibold text-[#c2556b]">Today’s Celebrant</div>
                          <div className="text-base font-bold text-slate-900 mt-0.5">Ruth Owusu · Birthday</div>
                        </div>
                        <span className="px-3 py-1.5 rounded-xl bg-[#c2556b] text-white font-semibold">
                          Send Wishes
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-white border border-slate-900/[0.05]">
                          <div className="font-semibold text-slate-900">Samuel Tetteh</div>
                          <div className="text-slate-500 mt-0.5">Birthday · In 3 days</div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-900/[0.05]">
                          <div className="font-semibold text-slate-900">Esi &amp; Kofi Darko</div>
                          <div className="text-slate-500 mt-0.5">5th Year Anniversary · In 6 days</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentModule.id === 'groups' && (
                    <div className="flex flex-wrap items-center justify-around gap-4 py-2">
                      {[
                        { label: 'Choir', pct: 88, color: 'text-[#4f5bd5]' },
                        { label: 'Ushers', pct: 92, color: 'text-[#2f8567]' },
                        { label: 'Media', pct: 76, color: 'text-[#b46d25]' },
                      ].map((g) => (
                        <div key={g.label} className="flex flex-col items-center gap-2">
                          <ProgressRing value={g.pct} size={74} strokeWidth={6} colorClass={g.color} label={`${g.pct}%`} />
                          <span className="text-xs font-semibold text-slate-700">{g.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {currentModule.id === 'reports' && (
                    <div className="space-y-4">
                      <div className="flex items-end justify-between gap-2.5 h-32 px-2">
                        {[58, 66, 72, 69, 80, 86, 91].map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <div
                              className="w-full rounded-lg bg-gradient-to-t from-[#4f5bd5] to-[#7c89f5]"
                              style={{ height: `${h}%` }}
                            />
                            <span className="text-[10px] font-mono text-slate-400">W{i + 1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* Sanctuary & Fellowship Media Section */}
      <section
        id="platform"
        ref={platformReveal.ref}
        className={`py-16 lg:py-24 bg-[#fbfbf9] border-y border-slate-900/[0.05] reveal-section ${
          platformReveal.isVisible ? 'is-visible' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-semibold text-[#2f8567]">Built for Ministry Rhythm</div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
                From foyer check-in to executive pastoral briefs, in one gentle workspace.
              </h2>
            </div>
            <p className="lg:col-span-5 text-base text-slate-600 leading-relaxed">
              Every church sets its own service timings and every group operates on its own call buffer before worship begins.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-slate-900/[0.06] bg-slate-900 min-h-[320px] shadow-[0_12px_36px_rgba(15,23,42,0.08)]">
              <img
                src="/src/assets/images/sanctuary_interior_1794321541807.jpg"
                alt="Sanctuary worship space prepared for Sunday morning service"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent p-7 sm:p-8 flex flex-col justify-end text-white">
                <div className="text-xs font-semibold text-indigo-200">
                  Real-Time Sanctuary Desk &amp; Kiosk
                </div>
                <h3 className="text-2xl font-bold mt-1">
                  One-tap attendance logging for ushers and self-service foyers
                </h3>
                <p className="text-sm text-slate-200 mt-2 max-w-xl">
                  Verify arrivals in seconds, adjust retroactive times when needed, and switch any tablet into Foyer Kiosk mode.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-slate-900/[0.06] bg-slate-900 min-h-[320px] shadow-[0_12px_36px_rgba(15,23,42,0.08)]">
              <img
                src="/src/assets/images/church_fellowship_1794321542554.jpg"
                alt="Church service ministry team greeting members"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent p-7 sm:p-8 flex flex-col justify-end text-white">
                <div className="text-xs font-semibold text-emerald-200">
                  People-First Community Care
                </div>
                <h3 className="text-2xl font-bold mt-1">
                  Celebrate birthdays, anniversaries, and faithful attendance
                </h3>
                <p className="text-sm text-slate-200 mt-2">
                  Never miss a milestone with monthly spotlights, warm wishes, and member photo profiles.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Roles & Multi-Church Architecture */}
      <section
        id="roles"
        ref={rolesReveal.ref}
        className={`py-16 lg:py-24 bg-[#f8fafc] reveal-section ${
          rolesReveal.isVisible ? 'is-visible' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-8">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-semibold text-[#4f5bd5]">Clear Governance</div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Purpose-built experiences for every ministry role.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  index: '01. Super Administrator',
                  desc: 'Oversees the overall platform, monitors registered churches, and manages workspace defaults and health.',
                },
                {
                  index: '02. Church Administrator',
                  desc: 'Manages their church workspace, registers members with photos, configures groups, celebrates milestones, and reviews full reports.',
                },
                {
                  index: '03. Attendance Officer',
                  desc: 'Records Sunday arrivals at doors, opens service sessions, and tracks authorized member attendance history smoothly.',
                },
              ].map((role) => (
                <SpotlightCard key={role.index} className="p-6 bg-white space-y-2.5">
                  <h3 className="text-base font-bold text-slate-900">{role.index}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{role.desc}</p>
                </SpotlightCard>
              ))}
            </div>
          </div>

          <div
            id="multi-church"
            className="rounded-3xl bg-gradient-to-br from-[#3741a8] via-[#4652c8] to-[#2e6b63] text-white p-8 sm:p-12 shadow-[0_20px_50px_-14px_rgba(55,65,168,0.28)]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-100">
                  <Building2 className="w-4 h-4" />
                  <span>Multi-Church Workspace Architecture</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Dedicated workspaces with unique church URLs and isolated data.
                </h2>
                <p className="text-sm sm:text-base text-indigo-100/90 leading-relaxed max-w-2xl">
                  Every congregation receives its own workspace URL—such as{' '}
                  <span className="font-mono bg-white/15 px-2 py-0.5 rounded-md text-white">
                    /app/koinonia-central
                  </span>
                  —with seamless switching across Overview, Directory, Add Member, Celebrations, Groups, and Reports.
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <button
                  onClick={() => navigate('/register')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#3741a8] bg-white hover:bg-indigo-50 rounded-2xl transition-colors shadow-sm"
                >
                  <span>Register Your Church</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/sign-in')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-2xl transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Sign In to Workspace</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="mt-auto border-t border-slate-900/[0.06] bg-[#fbfbf9] py-10 text-sm text-slate-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <span className="w-7 h-7 rounded-lg bg-[#4f5bd5] text-white flex items-center justify-center">
                <Clock className="w-3.5 h-3.5" />
              </span>
              <span>Koinonia Time</span>
            </div>
            <p className="text-xs text-slate-500">
              Church Attendance, Celebrations &amp; Multi-Campus Operations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <button onClick={() => navigate('/register')} className="hover:text-[#4f5bd5]">
              Register Church
            </button>
            <button onClick={() => navigate('/sign-in')} className="hover:text-[#4f5bd5]">
              Sign In
            </button>
            <button onClick={() => navigate('/forgot-password')} className="hover:text-[#4f5bd5]">
              Password Recovery
            </button>
            <span className="text-slate-400 inline-flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5" />
              <Sparkles className="w-3.5 h-3.5" />
              support@koinoniatime.org
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
