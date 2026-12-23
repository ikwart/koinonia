export type PunctualityStatus = 'early' | 'on-time' | 'late-mild' | 'late-severe';

export type UserRole = 'super_admin' | 'church_admin' | 'attendance_officer';

export type ChurchAccountStatus = 'active' | 'pending_verification' | 'suspended';

export interface ChurchServiceTiming {
  id: string;
  label: string;
  dayOfWeek: string;
  startTime: string; // 24h "HH:MM"
  doorsOpenTime: string; // 24h "HH:MM"
  location?: string;
  isPrimary?: boolean;
}

export interface ChurchWorkspace {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  status: ChurchAccountStatus;
  defaultServiceStartTime: string; // Primary timing start e.g. "08:00"
  defaultDoorsOpenTime: string; // Primary timing doors open e.g. "07:00"
  serviceTimings: ChurchServiceTiming[];
  createdAt: string;
  adminName: string;
  adminEmail: string;
  memberCountEstimate?: number;
}

export interface ChurchMembership {
  id: string;
  userId: string;
  churchId: string;
  churchSlug: string;
  churchName: string;
  role: 'church_admin' | 'attendance_officer';
  status: 'active' | 'invited' | 'inactive';
  assignedStation?: string;
  createdAt?: string;
}

export interface PendingChurchRegistration {
  email: string;
  adminFullName: string;
  churchName: string;
  phone?: string;
  location?: string;
  createdAt: string;
  status: 'awaiting_verification' | 'ready_to_finalize';
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole | null;
  isPlatformSuperAdmin: boolean;
  isEmailVerified: boolean;
  membership: ChurchMembership | null;
  churchIds: string[]; // Strictly derived from DB membership (max 1 for ordinary users; all for super_admin)
  title: string;
  phone?: string;
}

export interface AuthAccountRecord {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  churchIds: string[];
  title: string;
  phone?: string;
  passwordHash: string; // Legacy seed/reset type only; login and registration use Supabase Auth
}

export interface AttendanceOfficer {
  id: string;
  churchId: string;
  userId?: string | null;
  fullName: string;
  email: string;
  phone?: string;
  role?: 'attendance_officer';
  status: 'active' | 'invited' | 'inactive';
  assignedStation: string;
  invitationAccepted: boolean;
  addedAt: string;
  createdAt?: string;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  allowSelfRegistration: boolean;
  requireEmailVerification: boolean;
  maintenanceNotice: string;
}

export interface ServiceGroup {
  id: string;
  churchId: string;
  name: string;
  category: 'worship' | 'hospitality' | 'technical' | 'pastoral' | 'teaching' | 'youth' | 'congregation' | 'outreach';
  description: string;
  leadName: string;
  leadPhone: string;
  leadMemberId?: string;
  callTimeMinutesBefore: number;
  colorTheme: string;
  accentHex: string;
  meetingFrequency?: string;
  createdAt?: string;
}

export interface ServiceSession {
  id: string;
  churchId: string;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // "08:00"
  doorsOpenTime: string; // "07:00"
  location: string;
  targetAttendance: number;
}

export interface CustomMemberSectionOption {
  id: string;
  sectionId: string;
  churchId?: string;
  name: string;
  createdAt?: string;
}

export interface CustomMemberSection {
  id: string;
  churchId?: string;
  name: string;
  options: string[];
  optionItems?: CustomMemberSectionOption[];
  createdAt?: string;
}

export interface MemberSectionAssignment {
  id?: string;
  churchId: string;
  memberId: string;
  sectionId: string;
  optionId: string;
  createdAt?: string;
}

export interface ChurchMember {
  id: string;
  churchId: string;
  memberCode: string;
  fullName: string;
  preferredName?: string | null;
  whatsappNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  residentialAddress?: string | null;
  dateOfBirth?: string | null;
  groupId: string | null;
  roleInGroup: 'Member' | 'Leader' | 'Assistant' | 'Pastor' | 'Other';
  joinedDate: string;
  customSections?: Record<string, string>;
  sectionAssignments?: Record<string, string>; // sectionId -> optionId
  avatarSeed?: string | null;
  isActive: boolean;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMemberInput {
  fullName: string;
  preferredName?: string;
  whatsappNumber?: string;
  phone?: string;
  email?: string;
  residentialAddress?: string;
  dateOfBirth?: string | null;
  groupId?: string | null;
  roleInGroup: ChurchMember['roleInGroup'];
  joinedYear?: number;
  customSections?: Record<string, string>;
  sectionAssignments?: Record<string, string>; // sectionId -> optionId
  avatarSeed?: string | null;
  notes?: string;
}

export interface UpdateMemberInput {
  id: string;
  fullName?: string;
  preferredName?: string | null;
  whatsappNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  residentialAddress?: string | null;
  dateOfBirth?: string | null;
  groupId?: string | null;
  roleInGroup?: ChurchMember['roleInGroup'];
  joinedYear?: number;
  customSections?: Record<string, string>;
  sectionAssignments?: Record<string, string>; // sectionId -> optionId
  avatarSeed?: string | null;
  isActive?: boolean;
  notes?: string | null;
}

export interface AttendanceRecord {
  id: string;
  churchId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  groupId: string;
  groupName: string;
  sessionId: string;
  date: string;
  checkInTimestamp: string;
  checkInTimeFormatted: string;
  arrivalDifferenceMinutes: number;
  punctualityStatus: PunctualityStatus;
  checkInMethod: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Attendance Officer';
  notes?: string;
}

export interface HistoricalSundaySummary {
  date: string;
  serviceName: string;
  totalPresent: number;
  totalExpected: number;
  punctualityRate: number;
  onTimeOrEarlyCount: number;
  lateCount: number;
  topGroupAttendance: string;
  groupStats: {
    groupId: string;
    groupName: string;
    present: number;
    total: number;
    avgArrivalDeltaMins: number;
    onTimeRate: number;
  }[];
}

export interface AIInsightReport {
  churchId?: string;
  summary: string;
  highlights: string[];
  groupAnalysis: {
    groupName: string;
    verdict: 'Excellent' | 'Stable' | 'Needs Attention';
    detail: string;
  }[];
  bottlenecks: string[];
  pastoralRecommendations: string[];
  generatedAt: string;
}

export type AnalyticsPeriod = '4w' | '8w' | '12w' | 'ytd' | 'custom';

export interface MemberAnalyticsSummary {
  member: ChurchMember;
  groupName: string;
  servicesAttended: number;
  totalServicesInPeriod: number;
  attendanceRate: number;
  punctualityRate: number;
  avgArrivalDeltaMinutes: number;
  streakCount: number;
  status: 'consistent' | 'regular' | 'irregular' | 'at-risk';
  lastAttendedDate?: string;
  recentRecords: AttendanceRecord[];
}

export interface GroupAnalyticsSummary {
  groupId: string;
  groupName: string;
  leadName: string;
  callTimeMinutesBefore: number;
  totalMembers: number;
  avgAttendanceRate: number;
  avgPunctualityRate: number;
  avgArrivalDeltaMins: number;
  consistencyScore: number;
  weeklyTrends: {
    date: string;
    present: number;
    total: number;
    punctualPct: number;
  }[];
}
