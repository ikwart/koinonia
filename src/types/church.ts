export type PunctualityStatus = 'early' | 'on-time' | 'late-mild' | 'late-severe';

export type UserRole = 'admin' | 'leader' | 'member';

export interface ActiveUser {
  id: string;
  name: string;
  role: UserRole;
  memberId?: string;
  assignedGroupId?: string; // Required for 'leader'
  email: string;
  title: string;
}

export interface ServiceGroup {
  id: string;
  name: string;
  category: 'worship' | 'hospitality' | 'technical' | 'pastoral' | 'teaching' | 'youth' | 'congregation' | 'outreach';
  description: string;
  leadName: string;
  leadPhone: string;
  leadMemberId?: string;
  callTimeMinutesBefore: number; // e.g., Ushers: 45 min before service, Choir: 40 min
  colorTheme: string; // Tailwind color token
  accentHex: string;
  meetingFrequency?: string; // e.g. "Weekly Sunday mornings + Thursday rehearsal"
  createdAt?: string;
}

export interface ServiceSession {
  id: string;
  name: string; // e.g. "Sunday First Service (Celebration)"
  date: string; // YYYY-MM-DD
  startTime: string; // "08:00"
  doorsOpenTime: string; // "07:00"
  location: string;
  targetAttendance: number;
}

export interface ChurchMember {
  id: string;
  memberCode: string; // e.g. "KP-1021"
  fullName: string;
  preferredName?: string;
  phone: string;
  email: string;
  groupId: string; // Primary Sunday Service Group
  roleInGroup: 'Member' | 'Leader' | 'Assistant' | 'Volunteer' | 'Pastor';
  joinedDate: string;
  avatarSeed?: string;
  isActive: boolean;
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  groupId: string;
  groupName: string;
  sessionId: string;
  date: string;
  checkInTimestamp: string; // ISO
  checkInTimeFormatted: string; // "08:12 AM"
  arrivalDifferenceMinutes: number; // relative to duty call time (negative = early, positive = late)
  punctualityStatus: PunctualityStatus;
  checkInMethod: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Member Self-Check';
  notes?: string;
}

export interface HistoricalSundaySummary {
  date: string;
  serviceName: string;
  totalPresent: number;
  totalExpected: number;
  punctualityRate: number; // percentage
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
  attendanceRate: number; // percentage
  punctualityRate: number; // percentage of attended services that were on-time/early
  avgArrivalDeltaMinutes: number;
  streakCount: number; // current consecutive attendance streak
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
  consistencyScore: number; // % of members with >= 75% attendance
  weeklyTrends: {
    date: string;
    present: number;
    total: number;
    punctualPct: number;
  }[];
}
