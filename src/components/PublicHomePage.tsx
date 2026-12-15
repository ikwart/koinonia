import React, { useState } from 'react';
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
} from 'lucide-react';

export const PublicHomePage: React.FC = () => {
  const { navigate, isAuthenticated, authUser, isSuperAdmin } = useChurch();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 shrink-0 text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-sm">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Koinonia Time
            </span>
          </button>

          {/* Zone 2: Concise Single-Line Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#platform" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#features" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#roles" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
              Roles &amp; Access
            </a>
            <a href="#multi-church" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
              Multi-Church
            </a>
          </nav>

          {/* Zone 3: Primary Actions */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                onClick={handleOpenWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/sign-in')}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-blue-600 transition-colors whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                >
                  <span>Register Your Church</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 text-sm">
            <div className="flex flex-col gap-2 font-medium text-slate-700">
              <a href="#platform" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-blue-600">
                Platform
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-blue-600">
                Capabilities
              </a>
              <a href="#roles" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-blue-600">
                Roles &amp; Access
              </a>
              <a href="#multi-church" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-blue-600">
                Multi-Church
              </a>
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/sign-in');
                }}
                className="w-full py-2.5 text-center font-semibold text-slate-700 border border-slate-200 rounded-lg"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/register');
                }}
                className="w-full py-2.5 text-center font-semibold text-white bg-blue-600 rounded-lg"
              >
                Register Your Church
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white border-b border-slate-100">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-40 h-96 bg-gradient-to-tr from-blue-100/60 via-sky-50/40 to-indigo-100/50 blur-3xl pointer-events-none"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Church Attendance &amp; Punctuality Platform · Custom Church Schedules
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Precision arrival tracking for thriving Sunday ministries.
              </h1>

              <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
                Koinonia Time records exact member arrival timestamps, organizes turnout by Sunday service groups, and equips pastoral leadership with clear attendance trends across every campus.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-md shadow-blue-600/20"
                >
                  <span>Register Your Church</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/sign-in')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-colors"
                >
                  <span>Sign In</span>
                </button>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Dedicated Church Workspace URL
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Group Call-Time Benchmarks
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Foyer Self Check-In Kiosk
                </span>
              </div>
            </div>

            {/* Hero Visual Workspace Preview Card (5 cols) */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-blue-950/5 overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    <span>/app/koinonia-central</span>
                  </div>
                  <span className="font-mono text-slate-500 tabular-nums">Service 08:00 AM</span>
                </div>

                <div className="p-5 space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100">
                      <div className="text-[11px] font-medium text-blue-700">Present</div>
                      <div className="text-2xl font-bold font-mono text-slate-900 mt-0.5 tabular-nums">
                        30/38
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] font-medium text-slate-500">Punctuality</div>
                      <div className="text-2xl font-bold font-mono text-blue-700 mt-0.5 tabular-nums">
                        89%
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] font-medium text-slate-500">Groups</div>
                      <div className="text-2xl font-bold font-mono text-slate-900 mt-0.5 tabular-nums">
                        8
                      </div>
                    </div>
                  </div>

                  {/* Group Turnout Preview Rows */}
                  <div className="space-y-2.5 text-xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Sunday Service Group Readiness
                    </div>
                    {[
                      { name: 'Ushering & Sanctuary Protocol', call: '07:15 AM', pct: 80 },
                      { name: 'Praise & Worship Choir', call: '07:20 AM', pct: 83 },
                      { name: 'Media, Sound & Broadcast', call: '07:15 AM', pct: 75 },
                      { name: 'Pastoral Care & Elders', call: '07:30 AM', pct: 75 },
                    ].map((row) => (
                      <div key={row.name} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/60">
                        <div className="flex items-center justify-between font-medium text-slate-800">
                          <span>{row.name}</span>
                          <span className="font-mono text-blue-700 tabular-nums">{row.pct}%</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-3">
                          <div className="h-1.5 flex-1 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                            Call {row.call}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What Koinonia Time Does */}
      <section id="platform" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Built for Ministry Rhythm
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                From door check-in to executive pastoral insight, in one unified workspace.
              </h2>
            </div>
            <p className="lg:col-span-5 text-base text-slate-600 leading-relaxed">
              Every church sets its own service timings and every group operates on its own call buffer before worship begins. Koinonia Time measures true readiness, flags attendance drop-offs early, and keeps every campus organized.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[320px]">
              <img
                src="/src/assets/images/sanctuary_interior_1794321541807.jpg"
                alt="Sanctuary worship space prepared for Sunday morning service"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent p-6 sm:p-8 flex flex-col justify-end text-white">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                  Real-Time Sanctuary Desk &amp; Kiosk
                </div>
                <h3 className="text-2xl font-bold mt-1">
                  One-tap attendance logging for ushers and self-service foyers
                </h3>
                <p className="text-sm text-slate-200 mt-2 max-w-xl">
                  Attendance officers verify arrivals in seconds, adjust retroactive arrival times when needed, and switch any tablet into Foyer Kiosk mode.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[320px]">
              <img
                src="/src/assets/images/church_fellowship_1794321542554.jpg"
                alt="Church service ministry team greeting members"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent p-6 sm:p-8 flex flex-col justify-end text-white">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                  Departmental Categorization
                </div>
                <h3 className="text-2xl font-bold mt-1">
                  Choir, Ushers, Media, Youth &amp; Elders tracked distinctly
                </h3>
                <p className="text-sm text-slate-200 mt-2">
                  Custom call-time buffers ensure pre-service readiness is evaluated fairly against each ministry's schedule.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Grid */}
      <section id="features" className="py-16 lg:py-24 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Platform Capabilities
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Everything leadership and door teams need on Sunday morning.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Clock,
                title: 'Exact Timestamp & Punctuality Engine',
                desc: 'Captures exact arrival times and scores Early, On Time, or Late against each group’s call buffer before your church’s chosen service start time.',
              },
              {
                icon: Users,
                title: 'Service Group Management',
                desc: 'Create ministry teams, configure call-time buffers, assign department leads, and bulk transfer members cleanly.',
              },
              {
                icon: BarChart3,
                title: 'Multi-Period Analytics & Reports',
                desc: 'Inspect 4-week, 8-week, quarterly, or custom-range attendance curves, group consistency scores, and individual streaks.',
              },
              {
                icon: Sparkles,
                title: 'Pastoral Leadership Briefs',
                desc: 'Generate executive attendance summaries, highlight arrival bottlenecks, and export CSV or print-ready board briefs.',
              },
              {
                icon: Tv,
                title: 'Foyer Self Check-In Kiosk',
                desc: 'Launch a full-screen foyer terminal where members search by name or code and confirm arrival in two taps.',
              },
              {
                icon: Calendar,
                title: 'Flexible Service Sessions',
                desc: 'Manage Sunday first service, second celebration service, or midweek gatherings from one unified session selector.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:border-blue-200 hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Roles & Multi-Church Architecture */}
      <section id="roles" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="space-y-8">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Clear Governance
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Purpose-built experiences for all three platform roles.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50/50 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Role 01
                </div>
                <h3 className="text-lg font-bold text-slate-900">Platform Super Administrator</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Oversees the overall Koinonia Time platform, monitors registered churches and platform-level totals, and manages church statuses and global defaults.
                </p>
              </div>

              <div className="rounded-2xl border border-blue-200 p-6 bg-gradient-to-b from-blue-50/60 to-white space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Role 02
                </div>
                <h3 className="text-lg font-bold text-slate-900">Church Administrator</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Manages their church workspace, registers members, configures service groups, invites attendance officers, reviews full analytics, and updates church settings.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50/50 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Role 03
                </div>
                <h3 className="text-lg font-bold text-slate-900">Attendance Officer</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Records Sunday arrivals at doors, opens and manages service sessions, views authorized member details, and tracks relevant attendance history.
                </p>
              </div>
            </div>
          </div>

          {/* Multi-Church Highlight */}
          <div
            id="multi-church"
            className="rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white p-8 sm:p-12 shadow-xl shadow-blue-900/10"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100">
                  <Building2 className="w-4 h-4" />
                  <span>Multi-Church Workspace Architecture</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Dedicated workspaces with unique church URLs and multi-campus switching.
                </h2>
                <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                  Every registered congregation receives its own workspace slug—such as{' '}
                  <span className="font-mono bg-white/15 px-2 py-0.5 rounded text-white">
                    /app/koinonia-central
                  </span>
                  —with isolated navigation for Attendance, Members, Groups, Reports, and Settings. Leaders serving multiple churches select their active workspace immediately after sign-in.
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <button
                  onClick={() => navigate('/register')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-blue-700 bg-white hover:bg-blue-50 rounded-xl transition-colors shadow-sm"
                >
                  <span>Register Your Church</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/sign-in')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Sign In to Existing Church</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-slate-50 py-10 text-sm text-slate-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <div className="w-7 h-7 rounded-md bg-blue-600 text-white flex items-center justify-center">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <span>Koinonia Time</span>
            </div>
            <p className="text-xs text-slate-500">
              Church Attendance, Service Group Readiness &amp; Multi-Campus Operations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <button onClick={() => navigate('/register')} className="hover:text-blue-600">
              Register Your Church
            </button>
            <button onClick={() => navigate('/sign-in')} className="hover:text-blue-600">
              Sign In
            </button>
            <button onClick={() => navigate('/forgot-password')} className="hover:text-blue-600">
              Password Recovery
            </button>
            <span className="text-slate-400">support@koinoniatime.org</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
