import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import {
  ServiceGroup,
  ServiceSession,
  ChurchMember,
  AttendanceRecord,
  HistoricalSundaySummary,
  AIInsightReport,
  UserRole,
  AuthUser,
  AuthAccountRecord,
  ChurchWorkspace,
  ChurchServiceTiming,
  ChurchAccountStatus,
  AttendanceOfficer,
  PlatformSettings,
  AnalyticsPeriod,
  MemberAnalyticsSummary,
  GroupAnalyticsSummary,
} from '../types/church';
import {
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_CHURCHES,
  INITIAL_AUTH_ACCOUNTS,
  INITIAL_OFFICERS,
  DEFAULT_GROUP_TEMPLATES,
  INITIAL_SERVICE_GROUPS,
  INITIAL_SESSIONS,
  INITIAL_MEMBERS,
  HISTORICAL_SUNDAYS,
  getInitialAttendanceRecords,
  calculatePunctuality,
} from '../data/seedData';

export interface RegisterChurchInput {
  churchName: string;
  churchEmail: string;
  adminFullName: string;
  adminEmail: string;
  password: string;
  phone?: string;
  location?: string;
  serviceTimings: Omit<ChurchServiceTiming, 'id'>[];
}

export interface PendingVerificationState {
  email: string;
  churchId: string;
  churchSlug: string;
  churchName: string;
  verificationCode: string;
  isVerified: boolean;
}

interface ChurchContextType {
  // SPA Routing
  currentPath: string;
  navigate: (path: string, replace?: boolean) => void;

  // Authentication & Session
  authUser: AuthUser | null;
  isAuthenticated: boolean;
  userRole: UserRole | null;
  isSuperAdmin: boolean;
  isChurchAdmin: boolean;
  isAttendanceOfficer: boolean;
  pendingVerification: PendingVerificationState | null;
  resetTargetEmail: string | null;

  signIn: (email: string, password: string) => {
    success: boolean;
    message: string;
    requiresVerification?: boolean;
    redirectPath?: string;
  };
  registerChurch: (input: RegisterChurchInput) => {
    success: boolean;
    message: string;
    church?: ChurchWorkspace;
  };
  verifyEmail: (code: string) => { success: boolean; message: string };
  resendVerificationCode: () => void;
  completeOnboarding: (updates: {
    defaultServiceStartTime: string;
    defaultDoorsOpenTime: string;
    location?: string;
    serviceTimings?: ChurchServiceTiming[];
  }) => { success: boolean; redirectPath: string };
  requestPasswordReset: (email: string) => { success: boolean; message: string };
  resetPassword: (newPassword: string) => { success: boolean; message: string };
  signOut: () => void;

  // Multi-Church Workspaces
  churches: ChurchWorkspace[];
  userChurches: ChurchWorkspace[];
  activeChurchId: string;
  activeChurch: ChurchWorkspace | null;
  selectChurch: (churchIdOrSlug: string, navigateToWorkspace?: boolean) => ChurchWorkspace | null;
  updateChurchSettings: (
    churchId: string,
    updates: Partial<
      Pick<
        ChurchWorkspace,
        'name' | 'email' | 'phone' | 'location' | 'slug' | 'defaultServiceStartTime' | 'defaultDoorsOpenTime'
      >
    >
  ) => { success: boolean; message: string; updatedSlug?: string };
  addChurchTiming: (
    churchId: string,
    timing: Omit<ChurchServiceTiming, 'id'>,
    openSessionNow?: boolean
  ) => { success: boolean; message: string; timing?: ChurchServiceTiming; session?: ServiceSession };
  updateChurchTiming: (
    churchId: string,
    timing: ChurchServiceTiming
  ) => { success: boolean; message: string };
  deleteChurchTiming: (
    churchId: string,
    timingId: string
  ) => { success: boolean; message: string };
  setPrimaryChurchTiming: (churchId: string, timingId: string) => void;
  startSessionFromTiming: (timingId: string, date?: string) => ServiceSession | null;

  // Super Admin Platform Management
  platformSettings: PlatformSettings;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => void;
  updateChurchStatus: (churchId: string, status: ChurchAccountStatus) => void;
  allMembers: ChurchMember[];
  allAttendanceRecords: AttendanceRecord[];
  allGroups: ServiceGroup[];
  allOfficers: AttendanceOfficer[];

  // Attendance Officers (Church Admin)
  officers: AttendanceOfficer[];
  addOfficer: (officer: {
    fullName: string;
    email: string;
    phone: string;
    assignedStation: string;
    password?: string;
  }) => { success: boolean; message: string; officer?: AttendanceOfficer };
  updateOfficerStatus: (officerId: string, status: AttendanceOfficer['status']) => void;
  removeOfficer: (officerId: string) => void;

  // Scoped Groups (for active church)
  serviceGroups: ServiceGroup[];
  createGroup: (groupData: Omit<ServiceGroup, 'id' | 'churchId'>) => ServiceGroup;
  updateGroup: (group: ServiceGroup) => void;
  deleteGroup: (groupId: string, targetReassignGroupId?: string) => { success: boolean; message: string };
  assignMemberToGroup: (memberId: string, targetGroupId: string, roleInGroup?: ChurchMember['roleInGroup']) => void;
  bulkAssignMembers: (memberIds: string[], targetGroupId: string) => void;
  updateGroupCallTime: (groupId: string, callMinutes: number) => void;

  // Scoped Members (for active church)
  members: ChurchMember[];
  addMember: (memberData: Omit<ChurchMember, 'id' | 'churchId' | 'memberCode' | 'joinedDate' | 'isActive'>) => ChurchMember;
  updateMember: (member: ChurchMember) => void;
  deleteMember: (memberId: string) => void;

  // Scoped Sessions & Attendance (for active church)
  sessions: ServiceSession[];
  currentSessionId: string;
  currentSession: ServiceSession;
  setCurrentSessionId: (id: string) => void;
  createSession: (sessionData: Omit<ServiceSession, 'id' | 'churchId'>) => ServiceSession;
  attendanceRecords: AttendanceRecord[];
  todayRecords: AttendanceRecord[];
  checkInMember: (
    memberId: string,
    options?: {
      customTimeStr?: string;
      method?: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Attendance Officer';
      notes?: string;
    }
  ) => { success: boolean; record?: AttendanceRecord; message: string };
  undoCheckIn: (recordId: string) => void;

  // Analytics & Period Reporting
  historicalSundays: HistoricalSundaySummary[];
  getAnalyticsForPeriod: (
    period: AnalyticsPeriod,
    customStartDate?: string,
    customEndDate?: string,
    filterGroupId?: string
  ) => {
    dateLabels: string[];
    overallAttendanceTrend: { date: string; present: number; expected: number; punctualityPct: number }[];
    groupSummaries: GroupAnalyticsSummary[];
    memberSummaries: MemberAnalyticsSummary[];
    totalServicesInPeriod: number;
    avgWeeklyAttendance: number;
    overallPunctualityRate: number;
    attendanceGrowthRatePct: number;
    atRiskMembersCount: number;
  };

