import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Cake,
  Search,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Phone,
  Copy,
  Check,
  CalendarDays,
  ArrowRight,
  Users,
} from 'lucide-react';
import { useChurch } from '../context/ChurchContext';
import { ChurchMember } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { APPLE_EASE, APPLE_SNAP_SPRING } from './MotionPrimitives';
import { buildWhatsAppWishHref, sanitizeExternalTelHref } from '../lib/imageUpload';

interface CelebrationsModuleProps {
  onOpenMemberProfile: (member: ChurchMember) => void;
  onNavigateToMembers?: () => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface ParsedDob {
  year: number | null;
  monthIndex: number; // 0-11
  day: number; // 1-31
}

function parseIsoDob(raw?: string | null): ParsedDob | null {
  if (!raw) return null;
  const match = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const currentYear = new Date().getFullYear();
  return {
    year: year >= 1900 && year <= currentYear ? year : null,
    monthIndex: month - 1,
    day,
  };
}

function getSafeDayForYear(year: number, monthIndex: number, day: number): Date {
  // Handle Feb 29 gracefully in non-leap years by displaying Feb 28
  const lastDayOfMonth = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, lastDayOfMonth));
}

function getOrdinalSuffix(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export const CelebrationsModule: React.FC<CelebrationsModuleProps> = ({
  onOpenMemberProfile,
  onNavigateToMembers,
}) => {
  const { members, serviceGroups, activeChurch } = useChurch();

  const today = useMemo(() => new Date(), []);
  const currentMonthIndex = today.getMonth();
  const currentDay = today.getDate();
  const currentYear = today.getFullYear();

  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonthIndex);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [activeOnly, setActiveOnly] = useState(true);
  const [copiedMemberId, setCopiedMemberId] = useState<string | null>(null);

  const groupMap = useMemo(() => {
    return new Map(serviceGroups.map((g) => [g.id, g.name]));
  }, [serviceGroups]);

  const scopedMembers = useMemo(() => {
    return members.filter((m) => {
      if (activeOnly && !m.isActive) return false;
      if (selectedGroup === 'unassigned' && m.groupId !== null) return false;
      if (selectedGroup !== 'all' && selectedGroup !== 'unassigned' && m.groupId !== selectedGroup) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const groupName = (m.groupId ? groupMap.get(m.groupId) : 'General Congregation') || '';
        const matches =
          m.fullName.toLowerCase().includes(q) ||
          (m.preferredName || '').toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          groupName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [members, activeOnly, selectedGroup, searchQuery, groupMap]);

  const monthCounts = useMemo(() => {
    const counts = new Array(12).fill(0) as number[];
    for (const m of scopedMembers) {
      const dob = parseIsoDob(m.dateOfBirth);
      if (dob) counts[dob.monthIndex] += 1;
    }
    return counts;
  }, [scopedMembers]);

  const monthCelebrants = useMemo(() => {
    const startOfToday = new Date(currentYear, currentMonthIndex, currentDay).getTime();

    return scopedMembers
      .map((member) => {
        const dob = parseIsoDob(member.dateOfBirth);
        if (!dob || dob.monthIndex !== selectedMonth) return null;

        const celebrationDate = getSafeDayForYear(currentYear, dob.monthIndex, dob.day);
        const diffDays = Math.round((celebrationDate.getTime() - startOfToday) / 86400000);
        const weekday = WEEKDAY_SHORT[celebrationDate.getDay()];
        const isToday = dob.monthIndex === currentMonthIndex && dob.day === currentDay;
        const turningAge = dob.year !== null ? currentYear - dob.year : null;

        let countdownLabel = '';
        if (isToday) {
          countdownLabel = 'Today';
        } else if (diffDays === 1) {
          countdownLabel = 'Tomorrow';
        } else if (diffDays > 1 && diffDays <= 60) {
          countdownLabel = `In ${diffDays} days`;
        } else if (diffDays < 0 && selectedMonth === currentMonthIndex) {
          countdownLabel = 'Celebrated';
        } else if (selectedMonth === currentMonthIndex && diffDays > 60) {
          countdownLabel = `In ${diffDays} days`;
        } else if (diffDays < 0) {
          countdownLabel = 'Earlier this year';
        } else {
          countdownLabel = `In ${diffDays} days`;
        }

        const firstName =
          (member.preferredName && member.preferredName.trim()) ||
          member.fullName.trim().split(/\s+/)[0] ||
          member.fullName;
        const churchName = activeChurch?.name || 'our church family';
        const wishMessage = `Happy Birthday, ${firstName}! Wishing you God's abundant blessings, joy, and grace in this new year. With love from ${churchName}.`;

        return {
          member,
          dob,
          weekday,
          isToday,
          diffDays,
          turningAge,
          countdownLabel,
          groupName: (member.groupId ? groupMap.get(member.groupId) : null) || 'General Congregation',
          wishMessage,
          whatsappHref: buildWhatsAppWishHref(
            member.whatsappNumber || member.phone,
            firstName,
            churchName
          ),
          telHref: sanitizeExternalTelHref(member.phone || member.whatsappNumber),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => {
        if (a.dob.day !== b.dob.day) return a.dob.day - b.dob.day;
        return a.member.fullName.localeCompare(b.member.fullName);
      });
  }, [scopedMembers, selectedMonth, currentYear, currentMonthIndex, currentDay, activeChurch?.name, groupMap]);

  const todaysCelebrants = useMemo(
    () => monthCelebrants.filter((item) => item.isToday),
    [monthCelebrants]
  );

  const upcomingCount = useMemo(
    () =>
      monthCelebrants.filter(
        (item) => item.diffDays > 0 && item.diffDays <= 14
      ).length,
    [monthCelebrants]
  );

  const nextMonthWithBirthdays = useMemo(() => {
    for (let offset = 1; offset <= 12; offset += 1) {
      const idx = (selectedMonth + offset) % 12;
      if (monthCounts[idx] > 0) return idx;
    }
    return null;
  }, [monthCounts, selectedMonth]);

  const missingDobCount = useMemo(
    () => members.filter((m) => m.isActive && !parseIsoDob(m.dateOfBirth)).length,
    [members]
  );

  const totalWithDob = useMemo(
    () => members.filter((m) => (activeOnly ? m.isActive : true) && Boolean(parseIsoDob(m.dateOfBirth))).length,
    [members, activeOnly]
  );

  const handleCopyWish = async (memberId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMemberId(memberId);
      window.setTimeout(() => {
        setCopiedMemberId((prev) => (prev === memberId ? null : prev));
      }, 2200);
    } catch {
      // Fallback: silent no-op if clipboard API unavailable
    }
  };

  const stepMonth = (delta: number) => {
    setSelectedMonth((prev) => (prev + delta + 12) % 12);
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="apple-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{activeChurch?.name || 'Church Workspace'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{currentYear} Calendar</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2.5">
              <Cake className="w-6 h-6 text-rose-500 shrink-0" />
              <span>Celebrations</span>
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Browse birthdays by month, send warm wishes, and honor your congregation year-round.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="p-2 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonth(currentMonthIndex)}
              disabled={selectedMonth === currentMonthIndex}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="p-2 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.07] grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {MONTH_NAMES[selectedMonth]}
            </div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {monthCelebrants.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Today
            </div>
            <div className={`text-2xl font-bold tracking-tight mt-0.5 ${
              todaysCelebrants.length > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}>
              {todaysCelebrants.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Next 14 Days
            </div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {upcomingCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Birthdays on File
            </div>
            <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {totalWithDob}
            </div>
          </div>
        </div>

        {/* 12-Month Segmented Selector */}
        <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/70">
            {MONTH_SHORT.map((label, idx) => {
              const isSelected = selectedMonth === idx;
              const isCurrent = idx === currentMonthIndex;
              const count = monthCounts[idx];

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSelectedMonth(idx)}
                  className={`relative flex-1 min-w-[58px] px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="celebrations-month-pill"
                      transition={APPLE_SNAP_SPRING}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-slate-900 shadow-xs border border-black/[0.05] dark:border-white/[0.08]"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-1.5 tabular-nums">
                    <span>{label}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                          isSelected
                            ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                            : isCurrent
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${MONTH_NAMES[selectedMonth]} birthdays...`}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-black/[0.06] dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-black/[0.06] dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <option value="all">All Service Groups</option>
              <option value="unassigned">General Congregation</option>
              {serviceGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center">
            <div className="inline-flex w-full p-0.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-black/[0.05] dark:border-white/[0.06] text-xs">
              <button
                type="button"
                onClick={() => setActiveOnly(true)}
                className={`flex-1 py-1.5 px-2.5 rounded-[10px] font-semibold transition-colors ${
                  activeOnly
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setActiveOnly(false)}
                className={`flex-1 py-1.5 px-2.5 rounded-[10px] font-semibold transition-colors ${
                  !activeOnly
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                All
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Month Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${selectedMonth}-${activeOnly ? 'active' : 'all'}-${selectedGroup}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: APPLE_EASE }}
          className="space-y-5"
        >
          {/* Today Spotlight */}
          {todaysCelebrants.length > 0 && (
            <section className="apple-card p-5 sm:p-6 bg-gradient-to-br from-rose-50/90 via-white to-amber-50/70 dark:from-rose-950/35 dark:via-slate-900 dark:to-amber-950/20 border-rose-200/70 dark:border-rose-900/40">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Cake className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Celebrating Today · {MONTH_NAMES[currentMonthIndex]} {currentDay}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                  {todaysCelebrants.length} {todaysCelebrants.length === 1 ? 'member' : 'members'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {todaysCelebrants.map((item) => {
                  const isCopied = copiedMemberId === item.member.id;
                  return (
                    <div
                      key={item.member.id}
                      className="flex flex-col justify-between gap-4 p-4 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-rose-200/60 dark:border-rose-800/30 shadow-xs"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenMemberProfile(item.member)}
                          className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-rose-400"
                        >
                          <MemberAvatar
                            fullName={item.member.fullName}
                            avatarSeed={item.member.avatarSeed}
                            churchId={item.member.churchId}
                            memberId={item.member.id}
                            isActive={item.member.isActive}
                            size="xl"
                            className="ring-2 ring-rose-200 dark:ring-rose-800/70"
                          />
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenMemberProfile(item.member)}
                            className="text-left text-base font-bold text-slate-900 dark:text-slate-100 hover:text-rose-600 dark:hover:text-rose-400 transition-colors truncate block max-w-full"
                          >
                            {item.member.fullName}
                          </button>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                            {item.turningAge !== null ? `Turning ${item.turningAge} today` : 'Birthday today'}
                            <span aria-hidden="true"> · </span>
                            {item.groupName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                            {item.member.memberCode} · {item.member.roleInGroup}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.06]">
                        {item.whatsappHref && (
                          <a
                            href={item.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Wish</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopyWish(item.member.id, item.wishMessage)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Wish</span>
                            </>
                          )}
                        </button>
                        {item.telHref && (
                          <a
                            href={item.telHref}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Monthly Birthday List */}
          {monthCelebrants.length === 0 ? (
            <div className="apple-card p-10 sm:p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
                <CalendarDays className="w-6 h-6 text-slate-400 dark:text-slate-500" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                No birthdays in {MONTH_NAMES[selectedMonth]}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {searchQuery.trim() || selectedGroup !== 'all'
                  ? 'No members match your current filters for this month. Try clearing search or group filters.'
                  : 'Once members have their date of birth saved on their profile, they will appear here chronologically.'}
              </p>
              {nextMonthWithBirthdays !== null && nextMonthWithBirthdays !== selectedMonth && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(nextMonthWithBirthdays)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  <span>Jump to {MONTH_NAMES[nextMonthWithBirthdays]}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="apple-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {MONTH_NAMES[selectedMonth]} Birthdays
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {monthCelebrants.length} {monthCelebrants.length === 1 ? 'celebrant' : 'celebrants'}
                </span>
              </div>

              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {monthCelebrants.map((item, idx) => {
                  const isCopied = copiedMemberId === item.member.id;
                  return (
                    <motion.div
                      key={item.member.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(idx * 0.025, 0.25),
                        ease: APPLE_EASE,
                      }}
                      className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        item.isToday
                          ? 'bg-rose-50/45 dark:bg-rose-950/15'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/35'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Date Block */}
                        <div
                          className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 tabular-nums border ${
                            item.isToday
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-slate-100/90 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-black/[0.05] dark:border-white/[0.06]'
                          }`}
                        >
                          <span
                            className={`text-[10px] font-semibold leading-none uppercase ${
                              item.isToday ? 'text-rose-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {item.weekday}
                          </span>
                          <span className="text-lg font-bold leading-tight mt-0.5">
                            {item.dob.day}
                          </span>
                        </div>

                        {/* Avatar */}
                        <button
                          type="button"
                          onClick={() => onOpenMemberProfile(item.member)}
                          className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        >
                          <MemberAvatar
                            fullName={item.member.fullName}
                            avatarSeed={item.member.avatarSeed}
                            churchId={item.member.churchId}
                            memberId={item.member.id}
                            isActive={item.member.isActive}
                            size="md"
                          />
                        </button>

                        {/* Member Info */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onOpenMemberProfile(item.member)}
                              className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate"
                            >
                              {item.member.fullName}
                            </button>
                            {item.isToday && (
                              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                Today
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>{item.groupName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.member.roleInGroup}</span>
                            {item.turningAge !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  Turning {getOrdinalSuffix(item.turningAge)}
                                </span>
                              </>
                            )}
                            {!item.isToday && item.countdownLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{item.countdownLabel}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 pl-16 sm:pl-0">
                        {item.whatsappHref && (
                          <a
                            href={item.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Send birthday wish on WhatsApp"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Wish</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopyWish(item.member.id, item.wishMessage)}
                          title="Copy birthday wish message"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {item.telHref && (
                          <a
                            href={item.telHref}
                            title="Call member"
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Missing DOB Helper */}
      {missingDobCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-black/[0.06] dark:border-white/[0.07] text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="tabular-nums">
              {missingDobCount} active {missingDobCount === 1 ? 'member has' : 'members have'} no date of birth recorded yet.
            </span>
          </div>
          {onNavigateToMembers && (
            <button
              type="button"
              onClick={onNavigateToMembers}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline self-start sm:self-auto whitespace-nowrap"
            >
              Update in Members →
            </button>
          )}
        </div>
      )}
    </div>
  );
};
