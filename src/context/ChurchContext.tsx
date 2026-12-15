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
  ChurchMembership,
  PendingChurchRegistration,
  CreateMemberInput,
  UpdateMemberInput,
} from '../types/church';
import {
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_CHURCHES,
  INITIAL_AUTH_ACCOUNTS,
  INITIAL_OFFICERS,
  INITIAL_SESSIONS,
  HISTORICAL_SUNDAYS,
  getInitialAttendanceRecords,
  calculatePunctuality,
} from '../data/seedData';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, supabaseConfigError } from '../lib/supabase';
import { useRef } from 'react';

export interface RegisterChurchInput {
  adminFullName: string;
  churchName: string;
  email: string;
  password: string;
  phone?: string;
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
  isAuthLoading: boolean;
  authContextError: string | null;
  userRole: UserRole | null;
  isSuperAdmin: boolean;
  isChurchAdmin: boolean;
  isAttendanceOfficer: boolean;
  pendingVerification: PendingVerificationState | null;
  pendingRegistration: PendingChurchRegistration | null;
  isFinalizingRegistration: boolean;
  registrationFinalizationError: string | null;
  resetTargetEmail: string | null;

  signIn: (email: string, password: string) => Promise<{
    success: boolean;
    message: string;
    requiresVerification?: boolean;
    redirectPath?: string;
  }>;
  registerChurch: (input: RegisterChurchInput) => Promise<{
    success: boolean;
    message: string;
    requiresEmailVerification?: boolean;
    church?: ChurchWorkspace;
  }>;
  resendConfirmationEmail: (email?: string) => Promise<{ success: boolean; message: string }>;
  refreshAuthSession: () => Promise<{ success: boolean; message: string }>;
  retryPendingRegistration: () => Promise<{ success: boolean; message: string }>;
  completeRegistrationFromSession: (input: {
    adminFullName: string;
    churchName: string;
    phone?: string;
  }) => Promise<{ success: boolean; message: string }>;
  clearPendingRegistration: () => void;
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
  signOut: () => Promise<void>;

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
  assignMemberToGroup: (
    memberId: string,
    targetGroupId: string | null,
    roleInGroup?: ChurchMember['roleInGroup']
  ) => Promise<{ success: boolean; message: string }>;
  bulkAssignMembers: (
    memberIds: string[],
    targetGroupId: string | null
  ) => Promise<{ success: boolean; message: string }>;
  updateGroupCallTime: (groupId: string, callMinutes: number) => void;

  // Scoped Members (for active church)
  members: ChurchMember[];
  isMembersLoading: boolean;
  membersError: string | null;
  refreshMembers: () => Promise<void>;
  addMember: (
    memberData: CreateMemberInput
  ) => Promise<{ success: boolean; member?: ChurchMember; message: string }>;
  updateMember: (
    updates: UpdateMemberInput
  ) => Promise<{ success: boolean; member?: ChurchMember; message: string }>;
  setMemberActiveStatus: (
    memberId: string,
    isActive: boolean
  ) => Promise<{ success: boolean; member?: ChurchMember; message: string }>;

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
      memberOverride?: ChurchMember;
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
  PENDING_CHURCH_REG: 'koinonia_pending_church_reg_v1',
  OFFICERS: 'koinonia_officers_v4',
  GROUPS: 'koinonia_groups_v4',
  MEMBERS: 'koinonia_members_v4',
  SESSIONS: 'koinonia_sessions_v4',
  ATTENDANCE: 'koinonia_attendance_v4',
  SESSION_ID: 'koinonia_active_session_v4',
  THEME: 'koinonia_theme_v4',
  AI_REPORT: 'koinonia_ai_report_v4',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toNullableUuid(
  value: string | null | undefined,
  validGroupIds?: Set<string>
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || !UUID_REGEX.test(trimmed)) return null;
  if (validGroupIds && !validGroupIds.has(trimmed)) return null;
  return trimmed;
}

const MEMBER_SELECT_COLUMNS =
  'id, church_id, member_code, full_name, preferred_name, phone, email, group_id, role_in_group, joined_date, avatar_seed, is_active, notes, created_at, updated_at';

const VALID_GROUP_ROLES: ChurchMember['roleInGroup'][] = [
  'Member',
  'Leader',
  'Assistant',
  'Volunteer',
  'Pastor',
];

const VALID_GROUP_CATEGORIES: ServiceGroup['category'][] = [
  'worship',
  'hospitality',
  'technical',
  'pastoral',
  'teaching',
  'youth',
  'congregation',
  'outreach',
];

