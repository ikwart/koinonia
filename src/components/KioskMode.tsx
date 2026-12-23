import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useChurch } from '../context/ChurchContext';
import { formatTime12h } from '../data/seedData';
import {
  Search,
  CheckCircle2,
  ArrowLeft,
  Heart,
  UserCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { ChurchMember } from '../types/church';
import { MemberAvatar } from './MemberAvatar';
import { APPLE_EASE } from './MotionPrimitives';

interface KioskModeProps {
  onExitKiosk: () => void;
}

export const KioskMode: React.FC<KioskModeProps> = ({ onExitKiosk }) => {
  const {
    activeChurch,
    members,
    serviceGroups,
    todayRecords,
    currentSession,
    checkInMember,
  } = useChurch();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [kioskError, setKioskError] = useState<string | null>(null);
  const [successWelcome, setSuccessWelcome] = useState<{
    member: ChurchMember;
    groupName: string;
    arrivalTime: string;
    statusText: string;
  } | null>(null);

  const [countdown, setCountdown] = useState<number>(5);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!successWelcome) return;

    setCountdown(5);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setSuccessWelcome(null);
          setSearchQuery('');
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [successWelcome]);

  const timeFormatted = useMemo(() => {
    return currentTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [currentTime]);

  const checkedInIds = useMemo(() => {
    return new Set(todayRecords.map(r => r.memberId));
  }, [todayRecords]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return members
      .filter(m => m.isActive)
      .filter(
        m =>
          m.fullName.toLowerCase().includes(q) ||
          (m.preferredName || '').toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          (m.whatsappNumber || '').toLowerCase().includes(q) ||
          (m.phone || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [members, searchQuery]);

  const handleKioskCheckIn = async (member: ChurchMember) => {
    if (isCheckingIn) return;
    setIsCheckingIn(true);
    setKioskError(null);

    try {
      const group = serviceGroups.find(g => g.id === member.groupId);
      const res = await checkInMember(member.id, {
        method: 'Self Kiosk',
      });

      if (res.success && res.record) {
        setSuccessWelcome({
          member,
          groupName: group?.name || 'General Congregation',
          arrivalTime: res.record.checkInTimeFormatted,
          statusText:
            res.record.punctualityStatus === 'early'
              ? 'Early Arrival · Bless you!'
              : res.record.punctualityStatus === 'on-time'
              ? 'On Time · Welcome!'
              : 'Welcome to Sanctuary',
        });
      } else if (res.record) {
        setSuccessWelcome({
          member,
          groupName: group?.name || 'General Congregation',
          arrivalTime: res.record.checkInTimeFormatted || timeFormatted,
          statusText: 'Already checked in today',
        });
      } else {
        setKioskError(res.message || 'Unable to complete check-in. Please ask an usher for help.');
      }
    } finally {
      setIsCheckingIn(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] rounded-2xl overflow-hidden flex flex-col justify-between bg-slate-950 text-white shadow-2xl border border-slate-800">
      <div className="absolute inset-0 z-0">
        <img
          src="/src/assets/images/sanctuary_interior_1794321541807.jpg"
          alt="Sanctuary Interior"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-25 filter blur-[1px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-blue-950/60" />
      </div>

      {/* Top Header */}
      <div className="relative z-10 p-6 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onExitKiosk}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Staff Exit</span>
          </button>
          <div className="h-4 w-px bg-white/20" />
          <span className="text-xs font-medium text-blue-300">
            {activeChurch?.name || 'Sanctuary'} · Foyer Self Check-In Kiosk
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs text-white/70">{currentSession.name}</div>
            <div className="text-xs font-semibold text-blue-300">
              Starts {formatTime12h(currentSession.startTime)}
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded-lg bg-white/10 border border-white/10 text-xl font-bold font-mono tabular-nums">
            {timeFormatted}
          </div>
        </div>
      </div>

      {/* Center */}
      <div className="relative z-10 max-w-2xl mx-auto w-full px-6 py-8 flex-1 flex flex-col justify-center">
        <AnimatePresence mode="wait">
        {successWelcome ? (
          <motion.div
            key="kiosk-welcome"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            className="bg-slate-900/95 border border-blue-500/40 rounded-3xl p-8 text-center shadow-2xl backdrop-blur-xl"
          >
            <div className="flex justify-center mb-4 relative">
              <MemberAvatar
                fullName={successWelcome.member.fullName}
                avatarSeed={successWelcome.member.avatarSeed}
                churchId={successWelcome.member.churchId}
                memberId={successWelcome.member.id}
                size="2xl"
                className="ring-2 ring-emerald-400/70"
              />
              <span className="absolute -bottom-1 right-[calc(50%-2.75rem)] w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md ring-2 ring-slate-900">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>

            <div className="text-xs uppercase tracking-widest text-blue-400 font-bold">
              Check-In Confirmed
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Welcome, {successWelcome.member.fullName}!
            </h2>

            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 text-xs text-white/90">
              <span className="font-semibold text-blue-300">
                {successWelcome.groupName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Arrived at {successWelcome.arrivalTime}
              </span>
            </div>

            <p className="text-sm text-slate-300 mt-4 max-w-md mx-auto leading-relaxed">
              We are grateful to have you in the House of the Lord today. May you experience His grace, joy, and presence in worship!
            </p>

            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <span>Ready for next church member...</span>
              <span className="font-mono font-bold text-blue-400 tabular-nums">
                Resetting in {countdown}s
              </span>
            </div>
            <div className="mt-2 h-1 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-1000 ease-linear rounded-full"
                style={{ width: `${(countdown / 5) * 100}%` }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="kiosk-search"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: APPLE_EASE }}
            className="space-y-6"
          >
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-blue-300 text-xs font-semibold">
                <Heart className="w-3.5 h-3.5 fill-blue-400 text-blue-400" />
                <span>Welcome to Sunday Service</span>
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight text-white">
                Find Your Name to Check In
              </h2>
              <p className="text-sm text-slate-300">
                Type your first name, last name, phone number, or Member ID (e.g. KP-1006).
              </p>
            </div>

            <div className="relative">
              <Search className="w-6 h-6 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                placeholder="Type your name or member ID here..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-13 pr-4 py-4 text-lg bg-slate-900/90 border-2 border-white/20 focus:border-blue-500 rounded-xl text-white placeholder-slate-400 focus:outline-none transition-all shadow-lg"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-white px-2 py-1 rounded bg-white/10"
                >
                  Clear
                </button>
              )}
            </div>

            {kioskError && (
              <div className="p-4 rounded-xl bg-rose-950/90 border border-rose-500/50 text-rose-100 text-sm flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <span>{kioskError}</span>
              </div>
            )}

            {searchQuery && (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {searchResults.length === 0 ? (
                  <div className="p-6 text-center bg-slate-900/80 rounded-xl border border-white/10 text-sm text-slate-400">
                    No matching member found. Please speak with an attendance officer at the welcome desk.
                  </div>
                ) : (
                  searchResults.map((member) => {
                    const isChecked = checkedInIds.has(member.id);
                    const group = serviceGroups.find(g => g.id === member.groupId);

                    return (
                      <div
                        key={member.id}
                        onClick={() => void handleKioskCheckIn(member)}
                        className={`cursor-pointer p-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 hover:border-blue-400/60 transition-all flex items-center justify-between gap-4 group ${
                          isCheckingIn ? 'opacity-70 pointer-events-none' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <MemberAvatar
                            fullName={member.fullName}
                            avatarSeed={member.avatarSeed}
                            churchId={member.churchId}
                            memberId={member.id}
                            size="md"
                            className="ring-white/15"
                          />
                          <div>
                            <div className="font-bold text-white text-base">
                              {member.fullName}
                            </div>
                            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                              <span className="text-blue-300 font-medium">
                                {group?.name || 'General Congregation'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{member.memberCode}</span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {isChecked ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-lg">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Checked In</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg transition-colors shadow-sm">
                              {isCheckingIn ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <UserCheck className="w-4 h-4" />
                              )}
                              <span>{isCheckingIn ? 'Checking In...' : 'Tap to Check In'}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {!searchQuery && (
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-400">
                <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-center">
                  <span className="block font-bold text-white mb-0.5">Ministry Serving Volunteers</span>
                  <span>Check in early so leadership knows your post is covered.</span>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-center">
                  <span className="block font-bold text-white mb-0.5">First Time Guests</span>
                  <span>Please visit the Welcome Table for a visitor welcome packet.</span>
                </div>
              </div>
            )}
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      <div className="relative z-10 p-4 border-t border-white/10 text-center text-xs text-slate-400">
        Koinonia Time · Sanctuary Self Check-in Terminal · Church Community Operations
      </div>
    </div>
  );
};
