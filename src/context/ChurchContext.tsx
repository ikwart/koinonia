import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import {
  ServiceGroup,
  ServiceSession,
  ChurchMember,
  AttendanceRecord,
  PunctualityStatus,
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
  CustomMemberSection,
  CustomMemberSectionOption,
  MemberSectionAssignment,
} from '../types/church';
import {
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_CHURCHES,
  INITIAL_AUTH_ACCOUNTS,
  INITIAL_SESSIONS,
  HISTORICAL_SUNDAYS,
  getInitialAttendanceRecords,
  calculatePunctuality,
} from '../data/seedData';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, supabaseConfigError } from '../lib/supabase';
import {
  isSafeImageSrc,
  resolveMemberAvatarSrc,
  saveLocalMemberAvatar,
} from '../lib/imageUpload';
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

export interface OfficerInvitationDetails {
  churchName: string;
  churchSlug: string;
  assignedStation: string;
  role: string;
  invitedEmail: string;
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
  isInviteCallbackFlow: boolean;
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
  updateAccountPassword: (newPassword: string) => Promise<{ success: boolean; message: string }>;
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
  ) => Promise<{ success: boolean; message: string; timing?: ChurchServiceTiming; session?: ServiceSession }>;
  updateChurchTiming: (
    churchId: string,
    timing: ChurchServiceTiming
  ) => { success: boolean; message: string };
  deleteChurchTiming: (
    churchId: string,
    timingId: string
  ) => { success: boolean; message: string };
  setPrimaryChurchTiming: (churchId: string, timingId: string) => void;
  startSessionFromTiming: (
    timingId: string,
    date?: string
  ) => Promise<{ success: boolean; session?: ServiceSession; message: string }>;

  // Super Admin Platform Management
  platformSettings: PlatformSettings;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => void;
  updateChurchStatus: (churchId: string, status: ChurchAccountStatus) => void;
  allMembers: ChurchMember[];
  allAttendanceRecords: AttendanceRecord[];
  allGroups: ServiceGroup[];

  // Attendance Officers (Server-backed, Church Admin only)
  officers: AttendanceOfficer[];
  isOfficersLoading: boolean;
  officersError: string | null;
  refreshOfficers: () => Promise<void>;
  inviteOfficer: (input: {
    fullName: string;
    email: string;
    assignedStation: string;
  }) => Promise<{ success: boolean; message: string; officer?: AttendanceOfficer }>;
  resendOfficerInvitation: (membershipId: string) => Promise<{ success: boolean; message: string }>;
  deactivateOfficer: (membershipId: string) => Promise<{ success: boolean; message: string }>;
  reactivateOfficer: (membershipId: string) => Promise<{ success: boolean; message: string }>;
  updateOfficerStation: (
    membershipId: string,
    assignedStation: string
  ) => Promise<{ success: boolean; message: string }>;
  inspectPendingOfficerInvitation: () => Promise<{
    success: boolean;
    hasPending: boolean;
    alreadyMember?: boolean;
    invitation?: OfficerInvitationDetails;
    existingMembership?: {
      churchName: string;
      churchSlug: string;
      role: string;
      status: string;
    };
    message?: string;
  }>;
  acceptOfficerInvitation: () => Promise<{
    success: boolean;
    message: string;
    churchSlug?: string;
  }>;

  // Scoped Groups (for active church)
  serviceGroups: ServiceGroup[];
  ensureServiceGroup: (groupData: {
    name: string;
    category?: ServiceGroup['category'];
    description?: string;
    leadName?: string;
    leadPhone?: string;
    callTimeMinutesBefore?: number;
    colorTheme?: string;
    accentHex?: string;
    meetingFrequency?: string;
  }) => Promise<{ success: boolean; group?: ServiceGroup; message: string }>;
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

  // Scoped Custom Member Sections (Supabase-backed per church)
  memberSections: CustomMemberSection[];
  isSectionsLoading: boolean;
  sectionsError: string | null;
  createMemberSection: (
    name: string,
    options: string[]
  ) => Promise<{ success: boolean; section?: CustomMemberSection; message: string }>;
  addOptionToMemberSection: (
    sectionIdOrName: string,
    optionInput: string
  ) => Promise<{
    success: boolean;
    section?: CustomMemberSection;
    addedOptions?: CustomMemberSectionOption[];
    message: string;
  }>;
  updateMemberSection: (
    sectionId: string,
    newName: string
  ) => Promise<{ success: boolean; section?: CustomMemberSection; message: string }>;
  updateMemberSectionOption: (
    sectionId: string,
    optionId: string,
    newName: string
  ) => Promise<{ success: boolean; option?: CustomMemberSectionOption; message: string }>;
  removeMemberSection: (
    sectionIdOrName: string
  ) => Promise<{ success: boolean; message: string }>;
  removeMemberSectionOption: (
    sectionId: string,
    optionId: string
  ) => Promise<{ success: boolean; message: string }>;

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
  createSession: (
    sessionData: Omit<ServiceSession, 'id' | 'churchId'>
  ) => Promise<{ success: boolean; session?: ServiceSession; message: string }>;
  attendanceRecords: AttendanceRecord[];
  todayRecords: AttendanceRecord[];
  isAttendanceLoading: boolean;
  attendanceError: string | null;
  refreshAttendance: () => Promise<void>;
  checkInMember: (
    memberId: string,
    options?: {
      customTimeStr?: string;
      method?: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Attendance Officer';
      notes?: string;
      memberOverride?: ChurchMember;
    }
  ) => Promise<{ success: boolean; record?: AttendanceRecord; message: string }>;
  undoCheckIn: (recordId: string) => Promise<{ success: boolean; message: string }>;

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
  aiReportError: string | null;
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
  MEMBER_SECTIONS: 'koinonia_church_member_sections_v1',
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

export const STANDARD_SERVICE_GROUP_PRESETS: Array<{
  presetKey: string;
  name: string;
  category: ServiceGroup['category'];
  description: string;
  callTimeMinutesBefore: number;
  colorTheme: string;
  accentHex: string;
}> = [
  {
    presetKey: 'preset:praise-and-worship',
    name: 'Praise and Worship',
    category: 'worship',
    description: 'Vocalists, choir, instrumentalists, and worship leading team.',
    callTimeMinutesBefore: 45,
    colorTheme: 'indigo',
    accentHex: '#4F46E5',
  },
  {
    presetKey: 'preset:ushers',
    name: 'Ushers',
    category: 'hospitality',
    description: 'Sanctuary welcoming, seating guidance, offering, and order.',
    callTimeMinutesBefore: 45,
    colorTheme: 'blue',
    accentHex: '#2563EB',
  },
  {
    presetKey: 'preset:administration',
    name: 'Administration',
    category: 'pastoral',
    description: 'Church office, coordination, member records, and service operations.',
    callTimeMinutesBefore: 30,
    colorTheme: 'slate',
    accentHex: '#475569',
  },
  {
    presetKey: 'preset:media',
    name: 'Media',
    category: 'technical',
    description: 'Audio engineering, projection, livestream, cameras, and lighting.',
    callTimeMinutesBefore: 60,
    colorTheme: 'sky',
    accentHex: '#0284C7',
  },
  {
    presetKey: 'preset:transportation-and-logistics',
    name: 'Transportation and Logistics',
    category: 'outreach',
    description: 'Church shuttle transport, parking coordination, and equipment logistics.',
    callTimeMinutesBefore: 45,
    colorTheme: 'emerald',
    accentHex: '#059669',
  },
];

const MEMBER_SELECT_COLUMNS =
  'id, church_id, member_code, full_name, preferred_name, phone, email, group_id, role_in_group, joined_date, date_of_birth, avatar_seed, is_active, notes, created_at, updated_at';

const VALID_GROUP_ROLES: ChurchMember['roleInGroup'][] = [
  'Member',
  'Leader',
  'Assistant',
  'Pastor',
  'Other',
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

function sanitizeMetaValue(val: string | null | undefined): string | null {
  if (!val) return null;
  const cleaned = val
    .replace(/[\r\n]+/g, ', ')
    .replace(/[[\]]/g, '')
    .trim();
  return cleaned || null;
}

function sanitizeSectionToken(val: string | null | undefined): string | null {
  if (!val) return null;
  const cleaned = val
    .replace(/[\r\n]+/g, ' ')
    .replace(/[[\]=]/g, '')
    .trim();
  return cleaned || null;
}

function normalizeIsoDate(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = String(val).trim().split('T')[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return trimmed;
}

function decodeMemberMeta(
  dbPhone: string | null | undefined,
  dbNotes: string | null | undefined
): {
  whatsappNumber: string | null;
  phone: string | null;
  residentialAddress: string | null;
  dateOfBirth: string | null;
  customSections: Record<string, string>;
  notes: string | null;
  hasLegacyDobTag: boolean;
  hasLegacySectionTags: boolean;
} {
  const rawNotes = dbNotes || '';
  let whatsappNumber: string | null = null;
  let otherPhone: string | null = null;
  let residentialAddress: string | null = null;
  let dateOfBirth: string | null = null;
  let hasLegacyDobTag = false;
  let hasLegacySectionTags = false;
  const customSections: Record<string, string> = {};
  const remainingLines: string[] = [];

  for (const line of rawNotes.split(/\r?\n/)) {
    const trimmed = line.trim();
    const waMatch = trimmed.match(/^\[WhatsApp:\s*(.+)\]$/i);
    if (waMatch) {
      whatsappNumber = waMatch[1].trim() || null;
      continue;
    }
    const phoneMatch = trimmed.match(/^\[Other Phone:\s*(.+)\]$/i);
    if (phoneMatch) {
      otherPhone = phoneMatch[1].trim() || null;
      continue;
    }
    const addrMatch = trimmed.match(/^\[Address:\s*(.+)\]$/i);
    if (addrMatch) {
      residentialAddress = addrMatch[1].trim() || null;
      continue;
    }
    const dobMatch = trimmed.match(/^\[DOB:\s*(.+)\]$/i);
    if (dobMatch) {
      hasLegacyDobTag = true;
      dateOfBirth = normalizeIsoDate(dobMatch[1].trim()) || dobMatch[1].trim() || null;
      continue;
    }
    const sectionMatch = trimmed.match(/^\[Section:\s*(.+?)\s*=\s*(.+)\]$/i);
    if (sectionMatch) {
      hasLegacySectionTags = true;
      const secKey = sectionMatch[1].trim();
      const secVal = sectionMatch[2].trim();
      if (secKey && secVal) {
        customSections[secKey] = secVal;
      }
      continue;
    }
    remainingLines.push(line);
  }

  const resolvedPhone =
    otherPhone !== null ? otherPhone : whatsappNumber === null ? dbPhone?.trim() || null : null;
  const cleanNotes = remainingLines.join('\n').trim() || null;

  return {
    whatsappNumber,
    phone: resolvedPhone,
    residentialAddress,
    dateOfBirth,
    customSections,
    notes: cleanNotes,
    hasLegacyDobTag,
    hasLegacySectionTags,
  };
}

function encodeMemberMeta(fields: {
  whatsappNumber?: string | null;
  phone?: string | null;
  residentialAddress?: string | null;
  notes?: string | null;
  preserveLegacyDob?: string | null;
  preserveLegacySections?: Record<string, string> | null;
}): { dbPhone: string | null; dbNotes: string | null } {
  const wa = sanitizeMetaValue(fields.whatsappNumber);
  const otherPhone = sanitizeMetaValue(fields.phone);
  const address = sanitizeMetaValue(fields.residentialAddress);

  const cleanUserNotes = (fields.notes || '')
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trim();
      return (
        !/^\[WhatsApp:\s*.+\]$/i.test(t) &&
        !/^\[Other Phone:\s*.+\]$/i.test(t) &&
        !/^\[Address:\s*.+\]$/i.test(t) &&
        !/^\[DOB:\s*.+\]$/i.test(t) &&
        !/^\[Section:\s*.+?\s*=\s*.+\]$/i.test(t)
      );
    })
    .join('\n')
    .trim();

  const metaLines: string[] = [];
  if (wa) metaLines.push(`[WhatsApp: ${wa}]`);
  if (otherPhone) metaLines.push(`[Other Phone: ${otherPhone}]`);
  if (address) metaLines.push(`[Address: ${address}]`);

  // Only retain unmigrated legacy tags if explicitly requested (never for new writes)
  const legacyDob = normalizeIsoDate(fields.preserveLegacyDob);
  if (legacyDob) {
    metaLines.push(`[DOB: ${legacyDob}]`);
  }
  if (fields.preserveLegacySections) {
    for (const [rawKey, rawVal] of Object.entries(fields.preserveLegacySections)) {
      const cleanKey = sanitizeSectionToken(rawKey);
      const cleanVal = sanitizeSectionToken(rawVal);
      if (cleanKey && cleanVal) {
        metaLines.push(`[Section: ${cleanKey} = ${cleanVal}]`);
      }
    }
  }

  const dbPhone = wa || otherPhone || null;
  const dbNotes = [cleanUserNotes, metaLines.join('\n')].filter(Boolean).join('\n\n') || null;

  return { dbPhone, dbNotes };
}