  // AI & Reports
  aiReport: AIInsightReport | null;
  isGeneratingReport: boolean;
  generateAIReport: () => Promise<void>;
  exportAttendanceCSV: (filterGroupId?: string) => void;
  resetToDefaultData: () => void;

  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ChurchContext = createContext<ChurchContextType | undefined>(undefined);

const STORAGE_KEYS = {
  PLATFORM_SETTINGS: 'koinonia_platform_settings_v4',
  CHURCHES: 'koinonia_churches_v4',
  AUTH_ACCOUNTS: 'koinonia_auth_accounts_v4',
  AUTH_USER: 'koinonia_auth_user_v4',
  ACTIVE_CHURCH_ID: 'koinonia_active_church_v4',
  PENDING_VERIFICATION: 'koinonia_pending_verify_v4',
  OFFICERS: 'koinonia_officers_v4',
  GROUPS: 'koinonia_groups_v4',
  MEMBERS: 'koinonia_members_v4',
  SESSIONS: 'koinonia_sessions_v4',
  ATTENDANCE: 'koinonia_attendance_v4',
  SESSION_ID: 'koinonia_active_session_v4',
  THEME: 'koinonia_theme_v4',
  AI_REPORT: 'koinonia_ai_report_v4',
};

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'church-workspace'
  );
}

