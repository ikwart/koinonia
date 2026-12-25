import React, { useEffect, useMemo, useState } from 'react';
import {
  Cake,
  Heart,
  Search,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Phone,
  Copy,
  Check,
  ArrowRight,
  Users,
  Sparkles,
  Award,
} from 'lucide-react';
import { useChurch } from '../context/ChurchContext';
import { ChurchMember } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { buildWhatsAppWishHref, sanitizeExternalTelHref } from '../lib/imageUpload';
import { SpotlightCard, EmptyStateIllustration, SoftToast } from './SoftMotion';

interface CelebrationsModuleProps {
  onOpenMemberProfile: (member: ChurchMember) => void;
  onNavigateToMembers?: () => void;
}

type CelebrationKind = 'all' | 'birthday' | 'anniversary';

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

interface ParsedDate {
  year: number | null;
  monthIndex: number; // 0-11
  day: number; // 1-31
}

function parseIsoDate(raw?: string | null): ParsedDate | null {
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

interface CelebrationItem {
  key: string;
  kind: 'birthday' | 'anniversary';
  member: ChurchMember;
  date: ParsedDate;
  weekday: string;
  isToday: boolean;
  diffDays: number;
  yearsCount: number | null;
  countdownLabel: string;
  groupName: string;
  wishMessage: string;
  whatsappHref: string | null;
  telHref: string | null;
}

const WISH_PARTICLES = [
  { x: '-26px', y: '-34px', delay: '0ms', color: '#c2556b', shape: 'heart' as const },
  { x: '0px', y: '-44px', delay: '40ms', color: '#4f5bd5', shape: 'star' as const },
  { x: '28px', y: '-32px', delay: '70ms', color: '#2f8567', shape: 'heart' as const },
  { x: '-38px', y: '-18px', delay: '90ms', color: '#b46d25', shape: 'star' as const },
  { x: '36px', y: '-16px', delay: '20ms', color: '#c2556b', shape: 'star' as const },
  { x: '-14px', y: '-46px', delay: '110ms', color: '#4f5bd5', shape: 'heart' as const },
];

export const CelebrationsModule: React.FC<CelebrationsModuleProps> = ({
  onOpenMemberProfile,
  onNavigateToMembers,
}) => {
  const { members, serviceGroups, activeChurch } = useChurch();

  const today = useMemo(() => new Date(), []);
  const currentMonthIndex = today.getMonth();
  const currentDay = today.getDate();
  const currentYear = today.getFullYear();
  const todayIso = useMemo(
    () =>
      `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}-${String(
        currentDay
      ).padStart(2, '0')}`,
    [currentYear, currentMonthIndex, currentDay]
  );

  const storageKey = `kt_wished_v1:${activeChurch?.id || 'default'}:${todayIso}`;

  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonthIndex);
  const [kindFilter, setKindFilter] = useState<CelebrationKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [activeOnly, setActiveOnly] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [burstingKey, setBurstingKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [wishedKeys, setWishedKeys] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        setWishedKeys(new Set());
        return;
      }
      const parsed = JSON.parse(raw);
      setWishedKeys(
        Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set()
      );
    } catch {
      setWishedKeys(new Set());
    }
  }, [storageKey]);

  const persistWished = (next: Set<string>) => {
    setWishedKeys(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
    } catch {
      // Ignore storage quota errors cleanly
    }
  };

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

  const allCelebrations = useMemo<CelebrationItem[]>(() => {
    const startOfToday = new Date(currentYear, currentMonthIndex, currentDay).getTime();
    const churchName = activeChurch?.name || 'our church family';
    const items: CelebrationItem[] = [];

    for (const member of scopedMembers) {
      const firstName =
        (member.preferredName && member.preferredName.trim()) ||
        member.fullName.trim().split(/\s+/)[0] ||
        member.fullName;
      const groupName = (member.groupId ? groupMap.get(member.groupId) : null) || 'General Congregation';

      const buildItem = (
        kind: 'birthday' | 'anniversary',
        date: ParsedDate
      ): CelebrationItem | null => {
        const yearsCount = date.year !== null ? currentYear - date.year : null;
        if (kind === 'anniversary' && (yearsCount === null || yearsCount < 1)) {
          return null;
        }

        const celebrationDate = getSafeDayForYear(currentYear, date.monthIndex, date.day);
        const diffDays = Math.round((celebrationDate.getTime() - startOfToday) / 86400000);
        const weekday = WEEKDAY_SHORT[celebrationDate.getDay()];
        const isToday = date.monthIndex === currentMonthIndex && date.day === currentDay;

        let countdownLabel = '';
        if (isToday) {
          countdownLabel = 'Today!';
        } else if (diffDays === 1) {
          countdownLabel = 'Tomorrow';
        } else if (diffDays > 1) {
          countdownLabel = `In ${diffDays} days`;
        } else {
          countdownLabel = 'Celebrated';
        }

        const wishMessage =
          kind === 'birthday'
            ? `Happy Birthday, ${firstName}! Wishing you God's abundant blessings, joy, and grace in this new year. With love from ${churchName}.`
            : `Happy ${getOrdinalSuffix(yearsCount || 1)} Membership Anniversary, ${firstName}! Thank you for your faithful fellowship with ${churchName}.`;

        const baseWa = buildWhatsAppWishHref(
          member.whatsappNumber || member.phone,
          firstName,
          churchName
        );
        const phoneDigits = (member.whatsappNumber || member.phone || '').replace(/[^\d+]/g, '');
        const whatsappHref =
          kind === 'birthday'
            ? baseWa
            : phoneDigits.length >= 7
            ? `https://wa.me/${phoneDigits.replace(/^\+/, '')}?text=${encodeURIComponent(wishMessage)}`
            : null;

        return {
          key: `${kind}:${member.id}`,
          kind,
          member,
          date,
          weekday,
          isToday,
          diffDays,
          yearsCount,
          countdownLabel,
          groupName,
          wishMessage,
          whatsappHref,
          telHref: sanitizeExternalTelHref(member.phone || member.whatsappNumber),
        };
      };

      const dob = parseIsoDate(member.dateOfBirth);
      if (dob) {
        const b = buildItem('birthday', dob);
        if (b) items.push(b);
      }

      const joined = parseIsoDate(member.joinedDate);
      if (joined) {
        const a = buildItem('anniversary', joined);
        if (a) items.push(a);
      }
    }

    return items;
  }, [scopedMembers, currentYear, currentMonthIndex, currentDay, activeChurch?.name, groupMap]);

  const monthCounts = useMemo(() => {
    const counts = new Array(12).fill(0) as number[];
    for (const item of allCelebrations) {
      if (kindFilter !== 'all' && item.kind !== kindFilter) continue;
      counts[item.date.monthIndex] += 1;
    }
    return counts;
  }, [allCelebrations, kindFilter]);

  const monthCelebrants = useMemo(() => {
    return allCelebrations
      .filter((item) => {
        if (item.date.monthIndex !== selectedMonth) return false;
        if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.date.day !== b.date.day) return a.date.day - b.date.day;
        if (a.kind !== b.kind) return a.kind === 'birthday' ? -1 : 1;
        return a.member.fullName.localeCompare(b.member.fullName);
      });
  }, [allCelebrations, selectedMonth, kindFilter]);

  const monthBirthdaysCount = useMemo(
    () =>
      allCelebrations.filter(
        (i) => i.date.monthIndex === selectedMonth && i.kind === 'birthday'
      ).length,
    [allCelebrations, selectedMonth]
  );

  const monthAnniversariesCount = useMemo(
    () =>
      allCelebrations.filter(
        (i) => i.date.monthIndex === selectedMonth && i.kind === 'anniversary'
      ).length,
    [allCelebrations, selectedMonth]
  );

  const todaysCelebrants = useMemo(
    () => monthCelebrants.filter((item) => item.isToday),
    [monthCelebrants]
  );

  const upcomingCount = useMemo(
    () => monthCelebrants.filter((item) => item.diffDays > 0 && item.diffDays <= 14).length,
    [monthCelebrants]
  );

  const nextMonthWithCelebrations = useMemo(() => {
    for (let offset = 1; offset <= 12; offset += 1) {
      const idx = (selectedMonth + offset) % 12;
      if (monthCounts[idx] > 0) return idx;
    }
    return null;
  }, [monthCounts, selectedMonth]);

  const missingDobCount = useMemo(
    () => members.filter((m) => m.isActive && !parseIsoDate(m.dateOfBirth)).length,
    [members]
  );

  const handleCopyWish = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSendWish = (item: CelebrationItem) => {
    const next = new Set(wishedKeys);
    const alreadyWished = next.has(item.key);
    next.add(item.key);
    persistWished(next);

    setBurstingKey(item.key);
    window.setTimeout(() => {
      setBurstingKey((prev) => (prev === item.key ? null : prev));
    }, 900);

    const firstName =
      (item.member.preferredName && item.member.preferredName.trim()) ||
      item.member.fullName.trim().split(/\s+/)[0] ||
      item.member.fullName;

    setToastMessage(
      alreadyWished
        ? `Sent another warm wish to ${firstName}`
        : `Warm wish recorded for ${firstName}`
    );
    window.setTimeout(() => setToastMessage(null), 2600);
  };

  const stepMonth = (delta: number) => {
    setSelectedMonth((prev) => (prev + delta + 12) % 12);
  };

  const kindIndex = kindFilter === 'all' ? 0 : kindFilter === 'birthday' ? 1 : 2;

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="soft-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{activeChurch?.name || 'Church Workspace'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{currentYear} Fellowship Calendar</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2.5">
              <Cake className="w-6 h-6 text-[#c2556b] dark:text-rose-400 shrink-0" />
              <span>Celebrations</span>
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Honor birthdays and membership anniversaries month by month with warm, effortless wishes.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="p-2 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonth(currentMonthIndex)}
              disabled={selectedMonth === currentMonthIndex}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="p-2 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/[0.07] grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {MONTH_NAMES[selectedMonth]} Birthdays
            </div>
            <div className="text-2xl font-bold tracking-tight text-[#c2556b] dark:text-rose-400 mt-0.5">
              {monthBirthdaysCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {MONTH_NAMES[selectedMonth]} Anniversaries
            </div>
            <div className="text-2xl font-bold tracking-tight text-[#4f5bd5] dark:text-indigo-400 mt-0.5">
              {monthAnniversariesCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Today
            </div>
            <div
              className={`text-2xl font-bold tracking-tight mt-0.5 ${
                todaysCelebrants.length > 0
                  ? 'text-[#2f8567] dark:text-emerald-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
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
        </div>

        {/* 12-Month Segmented Selector with gliding pill */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/[0.07]">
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
                  className={`relative flex-1 min-w-[60px] px-2.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/70 dark:border-white/[0.08]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                  }`}
                >
                  <span className="flex items-center justify-center gap-1.5 tabular-nums">
                    <span>{label}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                          isSelected
                            ? 'bg-rose-100 dark:bg-rose-950/70 text-[#c2556b] dark:text-rose-300'
                            : isCurrent
                            ? 'bg-indigo-100 dark:bg-indigo-950/60 text-[#4f5bd5] dark:text-indigo-300'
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

        {/* Search, Kind Gliding Pill & Filters */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Kind Gliding Segmented Pill */}
          <div className="lg:col-span-4">
            <div
              role="group"
              aria-label="Filter celebration type"
              className="relative grid grid-cols-3 p-0.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/[0.06] text-xs"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-[10px] bg-white dark:bg-slate-900 shadow-xs"
                style={{
                  transform: `translateX(${kindIndex * 100}%)`,
                  transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'birthday', label: 'Birthdays' },
                  { id: 'anniversary', label: 'Anniversaries' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKindFilter(opt.id)}
                  className={`relative z-10 py-1.5 px-2 rounded-[10px] font-semibold transition-colors whitespace-nowrap ${
                    kindFilter === opt.id
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${MONTH_NAMES[selectedMonth]}...`}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/35"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/35"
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

          <div className="lg:col-span-2 flex items-center">
            <div className="relative grid grid-cols-2 w-full p-0.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/[0.06] text-xs">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/2)] rounded-[10px] bg-white dark:bg-slate-900 shadow-xs"
                style={{
                  transform: `translateX(${activeOnly ? 0 : 100}%)`,
                  transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              <button
                type="button"
                onClick={() => setActiveOnly(true)}
                className={`relative z-10 py-1.5 px-2 rounded-[10px] font-semibold transition-colors ${
                  activeOnly ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setActiveOnly(false)}
                className={`relative z-10 py-1.5 px-2 rounded-[10px] font-semibold transition-colors ${
                  !activeOnly ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                All
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Month Content */}
      <div
        key={`${selectedMonth}-${kindFilter}-${activeOnly ? 'active' : 'all'}-${selectedGroup}`}
        className="space-y-5 animate-soft-enter"
      >
        {/* Today's Celebrants Featured Banner with floating ambient SVG sparkles */}
        {todaysCelebrants.length > 0 && (
          <section className="relative overflow-hidden soft-card p-5 sm:p-6 bg-gradient-to-br from-rose-50/85 via-[#fbfbf9] to-indigo-50/75 dark:from-rose-950/35 dark:via-[#161c28] dark:to-indigo-950/25 border-rose-200/70 dark:border-rose-900/40">
            {/* Ambient inline SVG sparkles */}
            <svg
              className="pointer-events-none absolute inset-0 w-full h-full opacity-70"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <g className="animate-sparkle" style={{ animationDelay: '0s' }}>
                <path
                  d="M28 24l2.2 5.8L36 32l-5.8 2.2L28 40l-2.2-5.8L20 32l5.8-2.2L28 24z"
                  fill="#c2556b"
                  fillOpacity="0.28"
                />
              </g>
              <g className="animate-sparkle" style={{ animationDelay: '1.1s' }}>
                <circle cx="88%" cy="22%" r="4" fill="#4f5bd5" fillOpacity="0.25" />
              </g>
              <g className="animate-sparkle" style={{ animationDelay: '0.6s' }}>
                <circle cx="76%" cy="78%" r="3" fill="#2f8567" fillOpacity="0.3" />
              </g>
              <g className="animate-sparkle" style={{ animationDelay: '1.8s' }}>
                <circle cx="52%" cy="16%" r="3.5" fill="#b46d25" fillOpacity="0.28" />
              </g>
            </svg>

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#c2556b] dark:text-rose-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Today&apos;s Celebrants · {MONTH_NAMES[currentMonthIndex]} {currentDay}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#c2556b] dark:text-rose-300 tabular-nums">
                  {todaysCelebrants.length} {todaysCelebrants.length === 1 ? 'celebration' : 'celebrations'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {todaysCelebrants.map((item) => {
                  const isCopied = copiedKey === item.key;
                  const isWished = wishedKeys.has(item.key);
                  const isBursting = burstingKey === item.key;

                  return (
                    <div
                      key={item.key}
                      className="flex flex-col justify-between gap-4 p-4 rounded-2xl bg-white/92 dark:bg-slate-900/80 border border-rose-200/60 dark:border-rose-800/30 shadow-xs"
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
                            className={
                              item.kind === 'birthday'
                                ? 'ring-2 ring-rose-200 dark:ring-rose-800/70'
                                : 'ring-2 ring-indigo-200 dark:ring-indigo-800/70'
                            }
                          />
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onOpenMemberProfile(item.member)}
                              className="text-left text-base font-bold text-slate-900 dark:text-slate-100 hover:text-[#4f5bd5] dark:hover:text-indigo-400 transition-colors truncate"
                            >
                              {item.member.fullName}
                            </button>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                item.kind === 'birthday'
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-[#c2556b] dark:text-rose-300'
                                  : 'bg-indigo-50 dark:bg-indigo-950/60 text-[#4f5bd5] dark:text-indigo-300'
                              }`}
                            >
                              {item.kind === 'birthday' ? 'Birthday' : 'Anniversary'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                            {item.kind === 'birthday'
                              ? item.yearsCount !== null
                                ? `Turning ${item.yearsCount} today`
                                : 'Birthday today'
                              : `${getOrdinalSuffix(item.yearsCount || 1)} fellowship year today`}
                            <span aria-hidden="true"> · </span>
                            {item.groupName}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                        {/* One-Click Send Wishes with floating SVG burst */}
                        <div className="relative inline-flex">
                          <button
                            type="button"
                            onClick={() => handleSendWish(item)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
                              isWished
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#2f8567] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60'
                                : 'bg-[#c2556b] hover:bg-[#b0475c] text-white shadow-xs'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-current' : ''}`} />
                            <span>{isWished ? 'Wished ✨' : 'Send Wishes'}</span>
                          </button>

                          {isBursting && (
                            <span
                              className="pointer-events-none absolute left-1/2 top-0"
                              aria-hidden="true"
                            >
                              {WISH_PARTICLES.map((p, idx) => (
                                <svg
                                  key={idx}
                                  viewBox="0 0 16 16"
                                  className="w-3.5 h-3.5 absolute -left-1.5 animate-wish-burst"
                                  style={
                                    {
                                      '--bx': p.x,
                                      '--by': p.y,
                                      animationDelay: p.delay,
                                      color: p.color,
                                    } as React.CSSProperties
                                  }
                                >
                                  {p.shape === 'heart' ? (
                                    <path
                                      fill="currentColor"
                                      d="M8 14s-5.5-3.4-5.5-7.4A3.2 3.2 0 0 1 8 4.4a3.2 3.2 0 0 1 5.5 2.2C13.5 10.6 8 14 8 14z"
                                    />
                                  ) : (
                                    <path
                                      fill="currentColor"
                                      d="M8 1l2.1 4.4 4.9.6-3.6 3.4.9 4.8L8 11.9 3.7 14.2l.9-4.8L1 6l4.9-.6L8 1z"
                                    />
                                  )}
                                </svg>
                              ))}
                            </span>
                          )}
                        </div>

                        {item.whatsappHref && (
                          <a
                            href={item.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2f8567] hover:bg-[#266f55] text-white transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleCopyWish(item.key, item.wishMessage)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#2f8567] dark:text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Monthly Celebration Cards Grid */}
        {monthCelebrants.length === 0 ? (
          <div className="soft-card p-10 sm:p-12 text-center space-y-3">
            <EmptyStateIllustration variant="calendar" className="w-28 h-24" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              No {kindFilter === 'birthday' ? 'birthdays' : kindFilter === 'anniversary' ? 'anniversaries' : 'celebrations'} in {MONTH_NAMES[selectedMonth]}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {searchQuery.trim() || selectedGroup !== 'all'
                ? 'No members match your current filters for this month. Try clearing search or group filters.'
                : 'Once members have their date of birth or join date recorded, they will appear here chronologically.'}
            </p>
            {nextMonthWithCelebrations !== null && nextMonthWithCelebrations !== selectedMonth && (
              <button
                type="button"
                onClick={() => setSelectedMonth(nextMonthWithCelebrations)}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#4f5bd5] hover:bg-[#424dc2] text-white transition-colors"
              >
                <span>Jump to {MONTH_NAMES[nextMonthWithCelebrations]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {monthCelebrants.map((item, idx) => {
              const isCopied = copiedKey === item.key;
              const isWished = wishedKeys.has(item.key);
              const isBursting = burstingKey === item.key;

              return (
                <SpotlightCard
                  key={item.key}
                  style={{ '--stagger-idx': Math.min(idx, 12) } as React.CSSProperties}
                  className={`stagger-item p-4 flex flex-col justify-between gap-3.5 ${
                    item.isToday
                      ? '!bg-rose-50/45 dark:!bg-rose-950/20 !border-rose-200/75 dark:!border-rose-900/50'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Date Badge */}
                    <div
                      className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 tabular-nums border ${
                        item.isToday
                          ? 'bg-[#c2556b] text-white border-[#c2556b]'
                          : item.kind === 'anniversary'
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-[#4f5bd5] dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60'
                          : 'bg-slate-100/90 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-200/70 dark:border-white/[0.06]'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-semibold leading-none uppercase ${
                          item.isToday
                            ? 'text-rose-100'
                            : item.kind === 'anniversary'
                            ? 'text-[#4f5bd5]/80 dark:text-indigo-300/80'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.weekday}
                      </span>
                      <span className="text-lg font-bold leading-tight mt-0.5">{item.date.day}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenMemberProfile(item.member)}
                      className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-[#4f5bd5]/40"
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

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenMemberProfile(item.member)}
                          className="text-left text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-[#4f5bd5] dark:hover:text-indigo-400 transition-colors truncate"
                        >
                          {item.member.fullName}
                        </button>
                        <span
                          className={`text-[11px] font-semibold shrink-0 tabular-nums ${
                            item.isToday
                              ? 'text-[#c2556b] dark:text-rose-400'
                              : item.diffDays > 0 && item.diffDays <= 14
                              ? 'text-[#2f8567] dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {item.countdownLabel}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                          {item.kind === 'birthday' ? (
                            <Cake className="w-3.5 h-3.5 text-[#c2556b] dark:text-rose-400" />
                          ) : (
                            <Award className="w-3.5 h-3.5 text-[#4f5bd5] dark:text-indigo-400" />
                          )}
                          <span>
                            {item.kind === 'birthday'
                              ? item.yearsCount !== null
                                ? `Turning ${getOrdinalSuffix(item.yearsCount)}`
                                : 'Birthday'
                              : `${getOrdinalSuffix(item.yearsCount || 1)} Anniversary`}
                          </span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.groupName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                    <div className="relative inline-flex">
                      <button
                        type="button"
                        onClick={() => handleSendWish(item)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all active:scale-95 ${
                          isWished
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#2f8567] dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60'
                            : 'bg-rose-50 dark:bg-rose-950/45 text-[#c2556b] dark:text-rose-300 hover:bg-rose-100/80 dark:hover:bg-rose-950/70 border border-rose-200/60 dark:border-rose-800/40'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-current' : ''}`} />
                        <span>{isWished ? 'Wished ✨' : 'Send Wishes'}</span>
                      </button>

                      {isBursting && (
                        <span
                          className="pointer-events-none absolute left-1/2 top-0"
                          aria-hidden="true"
                        >
                          {WISH_PARTICLES.map((p, pIdx) => (
                            <svg
                              key={pIdx}
                              viewBox="0 0 16 16"
                              className="w-3.5 h-3.5 absolute -left-1.5 animate-wish-burst"
                              style={
                                {
                                  '--bx': p.x,
                                  '--by': p.y,
                                  animationDelay: p.delay,
                                  color: p.color,
                                } as React.CSSProperties
                              }
                            >
                              {p.shape === 'heart' ? (
                                <path
                                  fill="currentColor"
                                  d="M8 14s-5.5-3.4-5.5-7.4A3.2 3.2 0 0 1 8 4.4a3.2 3.2 0 0 1 5.5 2.2C13.5 10.6 8 14 8 14z"
                                />
                              ) : (
                                <path
                                  fill="currentColor"
                                  d="M8 1l2.1 4.4 4.9.6-3.6 3.4.9 4.8L8 11.9 3.7 14.2l.9-4.8L1 6l4.9-.6L8 1z"
                                />
                              )}
                            </svg>
                          ))}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.whatsappHref && (
                        <a
                          href={item.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Send wish on WhatsApp"
                          className="p-1.5 rounded-lg text-[#2f8567] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopyWish(item.key, item.wishMessage)}
                        title="Copy wish message"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#2f8567] dark:text-emerald-400" />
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
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Missing DOB Helper */}
      {missingDobCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/[0.07] text-xs text-slate-600 dark:text-slate-400">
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
              className="font-semibold text-[#4f5bd5] dark:text-indigo-400 hover:underline self-start sm:self-auto whitespace-nowrap"
            >
              Update in Directory →
            </button>
          )}
        </div>
      )}

      <SoftToast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
};