function stripVerifiedLegacyMetaFromNotes(
  rawNotes: string | null | undefined,
  options: { stripDob: boolean; stripSections: boolean }
): string | null {
  if (!rawNotes) return null;
  const keptLines = rawNotes.split(/\r?\n/).filter((line) => {
    const t = line.trim();
    if (options.stripDob && /^\[DOB:\s*.+\]$/i.test(t)) return false;
    if (options.stripSections && /^\[Section:\s*.+?\s*=\s*.+\]$/i.test(t)) return false;
    return true;
  });
  return keptLines.join('\n').replace(/\n{3,}/g, '\n\n').trim() || null;
}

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
  date_of_birth?: string | null;
  avatar_seed?: string | null;
  is_active?: boolean | null;
  notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}): ChurchMember {
  const normalizedRoleRaw = row.role_in_group === 'Volunteer' ? 'Other' : row.role_in_group;
  const roleInGroup = VALID_GROUP_ROLES.includes(normalizedRoleRaw as ChurchMember['roleInGroup'])
    ? (normalizedRoleRaw as ChurchMember['roleInGroup'])
    : 'Member';

  const decoded = decodeMemberMeta(row.phone, row.notes);
  const dbDob = normalizeIsoDate(row.date_of_birth);
  const legacyDob = normalizeIsoDate(decoded.dateOfBirth);

  return {
    id: row.id,
    churchId: row.church_id,
    memberCode: row.member_code || '',
    fullName: row.full_name,
    preferredName: row.preferred_name ?? null,
    whatsappNumber: decoded.whatsappNumber,
    phone: decoded.phone,
    email: row.email ?? null,
    residentialAddress: decoded.residentialAddress,
    dateOfBirth: dbDob || legacyDob || null,
    groupId: row.group_id ?? null,
    roleInGroup,
    joinedDate: row.joined_date
      ? String(row.joined_date).split('T')[0]
      : row.created_at
      ? String(row.created_at).split('T')[0]
      : new Date().toISOString().split('T')[0],
    customSections: decoded.customSections,
    sectionAssignments: {},
    avatarSeed: resolveMemberAvatarSrc(row.avatar_seed, row.church_id, row.id),
    isActive: row.is_active !== false,
    notes: decoded.notes,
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

const VALID_PUNCTUALITY_STATUSES: PunctualityStatus[] = [
  'early',
  'on-time',
  'late-mild',
  'late-severe',
];

const VALID_CHECKIN_METHODS: AttendanceRecord['checkInMethod'][] = [
  'Usher Station',
  'Self Kiosk',
  'Barcode Scan',
  'Admin Manual',
  'Attendance Officer',
];

function mapDbSessionToServiceSession(row: {
  id: string;
  church_id: string;
  name?: string | null;
  title?: string | null;
  session_name?: string | null;
  service_date?: string | null;
  session_date?: string | null;
  date?: string | null;
  attendance_date?: string | null;
  start_time?: string | null;
  doors_open_time?: string | null;
  location?: string | null;
  target_attendance?: number | null;
}): ServiceSession {
  const rawDate =
    row.service_date ||
    row.session_date ||
    row.date ||
    row.attendance_date ||
    new Date().toISOString().split('T')[0];

  return {
    id: row.id,
    churchId: row.church_id,
    name: row.name || row.title || row.session_name || 'Sunday Morning Service',
    date: String(rawDate).split('T')[0],
    startTime: row.start_time ? String(row.start_time).slice(0, 5) : '08:00',
    doorsOpenTime: row.doors_open_time ? String(row.doors_open_time).slice(0, 5) : '07:00',
    location: row.location || 'Main Sanctuary',
    targetAttendance: typeof row.target_attendance === 'number' ? row.target_attendance : 50,
  };
}

function mapDbAttendanceToRecord(row: {
  id: string;
  church_id: string;
  member_id: string;
  session_id: string;
  group_id?: string | null;
  member_name?: string | null;
  member_code?: string | null;
  group_name?: string | null;
  attendance_date?: string | null;
  date?: string | null;
  check_in_timestamp?: string | null;
  check_in_time_formatted?: string | null;
  arrival_difference_minutes?: number | null;
  punctuality_status?: string | null;
  check_in_method?: string | null;
  noted?: string | null;
  notes?: string | null;
  created_at?: string | null;
}): AttendanceRecord {
  const rawDate =
    row.attendance_date || row.date || row.created_at || new Date().toISOString().split('T')[0];
  const punctualityStatus = VALID_PUNCTUALITY_STATUSES.includes(
    row.punctuality_status as PunctualityStatus
  )
    ? (row.punctuality_status as PunctualityStatus)
    : 'on-time';
  const checkInMethod = VALID_CHECKIN_METHODS.includes(
    row.check_in_method as AttendanceRecord['checkInMethod']
  )
    ? (row.check_in_method as AttendanceRecord['checkInMethod'])
    : 'Usher Station';

  return {
    id: row.id,
    churchId: row.church_id,
    memberId: row.member_id,
    memberName: row.member_name || '',
    memberCode: row.member_code || '',
    groupId: row.group_id || 'general',
    groupName: row.group_name || 'General Congregation',
    sessionId: row.session_id,
    date: String(rawDate).split('T')[0],
    checkInTimestamp: row.check_in_timestamp || row.created_at || new Date().toISOString(),
    checkInTimeFormatted: row.check_in_time_formatted || '',
    arrivalDifferenceMinutes:
      typeof row.arrival_difference_minutes === 'number'
        ? row.arrival_difference_minutes
        : Number(row.arrival_difference_minutes || 0),
    punctualityStatus,
    checkInMethod,
    notes: row.noted ?? row.notes ?? '',
  };
}

function extractMissingColumnName(message: string): string | null {
  const cacheMatch = message.match(/Could not find the '([^']+)' column/i);
  if (cacheMatch) return cacheMatch[1];
  const pgMatch = message.match(/column "([^"]+)" (?:of relation "[^"]+" )?does not exist/i);
  if (pgMatch) return pgMatch[1];
  return null;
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
  const [isInviteCallbackFlow, setIsInviteCallbackFlow] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const combined = `${window.location.search}${window.location.hash}`;
      return (
        window.location.pathname.startsWith('/accept-invite') ||
        /type=invite|type=magiclink/i.test(combined)
      );
    }
    return false;
  });

  const isInviteUrlParamRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      /type=invite/i.test(`${window.location.search}${window.location.hash}`)
  );

  // SPA Path Routing
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname || '/';
      if (p === '/' && /type=invite|type=magiclink/i.test(`${window.location.search}${window.location.hash}`)) {
        return '/accept-invite';
      }
      return p;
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

  // Legacy localStorage section catalog (read only for verified migration into Supabase)
  const readLegacyLocalSectionsForChurch = useCallback((churchId: string): CustomMemberSection[] => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEMBER_SECTIONS);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object') return [];
      const list = (parsed as Record<string, unknown>)[churchId];
      if (!Array.isArray(list)) return [];
      return list
        .filter((item): item is CustomMemberSection => Boolean(item && typeof item === 'object' && 'name' in item))
        .map((item) => ({
          id: typeof item.id === 'string' ? item.id : '',
          name: String(item.name || '').trim(),
          options: Array.isArray(item.options)
            ? item.options.map((o) => String(o || '').trim()).filter(Boolean)
            : [],
        }))
        .filter((item) => Boolean(item.name));
    } catch {
      return [];
    }
  }, []);

  const clearLegacyLocalSectionsForChurch = useCallback((churchId: string) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEMBER_SECTIONS);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object') return;
      if (!(churchId in parsed)) return;
      delete (parsed as Record<string, unknown>)[churchId];
      if (Object.keys(parsed as Record<string, unknown>).length === 0) {
        localStorage.removeItem(STORAGE_KEYS.MEMBER_SECTIONS);
      } else {
        localStorage.setItem(STORAGE_KEYS.MEMBER_SECTIONS, JSON.stringify(parsed));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  const [officers, setOfficers] = useState<AttendanceOfficer[]>([]);
  const [isOfficersLoading, setIsOfficersLoading] = useState<boolean>(false);
  const [officersError, setOfficersError] = useState<string | null>(null);

  const [allGroups, setAllGroups] = useState<ServiceGroup[]>([]);
  const [allMembers, setAllMembers] = useState<ChurchMember[]>([]);

  const [dbServiceGroups, setDbServiceGroups] = useState<ServiceGroup[]>([]);
  const [dbMembers, setDbMembers] = useState<ChurchMember[]>([]);
  const [dbMemberSections, setDbMemberSections] = useState<Array<{ id: string; churchId: string; name: string; createdAt?: string }>>([]);
  const [dbMemberSectionOptions, setDbMemberSectionOptions] = useState<CustomMemberSectionOption[]>([]);
  const [dbMemberSectionAssignments, setDbMemberSectionAssignments] = useState<MemberSectionAssignment[]>([]);
  const [dbServiceSessions, setDbServiceSessions] = useState<ServiceSession[]>([]);
  const [dbAttendanceRecords, setDbAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isMembersLoading, setIsMembersLoading] = useState<boolean>(false);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [isSectionsLoading, setIsSectionsLoading] = useState<boolean>(false);
  const [sectionsError, setSectionsError] = useState<string | null>(null);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState<boolean>(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const membersRef = useRef<ChurchMember[]>([]);
  const serviceGroupsRef = useRef<ServiceGroup[]>([]);
  const memberSectionsRef = useRef<Array<{ id: string; churchId: string; name: string; createdAt?: string }>>([]);
  const memberSectionOptionsRef = useRef<CustomMemberSectionOption[]>([]);
  const memberSectionAssignmentsRef = useRef<MemberSectionAssignment[]>([]);
  const serviceSessionsRef = useRef<ServiceSession[]>([]);
  const attendanceRecordsRef = useRef<AttendanceRecord[]>([]);
  const sessionEnsurePromiseRef = useRef<Map<string, Promise<ServiceSession | null>>>(new Map());
  const migrationInFlightRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    membersRef.current = dbMembers;
  }, [dbMembers]);
  useEffect(() => {
    serviceGroupsRef.current = dbServiceGroups;
  }, [dbServiceGroups]);
  useEffect(() => {
    memberSectionsRef.current = dbMemberSections;
  }, [dbMemberSections]);
  useEffect(() => {
    memberSectionOptionsRef.current = dbMemberSectionOptions;
  }, [dbMemberSectionOptions]);
  useEffect(() => {
    memberSectionAssignmentsRef.current = dbMemberSectionAssignments;
  }, [dbMemberSectionAssignments]);
  useEffect(() => {
    serviceSessionsRef.current = dbServiceSessions;
  }, [dbServiceSessions]);
  useEffect(() => {
    attendanceRecordsRef.current = dbAttendanceRecords;
  }, [dbAttendanceRecords]);

  const [allSessions, setAllSessions] = useState<ServiceSession[]>(() => {
    return INITIAL_SESSIONS;
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SESSION_ID);
    return saved && UUID_REGEX.test(saved) ? saved : '';
  });

  const [allAttendanceRecords, setAllAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    return [];
  });

  const [aiReport, setAiReport] = useState<AIInsightReport | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AI_REPORT);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as AIInsightReport;
      return parsed && parsed.churchId && UUID_REGEX.test(parsed.churchId) ? parsed : null;
    } catch {
      return null;
    }
  });
  const [aiReportError, setAiReportError] = useState<string | null>(null);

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
    setChurches(prev => {
      const exists = prev.some(c => c.id === workspace.id);
      if (exists) {
        return prev.map(c => (c.id === workspace.id ? { ...c, ...workspace } : c));
      }
      return [...prev, workspace];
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
          const [churchesRes, membersRes, groupsRes, sessionsRes, attendanceRes] = await Promise.all([
            supabase
              .from('churches')
              .select(
                'id, slug, name, email, phone, location, status, admin_name, admin_email, member_count_estimate, created_at'
              ),
            supabase.from('members').select(MEMBER_SELECT_COLUMNS),
            supabase.from('service_groups').select('*'),
            supabase.from('service_sessions').select('*'),
            supabase.from('attendance_records').select('*'),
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
          setAllSessions((sessionsRes.data || []).map(mapDbSessionToServiceSession));
          setAllAttendanceRecords((attendanceRes.data || []).map(mapDbAttendanceToRecord));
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
    localStorage.removeItem(STORAGE_KEYS.OFFICERS);
    localStorage.removeItem(STORAGE_KEYS.MEMBERS);
    localStorage.removeItem(STORAGE_KEYS.GROUPS);
    localStorage.removeItem(STORAGE_KEYS.SESSIONS);
    localStorage.removeItem(STORAGE_KEYS.ATTENDANCE);

    if (!isSupabaseConfigured || !supabase) {
      setAuthUser(null);
      setAuthorizedChurch(null);
      setDbMembers([]);
      setDbServiceGroups([]);
      setDbMemberSections([]);
      setDbMemberSectionOptions([]);
      setDbMemberSectionAssignments([]);
      setDbServiceSessions([]);
      setDbAttendanceRecords([]);
      membersRef.current = [];
      serviceGroupsRef.current = [];
      memberSectionsRef.current = [];
      memberSectionOptionsRef.current = [];
      memberSectionAssignmentsRef.current = [];
      serviceSessionsRef.current = [];
      attendanceRecordsRef.current = [];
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
        setDbMemberSections([]);
        setDbMemberSectionOptions([]);
        setDbMemberSectionAssignments([]);
        setDbServiceSessions([]);
        setDbAttendanceRecords([]);
        membersRef.current = [];
        serviceGroupsRef.current = [];
        memberSectionsRef.current = [];
        memberSectionOptionsRef.current = [];
        memberSectionAssignmentsRef.current = [];
        serviceSessionsRef.current = [];
        attendanceRecordsRef.current = [];
        setMembersError(null);
        setSectionsError(null);
        setAttendanceError(null);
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
      } else if (
        loaded.user &&
        !loaded.user.isPlatformSuperAdmin &&
        !loaded.user.membership &&
        isInviteUrlParamRef.current
      ) {
        setIsInviteCallbackFlow(true);
        navigate('/accept-invite', true);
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
        setDbMemberSections([]);
        setDbMemberSectionOptions([]);
        setDbMemberSectionAssignments([]);
        setDbServiceSessions([]);
        setDbAttendanceRecords([]);
        membersRef.current = [];
        serviceGroupsRef.current = [];
        memberSectionsRef.current = [];
        memberSectionOptionsRef.current = [];
        memberSectionAssignmentsRef.current = [];
        serviceSessionsRef.current = [];
        attendanceRecordsRef.current = [];
        setMembersError(null);
        setSectionsError(null);
        setAttendanceError(null);
        setAllMembers([]);
        setAllGroups([]);
        setAllSessions([]);
        setAllAttendanceRecords([]);
        setOfficers([]);
        setOfficersError(null);
        setIsOfficersLoading(false);
        localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
        localStorage.removeItem(STORAGE_KEYS.OFFICERS);
        localStorage.removeItem(STORAGE_KEYS.SESSION_ID);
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
    if (currentSessionId && UUID_REGEX.test(currentSessionId)) {
      localStorage.setItem(STORAGE_KEYS.SESSION_ID, currentSessionId);
    }
  }, [currentSessionId]);

  useEffect(() => {
    if (aiReport && aiReport.churchId) {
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

  // Clear stale AI insight reports when workspace changes or user logs out
  useEffect(() => {
    setAiReportError(null);
    setAiReport((prev) => {
      if (!prev) return null;
      if (!authorizedWorkspaceChurchId || prev.churchId !== authorizedWorkspaceChurchId) {
        return null;
      }
      return prev;
    });
  }, [authorizedWorkspaceChurchId]);

  const insertServiceSessionInSupabase = useCallback(
    async (
      churchId: string,
      sessionData: Omit<ServiceSession, 'id' | 'churchId'>
    ): Promise<{ success: boolean; session?: ServiceSession; message: string }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const resolvedName = sessionData.name.trim() || 'Sunday Morning Service';
      const resolvedDate = sessionData.date || new Date().toISOString().split('T')[0];

      const payload: Record<string, unknown> = {
        church_id: churchId,
        name: resolvedName,
        service_date: resolvedDate,
        start_time: sessionData.startTime || '08:00',
        doors_open_time: sessionData.doorsOpenTime || '07:00',
        location: sessionData.location?.trim() || 'Main Sanctuary',
        target_attendance: Number(sessionData.targetAttendance) || 50,
      };

      for (let attempt = 0; attempt < 8; attempt++) {
        const { data, error } = await supabase
          .from('service_sessions')
          .insert(payload)
          .select('*')
          .single();

        if (!error && data) {
          const mapped = mapDbSessionToServiceSession(data);
          setDbServiceSessions((prev) => {
            if (prev.some((s) => s.id === mapped.id)) return prev;
            const next = [mapped, ...prev].sort((a, b) =>
              `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`)
            );
            serviceSessionsRef.current = next;
            return next;
          });
          setCurrentSessionId(mapped.id);
          return {
            success: true,
            session: mapped,
            message: `Session "${mapped.name}" created.`,
          };
        }

        const errMsg = error?.message || 'Unable to create service session in Supabase.';
        const missingCol = extractMissingColumnName(errMsg);
        if (missingCol) {
          if (missingCol === 'service_date' && 'service_date' in payload) {
            payload.session_date = payload.service_date;
            delete payload.service_date;
            continue;
          }
          if (missingCol === 'session_date' && 'session_date' in payload) {
            payload.date = payload.session_date;
            delete payload.session_date;
            continue;
          }
          if (missingCol === 'name' && 'name' in payload) {
            payload.title = payload.name;
            delete payload.name;
            continue;
          }
          if (missingCol === 'title' && 'title' in payload) {
            payload.session_name = payload.title;
            delete payload.title;
            continue;
          }
          if (missingCol in payload && missingCol !== 'church_id') {
            delete payload[missingCol];
            continue;
          }
        }

        const notNullMatch = errMsg.match(/null value in column "([^"]+)"/i);
        if (notNullMatch) {
          const nullCol = notNullMatch[1];
          if (
            (nullCol === 'service_date' || nullCol === 'session_date' || nullCol === 'date') &&
            !(nullCol in payload)
          ) {
            payload[nullCol] = resolvedDate;
            continue;
          }
          if (
            (nullCol === 'name' || nullCol === 'title' || nullCol === 'session_name') &&
            !(nullCol in payload)
          ) {
            payload[nullCol] = resolvedName;
            continue;
          }
        }

        console.error('[Supabase] Failed to insert service_sessions row:', errMsg);
        return { success: false, message: errMsg };
      }

      return { success: false, message: 'Unable to create service session in Supabase.' };
    },
    []
  );

  const ensureDefaultSessionForChurch = useCallback(
    async (
      churchId: string,
      preferredSeed?: Partial<Omit<ServiceSession, 'id' | 'churchId'>>
    ): Promise<{ success: boolean; session?: ServiceSession; message: string }> => {
      if (!churchId || !UUID_REGEX.test(churchId) || !isSupabaseConfigured || !supabase) {
        return { success: false, message: 'No valid Supabase church workspace selected.' };
      }

      const today = preferredSeed?.date || new Date().toISOString().split('T')[0];
      const existingInRef = serviceSessionsRef.current.find(
        (s) => s.churchId === churchId && UUID_REGEX.test(s.id) && s.date === today
      );
      if (existingInRef) {
        return { success: true, session: existingInRef, message: 'Active session ready.' };
      }

      const lockKey = `${churchId}:${today}`;
      const inflight = sessionEnsurePromiseRef.current.get(lockKey);
      if (inflight) {
        const awaited = await inflight;
        if (awaited) {
          return { success: true, session: awaited, message: 'Active session ready.' };
        }
      }

      const promise = (async (): Promise<ServiceSession | null> => {
        const { data: existingRows, error: fetchErr } = await supabase
          .from('service_sessions')
          .select('*')
          .eq('church_id', churchId);

        if (!fetchErr && existingRows && existingRows.length > 0) {
          const mapped = existingRows
            .map(mapDbSessionToServiceSession)
            .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
          setDbServiceSessions(mapped);
          serviceSessionsRef.current = mapped;

          const todayExisting = mapped.find((s) => s.date === today) || mapped[0];
          setCurrentSessionId((prev) =>
            prev && mapped.some((s) => s.id === prev) ? prev : todayExisting.id
          );
          return todayExisting;
        }

        const primaryTiming =
          authorizedChurch?.id === churchId
            ? authorizedChurch.serviceTimings?.find((t) => t.isPrimary) ||
              authorizedChurch.serviceTimings?.[0]
            : undefined;

        const insertRes = await insertServiceSessionInSupabase(churchId, {
          name: preferredSeed?.name || primaryTiming?.label || 'Sunday Morning Worship Service',
          date: today,
          startTime:
            preferredSeed?.startTime ||
            primaryTiming?.startTime ||
            authorizedChurch?.defaultServiceStartTime ||
            '08:00',
          doorsOpenTime:
            preferredSeed?.doorsOpenTime ||
            primaryTiming?.doorsOpenTime ||
            authorizedChurch?.defaultDoorsOpenTime ||
            '07:00',
          location:
            preferredSeed?.location ||
            primaryTiming?.location ||
            authorizedChurch?.location ||
            'Main Sanctuary',
          targetAttendance:
            preferredSeed?.targetAttendance ||
            Math.max(membersRef.current.filter((m) => m.isActive).length, 50),
        });

        return insertRes.success && insertRes.session ? insertRes.session : null;
      })();

      sessionEnsurePromiseRef.current.set(lockKey, promise);
      try {
        const createdOrFound = await promise;
        if (createdOrFound) {
          return { success: true, session: createdOrFound, message: 'Active session ready.' };
        }
        return {
          success: false,
          message: 'Unable to initialize an active service session in Supabase.',
        };
      } finally {
        sessionEnsurePromiseRef.current.delete(lockKey);
      }
    },
    [authorizedChurch, insertServiceSessionInSupabase]
  );

  const canManageChurchId = useCallback(
    (churchId: string): boolean => {
      if (!authUser) return false;
      if (authUser.isPlatformSuperAdmin) return true;
      return Boolean(
        authUser.role === 'church_admin' &&
          authUser.membership?.status === 'active' &&
          authorizedChurch?.status !== 'suspended' &&
          authUser.membership.churchId === churchId
      );
    },
    [authUser, authorizedChurch]
  );

  const canManageChurchIdRef = useRef(canManageChurchId);
  useEffect(() => {
    canManageChurchIdRef.current = canManageChurchId;
  }, [canManageChurchId]);

  const mapDbSectionRow = (row: Record<string, unknown>): {
    id: string;
    churchId: string;
    name: string;
    createdAt?: string;
  } => ({
    id: String(row.id || ''),
    churchId: String(row.church_id || ''),
    name: String(row.name ?? row.title ?? '').trim(),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  });

  const mapDbSectionOptionRow = (
    row: Record<string, unknown>,
    fallbackChurchId = ''
  ): CustomMemberSectionOption => ({
    id: String(row.id || ''),
    sectionId: String(row.section_id || ''),
    churchId: String(row.church_id || fallbackChurchId || ''),
    name: String(row.name ?? row.label ?? row.option_name ?? row.value ?? '').trim(),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  });

  const mapDbAssignmentRow = (
    row: Record<string, unknown>,
    fallbackChurchId = ''
  ): MemberSectionAssignment => {
    const memberId = String(row.member_id || '');
    const sectionId = String(row.section_id || '');
    return {
      id: memberId && sectionId ? `${memberId}:${sectionId}` : undefined,
      churchId: String(row.church_id || fallbackChurchId || ''),
      memberId,
      sectionId,
      optionId: String(row.option_id || ''),
      createdAt: row.created_at ? String(row.created_at) : undefined,
    };
  };

  const fetchSectionsOptionsAndAssignments = useCallback(
    async (
      churchId: string,
      memberIds: string[]
    ): Promise<{
      ok: boolean;
      error?: string;
      sections: Array<{ id: string; churchId: string; name: string; createdAt?: string }>;
      options: CustomMemberSectionOption[];
      assignments: MemberSectionAssignment[];
    }> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error: supabaseConfigError || 'Supabase is not configured.',
          sections: [],
          options: [],
          assignments: [],
        };
      }

      const sectionsRes = await supabase
        .from('church_member_sections')
        .select('*')
        .eq('church_id', churchId);

      if (sectionsRes.error) {
        return {
          ok: false,
          error: sectionsRes.error.message,
          sections: [],
          options: [],
          assignments: [],
        };
      }

      const sections = (sectionsRes.data || [])
        .map((r) => mapDbSectionRow(r as Record<string, unknown>))
        .filter((s) => s.id && s.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      const sectionIds = sections.map((s) => s.id);

      let optionsRes = await supabase
        .from('church_member_section_options')
        .select('*')
        .eq('church_id', churchId);

      if (
        optionsRes.error &&
        /column .*church_id.* does not exist|schema cache/i.test(optionsRes.error.message)
      ) {
        if (sectionIds.length > 0) {
          optionsRes = await supabase
            .from('church_member_section_options')
            .select('*')
            .in('section_id', sectionIds);
        }
      }

      if (
        optionsRes.error &&
        !(
          sectionIds.length === 0 &&
          /column .*church_id.* does not exist|schema cache/i.test(optionsRes.error.message)
        )
      ) {
        return {
          ok: false,
          error: optionsRes.error.message,
          sections,
          options: [],
          assignments: [],
        };
      }
      const optionsData = (
        optionsRes.error ? [] : optionsRes.data || []
      ) as Record<string, unknown>[];
      const options = optionsData
        .map((r) => mapDbSectionOptionRow(r, churchId))
        .filter((o) => o.id && o.sectionId && o.name)
        .sort((a, b) => a.name.localeCompare(b.name));

      const assignmentsRes = await supabase
        .from('member_section_assignments')
        .select('church_id, member_id, section_id, option_id, created_at')
        .eq('church_id', churchId);

      if (assignmentsRes.error) {
        return {
          ok: false,
          error: assignmentsRes.error.message,
          sections,
          options,
          assignments: [],
        };
      }

      const memberIdSet = new Set(memberIds);
      const assignmentsData = (assignmentsRes.data || []) as Record<string, unknown>[];
      const assignments = assignmentsData
        .map((r) => mapDbAssignmentRow(r, churchId))
        .filter(
          (a) =>
            a.churchId === churchId &&
            Boolean(a.memberId) &&
            Boolean(a.sectionId) &&
            Boolean(a.optionId) &&
            (memberIdSet.size === 0 || memberIdSet.has(a.memberId))
        );

      return { ok: true, sections, options, assignments };
    },
    []
  );

  const insertSectionRowInSupabase = useCallback(
    async (
      churchId: string,
      cleanName: string
    ): Promise<{
      ok: boolean;
      section?: { id: string; churchId: string; name: string; createdAt?: string };
      error?: string;
    }> => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

      const payload: Record<string, unknown> = {
        church_id: churchId,
        name: cleanName,
      };

      for (let attempt = 0; attempt < 5; attempt++) {
        const res = await supabase
          .from('church_member_sections')
          .insert(payload)
          .select('*')
          .single();

        if (!res.error && res.data) {
          return { ok: true, section: mapDbSectionRow(res.data as Record<string, unknown>) };
        }

        const msg = res.error?.message || 'Unable to create member section.';
        if (res.error?.code === '23505' || /duplicate key|unique constraint/i.test(msg)) {
          const existingRes = await supabase
            .from('church_member_sections')
            .select('*')
            .eq('church_id', churchId);
          const match = (existingRes.data || [])
            .map((r) => mapDbSectionRow(r as Record<string, unknown>))
            .find((s) => s.name.toLowerCase() === cleanName.toLowerCase());
          if (match) return { ok: true, section: match };
        }

        const missingCol = extractMissingColumnName(msg);
        if (missingCol === 'name' && 'name' in payload) {
          payload.title = payload.name;
          delete payload.name;
          continue;
        }
        const notNullCol = msg.match(/null value in column "([^"]+)"/i)?.[1];
        if (notNullCol === 'slug' && !('slug' in payload)) {
          payload.slug = slugify(cleanName);
          continue;
        }
        return { ok: false, error: msg };
      }

      return { ok: false, error: 'Unable to create member section.' };
    },
    []
  );

  const insertSectionOptionRowInSupabase = useCallback(
    async (
      churchId: string,
      sectionId: string,
      cleanOptionName: string
    ): Promise<{
      ok: boolean;
      option?: CustomMemberSectionOption;
      error?: string;
    }> => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

      const payload: Record<string, unknown> = {
        church_id: churchId,
        section_id: sectionId,
        name: cleanOptionName,
      };

      for (let attempt = 0; attempt < 6; attempt++) {
        const res = await supabase
          .from('church_member_section_options')
          .insert(payload)
          .select('*')
          .single();

        if (!res.error && res.data) {
          return {
            ok: true,
            option: mapDbSectionOptionRow(res.data as Record<string, unknown>, churchId),
          };
        }

        const msg = res.error?.message || 'Unable to create section option.';
        if (res.error?.code === '23505' || /duplicate key|unique constraint/i.test(msg)) {
          const existingRes = await supabase
            .from('church_member_section_options')
            .select('*')
            .eq('section_id', sectionId);
          const match = (existingRes.data || [])
            .map((r) => mapDbSectionOptionRow(r as Record<string, unknown>, churchId))
            .find((o) => o.name.toLowerCase() === cleanOptionName.toLowerCase());
          if (match) return { ok: true, option: match };
        }

        const missingCol = extractMissingColumnName(msg);
        if (missingCol === 'church_id' && 'church_id' in payload) {
          delete payload.church_id;
          continue;
        }
        if (missingCol === 'name' && 'name' in payload) {
          payload.label = payload.name;
          delete payload.name;
          continue;
        }
        if (missingCol === 'label' && 'label' in payload) {
          payload.option_name = payload.label;
          delete payload.label;
          continue;
        }
        if (missingCol === 'option_name' && 'option_name' in payload) {
          payload.value = payload.option_name;
          delete payload.option_name;
          continue;
        }
        const notNullCol = msg.match(/null value in column "([^"]+)"/i)?.[1];
        if (notNullCol === 'slug' && !('slug' in payload)) {
          payload.slug = slugify(cleanOptionName);
          continue;
        }
        return { ok: false, error: msg };
      }

      return { ok: false, error: 'Unable to create section option.' };
    },
    []
  );

  const upsertSingleAssignmentInSupabase = useCallback(
    async (
      churchId: string,
      memberId: string,
      sectionId: string,
      optionId: string,
      existingAssignment?: MemberSectionAssignment
    ): Promise<{ ok: boolean; assignment?: MemberSectionAssignment; error?: string }> => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

      if (
        !UUID_REGEX.test(churchId) ||
        !UUID_REGEX.test(memberId) ||
        !UUID_REGEX.test(sectionId) ||
        !UUID_REGEX.test(optionId)
      ) {
        return {
          ok: false,
          error: 'Invalid church, member, section, or option identifier for assignment.',
        };
      }

      if (existingAssignment) {
        if (existingAssignment.optionId === optionId) {
          return { ok: true, assignment: existingAssignment };
        }

        const updRes = await supabase
          .from('member_section_assignments')
          .update({ option_id: optionId })
          .eq('church_id', churchId)
          .eq('member_id', memberId)
          .eq('section_id', sectionId)
          .select('church_id, member_id, section_id, option_id, created_at')
          .single();

        if (!updRes.error && updRes.data) {
          return {
            ok: true,
            assignment: mapDbAssignmentRow(updRes.data as Record<string, unknown>, churchId),
          };
        }

        return {
          ok: false,
          error: updRes.error?.message || 'Unable to update member section assignment.',
        };
      }

      const payload = {
        church_id: churchId,
        member_id: memberId,
        section_id: sectionId,
        option_id: optionId,
      };

      const upsertRes = await supabase
        .from('member_section_assignments')
        .upsert(payload, { onConflict: 'member_id,section_id' })
        .select('church_id, member_id, section_id, option_id, created_at')
        .single();

      if (!upsertRes.error && upsertRes.data) {
        return {
          ok: true,
          assignment: mapDbAssignmentRow(upsertRes.data as Record<string, unknown>, churchId),
        };
      }

      return {
        ok: false,
        error: upsertRes.error?.message || 'Unable to save member section assignment.',
      };
    },
    []
  );

  const runIdempotentLegacyMigration = useCallback(
    async (
      churchId: string,
      rawMemberRows: Array<Record<string, unknown>>,
      initialSections: Array<{ id: string; churchId: string; name: string; createdAt?: string }>,
      initialOptions: CustomMemberSectionOption[],
      initialAssignments: MemberSectionAssignment[]
    ): Promise<boolean> => {
      if (!supabase || !canManageChurchIdRef.current(churchId)) return false;
      if (migrationInFlightRef.current.has(churchId)) return false;
      migrationInFlightRef.current.add(churchId);

      try {
        let didMutateSupabase = false;
        const workingSections = [...initialSections];
        const workingOptions = [...initialOptions];
        const workingAssignments = [...initialAssignments];

        const ensureWorkingSection = async (
          rawSecName: string
        ): Promise<{ id: string; churchId: string; name: string; createdAt?: string } | null> => {
          const cleanName = sanitizeSectionToken(rawSecName);
          if (!cleanName) return null;
          const existing = workingSections.find(
            (s) => s.name.toLowerCase() === cleanName.toLowerCase()
          );
          if (existing) return existing;
          const created = await insertSectionRowInSupabase(churchId, cleanName);
          if (created.ok && created.section) {
            workingSections.push(created.section);
            didMutateSupabase = true;
            return created.section;
          }
          return null;
        };

        const ensureWorkingOption = async (
          sectionId: string,
          rawOptName: string
        ): Promise<CustomMemberSectionOption | null> => {
          const cleanOpt = sanitizeSectionToken(rawOptName);
          if (!cleanOpt) return null;
          const existing = workingOptions.find(
            (o) => o.sectionId === sectionId && o.name.toLowerCase() === cleanOpt.toLowerCase()
          );
          if (existing) return existing;
          const created = await insertSectionOptionRowInSupabase(churchId, sectionId, cleanOpt);
          if (created.ok && created.option) {
            workingOptions.push(created.option);
            didMutateSupabase = true;
            return created.option;
          }
          return null;
        };

        // 1. Migrate legacy localStorage section definitions & unused options (church-scoped)
        const legacyLocalSections = readLegacyLocalSectionsForChurch(churchId);
        if (legacyLocalSections.length > 0) {
          for (const legacySec of legacyLocalSections) {
            const sec = await ensureWorkingSection(legacySec.name);
            if (!sec) continue;
            for (const legacyOpt of legacySec.options) {
              await ensureWorkingOption(sec.id, legacyOpt);
            }
          }

          // Verify against Supabase before clearing localStorage for this church
          const verifyFetch = await fetchSectionsOptionsAndAssignments(
            churchId,
            rawMemberRows.map((r) => String(r.id || '')).filter(Boolean)
          );
          if (verifyFetch.ok) {
            const allLocalVerified = legacyLocalSections.every((legacySec) => {
              const cleanSecName = sanitizeSectionToken(legacySec.name);
              if (!cleanSecName) return true;
              const dbSec = verifyFetch.sections.find(
                (s) => s.name.toLowerCase() === cleanSecName.toLowerCase()
              );
              if (!dbSec) return false;
              return legacySec.options.every((opt) => {
                const cleanOpt = sanitizeSectionToken(opt);
                if (!cleanOpt) return true;
                return verifyFetch.options.some(
                  (o) =>
                    o.sectionId === dbSec.id && o.name.toLowerCase() === cleanOpt.toLowerCase()
                );
              });
            });

            if (allLocalVerified) {
              clearLegacyLocalSectionsForChurch(churchId);
            }
          }
        }

        // 2. Migrate legacy [DOB: YYYY-MM-DD] and [Section: Name = Option] from members.notes
        for (const row of rawMemberRows) {
          const memberId = String(row.id || '');
          if (!memberId) continue;
          const rawNotes = typeof row.notes === 'string' ? row.notes : null;
          if (!rawNotes) continue;

          const decoded = decodeMemberMeta(
            typeof row.phone === 'string' ? row.phone : null,
            rawNotes
          );
          if (!decoded.hasLegacyDobTag && !decoded.hasLegacySectionTags) continue;

          const existingDbDob = normalizeIsoDate(
            typeof row.date_of_birth === 'string' ? row.date_of_birth : null
          );
          const legacyValidDob = normalizeIsoDate(decoded.dateOfBirth);

          let dobMigratedOrAlreadyInDb = !decoded.hasLegacyDobTag || Boolean(existingDbDob);

          if (!existingDbDob && legacyValidDob) {
            const dobUpd = await supabase
              .from('members')
              .update({
                date_of_birth: legacyValidDob,
                updated_at: new Date().toISOString(),
              })
              .eq('id', memberId)
              .eq('church_id', churchId)
              .select('id, date_of_birth')
              .single();

            if (!dobUpd.error && normalizeIsoDate(dobUpd.data?.date_of_birth) === legacyValidDob) {
              dobMigratedOrAlreadyInDb = true;
              didMutateSupabase = true;
            }
          }

          let sectionsMigratedOrAlreadyInDb = true;
          const sectionEntries = Object.entries(decoded.customSections);
          const expectedSectionIds: string[] = [];

          if (decoded.hasLegacySectionTags && sectionEntries.length > 0) {
            for (const [secName, optName] of sectionEntries) {
              const sec = await ensureWorkingSection(secName);
              if (!sec) {
                sectionsMigratedOrAlreadyInDb = false;
                continue;
              }
              const opt = await ensureWorkingOption(sec.id, optName);
              if (!opt) {
                sectionsMigratedOrAlreadyInDb = false;
                continue;
              }
              expectedSectionIds.push(sec.id);

              const existingAssignment = workingAssignments.find(
                (a) => a.memberId === memberId && a.sectionId === sec.id
              );
              if (!existingAssignment) {
                const insertedAssign = await upsertSingleAssignmentInSupabase(
                  churchId,
                  memberId,
                  sec.id,
                  opt.id
                );
                if (insertedAssign.ok && insertedAssign.assignment) {
                  workingAssignments.push(insertedAssign.assignment);
                  didMutateSupabase = true;
                } else {
                  sectionsMigratedOrAlreadyInDb = false;
                }
              }
            }

            if (sectionsMigratedOrAlreadyInDb && expectedSectionIds.length > 0) {
              // Verify in DB before cleaning legacy [Section: ...] lines from notes
              const verifyAssignRes = await supabase
                .from('member_section_assignments')
                .select('section_id')
                .eq('church_id', churchId)
                .eq('member_id', memberId);

              if (verifyAssignRes.error) {
                sectionsMigratedOrAlreadyInDb = false;
              } else {
                const dbSecIds = new Set(
                  (verifyAssignRes.data || []).map((r) => String(r.section_id || ''))
                );
                if (!expectedSectionIds.every((sid) => dbSecIds.has(sid))) {
                  sectionsMigratedOrAlreadyInDb = false;
                }
              }
            }
          }

          // Clean ONLY verified legacy tags from members.notes, leaving ordinary notes & contact tags intact
          if (
            (decoded.hasLegacyDobTag && dobMigratedOrAlreadyInDb) ||
            (decoded.hasLegacySectionTags && sectionsMigratedOrAlreadyInDb)
          ) {
            const cleanedNotes = stripVerifiedLegacyMetaFromNotes(rawNotes, {
              stripDob: decoded.hasLegacyDobTag && dobMigratedOrAlreadyInDb,
              stripSections: decoded.hasLegacySectionTags && sectionsMigratedOrAlreadyInDb,
            });
            if (cleanedNotes !== rawNotes) {
              const notesUpd = await supabase
                .from('members')
                .update({
                  notes: cleanedNotes,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', memberId)
                .eq('church_id', churchId);
              if (!notesUpd.error) {
                didMutateSupabase = true;
              }
            }
          }
        }

        return didMutateSupabase;
      } catch (err) {
        console.error('[Supabase Migration] Legacy metadata migration error:', err);
        return false;
      } finally {
        migrationInFlightRef.current.delete(churchId);
      }
    },
    [
      clearLegacyLocalSectionsForChurch,
      fetchSectionsOptionsAndAssignments,
      insertSectionOptionRowInSupabase,
      insertSectionRowInSupabase,
      readLegacyLocalSectionsForChurch,
      upsertSingleAssignmentInSupabase,
    ]
  );

  const fetchChurchWorkspaceDirectory = useCallback(
    async (churchId: string | null) => {
      if (!churchId || !UUID_REGEX.test(churchId) || !isSupabaseConfigured || !supabase) {
        setDbMembers([]);
        setDbServiceGroups([]);
        setDbMemberSections([]);
        setDbMemberSectionOptions([]);
        setDbMemberSectionAssignments([]);
        setDbServiceSessions([]);
        setDbAttendanceRecords([]);
        membersRef.current = [];
        serviceGroupsRef.current = [];
        memberSectionsRef.current = [];
        memberSectionOptionsRef.current = [];
        memberSectionAssignmentsRef.current = [];
        serviceSessionsRef.current = [];
        attendanceRecordsRef.current = [];
        setMembersError(null);
        setSectionsError(null);
        setAttendanceError(null);
        setIsMembersLoading(false);
        setIsSectionsLoading(false);
        setIsAttendanceLoading(false);
        return;
      }

      setIsMembersLoading(true);
      setIsSectionsLoading(true);
      setIsAttendanceLoading(true);
      setMembersError(null);
      setSectionsError(null);
      setAttendanceError(null);

      try {
        const [groupsRes, membersRes, sessionsRes, attendanceRes] = await Promise.all([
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
          supabase.from('service_sessions').select('*').eq('church_id', churchId),
          supabase
            .from('attendance_records')
            .select('*')
            .eq('church_id', churchId)
            .order('check_in_timestamp', { ascending: false }),
        ]);

        if (groupsRes.error) {
          console.error('[Supabase] Failed to fetch service_groups:', groupsRes.error.message);
        }

        const rawMemberRows = (membersRes.data || []) as Array<Record<string, unknown>>;
        const memberIds = rawMemberRows.map((r) => String(r.id || '')).filter(Boolean);

        const sectionsBundle = await fetchSectionsOptionsAndAssignments(churchId, memberIds);
        if (!sectionsBundle.ok) {
          console.error('[Supabase] Failed to fetch custom sections:', sectionsBundle.error);
          setSectionsError(sectionsBundle.error || 'Unable to load church sections.');
        }

        if (membersRes.error) {
          console.error('[Supabase] Failed to fetch members:', membersRes.error.message);
          setMembersError(membersRes.error.message);
          setDbMembers([]);
          membersRef.current = [];
        } else {
          let finalMemberRows = rawMemberRows;
          let finalSections = sectionsBundle.sections;
          let finalOptions = sectionsBundle.options;
          let finalAssignments = sectionsBundle.assignments;

          // Run safe idempotent migration ONLY for authorized Church Admins / Super Admins
          if (sectionsBundle.ok && canManageChurchIdRef.current(churchId)) {
            const mutated = await runIdempotentLegacyMigration(
              churchId,
              rawMemberRows,
              sectionsBundle.sections,
              sectionsBundle.options,
              sectionsBundle.assignments
            );
            if (mutated) {
              const [refreshedMembersRes, refreshedSectionsBundle] = await Promise.all([
                supabase
                  .from('members')
                  .select(MEMBER_SELECT_COLUMNS)
                  .eq('church_id', churchId)
                  .order('full_name', { ascending: true }),
                fetchSectionsOptionsAndAssignments(churchId, memberIds),
              ]);
              if (!refreshedMembersRes.error && refreshedMembersRes.data) {
                finalMemberRows = refreshedMembersRes.data as Array<Record<string, unknown>>;
              }
              if (refreshedSectionsBundle.ok) {
                finalSections = refreshedSectionsBundle.sections;
                finalOptions = refreshedSectionsBundle.options;
                finalAssignments = refreshedSectionsBundle.assignments;
              }
            }
          }

          const mappedMembers = finalMemberRows.map((row) =>
            mapDbMemberToChurchMember(row as Parameters<typeof mapDbMemberToChurchMember>[0])
          );
          setDbMembers(mappedMembers);
          membersRef.current = mappedMembers;

          if (sectionsBundle.ok) {
            setDbMemberSections(finalSections);
            setDbMemberSectionOptions(finalOptions);
            setDbMemberSectionAssignments(finalAssignments);
            memberSectionsRef.current = finalSections;
            memberSectionOptionsRef.current = finalOptions;
            memberSectionAssignmentsRef.current = finalAssignments;
          }
        }

        if (membersRes.error && sectionsBundle.ok) {
          setDbMemberSections(sectionsBundle.sections);
          setDbMemberSectionOptions(sectionsBundle.options);
          setDbMemberSectionAssignments(sectionsBundle.assignments);
          memberSectionsRef.current = sectionsBundle.sections;
          memberSectionOptionsRef.current = sectionsBundle.options;
          memberSectionAssignmentsRef.current = sectionsBundle.assignments;
        }

        const mappedGroups = (groupsRes.data || []).map(mapDbGroupToServiceGroup);
        setDbServiceGroups(mappedGroups);
        serviceGroupsRef.current = mappedGroups;

        if (sessionsRes.error) {
          console.error('[Supabase] Failed to fetch service_sessions:', sessionsRes.error.message);
          setAttendanceError(sessionsRes.error.message);
          setDbServiceSessions([]);
          serviceSessionsRef.current = [];
        } else {
          const mappedSessions = (sessionsRes.data || [])
            .map(mapDbSessionToServiceSession)
            .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));

          if (mappedSessions.length > 0) {
            setDbServiceSessions(mappedSessions);
            serviceSessionsRef.current = mappedSessions;
            const todayStr = new Date().toISOString().split('T')[0];
            const preferred = mappedSessions.find((s) => s.date === todayStr) || mappedSessions[0];
            setCurrentSessionId((prev) =>
              prev && mappedSessions.some((s) => s.id === prev) ? prev : preferred.id
            );
          } else {
            setDbServiceSessions([]);
            serviceSessionsRef.current = [];
            void ensureDefaultSessionForChurch(churchId);
          }
        }

        if (attendanceRes.error) {
          console.error(
            '[Supabase] Failed to fetch attendance_records:',
            attendanceRes.error.message
          );
          setAttendanceError(attendanceRes.error.message);
          setDbAttendanceRecords([]);
          attendanceRecordsRef.current = [];
        } else {
          const mappedAttendance = (attendanceRes.data || []).map(mapDbAttendanceToRecord);
          setDbAttendanceRecords(mappedAttendance);
          attendanceRecordsRef.current = mappedAttendance;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load church directory.';
        console.error('[Supabase] Unexpected error loading church workspace data:', msg);
        setMembersError(msg);
        setAttendanceError(msg);
        setDbMembers([]);
        membersRef.current = [];
      } finally {
        setIsMembersLoading(false);
        setIsSectionsLoading(false);
        setIsAttendanceLoading(false);
      }
    },
    [
      ensureDefaultSessionForChurch,
      fetchSectionsOptionsAndAssignments,
      runIdempotentLegacyMigration,
    ]
  );

  useEffect(() => {
    void fetchChurchWorkspaceDirectory(authorizedWorkspaceChurchId);
  }, [authorizedWorkspaceChurchId, fetchChurchWorkspaceDirectory]);

  const refreshMembers = useCallback(async () => {
    await fetchChurchWorkspaceDirectory(authorizedWorkspaceChurchId);
  }, [authorizedWorkspaceChurchId, fetchChurchWorkspaceDirectory]);

  const refreshAttendance = useCallback(async () => {
    await fetchChurchWorkspaceDirectory(authorizedWorkspaceChurchId);
  }, [authorizedWorkspaceChurchId, fetchChurchWorkspaceDirectory]);

  // Trusted Supabase Edge Function caller (never sends or stores service-role keys in browser)
  const invokeEdgeFunction = useCallback(
    async <T extends Record<string, unknown>>(
      functionName: string,
      payload: Record<string, unknown>
    ): Promise<{ ok: true; data: T } | { ok: false; message: string }> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          message: supabaseConfigError || 'Supabase is not configured.',
        };
      }

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) {
        return {
          ok: false,
          message: 'Your authentication session is missing or expired. Please sign in again.',
        };
      }

      try {
        const { data, error } = await supabase.functions.invoke<T>(functionName, {
          body: payload,
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (error) {
          let serverMessage = error.message;
          const context = (error as { context?: Response }).context;
          if (context && typeof context.json === 'function') {
            try {
              const errBody = (await context.json()) as { message?: string; error?: string };
              if (errBody?.message || errBody?.error) {
                serverMessage = errBody.message || errBody.error || serverMessage;
              }
            } catch {
              // ignore non-JSON error body
            }
          }
          if (/Failed to send a request to the Edge Function|RelayError|FunctionsFetchError/i.test(serverMessage)) {
            serverMessage =
              `The "${functionName}" server function is unreachable. Ensure Supabase Edge Functions are deployed and configured.`;
          }
          return { ok: false, message: serverMessage };
        }

        if (!data || (data as { success?: boolean }).success === false) {
          return {
            ok: false,
            message:
              (data as { message?: string })?.message ||
              `Request to ${functionName} did not succeed.`,
          };
        }

        return { ok: true, data };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error
              ? err.message
              : `Unexpected error calling server function ${functionName}.`,
        };
      }
    },
    []
  );

  const refreshOfficers = useCallback(async () => {
    if (!isChurchAdmin || !authorizedWorkspaceChurchId) {
      setOfficers([]);
      setOfficersError(null);
      setIsOfficersLoading(false);
      return;
    }

    setIsOfficersLoading(true);
    setOfficersError(null);
    try {
      const res = await invokeEdgeFunction<{ success: boolean; officers?: AttendanceOfficer[] }>(
        'attendance-officers',
        { action: 'list' }
      );
      if (res.ok) {
        setOfficers(Array.isArray(res.data.officers) ? res.data.officers : []);
      } else {
        setOfficersError(res.message);
      }
    } finally {
      setIsOfficersLoading(false);
    }
  }, [isChurchAdmin, authorizedWorkspaceChurchId, invokeEdgeFunction]);

  useEffect(() => {
    if (isChurchAdmin && authorizedWorkspaceChurchId) {
      void refreshOfficers();
    } else {
      setOfficers([]);
      setOfficersError(null);
      setIsOfficersLoading(false);
    }
  }, [isChurchAdmin, authorizedWorkspaceChurchId, refreshOfficers]);

  const serviceGroups = useMemo(() => {
    if (!authorizedWorkspaceChurchId) return [];
    return dbServiceGroups.filter(g => g.churchId === authorizedWorkspaceChurchId);
  }, [dbServiceGroups, authorizedWorkspaceChurchId]);

  const memberSections = useMemo<CustomMemberSection[]>(() => {
    if (!authorizedWorkspaceChurchId) return [];
    const churchSections = dbMemberSections
      .filter((s) => s.churchId === authorizedWorkspaceChurchId)
      .sort((a, b) => a.name.localeCompare(b.name));

    return churchSections.map((sec) => {
      const optionItems = dbMemberSectionOptions
        .filter((o) => o.sectionId === sec.id)
        .sort((a, b) => a.name.localeCompare(b.name));
      return {
        id: sec.id,
        churchId: sec.churchId,
        name: sec.name,
        options: optionItems.map((o) => o.name),
        optionItems,
        createdAt: sec.createdAt,
      };
    });
  }, [authorizedWorkspaceChurchId, dbMemberSections, dbMemberSectionOptions]);

  const members = useMemo(() => {
    if (!authorizedWorkspaceChurchId) return [];
    const sectionById = new Map(
      dbMemberSections
        .filter((s) => s.churchId === authorizedWorkspaceChurchId)
        .map((s) => [s.id, s])
    );
    const optionById = new Map(dbMemberSectionOptions.map((o) => [o.id, o]));

    return dbMembers
      .filter((m) => m.churchId === authorizedWorkspaceChurchId)
      .map((m) => {
        const memberAssignments = dbMemberSectionAssignments.filter(
          (a) => a.memberId === m.id && sectionById.has(a.sectionId)
        );
        const sectionAssignmentsMap: Record<string, string> = {};
        const hydratedCustomSections: Record<string, string> = { ...(m.customSections || {}) };

        for (const a of memberAssignments) {
          const sec = sectionById.get(a.sectionId);
          const opt = optionById.get(a.optionId);
          if (sec && opt && opt.sectionId === sec.id) {
            sectionAssignmentsMap[sec.id] = opt.id;
            hydratedCustomSections[sec.name] = opt.name;
          }
        }

        return {
          ...m,
          sectionAssignments: sectionAssignmentsMap,
          customSections: hydratedCustomSections,
        };
      });
  }, [
    dbMembers,
    dbMemberSections,
    dbMemberSectionOptions,
    dbMemberSectionAssignments,
    authorizedWorkspaceChurchId,
  ]);

  const sessions = useMemo(() => {
    if (!authorizedWorkspaceChurchId) return [];
    return dbServiceSessions.filter(s => s.churchId === authorizedWorkspaceChurchId);
  }, [dbServiceSessions, authorizedWorkspaceChurchId]);

  const currentSession = useMemo(() => {
    const activeMembersCount = members.filter(m => m.isActive).length;
    return (
      sessions.find(s => s.id === currentSessionId) ||
      sessions[0] || {
        id: 'default-session',
        churchId: activeChurch?.id || '',
        name:
          activeChurch?.serviceTimings?.find(t => t.isPrimary)?.label ||
          'Sunday Morning Worship Service',
        date: new Date().toISOString().split('T')[0],
        startTime: activeChurch?.defaultServiceStartTime || '08:00',
        doorsOpenTime: activeChurch?.defaultDoorsOpenTime || '07:00',
        location: activeChurch?.location || 'Main Sanctuary',
        targetAttendance: Math.max(activeMembersCount, 40),
      }
    );
  }, [sessions, currentSessionId, activeChurch, members]);

  const attendanceRecords = useMemo(() => {
    if (!authorizedWorkspaceChurchId) return [];
    return dbAttendanceRecords.filter(r => r.churchId === authorizedWorkspaceChurchId);
  }, [dbAttendanceRecords, authorizedWorkspaceChurchId]);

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

      if (navigateToWorkspace) {
        navigate(`/app/${target.slug}`);
      }
      return target;
    },
    [isSuperAdmin, authorizedChurch, churches, navigate]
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

  const updateAccountPassword = async (
    newPassword: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }
    if (!newPassword || newPassword.length < 8) {
      return { success: false, message: 'Password must be at least 8 characters long.' };
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { success: false, message: error.message };
      }
      return { success: true, message: 'Account password set successfully.' };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Unable to set account password.',
      };
    }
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
      setIsInviteCallbackFlow(false);
      setDbMembers([]);
      setDbServiceGroups([]);
      setDbMemberSections([]);
      setDbMemberSectionOptions([]);
      setDbMemberSectionAssignments([]);
      setDbServiceSessions([]);
      setDbAttendanceRecords([]);
      membersRef.current = [];
      serviceGroupsRef.current = [];
      memberSectionsRef.current = [];
      memberSectionOptionsRef.current = [];
      memberSectionAssignmentsRef.current = [];
      serviceSessionsRef.current = [];
      attendanceRecordsRef.current = [];
      setOfficers([]);
      setOfficersError(null);
      setMembersError(null);
      setSectionsError(null);
      setAttendanceError(null);
      setAllMembers([]);
      setAllGroups([]);
      setAllSessions([]);
      setAllAttendanceRecords([]);
      setAiReport(null);
      setAiReportError(null);
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
      localStorage.removeItem(STORAGE_KEYS.OFFICERS);
      localStorage.removeItem(STORAGE_KEYS.SESSION_ID);
      localStorage.removeItem(STORAGE_KEYS.AI_REPORT);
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
    if (!canManageChurchMembers()) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can update church settings.',
      };
    }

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
  const addChurchTiming = async (
    churchId: string,
    timingInput: Omit<ChurchServiceTiming, 'id'>,
    openSessionNow = false
  ) => {
    if (!canManageChurchMembers()) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can add church service timings.',
      };
    }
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
    if (openSessionNow && authorizedWorkspaceChurchId === churchId) {
      const today = new Date().toISOString().split('T')[0];
      const sessionRes = await insertServiceSessionInSupabase(churchId, {
        name: newTiming.label,
        date: today,
        startTime: newTiming.startTime,
        doorsOpenTime: newTiming.doorsOpenTime,
        location: newTiming.location || 'Main Sanctuary',
        targetAttendance: Math.max(membersRef.current.filter(m => m.isActive).length, 50),
      });
      if (!sessionRes.success) {
        return {
          success: false,
          message: `Timing "${newTiming.label}" saved locally, but creating session failed: ${sessionRes.message}`,
          timing: newTiming,
        };
      }
      createdSession = sessionRes.session;
    }

    return {
      success: true,
      message: `Added service timing "${newTiming.label}".`,
      timing: newTiming,
      session: createdSession,
    };
  };

  const updateChurchTiming = (churchId: string, updatedTiming: ChurchServiceTiming) => {
    if (!canManageChurchMembers()) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can update church service timings.',
      };
    }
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
    if (!canManageChurchMembers()) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can delete church service timings.',
      };
    }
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
    if (!canManageChurchMembers()) return;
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

  const startSessionFromTiming = async (
    timingId: string,
    date?: string
  ): Promise<{ success: boolean; session?: ServiceSession; message: string }> => {
    if (!activeChurch || !authorizedWorkspaceChurchId) {
      return { success: false, message: 'No active church workspace found.' };
    }
    const timing = activeChurch.serviceTimings.find(t => t.id === timingId);
    if (!timing) {
      return { success: false, message: 'Service timing not found.' };
    }

    const targetDate = date || new Date().toISOString().split('T')[0];
    const existing = serviceSessionsRef.current.find(
      s =>
        s.churchId === authorizedWorkspaceChurchId &&
        s.date === targetDate &&
        s.startTime === timing.startTime &&
        s.name === timing.label
    );
    if (existing) {
      setCurrentSessionId(existing.id);
      return {
        success: true,
        session: existing,
        message: `Switched to "${existing.name}" (${existing.date}).`,
      };
    }

    return await insertServiceSessionInSupabase(authorizedWorkspaceChurchId, {
      name: timing.label,
      date: targetDate,
      startTime: timing.startTime,
      doorsOpenTime: timing.doorsOpenTime,
      location: timing.location || activeChurch.location || 'Main Sanctuary',
      targetAttendance: Math.max(membersRef.current.filter(m => m.isActive).length, 50),
    });
  };

  const updatePlatformSettings = (updates: Partial<PlatformSettings>) => {
    setPlatformSettings(prev => ({ ...prev, ...updates }));
  };

  const updateChurchStatus = (churchId: string, status: ChurchAccountStatus) => {
    setChurches(prev => prev.map(c => (c.id === churchId ? { ...c, status } : c)));
  };

  // Attendance Officers Management (Trusted Server-Side Edge Functions)
  const inviteOfficer = useCallback(
    async (input: {
      fullName: string;
      email: string;
      assignedStation: string;
    }): Promise<{ success: boolean; message: string; officer?: AttendanceOfficer }> => {
      if (!isChurchAdmin || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only active Church Administrators can invite Attendance Officers.',
        };
      }

      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/accept-invite` : undefined;

      const res = await invokeEdgeFunction<{
        success: boolean;
        message: string;
        officer?: AttendanceOfficer;
        officers?: AttendanceOfficer[];
      }>('attendance-officers', {
        action: 'invite',
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        assignedStation: input.assignedStation.trim() || 'Main Sanctuary Entrance',
        redirectTo,
      });

      if (!res.ok) {
        return { success: false, message: res.message };
      }

      if (Array.isArray(res.data.officers)) {
        setOfficers(res.data.officers);
      } else {
        await refreshOfficers();
      }

      return {
        success: true,
        message: res.data.message || 'Attendance Officer invitation sent.',
        officer: res.data.officer,
      };
    },
    [isChurchAdmin, authorizedWorkspaceChurchId, invokeEdgeFunction, refreshOfficers]
  );

  const resendOfficerInvitation = useCallback(
    async (membershipId: string): Promise<{ success: boolean; message: string }> => {
      if (!isChurchAdmin || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only active Church Administrators can resend officer invitations.',
        };
      }

      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/accept-invite` : undefined;

      const res = await invokeEdgeFunction<{ success: boolean; message: string }>(
        'attendance-officers',
        {
          action: 'resend',
          membershipId,
          redirectTo,
        }
      );

      if (!res.ok) {
        return { success: false, message: res.message };
      }

      return {
        success: true,
        message: res.data.message || 'Invitation email resent.',
      };
    },
    [isChurchAdmin, authorizedWorkspaceChurchId, invokeEdgeFunction]
  );

  const deactivateOfficer = useCallback(
    async (membershipId: string): Promise<{ success: boolean; message: string }> => {
      if (!isChurchAdmin || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only active Church Administrators can deactivate officers.',
        };
      }

      const res = await invokeEdgeFunction<{
        success: boolean;
        message: string;
        officers?: AttendanceOfficer[];
      }>('attendance-officers', {
        action: 'update_status',
        membershipId,
        status: 'inactive',
      });

      if (!res.ok) {
        return { success: false, message: res.message };
      }

      if (Array.isArray(res.data.officers)) {
        setOfficers(res.data.officers);
      } else {
        await refreshOfficers();
      }

      return { success: true, message: res.data.message || 'Attendance Officer deactivated.' };
    },
    [isChurchAdmin, authorizedWorkspaceChurchId, invokeEdgeFunction, refreshOfficers]
  );

  const reactivateOfficer = useCallback(
    async (membershipId: string): Promise<{ success: boolean; message: string }> => {
      if (!isChurchAdmin || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only active Church Administrators can reactivate officers.',
        };
      }

      const res = await invokeEdgeFunction<{
        success: boolean;
        message: string;
        officers?: AttendanceOfficer[];
      }>('attendance-officers', {
        action: 'update_status',
        membershipId,
        status: 'active',
      });

      if (!res.ok) {
        return { success: false, message: res.message };
      }

      if (Array.isArray(res.data.officers)) {
        setOfficers(res.data.officers);
      } else {
        await refreshOfficers();
      }

      return { success: true, message: res.data.message || 'Attendance Officer reactivated.' };
    },
    [isChurchAdmin, authorizedWorkspaceChurchId, invokeEdgeFunction, refreshOfficers]
  );

  const updateOfficerStation = useCallback(
    async (
      membershipId: string,
      assignedStation: string
    ): Promise<{ success: boolean; message: string }> => {
      if (!isChurchAdmin || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only active Church Administrators can assign officer stations.',
        };
      }

      const res = await invokeEdgeFunction<{
        success: boolean;
        message: string;
        officers?: AttendanceOfficer[];
      }>('attendance-officers', {
        action: 'update_station',
        membershipId,
        assignedStation: assignedStation.trim(),
      });

      if (!res.ok) {
        return { success: false, message: res.message };
      }

      if (Array.isArray(res.data.officers)) {
        setOfficers(res.data.officers);
      } else {
        await refreshOfficers();
      }

      return { success: true, message: res.data.message || 'Assigned station updated.' };
    },
    [isChurchAdmin, authorizedWorkspaceChurchId, invokeEdgeFunction, refreshOfficers]
  );

  const inspectPendingOfficerInvitation = useCallback(async () => {
    const res = await invokeEdgeFunction<{
      success: boolean;
      hasPending: boolean;
      alreadyMember?: boolean;
      invitation?: OfficerInvitationDetails;
      existingMembership?: {
        churchName: string;
        churchSlug: string;
        role: string;
        status: string;
      };
      message?: string;
    }>('accept-officer-invitation', { action: 'inspect' });

    if (!res.ok) {
      return {
        success: false,
        hasPending: false,
        message: res.message,
      };
    }

    return {
      success: true,
      hasPending: Boolean(res.data.hasPending),
      alreadyMember: Boolean(res.data.alreadyMember),
      invitation: res.data.invitation,
      existingMembership: res.data.existingMembership,
      message: res.data.message,
    };
  }, [invokeEdgeFunction]);

  const acceptOfficerInvitation = useCallback(async (): Promise<{
    success: boolean;
    message: string;
    churchSlug?: string;
  }> => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const res = await invokeEdgeFunction<{
      success: boolean;
      message: string;
      church?: { id: string; name: string; slug: string };
    }>('accept-officer-invitation', { action: 'accept' });

    if (!res.ok) {
      return { success: false, message: res.message };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session) {
      const loaded = await loadAuthorizedUserContext(sessionData.session);
      setIsInviteCallbackFlow(false);
      isInviteUrlParamRef.current = false;
      const slug = loaded.user?.membership?.churchSlug || res.data.church?.slug;
      if (slug) {
        navigate(`/app/${slug}/attendance`, true);
      }
      return {
        success: true,
        message: res.data.message || 'Attendance Officer access activated.',
        churchSlug: slug,
      };
    }

    return {
      success: true,
      message: res.data.message || 'Invitation accepted. Please sign in to continue.',
      churchSlug: res.data.church?.slug,
    };
  }, [invokeEdgeFunction, loadAuthorizedUserContext, navigate]);

  // Group Management Methods
  const createGroup = (groupData: Omit<ServiceGroup, 'id' | 'churchId'>): ServiceGroup => {
    const churchId = activeChurch?.id || '';
    if (!canManageChurchMembers() || !churchId) {
      throw new Error('Only authorized Church Administrators can create service groups.');
    }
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
    if (!canManageChurchMembers()) return;
    setAllGroups(prev => prev.map(g => (g.id === updated.id ? updated : g)));
    setAllAttendanceRecords(prev =>
      prev.map(r => (r.groupId === updated.id ? { ...r, groupName: updated.name } : r))
    );
  };

  const deleteGroup = (
    groupId: string,
    targetReassignGroupId?: string
  ): { success: boolean; message: string } => {
    if (!canManageChurchMembers()) {
      return {
        success: false,
        message: 'Only authorized Church Administrators can delete service groups.',
      };
    }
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

  const canRecordAttendance = useCallback((): boolean => {
    if (!authUser || !authorizedWorkspaceChurchId) return false;
    if (authUser.isPlatformSuperAdmin) return true;
    return Boolean(
      (authUser.role === 'church_admin' || authUser.role === 'attendance_officer') &&
        authUser.membership?.status === 'active' &&
        authorizedChurch?.status !== 'suspended' &&
        authUser.membership.churchId === authorizedWorkspaceChurchId
    );
  }, [authUser, authorizedWorkspaceChurchId, authorizedChurch]);

  const ensureServiceGroup = useCallback(
    async (groupData: {
      name: string;
      category?: ServiceGroup['category'];
      description?: string;
      leadName?: string;
      leadPhone?: string;
      callTimeMinutesBefore?: number;
      colorTheme?: string;
      accentHex?: string;
      meetingFrequency?: string;
    }): Promise<{ success: boolean; group?: ServiceGroup; message: string }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can create church departments.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const trimmedName = groupData.name.trim();
      if (!trimmedName) {
        return { success: false, message: 'Department / service group name is required.' };
      }

      const existing = serviceGroupsRef.current.find(
        (g) =>
          g.churchId === authorizedWorkspaceChurchId &&
          g.name.trim().toLowerCase() === trimmedName.toLowerCase()
      );
      if (existing) {
        return {
          success: true,
          group: existing,
          message: `Selected existing department "${existing.name}".`,
        };
      }

      const matchedPreset = STANDARD_SERVICE_GROUP_PRESETS.find(
        (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
      );

      const resolvedCategory = groupData.category || matchedPreset?.category || 'congregation';
      const resolvedDescription =
        groupData.description?.trim() ||
        matchedPreset?.description ||
        `${trimmedName} ministry department.`;
      const resolvedCallBuffer =
        typeof groupData.callTimeMinutesBefore === 'number'
          ? groupData.callTimeMinutesBefore
          : matchedPreset?.callTimeMinutesBefore ?? 30;
      const resolvedLeadName =
        groupData.leadName?.trim() || activeChurch?.adminName || authUser?.fullName || 'Department Lead';
      const resolvedLeadPhone = groupData.leadPhone?.trim() || activeChurch?.phone || '';

      const fullPayload = {
        church_id: authorizedWorkspaceChurchId,
        name: trimmedName,
        category: resolvedCategory,
        description: resolvedDescription,
        lead_name: resolvedLeadName,
        lead_phone: resolvedLeadPhone,
        call_time_minutes_before: resolvedCallBuffer,
        color_theme: groupData.colorTheme || matchedPreset?.colorTheme || 'blue',
        accent_hex: groupData.accentHex || matchedPreset?.accentHex || '#2563EB',
        meeting_frequency: groupData.meetingFrequency?.trim() || 'Weekly Sunday morning service',
      };

      let insertRes = await supabase
        .from('service_groups')
        .insert(fullPayload)
        .select('*')
        .single();

      // Defensive fallback in case optional cosmetic columns are absent in Supabase schema
      if (insertRes.error && /column .* does not exist|schema cache/i.test(insertRes.error.message)) {
        insertRes = await supabase
          .from('service_groups')
          .insert({
            church_id: authorizedWorkspaceChurchId,
            name: trimmedName,
            category: resolvedCategory,
            description: resolvedDescription,
            lead_name: resolvedLeadName,
            call_time_minutes_before: resolvedCallBuffer,
          })
          .select('*')
          .single();
      }

      if (insertRes.error || !insertRes.data) {
        return {
          success: false,
          message: insertRes.error?.message || 'Unable to create service group in Supabase.',
        };
      }

      const createdGroup = mapDbGroupToServiceGroup(insertRes.data);
      setDbServiceGroups((prev) => {
        if (prev.some((g) => g.id === createdGroup.id)) return prev;
        const next = [...prev, createdGroup].sort((a, b) => a.name.localeCompare(b.name));
        serviceGroupsRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllGroups((prev) =>
          prev.some((g) => g.id === createdGroup.id) ? prev : [...prev, createdGroup]
        );
      }

      return {
        success: true,
        group: createdGroup,
        message: `Department "${createdGroup.name}" created.`,
      };
    },
    [canManageChurchMembers, authorizedWorkspaceChurchId, activeChurch, authUser]
  );

  const resolveGroupIdInput = useCallback(
    async (
      rawGroupId: string | null | undefined
    ): Promise<{ ok: boolean; groupId: string | null; message?: string }> => {
      if (!rawGroupId || !rawGroupId.trim()) {
        return { ok: true, groupId: null };
      }
      const trimmed = rawGroupId.trim();

      if (trimmed.startsWith('preset:')) {
        const preset = STANDARD_SERVICE_GROUP_PRESETS.find((p) => p.presetKey === trimmed);
        if (!preset) {
          return { ok: false, groupId: null, message: 'Invalid standard service group preset.' };
        }
        const ensured = await ensureServiceGroup({
          name: preset.name,
          category: preset.category,
          description: preset.description,
          callTimeMinutesBefore: preset.callTimeMinutesBefore,
          colorTheme: preset.colorTheme,
          accentHex: preset.accentHex,
        });
        if (!ensured.success || !ensured.group) {
          return { ok: false, groupId: null, message: ensured.message };
        }
        return { ok: true, groupId: ensured.group.id };
      }

      const validGroupIds = new Set(
        serviceGroupsRef.current
          .filter((g) => g.churchId === authorizedWorkspaceChurchId)
          .map((g) => g.id)
      );
      const normalizedGroupId = toNullableUuid(trimmed, validGroupIds);
      if (!normalizedGroupId) {
        return {
          ok: false,
          groupId: null,
          message: 'Selected service group is not a valid Supabase group for this church.',
        };
      }

      return { ok: true, groupId: normalizedGroupId };
    },
    [authorizedWorkspaceChurchId, ensureServiceGroup]
  );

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

    const resolvedGroup = await resolveGroupIdInput(targetGroupId);
    if (!resolvedGroup.ok) {
      return {
        success: false,
        message: resolvedGroup.message || 'Invalid service group selected.',
      };
    }
    const normalizedGroupId = resolvedGroup.groupId;

    const targetGroup = normalizedGroupId
      ? serviceGroupsRef.current.find((g) => g.id === normalizedGroupId)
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
    setDbMembers((prev) => {
      const next = prev.map((m) => (m.id === updatedMember.id ? updatedMember : m));
      membersRef.current = next;
      return next;
    });
    if (authUser?.isPlatformSuperAdmin) {
      setAllMembers((prev) => prev.map((m) => (m.id === updatedMember.id ? updatedMember : m)));
    }

    const updateAttendanceGroup = (list: AttendanceRecord[]) =>
      list.map((r) =>
        r.memberId === memberId
          ? {
              ...r,
              groupId: normalizedGroupId || 'general',
              groupName: targetGroup?.name || 'General Congregation',
            }
          : r
      );
    setDbAttendanceRecords((prev) => {
      const next = updateAttendanceGroup(prev);
      attendanceRecordsRef.current = next;
      return next;
    });
    setAllAttendanceRecords(updateAttendanceGroup);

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

    const resolvedGroup = await resolveGroupIdInput(targetGroupId);
    if (!resolvedGroup.ok) {
      return {
        success: false,
        message: resolvedGroup.message || 'Invalid service group selected.',
      };
    }
    const normalizedGroupId = resolvedGroup.groupId;

    const targetGroup = normalizedGroupId
      ? serviceGroupsRef.current.find((g) => g.id === normalizedGroupId)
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

    const updatedMap = new Map((data || []).map((row) => [row.id, mapDbMemberToChurchMember(row)]));
    setDbMembers((prev) => {
      const next = prev.map((m) => updatedMap.get(m.id) || m);
      membersRef.current = next;
      return next;
    });
    if (authUser?.isPlatformSuperAdmin) {
      setAllMembers((prev) => prev.map((m) => updatedMap.get(m.id) || m));
    }

    const idSet = new Set(memberIds);
    const updateBulkAttendance = (list: AttendanceRecord[]) =>
      list.map((r) =>
        idSet.has(r.memberId)
          ? {
              ...r,
              groupId: normalizedGroupId || 'general',
              groupName: targetGroup?.name || 'General Congregation',
            }
          : r
      );
    setDbAttendanceRecords((prev) => {
      const next = updateBulkAttendance(prev);
      attendanceRecordsRef.current = next;
      return next;
    });
    setAllAttendanceRecords(updateBulkAttendance);

    return {
      success: true,
      message: `${updatedMap.size} member(s) assigned to ${targetGroup?.name || 'General Congregation'}.`,
    };
  };

  const updateGroupCallTime = (groupId: string, callMinutes: number) => {
    setDbServiceGroups((prev) => {
      const next = prev.map((g) =>
        g.id === groupId ? { ...g, callTimeMinutesBefore: callMinutes } : g
      );
      serviceGroupsRef.current = next;
      return next;
    });
    setAllGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, callTimeMinutesBefore: callMinutes } : g))
    );
    if (
      canManageChurchMembers() &&
      authorizedWorkspaceChurchId &&
      UUID_REGEX.test(groupId) &&
      isSupabaseConfigured &&
      supabase
    ) {
      void supabase
        .from('service_groups')
        .update({ call_time_minutes_before: callMinutes })
        .eq('id', groupId)
        .eq('church_id', authorizedWorkspaceChurchId);
    }
  };

  const buildCustomSectionObject = useCallback(
    (
      sec: { id: string; churchId: string; name: string; createdAt?: string },
      opts: CustomMemberSectionOption[]
    ): CustomMemberSection => {
      const sortedOpts = [...opts].sort((a, b) => a.name.localeCompare(b.name));
      return {
        id: sec.id,
        churchId: sec.churchId,
        name: sec.name,
        options: sortedOpts.map((o) => o.name),
        optionItems: sortedOpts,
        createdAt: sec.createdAt,
      };
    },
    []
  );

  const createMemberSection = useCallback(
    async (
      rawName: string,
      rawOptions: string[]
    ): Promise<{ success: boolean; section?: CustomMemberSection; message: string }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can manage church member sections.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const cleanName = sanitizeSectionToken(rawName);
      if (!cleanName) {
        return {
          success: false,
          message: 'Please enter a section title (e.g. Class, Sunday School Class).',
        };
      }

      const cleanedOptions: string[] = [];
      for (const rawOpt of rawOptions) {
        const pieces = String(rawOpt || '')
          .split(',')
          .map((p) => sanitizeSectionToken(p))
          .filter(Boolean) as string[];
        for (const piece of pieces) {
          if (!cleanedOptions.some((o) => o.toLowerCase() === piece.toLowerCase())) {
            cleanedOptions.push(piece);
          }
        }
      }

      const duplicate = memberSectionsRef.current.find(
        (s) =>
          s.churchId === authorizedWorkspaceChurchId &&
          s.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `A section named "${duplicate.name}" already exists. Use "Add Option" on that section instead.`,
        };
      }

      const secInsert = await insertSectionRowInSupabase(authorizedWorkspaceChurchId, cleanName);
      if (!secInsert.ok || !secInsert.section) {
        return {
          success: false,
          message: secInsert.error || 'Unable to create custom section in Supabase.',
        };
      }

      const createdSection = secInsert.section;
      const insertedOptions: CustomMemberSectionOption[] = [];
      for (const optLabel of cleanedOptions) {
        const optRes = await insertSectionOptionRowInSupabase(
          authorizedWorkspaceChurchId,
          createdSection.id,
          optLabel
        );
        if (!optRes.ok || !optRes.option) {
          // Keep created section in state even if an option fails
          setDbMemberSections((prev) =>
            prev.some((s) => s.id === createdSection.id) ? prev : [...prev, createdSection]
          );
          if (insertedOptions.length > 0) {
            setDbMemberSectionOptions((prev) => [...prev, ...insertedOptions]);
          }
          return {
            success: false,
            message: optRes.error || `Section created, but option "${optLabel}" failed to save.`,
          };
        }
        insertedOptions.push(optRes.option);
      }

      setDbMemberSections((prev) => {
        const next = prev.some((s) => s.id === createdSection.id)
          ? prev
          : [...prev, createdSection].sort((a, b) => a.name.localeCompare(b.name));
        memberSectionsRef.current = next;
        return next;
      });
      if (insertedOptions.length > 0) {
        setDbMemberSectionOptions((prev) => {
          const next = [...prev, ...insertedOptions];
          memberSectionOptionsRef.current = next;
          return next;
        });
      }

      return {
        success: true,
        section: buildCustomSectionObject(createdSection, insertedOptions),
        message: `Section "${createdSection.name}" created in Supabase.`,
      };
    },
    [
      authorizedWorkspaceChurchId,
      buildCustomSectionObject,
      canManageChurchMembers,
      insertSectionOptionRowInSupabase,
      insertSectionRowInSupabase,
    ]
  );

  const addOptionToMemberSection = useCallback(
    async (
      sectionIdOrName: string,
      rawOptionInput: string
    ): Promise<{
      success: boolean;
      section?: CustomMemberSection;
      addedOptions?: CustomMemberSectionOption[];
      message: string;
    }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can add section options.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const targetSection = memberSectionsRef.current.find(
        (s) =>
          s.churchId === authorizedWorkspaceChurchId &&
          (s.id === sectionIdOrName ||
            s.name.trim().toLowerCase() === sectionIdOrName.trim().toLowerCase())
      );

      if (!targetSection) {
        return { success: false, message: 'Target section was not found for this church.' };
      }

      const candidateOptions: string[] = [];
      for (const piece of rawOptionInput.split(',')) {
        const clean = sanitizeSectionToken(piece);
        if (clean && !candidateOptions.some((o) => o.toLowerCase() === clean.toLowerCase())) {
          candidateOptions.push(clean);
        }
      }

      if (candidateOptions.length === 0) {
        return { success: false, message: 'Please enter a valid option name.' };
      }

      const existingOpts = memberSectionOptionsRef.current.filter(
        (o) => o.sectionId === targetSection.id
      );

      const duplicateNames = candidateOptions.filter((cand) =>
        existingOpts.some((e) => e.name.toLowerCase() === cand.toLowerCase())
      );
      const uniqueNewNames = candidateOptions.filter(
        (cand) => !existingOpts.some((e) => e.name.toLowerCase() === cand.toLowerCase())
      );

      if (uniqueNewNames.length === 0) {
        return {
          success: false,
          message: `Option "${duplicateNames[0]}" already exists under "${targetSection.name}".`,
        };
      }

      const addedOptions: CustomMemberSectionOption[] = [];
      for (const optLabel of uniqueNewNames) {
        const res = await insertSectionOptionRowInSupabase(
          authorizedWorkspaceChurchId,
          targetSection.id,
          optLabel
        );
        if (!res.ok || !res.option) {
          if (addedOptions.length > 0) {
            setDbMemberSectionOptions((prev) => {
              const next = [...prev, ...addedOptions];
              memberSectionOptionsRef.current = next;
              return next;
            });
          }
          return {
            success: false,
            message: res.error || `Unable to add option "${optLabel}".`,
          };
        }
        addedOptions.push(res.option);
      }

      const nextAllOpts = [...existingOpts, ...addedOptions];
      setDbMemberSectionOptions((prev) => {
        const next = [...prev, ...addedOptions];
        memberSectionOptionsRef.current = next;
        return next;
      });

      return {
        success: true,
        section: buildCustomSectionObject(targetSection, nextAllOpts),
        addedOptions,
        message:
          addedOptions.length === 1
            ? `Option "${addedOptions[0].name}" added to "${targetSection.name}".`
            : `${addedOptions.length} options added to "${targetSection.name}".`,
      };
    },
    [
      authorizedWorkspaceChurchId,
      buildCustomSectionObject,
      canManageChurchMembers,
      insertSectionOptionRowInSupabase,
    ]
  );

  const updateMemberSection = useCallback(
    async (
      sectionId: string,
      rawNewName: string
    ): Promise<{ success: boolean; section?: CustomMemberSection; message: string }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can edit church member sections.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const existing = memberSectionsRef.current.find(
        (s) => s.id === sectionId && s.churchId === authorizedWorkspaceChurchId
      );
      if (!existing) {
        return { success: false, message: 'Section not found in your authorized church.' };
      }

      const cleanName = sanitizeSectionToken(rawNewName);
      if (!cleanName) {
        return { success: false, message: 'Section name cannot be empty.' };
      }

      const duplicate = memberSectionsRef.current.find(
        (s) =>
          s.churchId === authorizedWorkspaceChurchId &&
          s.id !== sectionId &&
          s.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `Another section named "${duplicate.name}" already exists.`,
        };
      }

      const { data, error } = await supabase
        .from('church_member_sections')
        .update({ name: cleanName })
        .eq('id', sectionId)
        .eq('church_id', authorizedWorkspaceChurchId)
        .select('*')
        .single();

      if (error || !data) {
        return {
          success: false,
          message: error?.message || 'Unable to rename member section.',
        };
      }

      const updatedSection = mapDbSectionRow(data as Record<string, unknown>);
      setDbMemberSections((prev) => {
        const next = prev
          .map((s) => (s.id === updatedSection.id ? updatedSection : s))
          .sort((a, b) => a.name.localeCompare(b.name));
        memberSectionsRef.current = next;
        return next;
      });

      const opts = memberSectionOptionsRef.current.filter((o) => o.sectionId === updatedSection.id);
      return {
        success: true,
        section: buildCustomSectionObject(updatedSection, opts),
        message: `Section renamed to "${updatedSection.name}".`,
      };
    },
    [authorizedWorkspaceChurchId, buildCustomSectionObject, canManageChurchMembers]
  );

  const updateMemberSectionOption = useCallback(
    async (
      sectionId: string,
      optionId: string,
      rawNewName: string
    ): Promise<{ success: boolean; option?: CustomMemberSectionOption; message: string }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can edit section options.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const parentSection = memberSectionsRef.current.find(
        (s) => s.id === sectionId && s.churchId === authorizedWorkspaceChurchId
      );
      if (!parentSection) {
        return { success: false, message: 'Section not found in your authorized church.' };
      }

      const existingOpt = memberSectionOptionsRef.current.find(
        (o) => o.id === optionId && o.sectionId === sectionId
      );
      if (!existingOpt) {
        return { success: false, message: 'Section option not found.' };
      }

      const cleanName = sanitizeSectionToken(rawNewName);
      if (!cleanName) {
        return { success: false, message: 'Option name cannot be empty.' };
      }

      const duplicate = memberSectionOptionsRef.current.find(
        (o) =>
          o.sectionId === sectionId &&
          o.id !== optionId &&
          o.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `Option "${duplicate.name}" already exists under "${parentSection.name}".`,
        };
      }

      let updRes = await supabase
        .from('church_member_section_options')
        .update({ name: cleanName })
        .eq('id', optionId)
        .eq('section_id', sectionId)
        .select('*')
        .single();

      if (
        updRes.error &&
        /column .*name.* does not exist|schema cache/i.test(updRes.error.message)
      ) {
        updRes = await supabase
          .from('church_member_section_options')
          .update({ label: cleanName })
          .eq('id', optionId)
          .eq('section_id', sectionId)
          .select('*')
          .single();
      }

      if (updRes.error || !updRes.data) {
        return {
          success: false,
          message: updRes.error?.message || 'Unable to rename option.',
        };
      }

      const updatedOpt = mapDbSectionOptionRow(
        updRes.data as Record<string, unknown>,
        authorizedWorkspaceChurchId
      );
      setDbMemberSectionOptions((prev) => {
        const next = prev.map((o) => (o.id === updatedOpt.id ? updatedOpt : o));
        memberSectionOptionsRef.current = next;
        return next;
      });

      return {
        success: true,
        option: updatedOpt,
        message: `Option renamed to "${updatedOpt.name}".`,
      };
    },
    [authorizedWorkspaceChurchId, canManageChurchMembers]
  );

  const removeMemberSection = useCallback(
    async (sectionIdOrName: string): Promise<{ success: boolean; message: string }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can delete church sections.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const targetSection = memberSectionsRef.current.find(
        (s) =>
          s.churchId === authorizedWorkspaceChurchId &&
          (s.id === sectionIdOrName ||
            s.name.trim().toLowerCase() === sectionIdOrName.trim().toLowerCase())
      );
      if (!targetSection) {
        return { success: false, message: 'Section not found in your authorized church.' };
      }

      // Remove child assignments & options safely before deleting parent section
      await supabase
        .from('member_section_assignments')
        .delete()
        .eq('church_id', authorizedWorkspaceChurchId)
        .eq('section_id', targetSection.id);

      await supabase
        .from('church_member_section_options')
        .delete()
        .eq('section_id', targetSection.id);

      const { error } = await supabase
        .from('church_member_sections')
        .delete()
        .eq('id', targetSection.id)
        .eq('church_id', authorizedWorkspaceChurchId);

      if (error) {
        return { success: false, message: error.message };
      }

      setDbMemberSections((prev) => {
        const next = prev.filter((s) => s.id !== targetSection.id);
        memberSectionsRef.current = next;
        return next;
      });
      setDbMemberSectionOptions((prev) => {
        const next = prev.filter((o) => o.sectionId !== targetSection.id);
        memberSectionOptionsRef.current = next;
        return next;
      });
      setDbMemberSectionAssignments((prev) => {
        const next = prev.filter((a) => a.sectionId !== targetSection.id);
        memberSectionAssignmentsRef.current = next;
        return next;
      });

      return {
        success: true,
        message: `Section "${targetSection.name}" deleted.`,
      };
    },
    [authorizedWorkspaceChurchId, canManageChurchMembers]
  );

  const removeMemberSectionOption = useCallback(
    async (sectionId: string, optionId: string): Promise<{ success: boolean; message: string }> => {
      if (!canManageChurchMembers() || !authorizedWorkspaceChurchId) {
        return {
          success: false,
          message: 'Only authorized Church Administrators can delete section options.',
        };
      }
      if (!isSupabaseConfigured || !supabase) {
        return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
      }

      const parentSection = memberSectionsRef.current.find(
        (s) => s.id === sectionId && s.churchId === authorizedWorkspaceChurchId
      );
      if (!parentSection) {
        return { success: false, message: 'Section not found in your authorized church.' };
      }

      const targetOpt = memberSectionOptionsRef.current.find(
        (o) => o.id === optionId && o.sectionId === sectionId
      );
      if (!targetOpt) {
        return { success: false, message: 'Option not found.' };
      }

      await supabase
        .from('member_section_assignments')
        .delete()
        .eq('church_id', authorizedWorkspaceChurchId)
        .eq('section_id', sectionId)
        .eq('option_id', optionId);

      const { error } = await supabase
        .from('church_member_section_options')
        .delete()
        .eq('id', optionId)
        .eq('section_id', sectionId);

      if (error) {
        return { success: false, message: error.message };
      }

      setDbMemberSectionOptions((prev) => {
        const next = prev.filter((o) => o.id !== optionId);
        memberSectionOptionsRef.current = next;
        return next;
      });
      setDbMemberSectionAssignments((prev) => {
        const next = prev.filter((a) => a.optionId !== optionId);
        memberSectionAssignmentsRef.current = next;
        return next;
      });

      return {
        success: true,
        message: `Option "${targetOpt.name}" removed from "${parentSection.name}".`,
      };
    },
    [authorizedWorkspaceChurchId, canManageChurchMembers]
  );

  const resolveDesiredSectionAssignments = useCallback(
    (
      churchId: string,
      sectionAssignments?: Record<string, string>,
      legacyCustomSections?: Record<string, string>
    ): { ok: boolean; assignments: Record<string, string>; message?: string } => {
      const validSections = memberSectionsRef.current.filter((s) => s.churchId === churchId);
      const validSectionMap = new Map(validSections.map((s) => [s.id, s]));
      const validOptionMap = new Map(memberSectionOptionsRef.current.map((o) => [o.id, o]));
      const resolved: Record<string, string> = {};

      if (sectionAssignments) {
        for (const [secId, optId] of Object.entries(sectionAssignments)) {
          if (!secId || !optId) continue;
          if (!UUID_REGEX.test(secId) || !UUID_REGEX.test(optId)) {
            return {
              ok: false,
              assignments: {},
              message: 'Selected custom section or option is not a valid Supabase UUID.',
            };
          }
          const sec = validSectionMap.get(secId);
          const opt = validOptionMap.get(optId);
          if (!sec || !opt || opt.sectionId !== sec.id) {
            return {
              ok: false,
              assignments: {},
              message: 'Selected custom section option does not belong to this church.',
            };
          }
          resolved[sec.id] = opt.id;
        }
        return { ok: true, assignments: resolved };
      }

      if (legacyCustomSections) {
        for (const [secName, optName] of Object.entries(legacyCustomSections)) {
          const cleanSec = sanitizeSectionToken(secName);
          const cleanOpt = sanitizeSectionToken(optName);
          if (!cleanSec || !cleanOpt) continue;
          const sec = validSections.find((s) => s.name.toLowerCase() === cleanSec.toLowerCase());
          if (!sec) continue;
          const opt = memberSectionOptionsRef.current.find(
            (o) => o.sectionId === sec.id && o.name.toLowerCase() === cleanOpt.toLowerCase()
          );
          if (opt) {
            resolved[sec.id] = opt.id;
          }
        }
      }

      return { ok: true, assignments: resolved };
    },
    []
  );

  const syncMemberAssignmentsInSupabase = useCallback(
    async (
      churchId: string,
      memberId: string,
      desiredMap: Record<string, string>
    ): Promise<{ ok: boolean; assignments: MemberSectionAssignment[]; error?: string }> => {
      if (!supabase) {
        return { ok: false, assignments: [], error: 'Supabase is not configured.' };
      }
      if (!canManageChurchIdRef.current(churchId)) {
        return {
          ok: false,
          assignments: [],
          error: 'Only authorized Church Administrators can update section assignments.',
        };
      }
      if (!UUID_REGEX.test(churchId) || !UUID_REGEX.test(memberId)) {
        return { ok: false, assignments: [], error: 'Invalid church or member identifier.' };
      }

      const existingForMember = memberSectionAssignmentsRef.current.filter(
        (a) => a.churchId === churchId && a.memberId === memberId
      );
      const existingBySectionId = new Map(existingForMember.map((a) => [a.sectionId, a]));

      // 1. Delete only cleared section assignments for this specific member in this church
      const sectionIdsToDelete = existingForMember
        .filter((a) => !desiredMap[a.sectionId])
        .map((a) => a.sectionId);

      if (sectionIdsToDelete.length > 0) {
        const delRes = await supabase
          .from('member_section_assignments')
          .delete()
          .eq('church_id', churchId)
          .eq('member_id', memberId)
          .in('section_id', sectionIdsToDelete);

        if (delRes.error) {
          return { ok: false, assignments: [], error: delRes.error.message };
        }
      }

      // 2. Upsert / update selected section assignments using PK (member_id, section_id)
      const nextMemberAssignments: MemberSectionAssignment[] = [];
      for (const [sectionId, optionId] of Object.entries(desiredMap)) {
        if (!sectionId || !optionId) continue;
        const existing = existingBySectionId.get(sectionId);
        const upsertRes = await upsertSingleAssignmentInSupabase(
          churchId,
          memberId,
          sectionId,
          optionId,
          existing
        );
        if (!upsertRes.ok || !upsertRes.assignment) {
          return {
            ok: false,
            assignments: nextMemberAssignments,
            error: upsertRes.error || 'Unable to save member section assignment.',
          };
        }
        nextMemberAssignments.push(upsertRes.assignment);
      }

      setDbMemberSectionAssignments((prev) => {
        const withoutMember = prev.filter(
          (a) => !(a.churchId === churchId && a.memberId === memberId)
        );
        const next = [...withoutMember, ...nextMemberAssignments];
        memberSectionAssignmentsRef.current = next;
        return next;
      });

      return { ok: true, assignments: nextMemberAssignments };
    },
    [upsertSingleAssignmentInSupabase]
  );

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

    const resolvedGroup = await resolveGroupIdInput(input.groupId);
    if (!resolvedGroup.ok) {
      return {
        success: false,
        message: resolvedGroup.message || 'Invalid service group selected.',
      };
    }

    const resolvedSections = resolveDesiredSectionAssignments(
      authorizedWorkspaceChurchId,
      input.sectionAssignments,
      input.customSections
    );
    if (!resolvedSections.ok) {
      return {
        success: false,
        message: resolvedSections.message || 'Invalid custom section assignment selected.',
      };
    }

    const normalizedDob = normalizeIsoDate(input.dateOfBirth);
    if (input.dateOfBirth && input.dateOfBirth.trim() && !normalizedDob) {
      return {
        success: false,
        message: 'Please provide a valid Date of Birth in YYYY-MM-DD format.',
      };
    }

    const { dbPhone, dbNotes } = encodeMemberMeta({
      whatsappNumber: input.whatsappNumber,
      phone: input.phone,
      residentialAddress: input.residentialAddress,
      notes: input.notes,
    });

    const currentYear = new Date().getFullYear();
    const todayIso = new Date().toISOString().split('T')[0];
    let resolvedJoinedDate = todayIso;
    if (
      typeof input.joinedYear === 'number' &&
      Number.isInteger(input.joinedYear) &&
      input.joinedYear >= 1900 &&
      input.joinedYear <= currentYear
    ) {
      resolvedJoinedDate =
        input.joinedYear === currentYear ? todayIso : `${input.joinedYear}-01-01`;
    }

    const safeAvatar =
      input.avatarSeed && isSafeImageSrc(input.avatarSeed) ? input.avatarSeed.trim() : null;

    const insertPayload: Record<string, unknown> = {
      church_id: authorizedWorkspaceChurchId,
      // Omit member_code so the Supabase database trigger generates KT-000001 per church
      full_name: trimmedName,
      preferred_name: input.preferredName?.trim() || null,
      phone: dbPhone,
      email: input.email?.trim() ? input.email.trim().toLowerCase() : null,
      group_id: resolvedGroup.groupId,
      role_in_group: input.roleInGroup || 'Member',
      joined_date: resolvedJoinedDate,
      date_of_birth: normalizedDob,
      is_active: true,
      notes: dbNotes,
    };
    if (safeAvatar) {
      insertPayload.avatar_seed = safeAvatar;
    }

    try {
      let usedAvatarFallback = false;
      let { data, error } = await supabase
        .from('members')
        .insert(insertPayload)
        .select(MEMBER_SELECT_COLUMNS)
        .single();

      if (
        error &&
        safeAvatar &&
        /value too long|character varying|avatar_seed|column.*does not exist/i.test(error.message || '')
      ) {
        usedAvatarFallback = true;
        const fallbackPayload = { ...insertPayload };
        delete fallbackPayload.avatar_seed;
        const retry = await supabase
          .from('members')
          .insert(fallbackPayload)
          .select(MEMBER_SELECT_COLUMNS)
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error || !data) {
        return {
          success: false,
          message: error?.message || 'Unable to create member record.',
        };
      }

      if (safeAvatar) {
        if (usedAvatarFallback) {
          saveLocalMemberAvatar(authorizedWorkspaceChurchId, data.id, safeAvatar);
        } else {
          saveLocalMemberAvatar(authorizedWorkspaceChurchId, data.id, null);
        }
      }

      const mappedCreated = mapDbMemberToChurchMember(data);
      const created: ChurchMember =
        safeAvatar && !mappedCreated.avatarSeed
          ? { ...mappedCreated, avatarSeed: safeAvatar }
          : mappedCreated;
      let hydratedAssignmentsMap: Record<string, string> = {};
      let hydratedCustomSections: Record<string, string> = {};

      if (Object.keys(resolvedSections.assignments).length > 0) {
        const assignRes = await syncMemberAssignmentsInSupabase(
          authorizedWorkspaceChurchId,
          created.id,
          resolvedSections.assignments
        );
        if (!assignRes.ok) {
          setDbMembers((prev) => {
            const next = [...prev, created].sort((a, b) => a.fullName.localeCompare(b.fullName));
            membersRef.current = next;
            return next;
          });
          return {
            success: false,
            member: created,
            message: `${created.fullName} was registered (${created.memberCode}), but custom section assignments failed to save: ${assignRes.error}`,
          };
        }

        const sectionById = new Map(
          memberSectionsRef.current.map((s) => [s.id, s])
        );
        const optionById = new Map(
          memberSectionOptionsRef.current.map((o) => [o.id, o])
        );
        for (const a of assignRes.assignments) {
          const sec = sectionById.get(a.sectionId);
          const opt = optionById.get(a.optionId);
          if (sec && opt) {
            hydratedAssignmentsMap[sec.id] = opt.id;
            hydratedCustomSections[sec.name] = opt.name;
          }
        }
      }

      const hydratedMember: ChurchMember = {
        ...created,
        sectionAssignments: hydratedAssignmentsMap,
        customSections: hydratedCustomSections,
      };

      setDbMembers((prev) => {
        const next = [...prev, created].sort((a, b) => a.fullName.localeCompare(b.fullName));
        membersRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllMembers((prev) => [...prev, hydratedMember]);
      }

      return {
        success: true,
        member: hydratedMember,
        message: `${hydratedMember.fullName} registered (${hydratedMember.memberCode}).`,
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
      (m) => m.id === updates.id && m.churchId === authorizedWorkspaceChurchId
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

    if (updates.email !== undefined) {
      patch.email = updates.email?.trim() ? updates.email.trim().toLowerCase() : null;
    }

    // Save Date of Birth directly to members.date_of_birth; never overwrite an existing DB date with an empty value
    if (updates.dateOfBirth !== undefined) {
      const rawDob = updates.dateOfBirth ? String(updates.dateOfBirth).trim() : '';
      if (rawDob) {
        const normalizedDob = normalizeIsoDate(rawDob);
        if (!normalizedDob) {
          return {
            success: false,
            message: 'Please provide a valid Date of Birth in YYYY-MM-DD format.',
          };
        }
        patch.date_of_birth = normalizedDob;
      }
    }

    if (
      updates.whatsappNumber !== undefined ||
      updates.phone !== undefined ||
      updates.residentialAddress !== undefined ||
      updates.notes !== undefined
    ) {
      const nextWhatsapp =
        updates.whatsappNumber !== undefined ? updates.whatsappNumber : existingMember.whatsappNumber;
      const nextPhone = updates.phone !== undefined ? updates.phone : existingMember.phone;
      const nextAddress =
        updates.residentialAddress !== undefined
          ? updates.residentialAddress
          : existingMember.residentialAddress;
      const nextNotes = updates.notes !== undefined ? updates.notes : existingMember.notes;

      // Preserve any unmigrated legacy tags ONLY if this was a notes-only edit and assignments weren't explicitly synced
      const shouldPreserveLegacySections =
        updates.sectionAssignments === undefined &&
        updates.customSections === undefined &&
        Object.keys(existingMember.customSections || {}).length > 0 &&
        memberSectionAssignmentsRef.current.filter((a) => a.memberId === updates.id).length === 0;

      const { dbPhone, dbNotes } = encodeMemberMeta({
        whatsappNumber: nextWhatsapp,
        phone: nextPhone,
        residentialAddress: nextAddress,
        notes: nextNotes,
        preserveLegacySections: shouldPreserveLegacySections
          ? existingMember.customSections
          : undefined,
      });
      patch.phone = dbPhone;
      patch.notes = dbNotes;
    }

    if (updates.groupId !== undefined) {
      const resolvedGroup = await resolveGroupIdInput(updates.groupId);
      if (!resolvedGroup.ok) {
        return {
          success: false,
          message: resolvedGroup.message || 'Invalid service group selected.',
        };
      }
      patch.group_id = resolvedGroup.groupId;
    }

    if (updates.roleInGroup !== undefined) {
      patch.role_in_group = updates.roleInGroup;
    }

    if (
      typeof updates.joinedYear === 'number' &&
      Number.isInteger(updates.joinedYear) &&
      updates.joinedYear >= 1900 &&
      updates.joinedYear <= new Date().getFullYear()
    ) {
      const currentYear = new Date().getFullYear();
      const existingYearPrefix = `${updates.joinedYear}-`;
      if (!existingMember.joinedDate?.startsWith(existingYearPrefix)) {
        patch.joined_date =
          updates.joinedYear === currentYear
            ? new Date().toISOString().split('T')[0]
            : `${updates.joinedYear}-01-01`;
      }
    }

    if (typeof updates.isActive === 'boolean') {
      patch.is_active = updates.isActive;
    }

    const hasAvatarUpdate = updates.avatarSeed !== undefined;
    const nextAvatar =
      hasAvatarUpdate && updates.avatarSeed && isSafeImageSrc(updates.avatarSeed)
        ? updates.avatarSeed.trim()
        : null;
    if (hasAvatarUpdate) {
      patch.avatar_seed = nextAvatar;
    }

    let resolvedSectionMap: Record<string, string> | null = null;
    if (updates.sectionAssignments !== undefined || updates.customSections !== undefined) {
      const resolved = resolveDesiredSectionAssignments(
        authorizedWorkspaceChurchId,
        updates.sectionAssignments,
        updates.customSections
      );
      if (!resolved.ok) {
        return {
          success: false,
          message: resolved.message || 'Invalid custom section assignment selected.',
        };
      }
      resolvedSectionMap = resolved.assignments;
    }

    try {
      let usedAvatarFallback = false;
      let { data, error } = await supabase
        .from('members')
        .update(patch)
        .eq('id', updates.id)
        .eq('church_id', authorizedWorkspaceChurchId)
        .select(MEMBER_SELECT_COLUMNS)
        .single();

      if (
        error &&
        hasAvatarUpdate &&
        /value too long|character varying|avatar_seed|column.*does not exist/i.test(error.message || '')
      ) {
        usedAvatarFallback = true;
        const fallbackPatch = { ...patch };
        delete fallbackPatch.avatar_seed;
        if (Object.keys(fallbackPatch).length === 0) {
          const refetched = await supabase
            .from('members')
            .select(MEMBER_SELECT_COLUMNS)
            .eq('id', updates.id)
            .eq('church_id', authorizedWorkspaceChurchId)
            .single();
          data = refetched.data;
          error = refetched.error;
        } else {
          const retry = await supabase
            .from('members')
            .update(fallbackPatch)
            .eq('id', updates.id)
            .eq('church_id', authorizedWorkspaceChurchId)
            .select(MEMBER_SELECT_COLUMNS)
            .single();
          data = retry.data;
          error = retry.error;
        }
      }

      if (error || !data) {
        return {
          success: false,
          message: error?.message || 'Unable to update member details.',
        };
      }

      if (hasAvatarUpdate) {
        if (nextAvatar === null) {
          saveLocalMemberAvatar(authorizedWorkspaceChurchId, updates.id, null);
        } else if (usedAvatarFallback) {
          saveLocalMemberAvatar(authorizedWorkspaceChurchId, updates.id, nextAvatar);
        } else {
          saveLocalMemberAvatar(authorizedWorkspaceChurchId, updates.id, null);
        }
      }

      if (resolvedSectionMap !== null) {
        const assignRes = await syncMemberAssignmentsInSupabase(
          authorizedWorkspaceChurchId,
          updates.id,
          resolvedSectionMap
        );
        if (!assignRes.ok) {
          return {
            success: false,
            message: assignRes.error || 'Member details updated, but section assignments failed.',
          };
        }
      }

      const syncedAssignments = memberSectionAssignmentsRef.current.filter(
        (a) => a.churchId === authorizedWorkspaceChurchId && a.memberId === updates.id
      );
      const sectionById = new Map(
        memberSectionsRef.current
          .filter((s) => s.churchId === authorizedWorkspaceChurchId)
          .map((s) => [s.id, s])
      );
      const optionById = new Map(memberSectionOptionsRef.current.map((o) => [o.id, o]));
      const hydratedAssignmentsMap: Record<string, string> = {};
      const mappedRaw = mapDbMemberToChurchMember(data);
      const hydratedCustomSections: Record<string, string> = {
        ...(mappedRaw.customSections || {}),
      };
      for (const a of syncedAssignments) {
        const sec = sectionById.get(a.sectionId);
        const opt = optionById.get(a.optionId);
        if (sec && opt && opt.sectionId === sec.id) {
          hydratedAssignmentsMap[sec.id] = opt.id;
          hydratedCustomSections[sec.name] = opt.name;
        }
      }

      const rawUpdatedMember: ChurchMember = hasAvatarUpdate
        ? { ...mappedRaw, avatarSeed: nextAvatar }
        : mappedRaw;
      const updatedMember: ChurchMember = {
        ...rawUpdatedMember,
        sectionAssignments: hydratedAssignmentsMap,
        customSections: hydratedCustomSections,
      };
      setDbMembers((prev) => {
        const next = prev
          .map((m) => (m.id === updatedMember.id ? rawUpdatedMember : m))
          .sort((a, b) => a.fullName.localeCompare(b.fullName));
        membersRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllMembers((prev) => prev.map((m) => (m.id === updatedMember.id ? updatedMember : m)));
      }

      const groupName = updatedMember.groupId
        ? serviceGroupsRef.current.find((g) => g.id === updatedMember.groupId)?.name ||
          'General Congregation'
        : 'General Congregation';

      const updateMemberAttendance = (list: AttendanceRecord[]) =>
        list.map((r) =>
          r.memberId === updatedMember.id
            ? {
                ...r,
                memberName: updatedMember.fullName,
                memberCode: updatedMember.memberCode,
                groupId: updatedMember.groupId || 'general',
                groupName,
              }
            : r
        );
      setDbAttendanceRecords((prev) => {
        const next = updateMemberAttendance(prev);
        attendanceRecordsRef.current = next;
        return next;
      });
      setAllAttendanceRecords(updateMemberAttendance);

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

  // Sessions Management (Supabase-backed, church-scoped)
  const createSession = async (
    sessionData: Omit<ServiceSession, 'id' | 'churchId'>
  ): Promise<{ success: boolean; session?: ServiceSession; message: string }> => {
    if (!canRecordAttendance() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized Church Administrators or Attendance Officers can create sessions.',
      };
    }

    return await insertServiceSessionInSupabase(authorizedWorkspaceChurchId, sessionData);
  };

  // Check In Member (Supabase-backed: ensures real service_sessions row first, then inserts attendance_records)
  const checkInMember = async (
    memberId: string,
    options?: {
      customTimeStr?: string;
      method?: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Attendance Officer';
      notes?: string;
      memberOverride?: ChurchMember;
    }
  ): Promise<{ success: boolean; record?: AttendanceRecord; message: string }> => {
    if (!canRecordAttendance() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized church staff can record attendance check-ins.',
      };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }

    const member =
      options?.memberOverride ||
      membersRef.current.find(
        m => m.id === memberId && m.churchId === authorizedWorkspaceChurchId
      ) ||
      members.find(m => m.id === memberId);

    if (!member || member.churchId !== authorizedWorkspaceChurchId || !UUID_REGEX.test(member.id)) {
      return { success: false, message: 'Member record not found in this church workspace.' };
    }

    if (!member.isActive) {
      return {
        success: false,
        message: `${member.fullName} is currently inactive and cannot be checked in.`,
      };
    }

    // Resolve or auto-create a real Supabase service_sessions UUID row before writing attendance_records
    let activeSession: ServiceSession | undefined = serviceSessionsRef.current.find(
      (s) =>
        s.churchId === authorizedWorkspaceChurchId &&
        UUID_REGEX.test(s.id) &&
        s.id === currentSessionId
    );

    if (!activeSession) {
      activeSession = serviceSessionsRef.current.find(
        (s) => s.churchId === authorizedWorkspaceChurchId && UUID_REGEX.test(s.id)
      );
    }

    if (!activeSession || !UUID_REGEX.test(activeSession.id)) {
      const ensured = await ensureDefaultSessionForChurch(authorizedWorkspaceChurchId, {
        name: currentSession.name,
        date: currentSession.date,
        startTime: currentSession.startTime,
        doorsOpenTime: currentSession.doorsOpenTime,
        location: currentSession.location,
        targetAttendance: currentSession.targetAttendance,
      });

      if (!ensured.success || !ensured.session || !UUID_REGEX.test(ensured.session.id)) {
        return {
          success: false,
          message:
            ensured.message ||
            'Could not create or load a valid service session in Supabase before check-in.',
        };
      }
      activeSession = ensured.session;
    }

    const existing = attendanceRecordsRef.current.find(
      r =>
        r.churchId === authorizedWorkspaceChurchId &&
        r.memberId === member.id &&
        r.sessionId === activeSession!.id
    );
    if (existing) {
      return {
        success: false,
        record: existing,
        message: `${member.fullName} is already checked in at ${existing.checkInTimeFormatted}.`,
      };
    }

    const validGroupIds = new Set(
      serviceGroupsRef.current
        .filter((g) => g.churchId === authorizedWorkspaceChurchId)
        .map((g) => g.id)
    );
    const validGroupUuid = toNullableUuid(member.groupId, validGroupIds);
    const group = validGroupUuid
      ? serviceGroupsRef.current.find(g => g.id === validGroupUuid)
      : undefined;
    const callTimeMinutes = group ? group.callTimeMinutesBefore : 0;

    const now = new Date();
    let timeStr = options?.customTimeStr;
    let formattedTime: string;
    let checkInTimestampIso = now.toISOString();

    if (timeStr) {
      const [h, m] = timeStr.split(':').map(Number);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      formattedTime = `${String(displayHour).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
      const customDate = new Date(`${activeSession.date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
      if (!Number.isNaN(customDate.getTime())) {
        checkInTimestampIso = customDate.toISOString();
      }
    } else {
      const hours = now.getHours();
      const mins = now.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const displayHour = hours % 12 === 0 ? 12 : hours % 12;
      timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
      formattedTime = `${String(displayHour).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
    }

    const { status, diffMinutes } = calculatePunctuality(
      activeSession.date,
      timeStr,
      activeSession.startTime,
      callTimeMinutes
    );

    const checkInMethod: AttendanceRecord['checkInMethod'] =
      options?.method || (isAttendanceOfficer ? 'Attendance Officer' : 'Usher Station');
    const cleanNotes = options?.notes?.trim() || null;

    const insertPayload: Record<string, unknown> = {
      church_id: authorizedWorkspaceChurchId,
      member_id: member.id,
      session_id: activeSession.id,
      group_id: validGroupUuid,
      member_name: member.fullName,
      member_code: member.memberCode,
      group_name: group?.name || 'General Congregation',
      attendance_date: activeSession.date,
      check_in_timestamp: checkInTimestampIso,
      check_in_time_formatted: formattedTime,
      arrival_difference_minutes: diffMinutes,
      punctuality_status: status,
      check_in_method: checkInMethod,
      noted: cleanNotes,
    };

    try {
      let result = await supabase
        .from('attendance_records')
        .insert(insertPayload)
        .select('*')
        .single();

      // Defensive fallback if column is named 'notes' instead of 'noted'
      if (result.error) {
        const missingCol = extractMissingColumnName(result.error.message);
        if (missingCol === 'noted') {
          const altPayload: Record<string, unknown> = { ...insertPayload, notes: cleanNotes };
          delete altPayload.noted;
          result = await supabase
            .from('attendance_records')
            .insert(altPayload)
            .select('*')
            .single();
        }
      }

      if (result.error || !result.data) {
        const errCode = result.error?.code;
        const errMsg = result.error?.message || 'Unable to save attendance record to Supabase.';

        if (errCode === '23505' || /duplicate key/i.test(errMsg)) {
          const { data: existingRows } = await supabase
            .from('attendance_records')
            .select('*')
            .eq('church_id', authorizedWorkspaceChurchId)
            .eq('session_id', activeSession.id)
            .eq('member_id', member.id)
            .limit(1);

          const existingRow = existingRows?.[0] ? mapDbAttendanceToRecord(existingRows[0]) : undefined;
          if (existingRow) {
            setDbAttendanceRecords((prev) => {
              if (prev.some((r) => r.id === existingRow.id)) return prev;
              const next = [existingRow, ...prev];
              attendanceRecordsRef.current = next;
              return next;
            });
            return {
              success: false,
              record: existingRow,
              message: `${member.fullName} is already checked in at ${existingRow.checkInTimeFormatted}.`,
            };
          }
        }

        console.error('[Supabase] Failed to insert attendance_records row:', errMsg);
        return { success: false, message: errMsg };
      }

      const savedRecord = mapDbAttendanceToRecord(result.data);
      setDbAttendanceRecords((prev) => {
        if (prev.some((r) => r.id === savedRecord.id)) return prev;
        const next = [savedRecord, ...prev];
        attendanceRecordsRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllAttendanceRecords((prev) => [savedRecord, ...prev]);
      }

      return {
        success: true,
        record: savedRecord,
        message: `${member.fullName} checked in at ${savedRecord.checkInTimeFormatted} (${savedRecord.punctualityStatus.replace('-', ' ')}).`,
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error saving attendance record.';
      console.error('[Supabase] Check-in exception:', message);
      return { success: false, message };
    }
  };

  const undoCheckIn = async (
    recordId: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!canRecordAttendance() || !authorizedWorkspaceChurchId) {
      return {
        success: false,
        message: 'Only authorized church staff can remove attendance records.',
      };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: supabaseConfigError || 'Supabase is not configured.' };
    }
    if (!UUID_REGEX.test(recordId)) {
      return { success: false, message: 'Invalid attendance record identifier.' };
    }

    try {
      const { error } = await supabase
        .from('attendance_records')
        .delete()
        .eq('id', recordId)
        .eq('church_id', authorizedWorkspaceChurchId);

      if (error) {
        console.error('[Supabase] Failed to delete attendance_records row:', error.message);
        return { success: false, message: error.message };
      }

      setDbAttendanceRecords((prev) => {
        const next = prev.filter((r) => r.id !== recordId);
        attendanceRecordsRef.current = next;
        return next;
      });
      if (authUser?.isPlatformSuperAdmin) {
        setAllAttendanceRecords((prev) => prev.filter((r) => r.id !== recordId));
      }

      return { success: true, message: 'Attendance check-in removed.' };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Failed to undo check-in.',
      };
    }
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

  // AI Report Generator (Authenticated, Church-Scoped, Rate-Limited Server API)
  const generateAIReport = async () => {
    if (isGeneratingReport) return;
    setAiReportError(null);

    if (!isSupabaseConfigured || !supabase) {
      setAiReportError(supabaseConfigError || 'Authentication service is not configured.');
      return;
    }

    if (!authorizedWorkspaceChurchId || (!isChurchAdmin && !isAttendanceOfficer)) {
      setAiReportError(
        'Only active Church Administrators and Attendance Officers can generate AI insights for their church.'
      );
      return;
    }

    setIsGeneratingReport(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (sessionError || !accessToken) {
        setAiReportError('Your session has expired. Please sign in again to generate AI insights.');
        return;
      }

      const groupSummaries = serviceGroups.map((group) => {
        const groupMembers = members.filter((m) => m.groupId === group.id && m.isActive);
        const checkedIn = todayRecords.filter((r) => r.groupId === group.id);
        const onTime = checkedIn.filter(
          (r) => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
        );
        const avgDelta =
          checkedIn.length > 0
            ? Math.round(
                checkedIn.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / checkedIn.length
              )
            : 0;

        return {
          groupId: group.id,
          groupName: group.name,
          callTimeMinutesBefore: group.callTimeMinutesBefore,
          totalMembers: groupMembers.length,
          checkedInCount: checkedIn.length,
          attendanceRatePct:
            groupMembers.length > 0
              ? Math.min(100, Math.round((checkedIn.length / groupMembers.length) * 100))
              : 0,
          onTimeRatePct:
            checkedIn.length > 0
              ? Math.min(100, Math.round((onTime.length / checkedIn.length) * 100))
              : 0,
          avgArrivalDeltaMinutes: Math.max(-360, Math.min(360, avgDelta)),
        };
      });

      const totalChecked = todayRecords.length;
      const totalMembers = members.filter((m) => m.isActive).length;
      const onTimeOverall = todayRecords.filter(
        (r) => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
      ).length;

      const payload = {
        churchId: authorizedWorkspaceChurchId,
        sessionId: UUID_REGEX.test(currentSession.id) ? currentSession.id : undefined,
        sessionName: currentSession.name,
        serviceStartTime: currentSession.startTime,
        date: currentSession.date,
        totalChecked,
        totalMembers,
        punctualityPct:
          totalChecked > 0 ? Math.min(100, Math.round((onTimeOverall / totalChecked) * 100)) : 0,
        groupSummaries,
        historicalTrendCount: HISTORICAL_SUNDAYS.length,
      };

      const response = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      let parsedResponse: Record<string, unknown> | null = null;
      try {
        parsedResponse = (await response.json()) as Record<string, unknown>;
      } catch {
        parsedResponse = null;
      }

      if (!response.ok) {
        const serverMessage =
          (typeof parsedResponse?.error === 'string' && parsedResponse.error) ||
          (typeof parsedResponse?.message === 'string' && parsedResponse.message) ||
          '';

        if (response.status === 401) {
          setAiReportError(
            serverMessage || 'Your sign-in session is invalid or expired. Please sign in again.'
          );
        } else if (response.status === 403) {
          setAiReportError(
            serverMessage || 'You are not authorized to generate AI insights for this church.'
          );
        } else if (response.status === 429) {
          setAiReportError(
            serverMessage ||
              'You have reached the temporary limit for AI insights requests. Please wait a few minutes and try again.'
          );
        } else if (response.status === 504) {
          setAiReportError(
            serverMessage ||
              'The AI insights request timed out before finishing. Please try again in a moment.'
          );
        } else {
          setAiReportError(
            serverMessage || 'Unable to generate AI insights right now. Please try again shortly.'
          );
        }
        return;
      }

      if (
        !parsedResponse ||
        typeof parsedResponse.summary !== 'string' ||
        !Array.isArray(parsedResponse.highlights) ||
        !Array.isArray(parsedResponse.groupAnalysis) ||
        !Array.isArray(parsedResponse.bottlenecks) ||
        !Array.isArray(parsedResponse.pastoralRecommendations)
      ) {
        setAiReportError('Received an incomplete response from the AI insights service.');
        return;
      }

      setAiReport({
        ...(parsedResponse as unknown as AIInsightReport),
        churchId:
          typeof parsedResponse.churchId === 'string'
            ? parsedResponse.churchId
            : authorizedWorkspaceChurchId,
      });
    } catch {
      setAiReportError(
        'Unable to reach the AI insights service. Please check your connection and try again.'
      );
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
    localStorage.removeItem(STORAGE_KEYS.SESSION_ID);
    localStorage.removeItem(STORAGE_KEYS.AI_REPORT);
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
        isInviteCallbackFlow,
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
        updateAccountPassword,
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

        officers,
        isOfficersLoading,
        officersError,
        refreshOfficers,
        inviteOfficer,
        resendOfficerInvitation,
        deactivateOfficer,
        reactivateOfficer,
        updateOfficerStation,
        inspectPendingOfficerInvitation,
        acceptOfficerInvitation,

        serviceGroups,
        ensureServiceGroup,
        createGroup,
        updateGroup,
        deleteGroup,
        assignMemberToGroup,
        bulkAssignMembers,
        updateGroupCallTime,

        memberSections,
        isSectionsLoading,
        sectionsError,
        createMemberSection,
        addOptionToMemberSection,
        updateMemberSection,
        updateMemberSectionOption,
        removeMemberSection,
        removeMemberSectionOption,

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
        isAttendanceLoading,
        attendanceError,
        refreshAttendance,
        checkInMember,
        undoCheckIn,

        historicalSundays: HISTORICAL_SUNDAYS,
        getAnalyticsForPeriod,

        aiReport,
        aiReportError,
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