function mapDbMemberToChurchMember(row: {
  id: string;
  church_id: string;
  member_code?: string | null;
  full_name: string;
  preferred_name?: string | null;
  phone?: string | null;
  email?: string | null;
  group_id?: string | null;
  role_in_group?: string | null;
  joined_date?: string | null;
  avatar_seed?: string | null;
  is_active?: boolean | null;
  notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}): ChurchMember {
  const roleInGroup = VALID_GROUP_ROLES.includes(row.role_in_group as ChurchMember['roleInGroup'])
    ? (row.role_in_group as ChurchMember['roleInGroup'])
    : 'Member';

  return {
    id: row.id,
    churchId: row.church_id,
    memberCode: row.member_code || '',
    fullName: row.full_name,
    preferredName: row.preferred_name ?? null,
    phone: row.phone ?? null,
    email: row.email ?? null,
    groupId: row.group_id ?? null,
    roleInGroup,
    joinedDate: row.joined_date
      ? String(row.joined_date).split('T')[0]
      : row.created_at
      ? String(row.created_at).split('T')[0]
      : new Date().toISOString().split('T')[0],
    avatarSeed: row.avatar_seed ?? null,
    isActive: row.is_active !== false,
    notes: row.notes ?? null,
    createdAt: row.created_at ?? undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

function mapDbGroupToServiceGroup(row: {
  id: string;
  church_id: string;
  name: string;
  category?: string | null;
  description?: string | null;
  lead_name?: string | null;
  lead_phone?: string | null;
  lead_member_id?: string | null;
  call_time_minutes_before?: number | null;
  color_theme?: string | null;
  accent_hex?: string | null;
  meeting_frequency?: string | null;
  created_at?: string | null;
}): ServiceGroup {
  const category = VALID_GROUP_CATEGORIES.includes(row.category as ServiceGroup['category'])
    ? (row.category as ServiceGroup['category'])
    : 'congregation';

  return {
    id: row.id,
    churchId: row.church_id,
    name: row.name,
    category,
    description: row.description || '',
    leadName: row.lead_name || 'Ministry Lead',
    leadPhone: row.lead_phone || '',
    leadMemberId: row.lead_member_id || undefined,
    callTimeMinutesBefore:
      typeof row.call_time_minutes_before === 'number' ? row.call_time_minutes_before : 0,
    colorTheme: row.color_theme || 'blue',
    accentHex: row.accent_hex || '#2563EB',
    meetingFrequency: row.meeting_frequency || undefined,
    createdAt: row.created_at ? String(row.created_at).split('T')[0] : undefined,
  };
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'church-workspace'
  );
}

function mapDbChurchToWorkspace(
  row: {
    id: string;
    slug: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    location?: string | null;
    status?: string | null;
    admin_name?: string | null;
    admin_email?: string | null;
    member_count_estimate?: number | null;
    created_at?: string | null;
  },
  timingRows?: Array<{
    id: string;
    label: string;
    day_of_week?: string | null;
    start_time: string;
    doors_open_time: string;
    location?: string | null;
    is_primary?: boolean | null;
  }> | null
): ChurchWorkspace {
  const mappedTimings: ChurchServiceTiming[] =
    timingRows && timingRows.length > 0
      ? timingRows.map((t, idx) => ({
          id: t.id,
          label: t.label || `Service ${idx + 1}`,
          dayOfWeek: t.day_of_week || 'Sunday',
          startTime: String(t.start_time).slice(0, 5),
          doorsOpenTime: String(t.doors_open_time).slice(0, 5),
          location: t.location || row.location || 'Main Sanctuary',
          isPrimary: Boolean(t.is_primary),
        }))
      : [
          {
            id: `timing-${row.id}-1`,
            label: 'Sunday Morning Worship Service',
            dayOfWeek: 'Sunday',
            startTime: '08:00',
            doorsOpenTime: '07:00',
            location: row.location || 'Main Sanctuary',
            isPrimary: true,
          },
        ];

  const primary = mappedTimings.find(t => t.isPrimary) || mappedTimings[0];
  const rawStatus = row.status;
  const status: ChurchAccountStatus =
    rawStatus === 'pending_verification' || rawStatus === 'suspended' ? rawStatus : 'active';

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    email: row.email || row.admin_email || '',
    phone: row.phone || undefined,
    location: row.location || undefined,
    status,
    defaultServiceStartTime: primary.startTime,
    defaultDoorsOpenTime: primary.doorsOpenTime,
    serviceTimings: mappedTimings,
    createdAt: row.created_at ? String(row.created_at).split('T')[0] : new Date().toISOString().split('T')[0],
    adminName: row.admin_name || 'Church Administrator',
    adminEmail: row.admin_email || row.email || '',
    memberCountEstimate: row.member_count_estimate ?? undefined,
  };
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

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authorizedChurch, setAuthorizedChurch] = useState<ChurchWorkspace | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [authContextError, setAuthContextError] = useState<string | null>(null);

  const [pendingVerification, setPendingVerification] = useState<PendingVerificationState | null>(null);

  const [pendingRegistration, setPendingRegistration] = useState<PendingChurchRegistration | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PENDING_CHURCH_REG);
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });
  const [isFinalizingRegistration, setIsFinalizingRegistration] = useState<boolean>(false);
  const [registrationFinalizationError, setRegistrationFinalizationError] = useState<string | null>(null);

  const pendingRegistrationRef = useRef<PendingChurchRegistration | null>(pendingRegistration);
  useEffect(() => {
    pendingRegistrationRef.current = pendingRegistration;
  }, [pendingRegistration]);

  const finalizationLockRef = useRef<boolean>(false);

  const [resetTargetEmail, setResetTargetEmail] = useState<string | null>(null);

  const [activeChurchId, setActiveChurchId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_CHURCH_ID) || '';
  });

  const [allOfficers, setAllOfficers] = useState<AttendanceOfficer[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OFFICERS);
    return saved ? JSON.parse(saved) : INITIAL_OFFICERS;
  });

  const [allGroups, setAllGroups] = useState<ServiceGroup[]>([]);
  const [allMembers, setAllMembers] = useState<ChurchMember[]>([]);

  const [dbServiceGroups, setDbServiceGroups] = useState<ServiceGroup[]>([]);
  const [dbMembers, setDbMembers] = useState<ChurchMember[]>([]);
  const [isMembersLoading, setIsMembersLoading] = useState<boolean>(false);
  const [membersError, setMembersError] = useState<string | null>(null);
  const membersRef = useRef<ChurchMember[]>([]);
  useEffect(() => {
    membersRef.current = dbMembers;
  }, [dbMembers]);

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
    if (pendingRegistration) {
      localStorage.setItem(STORAGE_KEYS.PENDING_CHURCH_REG, JSON.stringify(pendingRegistration));
    } else {
      localStorage.removeItem(STORAGE_KEYS.PENDING_CHURCH_REG);
    }
  }, [pendingRegistration]);

  const ensureWorkspaceSeedContainers = useCallback((workspace: ChurchWorkspace) => {
    const today = new Date().toISOString().split('T')[0];

    setChurches(prev => {
      const exists = prev.some(c => c.id === workspace.id);
      if (exists) {
        return prev.map(c => (c.id === workspace.id ? { ...c, ...workspace } : c));
      }
      return [...prev, workspace];
    });

    setAllSessions(prev => {
      if (prev.some(s => s.churchId === workspace.id)) return prev;
      const timings = workspace.serviceTimings || [];
      const starterSessions: ServiceSession[] = timings.map((timing, idx) => ({
        id: `session-${workspace.slug}-${today}-${idx + 1}`,
        churchId: workspace.id,
        name: timing.label,
        date: today,
        startTime: timing.startTime,
        doorsOpenTime: timing.doorsOpenTime,
        location: timing.location || workspace.location || 'Main Sanctuary',
        targetAttendance: 50,
      }));
      return [...starterSessions, ...prev];
    });
  }, []);

  const loadAuthorizedUserContext = useCallback(
    async (
      session: Session | null
    ): Promise<{ user: AuthUser | null; church: ChurchWorkspace | null; error?: string }> => {
      if (!session?.user || !isSupabaseConfigured || !supabase) {
        setAuthUser(null);
        setAuthorizedChurch(null);
        setAuthContextError(null);
        return { user: null, church: null };
      }

      const sbUser = session.user;

      try {
        // 1. Load authoritative user profile and platform super-admin flag
        const { data: profileRow, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, email, phone, title, is_platform_super_admin')
          .eq('id', sbUser.id)
          .maybeSingle();

        if (profileError) {
          console.error('[Supabase Auth] Failed to load profile:', profileError.message);
          setAuthContextError(profileError.message);
        }

        const isPlatformSuperAdmin = Boolean(profileRow?.is_platform_super_admin === true);

        // 2. Load church_memberships strictly from Supabase (never from localStorage or metadata)
        const { data: membershipRows, error: membershipError } = await supabase
          .from('church_memberships')
          .select('id, user_id, church_id, role, status, assigned_station, created_at')
          .eq('user_id', sbUser.id);

        if (membershipError) {
          console.error('[Supabase Auth] Failed to load church_memberships:', membershipError.message);
          setAuthContextError(membershipError.message);
        }

        // Enforce one church per ordinary user strictly
        const rawMemberships = membershipRows || [];
        let activeMembershipRow: (typeof rawMemberships)[number] | null = null;

        if (!isPlatformSuperAdmin) {
          const activeRows = rawMemberships.filter(m => m.status === 'active');
          if (rawMemberships.length > 1) {
            console.error(
              '[Supabase Auth] Security policy violation: multiple church_memberships rows found for ordinary user.'
            );
            setAuthContextError(
              'Multiple church memberships were detected for this account. Contact platform support.'
            );
          } else if (activeRows.length === 1) {
            activeMembershipRow = activeRows[0];
          } else if (rawMemberships.length === 1) {
            activeMembershipRow = rawMemberships[0];
          }
        }

        let resolvedChurch: ChurchWorkspace | null = null;
        let resolvedMembership: ChurchMembership | null = null;
        let superAdminChurchIds: string[] = [];

        if (isPlatformSuperAdmin) {
          const [churchesRes, membersRes, groupsRes] = await Promise.all([
            supabase
              .from('churches')
              .select(
                'id, slug, name, email, phone, location, status, admin_name, admin_email, member_count_estimate, created_at'
              ),
            supabase.from('members').select(MEMBER_SELECT_COLUMNS),
            supabase.from('service_groups').select('*'),
          ]);

          const allDbChurches = churchesRes.data;
          if (allDbChurches && allDbChurches.length > 0) {
            const mappedChurches = allDbChurches.map(c => mapDbChurchToWorkspace(c, null));
            superAdminChurchIds = mappedChurches.map(c => c.id);
            setChurches(mappedChurches);
            mappedChurches.forEach(c => ensureWorkspaceSeedContainers(c));
            setActiveChurchId(prev =>
              mappedChurches.some(c => c.id === prev) ? prev : mappedChurches[0].id
            );
          }
          setAllMembers((membersRes.data || []).map(mapDbMemberToChurchMember));
          setAllGroups((groupsRes.data || []).map(mapDbGroupToServiceGroup));
          setAuthorizedChurch(null);
        } else if (activeMembershipRow && rawMemberships.length === 1) {
          const { data: churchRow, error: churchError } = await supabase
            .from('churches')
            .select(
              'id, slug, name, email, phone, location, status, admin_name, admin_email, member_count_estimate, created_at'
            )
            .eq('id', activeMembershipRow.church_id)
            .maybeSingle();

          if (churchError) {
            console.error('[Supabase Auth] Failed to load church details:', churchError.message);
            setAuthContextError(churchError.message);
          }

          if (churchRow) {
            const { data: timingRows } = await supabase
              .from('church_service_timings')
              .select('id, church_id, label, day_of_week, start_time, doors_open_time, location, is_primary')
              .eq('church_id', churchRow.id);

            resolvedChurch = mapDbChurchToWorkspace(churchRow, timingRows);
            ensureWorkspaceSeedContainers(resolvedChurch);
            setAuthorizedChurch(resolvedChurch);
            setActiveChurchId(resolvedChurch.id);

            const dbRole =
              activeMembershipRow.role === 'church_admin' ||
              activeMembershipRow.role === 'attendance_officer'
                ? activeMembershipRow.role
                : 'attendance_officer';
            const dbStatus =
              activeMembershipRow.status === 'active' ||
              activeMembershipRow.status === 'invited' ||
              activeMembershipRow.status === 'inactive'
                ? activeMembershipRow.status
                : 'inactive';

            resolvedMembership = {
              id: activeMembershipRow.id,
              userId: activeMembershipRow.user_id,
              churchId: resolvedChurch.id,
              churchSlug: resolvedChurch.slug,
              churchName: resolvedChurch.name,
              role: dbRole,
              status: dbStatus,
              assignedStation: activeMembershipRow.assigned_station || undefined,
              createdAt: activeMembershipRow.created_at || undefined,
            };
          } else {
            setAuthorizedChurch(null);
          }
        } else {
          setAuthorizedChurch(null);
        }

        const derivedRole: UserRole | null = isPlatformSuperAdmin
          ? 'super_admin'
          : resolvedMembership &&
            resolvedMembership.status === 'active' &&
            resolvedChurch?.status !== 'suspended'
          ? resolvedMembership.role
          : null;

        const email = profileRow?.email || sbUser.email || '';
        const fullName =
          profileRow?.full_name || (email ? email.split('@')[0] : 'Authenticated User');

        const mappedUser: AuthUser = {
          id: sbUser.id,
          fullName,
          email,
          role: derivedRole,
          isPlatformSuperAdmin,
          isEmailVerified: Boolean(sbUser.email_confirmed_at),
          membership: resolvedMembership,
          churchIds: isPlatformSuperAdmin
            ? superAdminChurchIds
            : resolvedMembership && resolvedMembership.status === 'active'
            ? [resolvedMembership.churchId]
            : [],
          title:
            profileRow?.title ||
            (derivedRole === 'super_admin'
              ? 'Platform Super Administrator'
              : derivedRole === 'church_admin'
              ? 'Church Administrator'
              : derivedRole === 'attendance_officer'
              ? 'Attendance Officer'
              : 'Account Pending Workspace'),
          phone: profileRow?.phone || undefined,
        };

        setAuthUser(mappedUser);
        if (!profileError && !membershipError && rawMemberships.length <= 1) {
          setAuthContextError(null);
        }

        return { user: mappedUser, church: resolvedChurch };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load user authorization.';
        console.error('[Supabase Auth] Unexpected error loading authorized context:', message);
        setAuthContextError(message);
        setAuthUser(null);
        setAuthorizedChurch(null);
        return { user: null, church: null, error: message };
      }
    },
    [ensureWorkspaceSeedContainers]
  );

  const finalizePendingRegistration = useCallback(
    async (
      session: Session,
      draft: PendingChurchRegistration
    ): Promise<{ success: boolean; message: string; churchSlug?: string }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const sessionEmail = (session.user.email || '').trim().toLowerCase();
      if (!sessionEmail || sessionEmail !== draft.email.trim().toLowerCase()) {
        return {
          success: false,
          message: 'Signed-in account email does not match the pending church registration.',
        };
      }

      if (finalizationLockRef.current) {
        return { success: false, message: 'Church setup is already in progress.' };
      }

      finalizationLockRef.current = true;
      setIsFinalizingRegistration(true);
      setRegistrationFinalizationError(null);

      try {
        // Check existing database membership first to prevent duplicate creation on refresh/retry
        const existingContext = await loadAuthorizedUserContext(session);
        if (existingContext.user?.isPlatformSuperAdmin) {
          setPendingRegistration(null);
          navigate('/platform', true);
          return { success: true, message: 'Signed in as Platform Super Administrator.' };
        }
        if (existingContext.user?.membership) {
          setPendingRegistration(null);
          const slug = existingContext.user.membership.churchSlug;
          navigate(`/app/${slug}`, true);
          return {
            success: true,
            message: 'Your church workspace is already ready.',
            churchSlug: slug,
          };
        }

        // Call existing Supabase RPC: public.register_church(p_admin_name, p_church_name, p_location, p_phone)
        const { error: rpcError } = await supabase.rpc('register_church', {
          p_admin_name: draft.adminFullName.trim(),
          p_church_name: draft.churchName.trim(),
          p_location: draft.location?.trim() || null,
          p_phone: draft.phone?.trim() || null,
        });

        if (rpcError) {
          // Re-check database membership in case an earlier request already completed
          const recheck = await loadAuthorizedUserContext(session);
          if (recheck.user?.membership) {
            setPendingRegistration(null);
            const slug = recheck.user.membership.churchSlug;
            navigate(`/app/${slug}`, true);
            return {
              success: true,
              message: 'Church workspace created successfully.',
              churchSlug: slug,
            };
          }

          setPendingRegistration(prev =>
            prev ? { ...prev, status: 'ready_to_finalize' } : { ...draft, status: 'ready_to_finalize' }
          );
          setRegistrationFinalizationError(rpcError.message);
          return { success: false, message: rpcError.message };
        }

        // Clear draft and load authoritative church_admin membership from Supabase
        setPendingRegistration(null);
        const updatedContext = await loadAuthorizedUserContext(session);

        if (updatedContext.user?.membership) {
          const slug = updatedContext.user.membership.churchSlug;
          navigate(`/app/${slug}`, true);
          return {
            success: true,
            message: 'Church workspace created and activated.',
            churchSlug: slug,
          };
        }

        const msg =
          'Church registration submitted, but membership details could not be loaded yet. Please retry.';
        setRegistrationFinalizationError(msg);
        return { success: false, message: msg };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Network error while creating your church workspace. Please retry.';
        setPendingRegistration(prev =>
          prev ? { ...prev, status: 'ready_to_finalize' } : { ...draft, status: 'ready_to_finalize' }
        );
        setRegistrationFinalizationError(msg);
        return { success: false, message: msg };
      } finally {
        finalizationLockRef.current = false;
        setIsFinalizingRegistration(false);
      }
    },
    [loadAuthorizedUserContext, navigate]
  );

  // Restore Supabase session on initial load & subscribe to auth state changes
  useEffect(() => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    localStorage.removeItem(STORAGE_KEYS.PENDING_VERIFICATION);
    localStorage.removeItem(STORAGE_KEYS.MEMBERS);
    localStorage.removeItem(STORAGE_KEYS.GROUPS);

    if (!isSupabaseConfigured || !supabase) {
      setAuthUser(null);
      setAuthorizedChurch(null);
      setDbMembers([]);
      setDbServiceGroups([]);
      membersRef.current = [];
      setIsAuthLoading(false);
      return;
    }

    let isMounted = true;

    const syncSession = async (session: Session | null) => {
      if (!isMounted) return;
      if (!session) {
        setAuthUser(null);
        setAuthorizedChurch(null);
        setAuthContextError(null);
        setDbMembers([]);
        setDbServiceGroups([]);
        membersRef.current = [];
        setMembersError(null);
        setIsAuthLoading(false);
        return;
      }

      const loaded = await loadAuthorizedUserContext(session);
      if (!isMounted) return;

      const pending = pendingRegistrationRef.current;
      if (
        loaded.user &&
        !loaded.user.isPlatformSuperAdmin &&
        !loaded.user.membership &&
        loaded.user.isEmailVerified &&
        pending &&
        pending.email.toLowerCase() === loaded.user.email.toLowerCase()
      ) {
        await finalizePendingRegistration(session, pending);
      }

      if (isMounted) {
        setIsAuthLoading(false);
      }
    };

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error('[Supabase Auth] Failed to restore session:', error.message);
          setAuthUser(null);
          setAuthorizedChurch(null);
          setIsAuthLoading(false);
          return;
        }
        void syncSession(data.session);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('[Supabase Auth] Unexpected session restoration error:', err);
        setAuthUser(null);
        setAuthorizedChurch(null);
        setIsAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === 'INITIAL_SESSION') return;

      if (event === 'SIGNED_OUT' || !session) {
        setAuthUser(null);
        setAuthorizedChurch(null);
        setAuthContextError(null);
        setDbMembers([]);
        setDbServiceGroups([]);
        membersRef.current = [];
        setMembersError(null);
        setAllMembers([]);
        setAllGroups([]);
        localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
        setIsAuthLoading(false);
      } else {
        void syncSession(session);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadAuthorizedUserContext, finalizePendingRegistration]);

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

  // Workspaces available to signed-in user (strictly 1 church for ordinary users, all churches for super_admin)
  const userChurches = useMemo(() => {
    if (!authUser) return [];
    if (authUser.isPlatformSuperAdmin) return churches;
    if (
      authUser.membership?.status === 'active' &&
      authorizedChurch &&
      authorizedChurch.status !== 'suspended'
    ) {
      return [authorizedChurch];
    }
    return [];
  }, [authUser, churches, authorizedChurch]);

  const activeChurch = useMemo(() => {
    if (isSuperAdmin) {
      return churches.find(c => c.id === activeChurchId) || churches[0] || null;
    }
    if (
      authUser?.membership?.status === 'active' &&
      authorizedChurch &&
      authorizedChurch.status !== 'suspended'
    ) {
      return authorizedChurch;
    }
    return null;
  }, [isSuperAdmin, churches, activeChurchId, authUser, authorizedChurch]);

  // Authoritative church ID for Supabase queries (strictly single church for ordinary users)
  const authorizedWorkspaceChurchId = useMemo(() => {
    if (!authUser) return null;
    if (authUser.isPlatformSuperAdmin) {
      return activeChurch?.id && UUID_REGEX.test(activeChurch.id) ? activeChurch.id : null;
    }
    if (
      authUser.membership?.status === 'active' &&
      authorizedChurch &&
      authorizedChurch.status !== 'suspended' &&
      UUID_REGEX.test(authUser.membership.churchId)
    ) {
      return authUser.membership.churchId;
    }
    return null;
  }, [authUser, activeChurch, authorizedChurch]);

  const fetchChurchWorkspaceDirectory = useCallback(async (churchId: string | null) => {
    if (!churchId || !UUID_REGEX.test(churchId) || !isSupabaseConfigured || !supabase) {
      setDbMembers([]);
      setDbServiceGroups([]);
      membersRef.current = [];
      setMembersError(null);
      setIsMembersLoading(false);
      return;
    }

    setIsMembersLoading(true);
    setMembersError(null);

    try {
      const [groupsRes, membersRes] = await Promise.all([
        supabase
          .from('service_groups')
          .select('*')
          .eq('church_id', churchId)
          .order('name', { ascending: true }),
        supabase
          .from('members')
          .select(MEMBER_SELECT_COLUMNS)
          .eq('church_id', churchId)
          .order('full_name', { ascending: true }),
      ]);

      if (groupsRes.error) {
        console.error('[Supabase] Failed to fetch service_groups:', groupsRes.error.message);
      }

      if (membersRes.error) {
        console.error('[Supabase] Failed to fetch members:', membersRes.error.message);
        setMembersError(membersRes.error.message);
        setDbMembers([]);
        membersRef.current = [];
      } else {
        const mappedMembers = (membersRes.data || []).map(mapDbMemberToChurchMember);
        setDbMembers(mappedMembers);
        membersRef.current = mappedMembers;
      }

      const mappedGroups = (groupsRes.data || []).map(mapDbGroupToServiceGroup);
      setDbServiceGroups(mappedGroups);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load church directory.';
      console.error('[Supabase] Unexpected error loading members and service groups:', msg);
      setMembersError(msg);
      setDbMembers([]);
      membersRef.current = [];
    } finally {
      setIsMembersLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchChurchWorkspaceDirectory(authorizedWorkspaceChurchId);
  }, [authorizedWorkspaceChurchId, fetchChurchWorkspaceDirectory]);

  const refreshMembers = useCallback(async () => {
    await fetchChurchWorkspaceDirectory(authorizedWorkspaceChurchId);
  }, [authorizedWorkspaceChurchId, fetchChurchWorkspaceDirectory]);

  // Scoped Church Data
  const officers = useMemo(() => {
    return allOfficers.filter(o => o.churchId === activeChurch?.id);
  }, [allOfficers, activeChurch]);

  const serviceGroups = useMemo(() => {
    if (!authorizedWorkspaceChurchId) return [];
    return dbServiceGroups.filter(g => g.churchId === authorizedWorkspaceChurchId);
  }, [dbServiceGroups, authorizedWorkspaceChurchId]);

  const members = useMemo(() => {
    if (!authorizedWorkspaceChurchId) return [];
    return dbMembers.filter(m => m.churchId === authorizedWorkspaceChurchId);
  }, [dbMembers, authorizedWorkspaceChurchId]);

  const sessions = useMemo(() => {
    return allSessions.filter(s => s.churchId === activeChurch?.id);
  }, [allSessions, activeChurch]);

  const currentSession = useMemo(() => {
    const activeMembersCount = members.filter(m => m.isActive).length;
    return (
      sessions.find(s => s.id === currentSessionId) ||
      sessions[0] || {
        id: 'default-session',
        churchId: activeChurch?.id || '',
        name: 'Sunday Morning Service',
        date: new Date().toISOString().split('T')[0],
        startTime: activeChurch?.defaultServiceStartTime || '08:00',
        doorsOpenTime: activeChurch?.defaultDoorsOpenTime || '07:00',
        location: 'Main Sanctuary',
        targetAttendance: Math.max(activeMembersCount, 40),
      }
    );
  }, [sessions, currentSessionId, activeChurch, members]);

  const attendanceRecords = useMemo(() => {
    return allAttendanceRecords.filter(r => r.churchId === activeChurch?.id);
  }, [allAttendanceRecords, activeChurch]);

  const todayRecords = useMemo(() => {
    return attendanceRecords.filter(r => r.sessionId === currentSession.id);
  }, [attendanceRecords, currentSession.id]);

  // Select Church helper (restricted to Platform Super Admin; ordinary users cannot switch churches)
  const selectChurch = useCallback(
    (churchIdOrSlug: string, navigateToWorkspace = false): ChurchWorkspace | null => {
      if (!isSuperAdmin) {
        if (
          authorizedChurch &&
          (authorizedChurch.id === churchIdOrSlug || authorizedChurch.slug === churchIdOrSlug)
        ) {
          setActiveChurchId(authorizedChurch.id);
          if (navigateToWorkspace) {
            navigate(`/app/${authorizedChurch.slug}`);
          }
          return authorizedChurch;
        }
        return null;
      }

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
    [isSuperAdmin, authorizedChurch, churches, allSessions, navigate]
  );

  // Authentication Actions (Supabase Email/Password Auth)
  const signIn = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return {
        success: false,
        message: 'Please enter both your email address and password.',
      };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        message:
          supabaseConfigError ||
          'Supabase authentication is not configured. Check your environment variables.',
      };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        const lowerMsg = error.message.toLowerCase();
        let friendlyMessage = error.message;
        if (lowerMsg.includes('invalid login credentials')) {
          friendlyMessage =
            'Invalid email or password. Please check your credentials and try again.';
        } else if (lowerMsg.includes('email not confirmed')) {
          friendlyMessage =
            'Your email address has not been confirmed yet. Please check your inbox for the verification link.';
        }
        return { success: false, message: friendlyMessage };
      }

      if (!data.session || !data.user) {
        return {
          success: false,
          message: 'Unable to establish an authenticated session. Please try again.',
        };
      }

      const loaded = await loadAuthorizedUserContext(data.session);
      if (!loaded.user) {
        return {
          success: false,
          message: loaded.error || 'Unable to verify your account profile and membership.',
        };
      }

      if (loaded.user.isPlatformSuperAdmin) {
        navigate('/platform');
        return {
          success: true,
          message: 'Signed in as Platform Super Administrator.',
          redirectPath: '/platform',
        };
      }

      const membership = loaded.user.membership;
      const pending = pendingRegistrationRef.current;

      if (!membership && pending && pending.email.toLowerCase() === normalizedEmail) {
        const finalized = await finalizePendingRegistration(data.session, pending);
        if (finalized.success && finalized.churchSlug) {
          return {
            success: true,
            message: finalized.message,
            redirectPath: `/app/${finalized.churchSlug}`,
          };
        }
        navigate('/verify-email');
        return {
          success: true,
          requiresVerification: true,
          message: finalized.message,
          redirectPath: '/verify-email',
        };
      }

      if (membership && membership.status === 'active' && loaded.church) {
        if (loaded.church.status === 'suspended') {
          return {
            success: false,
            message: `The workspace for ${loaded.church.name} is currently suspended. Contact Koinonia Time support.`,
          };
        }

        const churchSessions = allSessions.filter(s => s.churchId === loaded.church!.id);
        if (churchSessions.length > 0) {
          setCurrentSessionId(churchSessions[0].id);
        }

        const targetPath =
          membership.role === 'attendance_officer'
            ? `/app/${membership.churchSlug}/attendance`
            : `/app/${membership.churchSlug}`;
        navigate(targetPath);

        return {
          success: true,
          message: `Signed in to ${membership.churchName}.`,
          redirectPath: targetPath,
        };
      }

      // Signed in without an active church membership: never fall back to any existing church
      navigate('/verify-email');
      return {
        success: true,
        requiresVerification: true,
        message: 'Your account does not have an active church membership yet.',
        redirectPath: '/verify-email',
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred while signing in.';
      return { success: false, message };
    }
  };

  const registerChurch = async (input: RegisterChurchInput) => {
    if (!platformSettings.allowSelfRegistration) {
      return {
        success: false,
        message: 'Self-service church registration is temporarily paused by platform administration.',
      };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        message:
          supabaseConfigError ||
          'Supabase authentication is not configured. Check your environment variables.',
      };
    }

    if (authUser?.isPlatformSuperAdmin || authUser?.membership) {
      return {
        success: false,
        message:
          'Your signed-in account already has an assigned workspace and cannot register another church.',
      };
    }

    const adminFullName = input.adminFullName.trim();
    const churchName = input.churchName.trim();
    const normalizedEmail = input.email.trim().toLowerCase();
    const phone = input.phone?.trim() || undefined;

    if (!adminFullName || !churchName || !normalizedEmail || !input.password) {
      return {
        success: false,
        message: 'Please complete all required registration fields.',
      };
    }

    try {
      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/verify-email` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: input.password,
        options: {
          emailRedirectTo,
          data: {
            full_name: adminFullName,
            phone: phone || null,
          },
        },
      });

      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes('already registered') || lower.includes('already exists')) {
          return {
            success: false,
            message:
              'An account with this email already exists. Please sign in instead.',
          };
        }
        return { success: false, message: error.message };
      }

      // Supabase returns empty identities when email confirmation is enabled and the email is already registered
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          message:
            'An account with this email address already exists. Please sign in instead.',
        };
      }

      const pendingDraft: PendingChurchRegistration = {
        email: normalizedEmail,
        adminFullName,
        churchName,
        phone,
        createdAt: new Date().toISOString(),
        status: data.session ? 'ready_to_finalize' : 'awaiting_verification',
      };

      setPendingRegistration(pendingDraft);
      setRegistrationFinalizationError(null);

      if (!data.session) {
        navigate('/verify-email');
        return {
          success: true,
          requiresEmailVerification: true,
          message:
            'Account created! Please check your email and click the confirmation link to activate your church workspace.',
        };
      }

      const finalized = await finalizePendingRegistration(data.session, pendingDraft);
      if (!finalized.success) {
        navigate('/verify-email');
        return {
          success: false,
          message: finalized.message,
        };
      }

      return {
        success: true,
        message: finalized.message,
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred during registration.';
      return { success: false, message };
    }
  };

  const resendConfirmationEmail = async (emailOverride?: string) => {
    const targetEmail = (emailOverride || pendingRegistration?.email || authUser?.email || '')
      .trim()
      .toLowerCase();

    if (!targetEmail) {
      return { success: false, message: 'No email address is available to resend confirmation.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    try {
      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/verify-email` : undefined;

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: { emailRedirectTo },
      });

      if (error) {
        return { success: false, message: error.message };
      }

      return {
        success: true,
        message: `Confirmation email resent to ${targetEmail}. Please check your inbox and spam folder.`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Failed to resend confirmation email.',
      };
    }
  };

  const refreshAuthSession = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        return { success: false, message: error.message };
      }
      if (!data.session) {
        return {
          success: false,
          message:
            'Your email has not been confirmed in this browser session yet. Click the link in your email or sign in after confirming.',
        };
      }

      const loaded = await loadAuthorizedUserContext(data.session);
      const pending = pendingRegistrationRef.current;

      if (
        loaded.user &&
        !loaded.user.isPlatformSuperAdmin &&
        !loaded.user.membership &&
        pending &&
        pending.email.toLowerCase() === loaded.user.email.toLowerCase()
      ) {
        return await finalizePendingRegistration(data.session, pending);
      }

      if (loaded.user?.membership) {
        navigate(`/app/${loaded.user.membership.churchSlug}`);
        return { success: true, message: 'Workspace ready.' };
      }

      return {
        success: true,
        message: 'Email session verified. Complete your church setup below.',
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Failed to refresh session.',
      };
    }
  };

  const retryPendingRegistration = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }
    const pending = pendingRegistrationRef.current;
    if (!pending) {
      return { success: false, message: 'No pending church registration found.' };
    }

    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) {
      return {
        success: false,
        message: 'Please confirm your email and sign in before retrying church creation.',
      };
    }

    return await finalizePendingRegistration(data.session, pending);
  };

  const completeRegistrationFromSession = async (input: {
    adminFullName: string;
    churchName: string;
    phone?: string;
  }) => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user?.email) {
      return {
        success: false,
        message: 'An authenticated, confirmed session is required to register a church.',
      };
    }

    const draft: PendingChurchRegistration = {
      email: data.session.user.email.toLowerCase(),
      adminFullName: input.adminFullName.trim(),
      churchName: input.churchName.trim(),
      phone: input.phone?.trim() || undefined,
      createdAt: new Date().toISOString(),
      status: 'ready_to_finalize',
    };

    setPendingRegistration(draft);
    return await finalizePendingRegistration(data.session, draft);
  };

  const clearPendingRegistration = () => {
    setPendingRegistration(null);
    setRegistrationFinalizationError(null);
  };

  const verifyEmail = (_code: string) => {
    return {
      success: false,
      message: 'Verification is handled via your Supabase confirmation email link.',
    };
  };

  const resendVerificationCode = () => {
    void resendConfirmationEmail();
  };

  const completeOnboarding = (_updates: {
    defaultServiceStartTime: string;
    defaultDoorsOpenTime: string;
    location?: string;
    serviceTimings?: ChurchServiceTiming[];
  }) => {
    const slug = authUser?.membership?.churchSlug || '';
    if (slug) {
      navigate(`/app/${slug}`);
      return { success: true, redirectPath: `/app/${slug}` };
    }
    return { success: false, redirectPath: '/verify-email' };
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

  const signOut = async () => {
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) {
          console.error('[Supabase Auth] Sign out error:', error.message);
        }
      }
    } finally {
      setAuthUser(null);
      setAuthorizedChurch(null);
      setAuthContextError(null);
      setPendingVerification(null);
      setRegistrationFinalizationError(null);
      setDbMembers([]);
      setDbServiceGroups([]);
      membersRef.current = [];
      setMembersError(null);
      setAllMembers([]);
      setAllGroups([]);
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
      navigate('/sign-out');
    }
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
        targetAttendance: Math.max(members.filter(m => m.isActive).length, 50),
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
      targetAttendance: Math.max(members.filter(m => m.isActive).length, 50),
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

      void bulkAssignMembers(
        groupMembers.map(m => m.id),
        targetReassignGroupId
      );
      setAllAttendanceRecords(prev =>
        prev.map(r =>
          r.groupId === groupId
            ? { ...r, groupId: targetReassignGroupId, groupName: targetName }
            : r
        )
      );
    }

    setDbServiceGroups(prev => prev.filter(g => g.id !== groupId));
    setAllGroups(prev => prev.filter(g => g.id !== groupId));
    return {
      success: true,
      message: 'Service group deleted and members reassigned successfully.',
    };
  };

  const canManageChurchMembers = useCallback((): boolean => {
    if (!authUser || !authorizedWorkspaceChurchId) return false;
    if (authUser.isPlatformSuperAdmin) return true;
    return Boolean(
      authUser.role === 'church_admin' &&
        authUser.membership?.status === 'active' &&
        authorizedChurch?.status !== 'suspended' &&
        authUser.membership.churchId === authorizedWorkspaceChurchId
    );
  }, [authUser, authorizedWorkspaceChurchId, authorizedChurch]);

  const assignMemberToGroup = async (
    memberId: string,
    targetGroupId: string | null,
    roleInGroup?: ChurchMember['roleInGroup']
  ): Promise<{ success: boolean; message: string }> => {
    if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can assign members to groups.',
      };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const validGroupIds = new Set(serviceGroups.map(g => g.id));
    const normalizedGroupId = toNullableUuid(targetGroupId, validGroupIds);
    if (targetGroupId && targetGroupId.trim() !== '' && !normalizedGroupId) {
      return {
        success: false,
        message: 'Selected service group is not a valid Supabase group for this church.',
      };
    }

    const targetGroup = normalizedGroupId
      ? serviceGroups.find(g => g.id === normalizedGroupId)
      : undefined;

    const patch: Record<string, unknown> = {
      group_id: normalizedGroupId,
      updated_at: new Date().toISOString(),
    };
    if (roleInGroup) {
      patch.role_in_group = roleInGroup;
    }

    const { data, error } = await supabase
      .from('members')
      .update(patch)
      .eq('id', memberId)
      .eq('church_id', authorizedWorkspaceChurchId)
      .select(MEMBER_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      const msg = error?.message || 'Unable to update member group assignment.';
      return { success: false, message: msg };
    }

    const updatedMember = mapDbMemberToChurchMember(data);
    setDbMembers(prev => {
      const next = prev.map(m => (m.id === updatedMember.id ? updatedMember : m));
      membersRef.current = next;
      return next;
    });
    if (authUser?.isPlatformSuperAdmin) {
      setAllMembers(prev => prev.map(m => (m.id === updatedMember.id ? updatedMember : m)));
    }

    setAllAttendanceRecords(prev =>
      prev.map(r =>
        r.memberId === memberId
          ? {
              ...r,
              groupId: normalizedGroupId || 'general',
              groupName: targetGroup?.name || 'General Congregation',
            }
          : r
      )
    );

    return {
      success: true,
      message: `${updatedMember.fullName} assigned to ${targetGroup?.name || 'General Congregation'}.`,
    };
  };

  const bulkAssignMembers = async (
    memberIds: string[],
    targetGroupId: string | null
  ): Promise<{ success: boolean; message: string }> => {
    if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can bulk assign members.',
      };
    }
    if (memberIds.length === 0) {
      return { success: false, message: 'No members selected for assignment.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const validGroupIds = new Set(serviceGroups.map(g => g.id));
    const normalizedGroupId = toNullableUuid(targetGroupId, validGroupIds);
    if (targetGroupId && targetGroupId.trim() !== '' && !normalizedGroupId) {
      return {
        success: false,
        message: 'Selected service group is not a valid Supabase group for this church.',
      };
    }

    const targetGroup = normalizedGroupId
      ? serviceGroups.find(g => g.id === normalizedGroupId)
      : undefined;

    const { data, error } = await supabase
      .from('members')
      .update({
        group_id: normalizedGroupId,
        updated_at: new Date().toISOString(),
      })
      .in('id', memberIds)
      .eq('church_id', authorizedWorkspaceChurchId)
      .select(MEMBER_SELECT_COLUMNS);

    if (error) {
      return { success: false, message: error.message };
    }

    const updatedMap = new Map((data || []).map(row => [row.id, mapDbMemberToChurchMember(row)]));
    setDbMembers(prev => {
      const next = prev.map(m => updatedMap.get(m.id) || m);
      membersRef.current = next;
      return next;
    });
    if (authUser?.isPlatformSuperAdmin) {
      setAllMembers(prev => prev.map(m => updatedMap.get(m.id) || m));
    }

    const idSet = new Set(memberIds);
    setAllAttendanceRecords(prev =>
      prev.map(r =>
        idSet.has(r.memberId)
          ? {
              ...r,
              groupId: normalizedGroupId || 'general',
              groupName: targetGroup?.name || 'General Congregation',
            }
          : r
      )
    );

    return {
      success: true,
      message: `${updatedMap.size} member(s) assigned to ${targetGroup?.name || 'General Congregation'}.`,
    };
  };

  const updateGroupCallTime = (groupId: string, callMinutes: number) => {
    setDbServiceGroups(prev =>
      prev.map(g => (g.id === groupId ? { ...g, callTimeMinutesBefore: callMinutes } : g))
    );
    setAllGroups(prev =>
      prev.map(g => (g.id === groupId ? { ...g, callTimeMinutesBefore: callMinutes } : g))
    );
  };

  // Member Management (Supabase-backed, church-scoped)
  const addMember = async (
    input: CreateMemberInput
  ): Promise<{ success: boolean; member?: ChurchMember; message: string }> => {
    if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can register new members.',
      };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const trimmedName = input.fullName.trim();
    if (!trimmedName) {
      return { success: false, message: 'Member full name is required.' };
    }

    const validGroupIds = new Set(serviceGroups.map(g => g.id));
    const normalizedGroupId = toNullableUuid(input.groupId, validGroupIds);
    if (input.groupId && input.groupId.trim() !== '' && !normalizedGroupId) {
      return {
        success: false,
        message: 'Selected service group is not a valid Supabase group for this church.',
      };
    }

    const insertPayload = {
      church_id: authorizedWorkspaceChurchId,
      // Omit member_code so the Supabase database trigger generates KT-000001 per church
      full_name: trimmedName,
      preferred_name: input.preferredName?.trim() || null,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() ? input.email.trim().toLowerCase() : null,
      group_id: normalizedGroupId,
      role_in_group: input.roleInGroup || 'Member',
      joined_date: new Date().toISOString().split('T')[0],
      is_active: true,
      notes: input.notes?.trim() || null,
    };

    try {
      const { data, error } = await supabase
        .from('members')
        .insert(insertPayload)
        .select(MEMBER_SELECT_COLUMNS)
        .single();

      if (error || !data) {
        return {
          success: false,
          message: error?.message || 'Unable to create member record.',
        };
      }

      const created = mapDbMemberToChurchMember(data);
      setDbMembers(prev => {
        const next = [...prev, created].sort((a, b) => a.fullName.localeCompare(b.fullName));
        membersRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllMembers(prev => [...prev, created]);
      }

      return {
        success: true,
        member: created,
        message: `${created.fullName} registered (${created.memberCode}).`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Unexpected error adding member.',
      };
    }
  };

  const updateMember = async (
    updates: UpdateMemberInput
  ): Promise<{ success: boolean; member?: ChurchMember; message: string }> => {
    if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can edit member profiles.',
      };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const existingMember = membersRef.current.find(
      m => m.id === updates.id && m.churchId === authorizedWorkspaceChurchId
    );
    if (!existingMember) {
      return { success: false, message: 'Member record not found in your authorized church.' };
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (updates.fullName !== undefined) {
      const trimmed = updates.fullName.trim();
      if (!trimmed) {
        return { success: false, message: 'Member full name cannot be empty.' };
      }
      patch.full_name = trimmed;
    }

    if (updates.preferredName !== undefined) {
      patch.preferred_name = updates.preferredName?.trim() || null;
    }

    if (updates.phone !== undefined) {
      patch.phone = updates.phone?.trim() || null;
    }

    if (updates.email !== undefined) {
      patch.email = updates.email?.trim() ? updates.email.trim().toLowerCase() : null;
    }

    if (updates.groupId !== undefined) {
      const validGroupIds = new Set(serviceGroups.map(g => g.id));
      const normalizedGroupId = toNullableUuid(updates.groupId, validGroupIds);
      if (updates.groupId && updates.groupId.trim() !== '' && !normalizedGroupId) {
        return {
          success: false,
          message: 'Selected service group is not a valid Supabase group for this church.',
        };
      }
      patch.group_id = normalizedGroupId;
    }

    if (updates.roleInGroup !== undefined) {
      patch.role_in_group = updates.roleInGroup;
    }

    if (typeof updates.isActive === 'boolean') {
      patch.is_active = updates.isActive;
    }

    if (updates.notes !== undefined) {
      patch.notes = updates.notes?.trim() || null;
    }

    try {
      const { data, error } = await supabase
        .from('members')
        .update(patch)
        .eq('id', updates.id)
        .eq('church_id', authorizedWorkspaceChurchId)
        .select(MEMBER_SELECT_COLUMNS)
        .single();

      if (error || !data) {
        return {
          success: false,
          message: error?.message || 'Unable to update member details.',
        };
      }

      const updatedMember = mapDbMemberToChurchMember(data);
      setDbMembers(prev => {
        const next = prev
          .map(m => (m.id === updatedMember.id ? updatedMember : m))
          .sort((a, b) => a.fullName.localeCompare(b.fullName));
        membersRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllMembers(prev => prev.map(m => (m.id === updatedMember.id ? updatedMember : m)));
      }

      const groupName = updatedMember.groupId
        ? serviceGroups.find(g => g.id === updatedMember.groupId)?.name || 'General Congregation'
        : 'General Congregation';

      setAllAttendanceRecords(prev =>
        prev.map(r =>
          r.memberId === updatedMember.id
            ? {
                ...r,
                memberName: updatedMember.fullName,
                memberCode: updatedMember.memberCode,
                groupId: updatedMember.groupId || 'general',
                groupName,
              }
            : r
        )
      );

      return {
        success: true,
        member: updatedMember,
        message: `${updatedMember.fullName}'s profile updated.`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Unexpected error updating member.',
      };
    }
  };

  const setMemberActiveStatus = async (
    memberId: string,
    isActive: boolean
  ): Promise<{ success: boolean; member?: ChurchMember; message: string }> => {
    if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can change member active status.',
      };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase
        .from('members')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString(),
        })
        .eq('id', memberId)
        .eq('church_id', authorizedWorkspaceChurchId)
        .select(MEMBER_SELECT_COLUMNS)
        .single();

      if (error || !data) {
        return {
          success: false,
          message: error?.message || 'Unable to update member status.',
        };
      }

      const updatedMember = mapDbMemberToChurchMember(data);
      setDbMembers(prev => {
        const next = prev.map(m => (m.id === updatedMember.id ? updatedMember : m));
        membersRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllMembers(prev => prev.map(m => (m.id === updatedMember.id ? updatedMember : m)));
      }

      return {
        success: true,
        member: updatedMember,
        message: isActive
          ? `${updatedMember.fullName} has been reactivated.`
          : `${updatedMember.fullName} has been deactivated. Historical attendance records are preserved.`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Unexpected error updating member status.',
      };
    }
  };

  // Sessions Management
  const createSession = (sessionData: Omit<ServiceSession, 'id' | 'churchId'>): ServiceSession => {
    const churchId = activeChurch?.id || authorizedWorkspaceChurchId || '';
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
      memberOverride?: ChurchMember;
    }
  ) => {
    const member =
      options?.memberOverride ||
      membersRef.current.find(m => m.id === memberId && m.churchId === activeChurch?.id) ||
      members.find(m => m.id === memberId);

    if (!member) {
      return { success: false, message: 'Member record not found in this church workspace.' };
    }

    if (!member.isActive) {
      return {
        success: false,
        message: `${member.fullName} is currently inactive and cannot be checked in.`,
      };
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

    const group = member.groupId ? serviceGroups.find(g => g.id === member.groupId) : undefined;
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
      groupId: member.groupId || 'general',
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
    localStorage.removeItem(STORAGE_KEYS.SESSIONS);
    localStorage.removeItem(STORAGE_KEYS.ATTENDANCE);
    localStorage.removeItem(STORAGE_KEYS.AI_REPORT);
    setAllSessions(INITIAL_SESSIONS);
    setCurrentSessionId(INITIAL_SESSIONS[0].id);
    setAllAttendanceRecords(getInitialAttendanceRecords());
    setAiReport(null);
    setPendingVerification(null);
    if (authorizedWorkspaceChurchId) {
      void fetchChurchWorkspaceDirectory(authorizedWorkspaceChurchId);
    }
  };

  return (
    <ChurchContext.Provider
      value={{
        currentPath,
        navigate,

        authUser,
        isAuthenticated,
        isAuthLoading,
        authContextError,
        userRole,
        isSuperAdmin,
        isChurchAdmin,
        isAttendanceOfficer,
        pendingVerification,
        pendingRegistration,
        isFinalizingRegistration,
        registrationFinalizationError,
        resetTargetEmail,

        signIn,
        registerChurch,
        resendConfirmationEmail,
        refreshAuthSession,
        retryPendingRegistration,
        completeRegistrationFromSession,
        clearPendingRegistration,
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
        isMembersLoading,
        membersError,
        refreshMembers,
        addMember,
        updateMember,
        setMemberActiveStatus,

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
