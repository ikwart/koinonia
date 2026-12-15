import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import {
  ServiceGroup,
  ServiceSession,
  ChurchMember,
  AttendanceRecord,
  HistoricalSundaySummary,
  AIInsightReport,
  UserRole,
  ActiveUser,
  AnalyticsPeriod,
  MemberAnalyticsSummary,
  GroupAnalyticsSummary,
} from '../types/church';
import {
  INITIAL_SERVICE_GROUPS,
  INITIAL_SESSIONS,
  INITIAL_MEMBERS,
  HISTORICAL_SUNDAYS,
  DEFAULT_USERS,
  getInitialAttendanceRecords,
  calculatePunctuality,
} from '../data/seedData';

interface ChurchContextType {
  // Current user & RBAC
  currentUser: ActiveUser;
  availableUsers: ActiveUser[];
  setCurrentUser: (user: ActiveUser) => void;
  userRole: UserRole;
  isAdministrator: boolean;
  isGroupLeader: boolean;
  isRegularMember: boolean;

  // Groups
  serviceGroups: ServiceGroup[];
  createGroup: (groupData: Omit<ServiceGroup, 'id'>) => ServiceGroup;
  updateGroup: (group: ServiceGroup) => void;
  deleteGroup: (groupId: string, targetReassignGroupId?: string) => { success: boolean; message: string };
  assignMemberToGroup: (memberId: string, targetGroupId: string, roleInGroup?: ChurchMember['roleInGroup']) => void;
  bulkAssignMembers: (memberIds: string[], targetGroupId: string) => void;
  updateGroupCallTime: (groupId: string, callMinutes: number) => void;

  // Members
  members: ChurchMember[];
  addMember: (memberData: Omit<ChurchMember, 'id' | 'memberCode' | 'joinedDate' | 'isActive'>) => ChurchMember;
  updateMember: (member: ChurchMember) => void;
  deleteMember: (memberId: string) => void;

  // Sessions & Attendance
  sessions: ServiceSession[];
  currentSessionId: string;
  currentSession: ServiceSession;
  setCurrentSessionId: (id: string) => void;
  attendanceRecords: AttendanceRecord[];
  todayRecords: AttendanceRecord[];
  checkInMember: (
    memberId: string,
    options?: {
      customTimeStr?: string;
      method?: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Member Self-Check';
      notes?: string;
    }
  ) => { success: boolean; record?: AttendanceRecord; message: string };
  memberSelfCheckIn: () => { success: boolean; record?: AttendanceRecord; message: string };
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
  GROUPS: 'koinonia_groups_v2',
  MEMBERS: 'koinonia_members_v2',
  SESSIONS: 'koinonia_sessions_v3',
  ATTENDANCE: 'koinonia_attendance_v3',
  SESSION_ID: 'koinonia_active_session_v2',
  THEME: 'koinonia_theme_v2',
  AI_REPORT: 'koinonia_ai_report_v2',
  ACTIVE_USER: 'koinonia_active_user_v2',
};