export const ChurchProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // SPA Path Routing
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState({}, '', normalized);
      } else if (window.location.pathname !== normalized) {
        window.history.pushState({}, '', normalized);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setCurrentPath(normalized);
  }, []);

  // Theme (Light white/blue default)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  // Platform & Multi-Church State
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PLATFORM_SETTINGS);
    if (!saved) return INITIAL_PLATFORM_SETTINGS;
    try {
      const parsed = JSON.parse(saved);
      return {
        platformName: parsed.platformName || INITIAL_PLATFORM_SETTINGS.platformName,
        supportEmail: parsed.supportEmail || INITIAL_PLATFORM_SETTINGS.supportEmail,
        allowSelfRegistration:
          typeof parsed.allowSelfRegistration === 'boolean'
            ? parsed.allowSelfRegistration
            : INITIAL_PLATFORM_SETTINGS.allowSelfRegistration,
        requireEmailVerification:
          typeof parsed.requireEmailVerification === 'boolean'
            ? parsed.requireEmailVerification
            : INITIAL_PLATFORM_SETTINGS.requireEmailVerification,
        maintenanceNotice: parsed.maintenanceNotice || '',
      };
    } catch {
      return INITIAL_PLATFORM_SETTINGS;
    }
  });

  const [churches, setChurches] = useState<ChurchWorkspace[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CHURCHES);
    if (!saved) return INITIAL_CHURCHES;
    try {
      const parsed: ChurchWorkspace[] = JSON.parse(saved);
      return parsed.map((c) => {
        if (Array.isArray(c.serviceTimings) && c.serviceTimings.length > 0) {
          return c;
        }
        return {
          ...c,
          serviceTimings: [
            {
              id: `timing-${c.id}-1`,
              label: 'Sunday Morning Worship Service',
              dayOfWeek: 'Sunday',
              startTime: c.defaultServiceStartTime || '08:00',
              doorsOpenTime: c.defaultDoorsOpenTime || '07:00',
              location: c.location || 'Main Sanctuary',
              isPrimary: true,
            },
          ],
        };
      });
    } catch {
      return INITIAL_CHURCHES;
    }
  });

  const [authAccounts, setAuthAccounts] = useState<AuthAccountRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AUTH_ACCOUNTS);
    return saved ? JSON.parse(saved) : INITIAL_AUTH_ACCOUNTS;
  });

  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  const [pendingVerification, setPendingVerification] = useState<PendingVerificationState | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PENDING_VERIFICATION);
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  const [resetTargetEmail, setResetTargetEmail] = useState<string | null>(null);

  const [activeChurchId, setActiveChurchId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_CHURCH_ID) || INITIAL_CHURCHES[0].id;
  });

  const [allOfficers, setAllOfficers] = useState<AttendanceOfficer[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OFFICERS);
    return saved ? JSON.parse(saved) : INITIAL_OFFICERS;
  });

  const [allGroups, setAllGroups] = useState<ServiceGroup[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GROUPS);
    return saved ? JSON.parse(saved) : INITIAL_SERVICE_GROUPS;
  });

  const [allMembers, setAllMembers] = useState<ChurchMember[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    return saved ? JSON.parse(saved) : INITIAL_MEMBERS;
  });

  const [allSessions, setAllSessions] = useState<ServiceSession[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.SESSION_ID) || INITIAL_SESSIONS[0].id;
  });

  const [allAttendanceRecords, setAllAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    return saved ? JSON.parse(saved) : getInitialAttendanceRecords();
  });

  const [aiReport, setAiReport] = useState<AIInsightReport | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AI_REPORT);
    return saved ? JSON.parse(saved) : null;
  });

  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PLATFORM_SETTINGS, JSON.stringify(platformSettings));
  }, [platformSettings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHURCHES, JSON.stringify(churches));
  }, [churches]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUTH_ACCOUNTS, JSON.stringify(authAccounts));
  }, [authAccounts]);

  useEffect(() => {
    if (authUser) {
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(authUser));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    }
  }, [authUser]);

  useEffect(() => {
    if (pendingVerification) {
      localStorage.setItem(STORAGE_KEYS.PENDING_VERIFICATION, JSON.stringify(pendingVerification));
    } else {
      localStorage.removeItem(STORAGE_KEYS.PENDING_VERIFICATION);
    }
  }, [pendingVerification]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_CHURCH_ID, activeChurchId);
  }, [activeChurchId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OFFICERS, JSON.stringify(allOfficers));
  }, [allOfficers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(allGroups));
  }, [allGroups]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(allMembers));
  }, [allMembers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(allSessions));
  }, [allSessions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, currentSessionId);
  }, [currentSessionId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(allAttendanceRecords));
  }, [allAttendanceRecords]);

  useEffect(() => {
    if (aiReport) {
      localStorage.setItem(STORAGE_KEYS.AI_REPORT, JSON.stringify(aiReport));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AI_REPORT);
    }
  }, [aiReport]);

  // Derived Auth Flags
  const isAuthenticated = !!authUser;
  const userRole = authUser?.role || null;
  const isSuperAdmin = userRole === 'super_admin';
  const isChurchAdmin = userRole === 'church_admin';
  const isAttendanceOfficer = userRole === 'attendance_officer';

  // Multi-church workspaces available to signed-in user
  const userChurches = useMemo(() => {
    if (!authUser) return [];
    if (authUser.role === 'super_admin') return churches;
    return churches.filter(c => authUser.churchIds.includes(c.id));
  }, [authUser, churches]);

  const activeChurch = useMemo(() => {
    return churches.find(c => c.id === activeChurchId) || userChurches[0] || churches[0] || null;
  }, [churches, activeChurchId, userChurches]);

  // Scoped Church Data
  const officers = useMemo(() => {
    return allOfficers.filter(o => o.churchId === activeChurch?.id);
  }, [allOfficers, activeChurch]);

  const serviceGroups = useMemo(() => {
    return allGroups.filter(g => g.churchId === activeChurch?.id);
  }, [allGroups, activeChurch]);

  const members = useMemo(() => {
    return allMembers.filter(m => m.churchId === activeChurch?.id);
  }, [allMembers, activeChurch]);

  const sessions = useMemo(() => {
    return allSessions.filter(s => s.churchId === activeChurch?.id);
  }, [allSessions, activeChurch]);

  const currentSession = useMemo(() => {
    return (
      sessions.find(s => s.id === currentSessionId) ||
      sessions[0] || {
        id: 'default-session',
        churchId: activeChurch?.id || 'church-koinonia',
        name: 'Sunday Morning Service',
        date: new Date().toISOString().split('T')[0],
        startTime: activeChurch?.defaultServiceStartTime || '08:00',
        doorsOpenTime: activeChurch?.defaultDoorsOpenTime || '07:00',
        location: 'Main Sanctuary',
        targetAttendance: Math.max(members.length, 40),
      }
    );
  }, [sessions, currentSessionId, activeChurch, members.length]);

  const attendanceRecords = useMemo(() => {
    return allAttendanceRecords.filter(r => r.churchId === activeChurch?.id);
  }, [allAttendanceRecords, activeChurch]);

  const todayRecords = useMemo(() => {
    return attendanceRecords.filter(r => r.sessionId === currentSession.id);
  }, [attendanceRecords, currentSession.id]);

  // Select Church helper
  const selectChurch = useCallback(
    (churchIdOrSlug: string, navigateToWorkspace = false): ChurchWorkspace | null => {
      const target = churches.find(c => c.id === churchIdOrSlug || c.slug === churchIdOrSlug);
      if (!target) return null;

      setActiveChurchId(target.id);
      const churchSessions = allSessions.filter(s => s.churchId === target.id);
      if (churchSessions.length > 0) {
        setCurrentSessionId(churchSessions[0].id);
      }

      if (navigateToWorkspace) {
        navigate(`/app/${target.slug}`);
      }
      return target;
    },
    [churches, allSessions, navigate]
  );

  // Authentication Actions (Frontend UI Flow Only)
  const signIn = (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const account = authAccounts.find(a => a.email.toLowerCase() === normalizedEmail);

    if (!account) {
      return { success: false, message: 'No account found with that email address.' };
    }

    if (account.passwordHash !== password) {
      return { success: false, message: 'Incorrect password. Please check your credentials or reset your password.' };
    }

    const { passwordHash: _pwd, ...safeUser } = account;

    if (!account.isEmailVerified) {
      const primaryChurch = churches.find(c => account.churchIds.includes(c.id)) || churches[0];
      setPendingVerification({
        email: account.email,
        churchId: primaryChurch?.id || '',
        churchSlug: primaryChurch?.slug || '',
        churchName: primaryChurch?.name || 'Your Church',
        verificationCode: '482910',
        isVerified: false,
      });
      setAuthUser(safeUser);
      navigate('/verify-email');
      return {
        success: true,
        requiresVerification: true,
        message: 'Please complete email verification before accessing your workspace.',
        redirectPath: '/verify-email',
      };
    }

    setAuthUser(safeUser);

    if (safeUser.role === 'super_admin') {
      navigate('/platform');
      return { success: true, message: 'Signed in as Platform Super Administrator.', redirectPath: '/platform' };
    }

    const accessibleChurches = churches.filter(c => safeUser.churchIds.includes(c.id));
    if (accessibleChurches.length > 1) {
      navigate('/select-church');
      return { success: true, message: 'Select a church workspace to continue.', redirectPath: '/select-church' };
    }

    const singleChurch = accessibleChurches[0];
    if (singleChurch) {
      if (singleChurch.status === 'suspended') {
        setAuthUser(null);
        return {
          success: false,
          message: `The workspace for ${singleChurch.name} is currently suspended. Contact Koinonia Time support.`,
        };
      }
      setActiveChurchId(singleChurch.id);
      const churchSessions = allSessions.filter(s => s.churchId === singleChurch.id);
      if (churchSessions.length > 0) setCurrentSessionId(churchSessions[0].id);
      const targetPath =
        safeUser.role === 'attendance_officer'
          ? `/app/${singleChurch.slug}/attendance`
          : `/app/${singleChurch.slug}`;
      navigate(targetPath);
      return { success: true, message: `Signed in to ${singleChurch.name}.`, redirectPath: targetPath };
    }

    navigate('/select-church');
    return { success: true, message: 'Signed in.', redirectPath: '/select-church' };
  };

  const registerChurch = (input: RegisterChurchInput) => {
    if (!platformSettings.allowSelfRegistration) {
      return {
        success: false,
        message: 'Self-service church registration is temporarily paused by platform administration.',
      };
    }

    const normalizedAdminEmail = input.adminEmail.trim().toLowerCase();
    if (authAccounts.some(a => a.email.toLowerCase() === normalizedAdminEmail)) {
      return {
        success: false,
        message: 'An administrator account with this email already exists. Please sign in instead.',
      };
    }

    const baseSlug = slugify(input.churchName);
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (churches.some(c => c.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }

    const churchId = `church-${uniqueSlug}-${Date.now().toString(36).slice(-4)}`;
    const today = new Date().toISOString().split('T')[0];

    const providedTimings =
      input.serviceTimings && input.serviceTimings.length > 0
        ? input.serviceTimings
        : [
            {
              label: 'Sunday Morning Worship Service',
              dayOfWeek: 'Sunday',
              startTime: '08:00',
              doorsOpenTime: '07:00',
              location: input.location?.trim() || 'Main Sanctuary',
              isPrimary: true,
            },
          ];

    const hasPrimary = providedTimings.some(t => t.isPrimary);
    const createdTimings: ChurchServiceTiming[] = providedTimings.map((t, idx) => ({
      id: `timing-${uniqueSlug}-${idx + 1}-${Date.now().toString(36).slice(-3)}`,
      label: t.label.trim() || `Service ${idx + 1}`,
      dayOfWeek: t.dayOfWeek || 'Sunday',
      startTime: t.startTime,
      doorsOpenTime: t.doorsOpenTime,
      location: t.location?.trim() || input.location?.trim() || 'Main Sanctuary',
      isPrimary: hasPrimary ? !!t.isPrimary : idx === 0,
    }));

    const primaryTiming = createdTimings.find(t => t.isPrimary) || createdTimings[0];

    const newChurch: ChurchWorkspace = {
      id: churchId,
      slug: uniqueSlug,
      name: input.churchName.trim(),
      email: input.churchEmail.trim(),
      phone: input.phone?.trim() || undefined,
      location: input.location?.trim() || undefined,
      status: platformSettings.requireEmailVerification ? 'pending_verification' : 'active',
      defaultServiceStartTime: primaryTiming.startTime,
      defaultDoorsOpenTime: primaryTiming.doorsOpenTime,
      serviceTimings: createdTimings,
      createdAt: today,
      adminName: input.adminFullName.trim(),
      adminEmail: normalizedAdminEmail,
    };

    const newAccount: AuthAccountRecord = {
      id: `auth-${Date.now().toString(36)}`,
      fullName: input.adminFullName.trim(),
      email: normalizedAdminEmail,
      passwordHash: input.password,
      role: 'church_admin',
      isEmailVerified: !platformSettings.requireEmailVerification,
      churchIds: [churchId],
      title: 'Church Administrator',
      phone: input.phone?.trim() || undefined,
    };

    // Provision starter service groups and initial sessions matching the church's chosen timings
    const starterGroups: ServiceGroup[] = DEFAULT_GROUP_TEMPLATES.map((tpl, i) => ({
      ...tpl,
      id: `${uniqueSlug}-grp-${i + 1}`,
      churchId,
      leadName: i === 0 ? input.adminFullName.trim() : tpl.leadName,
      leadPhone: input.phone?.trim() || tpl.leadPhone,
      createdAt: today,
    }));

    const starterSessions: ServiceSession[] = createdTimings.map((timing, idx) => ({
      id: `session-${uniqueSlug}-${today}-${idx + 1}`,
      churchId,
      name: timing.label,
      date: today,
      startTime: timing.startTime,
      doorsOpenTime: timing.doorsOpenTime,
      location: timing.location || input.location?.trim() || 'Main Sanctuary',
      targetAttendance: 100,
    }));

    const primarySession =
      starterSessions[createdTimings.findIndex(t => t.id === primaryTiming.id)] || starterSessions[0];

    setChurches(prev => [...prev, newChurch]);
    setAuthAccounts(prev => [...prev, newAccount]);
    setAllGroups(prev => [...prev, ...starterGroups]);
    setAllSessions(prev => [...starterSessions, ...prev]);

    const { passwordHash: _pwd, ...safeUser } = newAccount;
    setAuthUser(safeUser);
    setActiveChurchId(churchId);
    setCurrentSessionId(primarySession.id);

    setPendingVerification({
      email: normalizedAdminEmail,
      churchId,
      churchSlug: uniqueSlug,
      churchName: newChurch.name,
      verificationCode: '482910',
      isVerified: !platformSettings.requireEmailVerification,
    });

    navigate('/verify-email');
    return {
      success: true,
      message: 'Church workspace created. Continue with verification and onboarding.',
      church: newChurch,
    };
  };

  const verifyEmail = (code: string) => {
    const trimmed = code.trim();
    if (!pendingVerification) {
      return { success: false, message: 'No pending verification session found.' };
    }
    if (trimmed.length !== 6) {
      return { success: false, message: 'Please enter the 6-digit verification code.' };
    }
    if (trimmed !== pendingVerification.verificationCode) {
      return {
        success: false,
        message: `Verification code mismatch. Use the preview code ${pendingVerification.verificationCode} shown on screen.`,
      };
    }

    setAuthAccounts(prev =>
      prev.map(acc =>
        acc.email.toLowerCase() === pendingVerification.email.toLowerCase()
          ? { ...acc, isEmailVerified: true }
          : acc
      )
    );
    setAuthUser(prev => (prev ? { ...prev, isEmailVerified: true } : prev));
    setChurches(prev =>
      prev.map(c =>
        c.id === pendingVerification.churchId && c.status === 'pending_verification'
          ? { ...c, status: 'active' }
          : c
      )
    );
    setPendingVerification(prev => (prev ? { ...prev, isVerified: true } : null));

    return { success: true, message: 'Email address verified successfully.' };
  };

  const resendVerificationCode = () => {
    if (!pendingVerification) return;
    setPendingVerification({
      ...pendingVerification,
      verificationCode: '482910',
    });
  };

  const completeOnboarding = (updates: {
    defaultServiceStartTime: string;
    defaultDoorsOpenTime: string;
    location?: string;
    serviceTimings?: ChurchServiceTiming[];
  }) => {
    const targetChurchId = pendingVerification?.churchId || activeChurchId;
    const targetChurch = churches.find(c => c.id === targetChurchId);
    const today = new Date().toISOString().split('T')[0];

    const updatedTimings =
      updates.serviceTimings && updates.serviceTimings.length > 0
        ? updates.serviceTimings
        : (targetChurch?.serviceTimings || []).map((t, idx) =>
            t.isPrimary || idx === 0
              ? {
                  ...t,
                  startTime: updates.defaultServiceStartTime,
                  doorsOpenTime: updates.defaultDoorsOpenTime,
                  location: updates.location || t.location,
                }
              : t
          );

    const primaryTiming = updatedTimings.find(t => t.isPrimary) || updatedTimings[0];

    setChurches(prev =>
      prev.map(c =>
        c.id === targetChurchId
          ? {
              ...c,
              status: 'active',
              defaultServiceStartTime: primaryTiming?.startTime || updates.defaultServiceStartTime,
              defaultDoorsOpenTime: primaryTiming?.doorsOpenTime || updates.defaultDoorsOpenTime,
              serviceTimings: updatedTimings,
              location: updates.location !== undefined ? updates.location : c.location,
            }
          : c
      )
    );

    if (updatedTimings.length > 0) {
      const rebuiltSessions: ServiceSession[] = updatedTimings.map((t, idx) => ({
        id: `session-${targetChurch?.slug || targetChurchId}-${today}-${idx + 1}`,
        churchId: targetChurchId,
        name: t.label,
        date: today,
        startTime: t.startTime,
        doorsOpenTime: t.doorsOpenTime,
        location: t.location || updates.location || 'Main Sanctuary',
        targetAttendance: 100,
      }));
      setAllSessions(prev => [
        ...rebuiltSessions,
        ...prev.filter(s => s.churchId !== targetChurchId),
      ]);
      const primaryIdx = Math.max(
        0,
        updatedTimings.findIndex(t => t.isPrimary)
      );
      setCurrentSessionId(rebuiltSessions[primaryIdx]?.id || rebuiltSessions[0].id);
    }

    const slug = targetChurch?.slug || activeChurch?.slug || 'koinonia-central';
    setPendingVerification(null);
    navigate(`/app/${slug}`);
    return { success: true, redirectPath: `/app/${slug}` };
  };

  const requestPasswordReset = (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    setResetTargetEmail(normalized);
    return {
      success: true,
      message: `Password reset instructions prepared for ${normalized}.`,
    };
  };

  const resetPassword = (newPassword: string) => {
    if (!newPassword || newPassword.length < 8) {
      return { success: false, message: 'Password must be at least 8 characters long.' };
    }
    if (resetTargetEmail) {
      setAuthAccounts(prev =>
        prev.map(a =>
          a.email.toLowerCase() === resetTargetEmail.toLowerCase()
            ? { ...a, passwordHash: newPassword }
            : a
        )
      );
    }
    setResetTargetEmail(null);
    return { success: true, message: 'Your password has been updated. You can now sign in.' };
  };

  const signOut = () => {
    setAuthUser(null);
    setPendingVerification(null);
    navigate('/sign-out');
  };

  // Church Settings & Super Admin Actions
  const updateChurchSettings = (
    churchId: string,
    updates: Partial<
      Pick<
        ChurchWorkspace,
        'name' | 'email' | 'phone' | 'location' | 'slug' | 'defaultServiceStartTime' | 'defaultDoorsOpenTime'
      >
    >
  ) => {
    let finalSlug = updates.slug ? slugify(updates.slug) : undefined;
    if (finalSlug && churches.some(c => c.id !== churchId && c.slug === finalSlug)) {
      return { success: false, message: `The workspace URL slug "${finalSlug}" is already in use.` };
    }

    setChurches(prev =>
      prev.map(c => {
        if (c.id !== churchId) return c;
        let nextTimings = c.serviceTimings || [];
        if (updates.defaultServiceStartTime || updates.defaultDoorsOpenTime) {
          nextTimings = nextTimings.map((t, idx) =>
            t.isPrimary || idx === 0
              ? {
                  ...t,
                  startTime: updates.defaultServiceStartTime || t.startTime,
                  doorsOpenTime: updates.defaultDoorsOpenTime || t.doorsOpenTime,
                }
              : t
          );
        }
        return {
          ...c,
          ...updates,
          serviceTimings: nextTimings,
          slug: finalSlug || c.slug,
        };
      })
    );

    return { success: true, message: 'Church workspace settings updated.', updatedSlug: finalSlug };
  };

  // Church Service Timings Management (Church-Owned)
  const addChurchTiming = (
    churchId: string,
    timingInput: Omit<ChurchServiceTiming, 'id'>,
    openSessionNow = false
  ) => {
    const targetChurch = churches.find(c => c.id === churchId);
    if (!targetChurch) {
      return { success: false, message: 'Church workspace not found.' };
    }

    const newTiming: ChurchServiceTiming = {
      id: `timing-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      label: timingInput.label.trim() || 'Worship Service',
      dayOfWeek: timingInput.dayOfWeek || 'Sunday',
      startTime: timingInput.startTime,
      doorsOpenTime: timingInput.doorsOpenTime,
      location: timingInput.location?.trim() || targetChurch.location || 'Main Sanctuary',
      isPrimary: !!timingInput.isPrimary,
    };

    setChurches(prev =>
      prev.map(c => {
        if (c.id !== churchId) return c;
        const base = newTiming.isPrimary
          ? c.serviceTimings.map(t => ({ ...t, isPrimary: false }))
          : [...c.serviceTimings];
        const nextTimings = [...base, newTiming];
        const primary = nextTimings.find(t => t.isPrimary) || nextTimings[0];
        return {
          ...c,
          serviceTimings: nextTimings,
          defaultServiceStartTime: primary.startTime,
          defaultDoorsOpenTime: primary.doorsOpenTime,
        };
      })
    );

    let createdSession: ServiceSession | undefined;
    if (openSessionNow) {
      const today = new Date().toISOString().split('T')[0];
      createdSession = {
        id: `session-${Date.now().toString(36)}`,
        churchId,
        name: newTiming.label,
        date: today,
        startTime: newTiming.startTime,
        doorsOpenTime: newTiming.doorsOpenTime,
        location: newTiming.location || 'Main Sanctuary',
        targetAttendance: Math.max(members.length, 50),
      };
      setAllSessions(prev => [createdSession!, ...prev]);
      setCurrentSessionId(createdSession.id);
    }

    return {
      success: true,
      message: `Added service timing "${newTiming.label}".`,
      timing: newTiming,
      session: createdSession,
    };
  };

  const updateChurchTiming = (churchId: string, updatedTiming: ChurchServiceTiming) => {
    setChurches(prev =>
      prev.map(c => {
        if (c.id !== churchId) return c;
        const nextTimings = c.serviceTimings.map(t => {
          if (t.id === updatedTiming.id) return updatedTiming;
          return updatedTiming.isPrimary ? { ...t, isPrimary: false } : t;
        });
        const primary = nextTimings.find(t => t.isPrimary) || nextTimings[0];
        return {
          ...c,
          serviceTimings: nextTimings,
          defaultServiceStartTime: primary?.startTime || c.defaultServiceStartTime,
          defaultDoorsOpenTime: primary?.doorsOpenTime || c.defaultDoorsOpenTime,
        };
      })
    );

    return { success: true, message: `Updated "${updatedTiming.label}".` };
  };

  const deleteChurchTiming = (churchId: string, timingId: string) => {
    const targetChurch = churches.find(c => c.id === churchId);
    if (!targetChurch) return { success: false, message: 'Church not found.' };
    if (targetChurch.serviceTimings.length <= 1) {
      return {
        success: false,
        message: 'Your church must keep at least one configured service timing.',
      };
    }

    setChurches(prev =>
      prev.map(c => {
        if (c.id !== churchId) return c;
        const remaining = c.serviceTimings.filter(t => t.id !== timingId);
        if (remaining.length > 0 && !remaining.some(t => t.isPrimary)) {
          remaining[0] = { ...remaining[0], isPrimary: true };
        }
        const primary = remaining.find(t => t.isPrimary) || remaining[0];
        return {
          ...c,
          serviceTimings: remaining,
          defaultServiceStartTime: primary?.startTime || c.defaultServiceStartTime,
          defaultDoorsOpenTime: primary?.doorsOpenTime || c.defaultDoorsOpenTime,
        };
      })
    );

    return { success: true, message: 'Service timing removed.' };
  };

  const setPrimaryChurchTiming = (churchId: string, timingId: string) => {
    setChurches(prev =>
      prev.map(c => {
        if (c.id !== churchId) return c;
        const nextTimings = c.serviceTimings.map(t => ({
          ...t,
          isPrimary: t.id === timingId,
        }));
        const primary = nextTimings.find(t => t.isPrimary) || nextTimings[0];
        return {
          ...c,
          serviceTimings: nextTimings,
          defaultServiceStartTime: primary?.startTime || c.defaultServiceStartTime,
          defaultDoorsOpenTime: primary?.doorsOpenTime || c.defaultDoorsOpenTime,
        };
      })
    );
  };

  const startSessionFromTiming = (timingId: string, date?: string): ServiceSession | null => {
    if (!activeChurch) return null;
    const timing = activeChurch.serviceTimings.find(t => t.id === timingId);
    if (!timing) return null;

    const targetDate = date || new Date().toISOString().split('T')[0];
    const existing = sessions.find(
      s => s.date === targetDate && s.startTime === timing.startTime && s.name === timing.label
    );
    if (existing) {
      setCurrentSessionId(existing.id);
      return existing;
    }

    const newSession: ServiceSession = {
      id: `session-${Date.now().toString(36)}`,
      churchId: activeChurch.id,
      name: timing.label,
      date: targetDate,
      startTime: timing.startTime,
      doorsOpenTime: timing.doorsOpenTime,
      location: timing.location || activeChurch.location || 'Main Sanctuary',
      targetAttendance: Math.max(members.length, 50),
    };
    setAllSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    return newSession;
  };

  const updatePlatformSettings = (updates: Partial<PlatformSettings>) => {
    setPlatformSettings(prev => ({ ...prev, ...updates }));
  };

  const updateChurchStatus = (churchId: string, status: ChurchAccountStatus) => {
    setChurches(prev => prev.map(c => (c.id === churchId ? { ...c, status } : c)));
  };

  // Attendance Officers Management
  const addOfficer = (officerInput: {
    fullName: string;
    email: string;
    phone: string;
    assignedStation: string;
    password?: string;
  }) => {
    if (!activeChurch) return { success: false, message: 'No active church workspace.' };
    const normalizedEmail = officerInput.email.trim().toLowerCase();

    const newOfficer: AttendanceOfficer = {
      id: `off-${Date.now().toString(36)}`,
      churchId: activeChurch.id,
      fullName: officerInput.fullName.trim(),
      email: normalizedEmail,
      phone: officerInput.phone.trim() || '(555) 000-0000',
      status: 'active',
      assignedStation: officerInput.assignedStation.trim() || 'Main Sanctuary Entrance',
      addedAt: new Date().toISOString().split('T')[0],
    };

    setAllOfficers(prev => [...prev, newOfficer]);

    // Register frontend auth account if email isn't already taken
    if (!authAccounts.some(a => a.email.toLowerCase() === normalizedEmail)) {
      const officerAccount: AuthAccountRecord = {
        id: `auth-off-${Date.now().toString(36)}`,
        fullName: newOfficer.fullName,
        email: normalizedEmail,
        passwordHash: officerInput.password || 'Officer2026!',
        role: 'attendance_officer',
        isEmailVerified: true,
        churchIds: [activeChurch.id],
        title: 'Attendance Officer',
        phone: newOfficer.phone,
      };
      setAuthAccounts(prev => [...prev, officerAccount]);
    } else {
      // Add church access to existing account if needed
      setAuthAccounts(prev =>
        prev.map(a =>
          a.email.toLowerCase() === normalizedEmail && !a.churchIds.includes(activeChurch.id)
            ? { ...a, churchIds: [...a.churchIds, activeChurch.id] }
            : a
        )
      );
    }

    return { success: true, message: `${newOfficer.fullName} added as Attendance Officer.`, officer: newOfficer };
  };

  const updateOfficerStatus = (officerId: string, status: AttendanceOfficer['status']) => {
    setAllOfficers(prev => prev.map(o => (o.id === officerId ? { ...o, status } : o)));
  };

  const removeOfficer = (officerId: string) => {
    setAllOfficers(prev => prev.filter(o => o.id !== officerId));
  };

  // Group Management Methods
  const createGroup = (groupData: Omit<ServiceGroup, 'id' | 'churchId'>): ServiceGroup => {
    const churchId = activeChurch?.id || 'church-koinonia';
    const slug = slugify(groupData.name);
    const newId = `grp-${slug}-${Date.now().toString(36).substring(2, 6)}`;

    const newGroup: ServiceGroup = {
      ...groupData,
      id: newId,
      churchId,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setAllGroups(prev => [...prev, newGroup]);
    return newGroup;
  };

  const updateGroup = (updated: ServiceGroup) => {
    setAllGroups(prev => prev.map(g => (g.id === updated.id ? updated : g)));
    setAllAttendanceRecords(prev =>
      prev.map(r => (r.groupId === updated.id ? { ...r, groupName: updated.name } : r))
    );
  };

  const deleteGroup = (
    groupId: string,
    targetReassignGroupId?: string
  ): { success: boolean; message: string } => {
    const groupMembers = members.filter(m => m.groupId === groupId);

    if (groupMembers.length > 0 && !targetReassignGroupId) {
      return {
        success: false,
        message: `Group contains ${groupMembers.length} active members. Please choose a target group to reassign them to.`,
      };
    }

    if (groupMembers.length > 0 && targetReassignGroupId) {
      const targetGroup = serviceGroups.find(g => g.id === targetReassignGroupId);
      const targetName = targetGroup ? targetGroup.name : 'General Congregation';

      setAllMembers(prev =>
        prev.map(m => (m.groupId === groupId ? { ...m, groupId: targetReassignGroupId } : m))
      );
      setAllAttendanceRecords(prev =>
        prev.map(r =>
          r.groupId === groupId
            ? { ...r, groupId: targetReassignGroupId, groupName: targetName }
            : r
        )
      );
    }

    setAllGroups(prev => prev.filter(g => g.id !== groupId));
    return {
      success: true,
      message: 'Service group deleted and members reassigned successfully.',
    };
  };

  const assignMemberToGroup = (
    memberId: string,
    targetGroupId: string,
    roleInGroup?: ChurchMember['roleInGroup']
  ) => {
    const targetGroup = serviceGroups.find(g => g.id === targetGroupId);
    if (!targetGroup) return;

    setAllMembers(prev =>
      prev.map(m =>
        m.id === memberId
          ? {
              ...m,
              groupId: targetGroupId,
              roleInGroup: roleInGroup || m.roleInGroup,
            }
          : m
      )
    );

    setAllAttendanceRecords(prev =>
      prev.map(r =>
        r.memberId === memberId
          ? {
              ...r,
              groupId: targetGroupId,
              groupName: targetGroup.name,
            }
          : r
      )
    );
  };

  const bulkAssignMembers = (memberIds: string[], targetGroupId: string) => {
    const targetGroup = serviceGroups.find(g => g.id === targetGroupId);
    if (!targetGroup) return;

    const idSet = new Set(memberIds);

    setAllMembers(prev =>
      prev.map(m =>
        idSet.has(m.id)
          ? {
              ...m,
              groupId: targetGroupId,
            }
          : m
      )
    );

    setAllAttendanceRecords(prev =>
      prev.map(r =>
        idSet.has(r.memberId)
          ? {
              ...r,
              groupId: targetGroupId,
              groupName: targetGroup.name,
            }
          : r
      )
    );
  };

  const updateGroupCallTime = (groupId: string, callMinutes: number) => {
    setAllGroups(prev =>
      prev.map(g => (g.id === groupId ? { ...g, callTimeMinutesBefore: callMinutes } : g))
    );
  };

  // Member Management
  const addMember = (
    memberData: Omit<ChurchMember, 'id' | 'churchId' | 'memberCode' | 'joinedDate' | 'isActive'>
  ): ChurchMember => {
    const churchId = activeChurch?.id || 'church-koinonia';
    const prefix = (activeChurch?.slug || 'KT').slice(0, 2).toUpperCase();
    const nextNum = 1000 + members.length + 1;

    const newMember: ChurchMember = {
      ...memberData,
      id: `m-${Date.now()}`,
      churchId,
      memberCode: `${prefix}-${nextNum}`,
      joinedDate: new Date().toISOString().split('T')[0],
      isActive: true,
    };

    setAllMembers(prev => [...prev, newMember]);
    return newMember;
  };

  const updateMember = (updated: ChurchMember) => {
    setAllMembers(prev => prev.map(m => (m.id === updated.id ? updated : m)));
    setAllAttendanceRecords(prev =>
      prev.map(r =>
        r.memberId === updated.id
          ? {
              ...r,
              memberName: updated.fullName,
              memberCode: updated.memberCode,
              groupId: updated.groupId,
              groupName: serviceGroups.find(g => g.id === updated.groupId)?.name || r.groupName,
            }
          : r
      )
    );
  };

  const deleteMember = (memberId: string) => {
    setAllMembers(prev => prev.filter(m => m.id !== memberId));
    setAllAttendanceRecords(prev => prev.filter(r => r.memberId !== memberId));
  };

  // Sessions Management
  const createSession = (sessionData: Omit<ServiceSession, 'id' | 'churchId'>): ServiceSession => {
    const churchId = activeChurch?.id || 'church-koinonia';
    const newSession: ServiceSession = {
      ...sessionData,
      id: `session-${Date.now().toString(36)}`,
      churchId,
    };
    setAllSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    return newSession;
  };

  // Check In Member
  const checkInMember = (
    memberId: string,
    options?: {
      customTimeStr?: string;
      method?: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Attendance Officer';
      notes?: string;
    }
  ) => {
    const member = members.find(m => m.id === memberId);
    if (!member) {
      return { success: false, message: 'Member record not found in this church workspace.' };
    }

    const existing = attendanceRecords.find(
      r => r.memberId === memberId && r.sessionId === currentSession.id
    );
    if (existing) {
      return {
        success: false,
        record: existing,
        message: `${member.fullName} is already checked in at ${existing.checkInTimeFormatted}.`,
      };
    }

    const group = serviceGroups.find(g => g.id === member.groupId);
    const callTimeMinutes = group ? group.callTimeMinutesBefore : 0;

    const now = new Date();
    let timeStr = options?.customTimeStr;
    let formattedTime: string;

    if (timeStr) {
      const [h, m] = timeStr.split(':').map(Number);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      formattedTime = `${String(displayHour).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
    } else {
      const hours = now.getHours();
      const mins = now.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const displayHour = hours % 12 === 0 ? 12 : hours % 12;
      timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
      formattedTime = `${String(displayHour).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
    }

    const { status, diffMinutes } = calculatePunctuality(
      currentSession.date,
      timeStr,
      currentSession.startTime,
      callTimeMinutes
    );

    const newRecord: AttendanceRecord = {
      id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      churchId: member.churchId,
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      groupId: member.groupId,
      groupName: group?.name || 'General Congregation',
      sessionId: currentSession.id,
      date: currentSession.date,
      checkInTimestamp: now.toISOString(),
      checkInTimeFormatted: formattedTime,
      arrivalDifferenceMinutes: diffMinutes,
      punctualityStatus: status,
      checkInMethod: options?.method || (isAttendanceOfficer ? 'Attendance Officer' : 'Usher Station'),
      notes: options?.notes || '',
    };

    setAllAttendanceRecords(prev => [newRecord, ...prev]);

    return {
      success: true,
      record: newRecord,
      message: `${member.fullName} checked in at ${formattedTime} (${status.replace('-', ' ')}).`,
    };
  };

  const undoCheckIn = (recordId: string) => {
    setAllAttendanceRecords(prev => prev.filter(r => r.id !== recordId));
  };

  // Multi-Period Analytics Calculation Engine
  const getAnalyticsForPeriod = useCallback(
    (
      period: AnalyticsPeriod,
      customStartDate?: string,
      customEndDate?: string,
      filterGroupId?: string
    ) => {
      const allDates = Array.from(new Set(attendanceRecords.map(r => r.date))).sort();

      let targetDates: string[] = [];
      if (period === '4w') {
        targetDates = allDates.slice(-4);
      } else if (period === '8w') {
        targetDates = allDates.slice(-8);
      } else if (period === '12w') {
        targetDates = allDates.slice(-12);
      } else if (period === 'ytd') {
        targetDates = allDates;
      } else if (period === 'custom') {
        targetDates = allDates.filter(d => {
          if (customStartDate && d < customStartDate) return false;
          if (customEndDate && d > customEndDate) return false;
          return true;
        });
      }

      if (targetDates.length === 0) {
        targetDates = allDates.length > 0 ? allDates.slice(-4) : [currentSession.date];
      }

      const totalServices = targetDates.length;
      const recordsInPeriod = attendanceRecords.filter(r => targetDates.includes(r.date));

      const activeMembers = members.filter(
        m => m.isActive && (!filterGroupId || filterGroupId === 'all' || m.groupId === filterGroupId)
      );

      const overallAttendanceTrend = targetDates.map(date => {
        const recordsOnDate = recordsInPeriod.filter(r => r.date === date);
        const scopedRecords =
          filterGroupId && filterGroupId !== 'all'
            ? recordsOnDate.filter(r => r.groupId === filterGroupId)
            : recordsOnDate;

        const onTimeCount = scopedRecords.filter(
          r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
        ).length;

        return {
          date,
          present: scopedRecords.length,
          expected: activeMembers.length,
          punctualityPct: scopedRecords.length > 0 ? Math.round((onTimeCount / scopedRecords.length) * 100) : 0,
        };
      });

      const groupSummaries: GroupAnalyticsSummary[] = serviceGroups
        .filter(g => !filterGroupId || filterGroupId === 'all' || g.id === filterGroupId)
        .map(group => {
          const gMembers = members.filter(m => m.groupId === group.id && m.isActive);
          const gRecords = recordsInPeriod.filter(r => r.groupId === group.id);

          const weeklyTrends = targetDates.map(date => {
            const recs = gRecords.filter(r => r.date === date);
            const onTime = recs.filter(r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time');
            return {
              date,
              present: recs.length,
              total: gMembers.length,
              punctualPct: recs.length > 0 ? Math.round((onTime.length / recs.length) * 100) : 0,
            };
          });

          const totalExpectedPossible = gMembers.length * totalServices;
          const avgAttendanceRate =
            totalExpectedPossible > 0 ? Math.round((gRecords.length / totalExpectedPossible) * 100) : 0;

          const onTimeCount = gRecords.filter(
            r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
          ).length;
          const avgPunctualityRate =
            gRecords.length > 0 ? Math.round((onTimeCount / gRecords.length) * 100) : 0;

          const avgArrivalDeltaMins =
            gRecords.length > 0
              ? Math.round(gRecords.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / gRecords.length)
              : 0;

          const consistentMembers = gMembers.filter(m => {
            const count = gRecords.filter(r => r.memberId === m.id).length;
            return totalServices > 0 && count / totalServices >= 0.75;
          }).length;
          const consistencyScore =
            gMembers.length > 0 ? Math.round((consistentMembers / gMembers.length) * 100) : 0;

          return {
            groupId: group.id,
            groupName: group.name,
            leadName: group.leadName,
            callTimeMinutesBefore: group.callTimeMinutesBefore,
            totalMembers: gMembers.length,
            avgAttendanceRate,
            avgPunctualityRate,
            avgArrivalDeltaMins,
            consistencyScore,
            weeklyTrends,
          };
        });

      const memberSummaries: MemberAnalyticsSummary[] = activeMembers.map(member => {
        const mRecords = recordsInPeriod.filter(r => r.memberId === member.id);
        const attendedCount = mRecords.length;
        const attendanceRate = totalServices > 0 ? Math.round((attendedCount / totalServices) * 100) : 0;

        const onTimeCount = mRecords.filter(
          r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
        ).length;
        const punctualityRate = attendedCount > 0 ? Math.round((onTimeCount / attendedCount) * 100) : 0;

        const avgDelta =
          attendedCount > 0
            ? Math.round(mRecords.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / attendedCount)
            : 0;

        let streak = 0;
        for (let i = targetDates.length - 1; i >= 0; i--) {
          const d = targetDates[i];
          if (mRecords.some(r => r.date === d)) {
            streak++;
          } else {
            break;
          }
        }

        let status: 'consistent' | 'regular' | 'irregular' | 'at-risk' = 'consistent';
        if (attendanceRate >= 80) status = 'consistent';
        else if (attendanceRate >= 60) status = 'regular';
        else if (attendanceRate >= 40) status = 'irregular';
        else status = 'at-risk';

        const lastRecord = [...mRecords].sort((a, b) => b.date.localeCompare(a.date))[0];

        return {
          member,
          groupName: serviceGroups.find(g => g.id === member.groupId)?.name || 'General',
          servicesAttended: attendedCount,
          totalServicesInPeriod: totalServices,
          attendanceRate,
          punctualityRate,
          avgArrivalDeltaMinutes: avgDelta,
          streakCount: streak,
          status,
          lastAttendedDate: lastRecord ? lastRecord.date : undefined,
          recentRecords: mRecords,
        };
      });

      const totalPresences = overallAttendanceTrend.reduce((acc, t) => acc + t.present, 0);
      const avgWeeklyAttendance = Math.round(totalPresences / (totalServices || 1));
      const allScopedRecords =
        filterGroupId && filterGroupId !== 'all'
          ? recordsInPeriod.filter(r => r.groupId === filterGroupId)
          : recordsInPeriod;
      const allOnTime = allScopedRecords.filter(
        r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
      ).length;
      const overallPunctualityRate =
        allScopedRecords.length > 0 ? Math.round((allOnTime / allScopedRecords.length) * 100) : 0;

      let attendanceGrowthRatePct = 0;
      if (overallAttendanceTrend.length >= 2) {
        const half = Math.floor(overallAttendanceTrend.length / 2);
        const firstHalf = overallAttendanceTrend.slice(0, half);
        const secondHalf = overallAttendanceTrend.slice(half);

        const avgFirst = firstHalf.reduce((a, b) => a + b.present, 0) / (firstHalf.length || 1);
        const avgSecond = secondHalf.reduce((a, b) => a + b.present, 0) / (secondHalf.length || 1);

        if (avgFirst > 0) {
          attendanceGrowthRatePct = Math.round(((avgSecond - avgFirst) / avgFirst) * 100);
        }
      }

      const atRiskMembersCount = memberSummaries.filter(m => m.status === 'at-risk').length;

      return {
        dateLabels: targetDates,
        overallAttendanceTrend,
        groupSummaries,
        memberSummaries,
        totalServicesInPeriod: totalServices,
        avgWeeklyAttendance,
        overallPunctualityRate,
        attendanceGrowthRatePct,
        atRiskMembersCount,
      };
    },
    [attendanceRecords, members, serviceGroups, currentSession.date]
  );

  // AI Report Generator
  const generateAIReport = async () => {
    setIsGeneratingReport(true);
    try {
      const groupSummaries = serviceGroups.map(group => {
        const groupMembers = members.filter(m => m.groupId === group.id && m.isActive);
        const checkedIn = todayRecords.filter(r => r.groupId === group.id);
        const onTime = checkedIn.filter(
          r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
        );
        const avgDelta =
          checkedIn.length > 0
            ? Math.round(checkedIn.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / checkedIn.length)
            : 0;

        return {
          groupName: group.name,
          callTimeMinutesBefore: group.callTimeMinutesBefore,
          totalMembers: groupMembers.length,
          checkedInCount: checkedIn.length,
          attendanceRatePct:
            groupMembers.length > 0 ? Math.round((checkedIn.length / groupMembers.length) * 100) : 0,
          onTimeRatePct: checkedIn.length > 0 ? Math.round((onTime.length / checkedIn.length) * 100) : 0,
          avgArrivalDeltaMinutes: avgDelta,
        };
      });

      const totalChecked = todayRecords.length;
      const totalMembers = members.filter(m => m.isActive).length;
      const onTimeOverall = todayRecords.filter(
        r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
      ).length;

      const payload = {
        churchName: activeChurch?.name || 'Koinonia Church',
        sessionName: currentSession.name,
        serviceStartTime: currentSession.startTime,
        date: currentSession.date,
        totalChecked,
        totalMembers,
        punctualityPct: totalChecked > 0 ? Math.round((onTimeOverall / totalChecked) * 100) : 0,
        groupSummaries,
        historicalTrendCount: HISTORICAL_SUNDAYS.length,
      };

      const response = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        setAiReport(data);
      }
    } catch {
      // Graceful fallback
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // CSV Exporter
  const exportAttendanceCSV = (filterGroupId?: string) => {
    const headers = [
      'Church',
      'Date',
      'Service Session',
      'Member ID',
      'Full Name',
      'Service Group',
      'Group Call Buffer (Mins)',
      'Check-in Time',
      'Punctuality Status',
      'Delta Minutes (+late / -early)',
      'Check-in Method',
      'Notes',
    ];

    const recordsToExport =
      filterGroupId && filterGroupId !== 'all'
        ? todayRecords.filter(r => r.groupId === filterGroupId)
        : todayRecords;

    const rows = recordsToExport.map(r => {
      const group = serviceGroups.find(g => g.id === r.groupId);
      return [
        `"${activeChurch?.name || 'Church'}"`,
        r.date,
        `"${currentSession.name}"`,
        r.memberCode,
        `"${r.memberName}"`,
        `"${r.groupName}"`,
        group ? group.callTimeMinutesBefore : 0,
        r.checkInTimeFormatted,
        r.punctualityStatus,
        r.arrivalDifferenceMinutes,
        `"${r.checkInMethod}"`,
        `"${(r.notes || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${activeChurch?.slug || 'church'}_attendance_${currentSession.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetToDefaultData = () => {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    setPlatformSettings(INITIAL_PLATFORM_SETTINGS);
    setChurches(INITIAL_CHURCHES);
    setAuthAccounts(INITIAL_AUTH_ACCOUNTS);
    setAllOfficers(INITIAL_OFFICERS);
    setAllGroups(INITIAL_SERVICE_GROUPS);
    setAllMembers(INITIAL_MEMBERS);
    setAllSessions(INITIAL_SESSIONS);
    setCurrentSessionId(INITIAL_SESSIONS[0].id);
    setAllAttendanceRecords(getInitialAttendanceRecords());
    setActiveChurchId(INITIAL_CHURCHES[0].id);
    setAiReport(null);
    setPendingVerification(null);
  };

  return (
    <ChurchContext.Provider
      value={{
        currentPath,
        navigate,

        authUser,
        isAuthenticated,
        userRole,
        isSuperAdmin,
        isChurchAdmin,
        isAttendanceOfficer,
        pendingVerification,
        resetTargetEmail,

        signIn,
        registerChurch,
        verifyEmail,
        resendVerificationCode,
        completeOnboarding,
        requestPasswordReset,
        resetPassword,
        signOut,

        churches,
        userChurches,
        activeChurchId,
        activeChurch,
        selectChurch,
        updateChurchSettings,
        addChurchTiming,
        updateChurchTiming,
        deleteChurchTiming,
        setPrimaryChurchTiming,
        startSessionFromTiming,

        platformSettings,
        updatePlatformSettings,
        updateChurchStatus,
        allMembers,
        allAttendanceRecords,
        allGroups,
        allOfficers,

        officers,
        addOfficer,
        updateOfficerStatus,
        removeOfficer,

        serviceGroups,
        createGroup,
        updateGroup,
        deleteGroup,
        assignMemberToGroup,
        bulkAssignMembers,
        updateGroupCallTime,

        members,
        addMember,
        updateMember,
        deleteMember,

        sessions,
        currentSessionId,
        currentSession,
        setCurrentSessionId,
        createSession,
        attendanceRecords,
        todayRecords,
        checkInMember,
        undoCheckIn,

        historicalSundays: HISTORICAL_SUNDAYS,
        getAnalyticsForPeriod,

        aiReport,
        isGeneratingReport,
        generateAIReport,
        exportAttendanceCSV,
        resetToDefaultData,

        theme,
        toggleTheme,
      }}
    >
      {children}
    </ChurchContext.Provider>
  );
};

export const useChurch = () => {
  const context = useContext(ChurchContext);
  if (!context) {
    throw new Error('useChurch must be used within a ChurchProvider');
  }
  return context;
};