export const ChurchProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Theme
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

  // Active User & RBAC Simulation
  const [currentUser, setCurrentUser] = useState<ActiveUser>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_USER);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_USERS[0];
      }
    }
    return DEFAULT_USERS[0]; // Default: Senior Pastor (Administrator)
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_USER, JSON.stringify(currentUser));
  }, [currentUser]);

  const userRole = currentUser.role;
  const isAdministrator = userRole === 'admin';
  const isGroupLeader = userRole === 'leader';
  const isRegularMember = userRole === 'member';

  // Groups
  const [serviceGroups, setServiceGroups] = useState<ServiceGroup[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GROUPS);
    return saved ? JSON.parse(saved) : INITIAL_SERVICE_GROUPS;
  });

  // Members
  const [members, setMembers] = useState<ChurchMember[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    return saved ? JSON.parse(saved) : INITIAL_MEMBERS;
  });

  // Sessions
  const [sessions, setSessions] = useState<ServiceSession[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  // Active Session
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SESSION_ID);
    return saved || INITIAL_SESSIONS[0].id;
  });

  // Attendance Records (including full multi-week historical records)
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    return saved ? JSON.parse(saved) : getInitialAttendanceRecords();
  });

  // AI Report
  const [aiReport, setAiReport] = useState<AIInsightReport | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AI_REPORT);
    return saved ? JSON.parse(saved) : null;
  });

  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(serviceGroups));
  }, [serviceGroups]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, currentSessionId);
  }, [currentSessionId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendanceRecords));
  }, [attendanceRecords]);

  useEffect(() => {
    if (aiReport) {
      localStorage.setItem(STORAGE_KEYS.AI_REPORT, JSON.stringify(aiReport));
    }
  }, [aiReport]);

  const currentSession = useMemo(() => {
    return sessions.find(s => s.id === currentSessionId) || sessions[0];
  }, [sessions, currentSessionId]);

  const todayRecords = useMemo(() => {
    return attendanceRecords.filter(r => r.sessionId === currentSessionId);
  }, [attendanceRecords, currentSessionId]);

  // Group Management Methods
  const createGroup = (groupData: Omit<ServiceGroup, 'id'>): ServiceGroup => {
    const slug = groupData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const newId = `grp-${slug}-${Date.now().toString(36).substring(2, 6)}`;

    const newGroup: ServiceGroup = {
      ...groupData,
      id: newId,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setServiceGroups(prev => [...prev, newGroup]);
    return newGroup;
  };

  const updateGroup = (updated: ServiceGroup) => {
    setServiceGroups(prev => prev.map(g => (g.id === updated.id ? updated : g)));
    // Sync group name on existing records if updated
    setAttendanceRecords(prev =>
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

      // Reassign members
      setMembers(prev =>
        prev.map(m => (m.groupId === groupId ? { ...m, groupId: targetReassignGroupId } : m))
      );
      // Reassign attendance records
      setAttendanceRecords(prev =>
        prev.map(r =>
          r.groupId === groupId
            ? { ...r, groupId: targetReassignGroupId, groupName: targetName }
            : r
        )
      );
    }

    setServiceGroups(prev => prev.filter(g => g.id !== groupId));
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

    setMembers(prev =>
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

    // Update today's records for this member
    setAttendanceRecords(prev =>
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

    setMembers(prev =>
      prev.map(m =>
        idSet.has(m.id)
          ? {
              ...m,
              groupId: targetGroupId,
            }
          : m
      )
    );

    setAttendanceRecords(prev =>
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
    setServiceGroups(prev =>
      prev.map(g => (g.id === groupId ? { ...g, callTimeMinutesBefore: callMinutes } : g))
    );
  };

  // Member Management
  const addMember = (
    memberData: Omit<ChurchMember, 'id' | 'memberCode' | 'joinedDate' | 'isActive'>
  ): ChurchMember => {
    const nextNum = 1000 + members.length + 1;
    const newMember: ChurchMember = {
      ...memberData,
      id: `m-${Date.now()}`,
      memberCode: `KP-${nextNum}`,
      joinedDate: new Date().toISOString().split('T')[0],
      isActive: true,
    };

    setMembers(prev => [...prev, newMember]);
    return newMember;
  };

  const updateMember = (updated: ChurchMember) => {
    setMembers(prev => prev.map(m => (m.id === updated.id ? updated : m)));
    setAttendanceRecords(prev =>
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
    setMembers(prev => prev.filter(m => m.id !== memberId));
    setAttendanceRecords(prev => prev.filter(r => r.memberId !== memberId));
  };

  // Check In Member
  const checkInMember = (
    memberId: string,
    options?: {
      customTimeStr?: string;
      method?: 'Usher Station' | 'Self Kiosk' | 'Barcode Scan' | 'Admin Manual' | 'Member Self-Check';
      notes?: string;
    }
  ) => {
    const member = members.find(m => m.id === memberId);
    if (!member) {
      return { success: false, message: 'Member record not found.' };
    }

    // Role permission check for Group Leader
    if (isGroupLeader && currentUser.assignedGroupId && member.groupId !== currentUser.assignedGroupId) {
      return {
        success: false,
        message: 'Permission denied: Group leaders can only mark attendance for their own group.',
      };
    }

    const existing = attendanceRecords.find(
      r => r.memberId === memberId && r.sessionId === currentSessionId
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
      memberId: member.id,
      memberName: member.fullName,
      memberCode: member.memberCode,
      groupId: member.groupId,
      groupName: group?.name || 'General Congregation',
      sessionId: currentSessionId,
      date: currentSession.date,
      checkInTimestamp: now.toISOString(),
      checkInTimeFormatted: formattedTime,
      arrivalDifferenceMinutes: diffMinutes,
      punctualityStatus: status,
      checkInMethod: options?.method || (isRegularMember ? 'Member Self-Check' : 'Usher Station'),
      notes: options?.notes || '',
    };

    setAttendanceRecords(prev => [newRecord, ...prev]);

    return {
      success: true,
      record: newRecord,
      message: `${member.fullName} checked in at ${formattedTime} (${status.replace('-', ' ')}).`,
    };
  };

  // Member self-check-in (for current logged in member)
  const memberSelfCheckIn = () => {
    if (!currentUser.memberId) {
      return { success: false, message: 'No member profile associated with this account.' };
    }
    return checkInMember(currentUser.memberId, {
      method: 'Member Self-Check',
      notes: 'Self-checked in via member sanctuary portal',
    });
  };

  const undoCheckIn = (recordId: string) => {
    setAttendanceRecords(prev => prev.filter(r => r.id !== recordId));
  };

  // Multi-Period Analytics Calculation Engine
  const getAnalyticsForPeriod = (
    period: AnalyticsPeriod,
    customStartDate?: string,
    customEndDate?: string,
    filterGroupId?: string
  ) => {
    // Unique list of all session dates sorted chronologically
    const allDates = Array.from(new Set(attendanceRecords.map(r => r.date))).sort();

    // Determine target dates in period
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
      targetDates = allDates.slice(-4);
    }

    const totalServices = targetDates.length;
    const recordsInPeriod = attendanceRecords.filter(r => targetDates.includes(r.date));

    // Filter members if filterGroupId is specified
    const activeMembers = members.filter(
      m => m.isActive && (!filterGroupId || filterGroupId === 'all' || m.groupId === filterGroupId)
    );

    // 1. Overall attendance trend by date
    const overallAttendanceTrend = targetDates.map(date => {
      const recordsOnDate = recordsInPeriod.filter(r => r.date === date);
      const scopedRecords = filterGroupId && filterGroupId !== 'all'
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

    // 2. Group Analytics Summaries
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
        const avgAttendanceRate = totalExpectedPossible > 0
          ? Math.round((gRecords.length / totalExpectedPossible) * 100)
          : 0;

        const onTimeCount = gRecords.filter(
          r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
        ).length;
        const avgPunctualityRate = gRecords.length > 0
          ? Math.round((onTimeCount / gRecords.length) * 100)
          : 0;

        const avgArrivalDeltaMins = gRecords.length > 0
          ? Math.round(gRecords.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / gRecords.length)
          : 0;

        // Consistency score: percentage of group members with >= 75% attendance in period
        const consistentMembers = gMembers.filter(m => {
          const count = gRecords.filter(r => r.memberId === m.id).length;
          return totalServices > 0 && count / totalServices >= 0.75;
        }).length;
        const consistencyScore = gMembers.length > 0
          ? Math.round((consistentMembers / gMembers.length) * 100)
          : 0;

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

    // 3. Member Analytics Summaries
    const memberSummaries: MemberAnalyticsSummary[] = activeMembers.map(member => {
      const mRecords = recordsInPeriod.filter(r => r.memberId === member.id);
      const attendedCount = mRecords.length;
      const attendanceRate = totalServices > 0 ? Math.round((attendedCount / totalServices) * 100) : 0;

      const onTimeCount = mRecords.filter(
        r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
      ).length;
      const punctualityRate = attendedCount > 0 ? Math.round((onTimeCount / attendedCount) * 100) : 0;

      const avgDelta = attendedCount > 0
        ? Math.round(mRecords.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / attendedCount)
        : 0;

      // Calculate current streak from newest date backwards
      let streak = 0;
      for (let i = targetDates.length - 1; i >= 0; i--) {
        const d = targetDates[i];
        if (mRecords.some(r => r.date === d)) {
          streak++;
        } else {
          break;
        }
      }

      // Member attendance tier status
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
    const allScopedRecords = filterGroupId && filterGroupId !== 'all'
      ? recordsInPeriod.filter(r => r.groupId === filterGroupId)
      : recordsInPeriod;
    const allOnTime = allScopedRecords.filter(
      r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time'
    ).length;
    const overallPunctualityRate = allScopedRecords.length > 0
      ? Math.round((allOnTime / allScopedRecords.length) * 100)
      : 0;

    // Growth rate: compare first half of period to second half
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
  };

  // AI Report Generator
  const generateAIReport = async () => {
    setIsGeneratingReport(true);
    try {
      const groupSummaries = serviceGroups.map(group => {
        const groupMembers = members.filter(m => m.groupId === group.id && m.isActive);
        const checkedIn = todayRecords.filter(r => r.groupId === group.id);
        const onTime = checkedIn.filter(r => r.punctualityStatus === 'early' || r.punctualityStatus === 'on-time');
        const avgDelta = checkedIn.length > 0
          ? Math.round(checkedIn.reduce((acc, r) => acc + r.arrivalDifferenceMinutes, 0) / checkedIn.length)
          : 0;

        return {
          groupName: group.name,
          callTimeMinutesBefore: group.callTimeMinutesBefore,
          totalMembers: groupMembers.length,
          checkedInCount: checkedIn.length,
          attendanceRatePct: groupMembers.length > 0 ? Math.round((checkedIn.length / groupMembers.length) * 100) : 0,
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

    const recordsToExport = filterGroupId && filterGroupId !== 'all'
      ? todayRecords.filter(r => r.groupId === filterGroupId)
      : todayRecords;

    const rows = recordsToExport.map(r => {
      const group = serviceGroups.find(g => g.id === r.groupId);
      return [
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
    link.setAttribute('download', `church_attendance_${currentSession.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset demo data
  const resetToDefaultData = () => {
    localStorage.removeItem(STORAGE_KEYS.GROUPS);
    localStorage.removeItem(STORAGE_KEYS.MEMBERS);
    localStorage.removeItem(STORAGE_KEYS.SESSIONS);
    localStorage.removeItem(STORAGE_KEYS.ATTENDANCE);
    localStorage.removeItem(STORAGE_KEYS.AI_REPORT);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_USER);

    setServiceGroups(INITIAL_SERVICE_GROUPS);
    setMembers(INITIAL_MEMBERS);
    setSessions(INITIAL_SESSIONS);
    setCurrentSessionId(INITIAL_SESSIONS[0].id);
    setAttendanceRecords(getInitialAttendanceRecords());
    setCurrentUser(DEFAULT_USERS[0]);
    setAiReport(null);
  };

  return (
    <ChurchContext.Provider
      value={{
        currentUser,
        availableUsers: DEFAULT_USERS,
        setCurrentUser,
        userRole,
        isAdministrator,
        isGroupLeader,
        isRegularMember,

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
        attendanceRecords,
        todayRecords,
        checkInMember,
        memberSelfCheckIn,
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
