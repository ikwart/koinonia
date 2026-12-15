import { ServiceGroup, ServiceSession, ChurchMember, AttendanceRecord, HistoricalSundaySummary } from '../types/church';

export const INITIAL_SERVICE_GROUPS: ServiceGroup[] = [
  {
    id: 'ushers',
    name: 'Ushering & Sanctuary Protocol',
    category: 'hospitality',
    description: 'Welcoming congregation, bulletin distribution, offering collection, and seating logistics.',
    leadName: 'Deacon Caleb Vance',
    leadPhone: '(555) 234-8901',
    callTimeMinutesBefore: 45, // Expected 07:15 AM for 08:00 AM service
    colorTheme: 'amber',
    accentHex: '#D97706',
  },
  {
    id: 'choir',
    name: 'Praise & Worship Choir',
    category: 'worship',
    description: 'Vocalists, band musicians, pre-service acoustic soundchecks, and congregational praise leading.',
    leadName: 'Sister Naomi Adebayo',
    leadPhone: '(555) 345-6789',
    callTimeMinutesBefore: 40, // Expected 07:20 AM
    colorTheme: 'indigo',
    accentHex: '#4F46E5',
  },
  {
    id: 'media',
    name: 'Media, Sound & Broadcast',
    category: 'technical',
    description: 'Sanctuary PA mixing, multi-cam live broadcast, projection slides, and lighting desk.',
    leadName: 'Brother Marcus Thorne',
    leadPhone: '(555) 456-7890',
    callTimeMinutesBefore: 45, // Expected 07:15 AM
    colorTheme: 'sky',
    accentHex: '#0284C7',
  },
  {
    id: 'childrens',
    name: "Children's Ministry & Teachers",
    category: 'teaching',
    description: 'Nursery care, Sunday School curriculum rooms, parent security check-in, and crafts.',
    leadName: 'Hannah Montgomery',
    leadPhone: '(555) 567-8901',
    callTimeMinutesBefore: 30, // Expected 07:30 AM
    colorTheme: 'emerald',
    accentHex: '#059669',
  },
  {
    id: 'greeters',
    name: 'Hospitality & Welcome Desk',
    category: 'hospitality',
    description: 'Foyer greeting, first-time visitor packages, coffee communion fellowship setup.',
    leadName: 'Grace Njoroge',
    leadPhone: '(555) 678-9012',
    callTimeMinutesBefore: 35, // Expected 07:25 AM
    colorTheme: 'rose',
    accentHex: '#E11D48',
  },
  {
    id: 'pastoral',
    name: 'Pastoral Care & Elders',
    category: 'pastoral',
    description: 'Pre-service prayer intercession, altar counseling, pastoral benedictions, and communion.',
    leadName: 'Pastor Samuel Evans',
    leadPhone: '(555) 789-0123',
    callTimeMinutesBefore: 30, // Expected 07:30 AM
    colorTheme: 'purple',
    accentHex: '#7C3AED',
  },
  {
    id: 'youth',
    name: 'Youth & NextGen Leaders',
    category: 'youth',
    description: 'Teen service leads, icebreaker coordination, middle & high school breakout sessions.',
    leadName: 'Elijah & Chloe Brooks',
    leadPhone: '(555) 890-1234',
    callTimeMinutesBefore: 20, // Expected 07:40 AM
    colorTheme: 'teal',
    accentHex: '#0D9488',
  },
  {
    id: 'general',
    name: 'Sanctuary Congregation',
    category: 'congregation',
    description: 'General church members and families attending Sunday morning worship service.',
    leadName: 'Congregational Care Team',
    leadPhone: '(555) 901-2345',
    callTimeMinutesBefore: 0, // Expected at or before 08:00 AM
    colorTheme: 'slate',
    accentHex: '#475569',
  },
];

export const INITIAL_SESSIONS: ServiceSession[] = [
  {
    id: 'session-2026-11-10-first',
    name: 'Sunday Morning First Service',
    date: '2026-11-10',
    startTime: '08:00',
    doorsOpenTime: '07:00',
    location: 'Main Sanctuary',
    targetAttendance: 140,
  },
  {
    id: 'session-2026-11-10-second',
    name: 'Sunday Second Celebration Service',
    date: '2026-11-10',
    startTime: '10:30',
    doorsOpenTime: '09:45',
    location: 'Main Sanctuary',
    targetAttendance: 220,
  },
  {
    id: 'session-2026-11-03',
    name: 'Sunday Celebration Service',
    date: '2026-11-03',
    startTime: '08:00',
    doorsOpenTime: '07:00',
    location: 'Main Sanctuary',
    targetAttendance: 140,
  },
  {
    id: 'session-2026-10-27',
    name: 'Sunday Celebration Service',
    date: '2026-10-27',
    startTime: '08:00',
    doorsOpenTime: '07:00',
    location: 'Main Sanctuary',
    targetAttendance: 140,
  },
];

export const INITIAL_MEMBERS: ChurchMember[] = [
  // Ushers
  { id: 'm-01', memberCode: 'KP-1001', fullName: 'Caleb Vance', phone: '(555) 234-8901', email: 'caleb.v@koinonia.org', groupId: 'ushers', roleInGroup: 'Leader', joinedDate: '2021-03-15', isActive: true },
  { id: 'm-02', memberCode: 'KP-1002', fullName: 'Derrick Osei', phone: '(555) 234-8902', email: 'derrick.o@koinonia.org', groupId: 'ushers', roleInGroup: 'Volunteer', joinedDate: '2022-06-10', isActive: true },
  { id: 'm-03', memberCode: 'KP-1003', fullName: 'Rebecca Sterling', phone: '(555) 234-8903', email: 'rebecca.s@koinonia.org', groupId: 'ushers', roleInGroup: 'Assistant', joinedDate: '2023-01-20', isActive: true },
  { id: 'm-04', memberCode: 'KP-1004', fullName: 'Jonathan Pierce', phone: '(555) 234-8904', email: 'jpierce@gmail.com', groupId: 'ushers', roleInGroup: 'Member', joinedDate: '2024-04-12', isActive: true },
  { id: 'm-05', memberCode: 'KP-1005', fullName: 'Priscilla Morales', phone: '(555) 234-8905', email: 'pmorales@koinonia.org', groupId: 'ushers', roleInGroup: 'Member', joinedDate: '2023-09-01', isActive: true },

  // Choir / Worship
  { id: 'm-06', memberCode: 'KP-1006', fullName: 'Naomi Adebayo', phone: '(555) 345-6789', email: 'naomi.a@koinonia.org', groupId: 'choir', roleInGroup: 'Leader', joinedDate: '2020-08-14', isActive: true },
  { id: 'm-07', memberCode: 'KP-1007', fullName: 'David Kimani', phone: '(555) 345-6790', email: 'dkimani@soundworship.com', groupId: 'choir', roleInGroup: 'Assistant', joinedDate: '2021-11-05', isActive: true },
  { id: 'm-08', memberCode: 'KP-1008', fullName: 'Rachel Zimmerman', phone: '(555) 345-6791', email: 'rzimmerman@gmail.com', groupId: 'choir', roleInGroup: 'Member', joinedDate: '2022-03-18', isActive: true },
  { id: 'm-09', memberCode: 'KP-1009', fullName: 'Solomon Mensah', phone: '(555) 345-6792', email: 'smensah@koinonia.org', groupId: 'choir', roleInGroup: 'Volunteer', joinedDate: '2023-07-22', isActive: true },
  { id: 'm-10', memberCode: 'KP-1010', fullName: 'Esther Lawson', phone: '(555) 345-6793', email: 'elawson@koinonia.org', groupId: 'choir', roleInGroup: 'Member', joinedDate: '2024-02-10', isActive: true },
  { id: 'm-11', memberCode: 'KP-1011', fullName: 'Michael Chen', phone: '(555) 345-6794', email: 'mchen.music@gmail.com', groupId: 'choir', roleInGroup: 'Member', joinedDate: '2023-10-15', isActive: true },

  // Media & Sound
  { id: 'm-12', memberCode: 'KP-1012', fullName: 'Marcus Thorne', phone: '(555) 456-7890', email: 'marcus.t@koinonia.org', groupId: 'media', roleInGroup: 'Leader', joinedDate: '2021-01-10', isActive: true },
  { id: 'm-13', memberCode: 'KP-1013', fullName: 'Bryan Foster', phone: '(555) 456-7891', email: 'bfoster.tech@gmail.com', groupId: 'media', roleInGroup: 'Assistant', joinedDate: '2022-09-04', isActive: true },
  { id: 'm-14', memberCode: 'KP-1014', fullName: 'Chloe Henderson', phone: '(555) 456-7892', email: 'chloe.h@koinonia.org', groupId: 'media', roleInGroup: 'Volunteer', joinedDate: '2023-05-19', isActive: true },
  { id: 'm-15', memberCode: 'KP-1015', fullName: 'Timothy Vance', phone: '(555) 456-7893', email: 'tvance@live.com', groupId: 'media', roleInGroup: 'Member', joinedDate: '2024-08-01', isActive: true },

  // Children's Ministry
  { id: 'm-16', memberCode: 'KP-1016', fullName: 'Hannah Montgomery', phone: '(555) 567-8901', email: 'hannah.m@koinonia.org', groupId: 'childrens', roleInGroup: 'Leader', joinedDate: '2020-04-12', isActive: true },
  { id: 'm-17', memberCode: 'KP-1017', fullName: 'Sarah Jenkins', phone: '(555) 567-8902', email: 'sjenkins@gmail.com', groupId: 'childrens', roleInGroup: 'Volunteer', joinedDate: '2022-02-14', isActive: true },
  { id: 'm-18', memberCode: 'KP-1018', fullName: 'Joshua Taylor', phone: '(555) 567-8903', email: 'jtaylor@koinonia.org', groupId: 'childrens', roleInGroup: 'Member', joinedDate: '2023-08-30', isActive: true },
  { id: 'm-19', memberCode: 'KP-1019', fullName: 'Maria Santos', phone: '(555) 567-8904', email: 'msantos@gmail.com', groupId: 'childrens', roleInGroup: 'Assistant', joinedDate: '2024-01-11', isActive: true },

  // Hospitality & Greeters
  { id: 'm-20', memberCode: 'KP-1020', fullName: 'Grace Njoroge', phone: '(555) 678-9012', email: 'grace.n@koinonia.org', groupId: 'greeters', roleInGroup: 'Leader', joinedDate: '2021-05-19', isActive: true },
  { id: 'm-21', memberCode: 'KP-1021', fullName: 'Linda Washington', phone: '(555) 678-9013', email: 'lwash@gmail.com', groupId: 'greeters', roleInGroup: 'Volunteer', joinedDate: '2022-11-20', isActive: true },
  { id: 'm-22', memberCode: 'KP-1022', fullName: 'Robert DeLuca', phone: '(555) 678-9014', email: 'rdeluca@koinonia.org', groupId: 'greeters', roleInGroup: 'Member', joinedDate: '2023-06-08', isActive: true },
  { id: 'm-23', memberCode: 'KP-1023', fullName: 'Abigail Clark', phone: '(555) 678-9015', email: 'aclark@gmail.com', groupId: 'greeters', roleInGroup: 'Member', joinedDate: '2024-03-25', isActive: true },

  // Pastoral Care & Elders
  { id: 'm-24', memberCode: 'KP-1024', fullName: 'Pastor Samuel Evans', phone: '(555) 789-0123', email: 'pastor.samuel@koinonia.org', groupId: 'pastoral', roleInGroup: 'Pastor', joinedDate: '2019-01-01', isActive: true },
  { id: 'm-25', memberCode: 'KP-1025', fullName: 'Elder Matthew Adeyemi', phone: '(555) 789-0124', email: 'elder.adeyemi@koinonia.org', groupId: 'pastoral', roleInGroup: 'Leader', joinedDate: '2019-06-15', isActive: true },
  { id: 'm-26', memberCode: 'KP-1026', fullName: 'Pastor Deborah Miller', phone: '(555) 789-0125', email: 'deborah.m@koinonia.org', groupId: 'pastoral', roleInGroup: 'Pastor', joinedDate: '2020-09-01', isActive: true },
  { id: 'm-27', memberCode: 'KP-1027', fullName: 'Elder Joseph Ramirez', phone: '(555) 789-0126', email: 'jramirez@koinonia.org', groupId: 'pastoral', roleInGroup: 'Assistant', joinedDate: '2021-12-10', isActive: true },

  // Youth & Student Fellowship
  { id: 'm-28', memberCode: 'KP-1028', fullName: 'Elijah Brooks', phone: '(555) 890-1234', email: 'elijah.b@koinonia.org', groupId: 'youth', roleInGroup: 'Leader', joinedDate: '2022-04-10', isActive: true },
  { id: 'm-29', memberCode: 'KP-1029', fullName: 'Chloe Brooks', phone: '(555) 890-1235', email: 'chloe.b@koinonia.org', groupId: 'youth', roleInGroup: 'Leader', joinedDate: '2022-04-10', isActive: true },
  { id: 'm-30', memberCode: 'KP-1030', fullName: 'Daniel Okafor', phone: '(555) 890-1236', email: 'dokafor@gmail.com', groupId: 'youth', roleInGroup: 'Member', joinedDate: '2023-03-02', isActive: true },
  { id: 'm-31', memberCode: 'KP-1031', fullName: 'Zoe Martinez', phone: '(555) 890-1237', email: 'zoe.m@koinonia.org', groupId: 'youth', roleInGroup: 'Volunteer', joinedDate: '2024-05-18', isActive: true },

  // Congregation / Families
  { id: 'm-32', memberCode: 'KP-1032', fullName: 'Arthur Pendelton', phone: '(555) 901-2345', email: 'arthur.p@gmail.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2020-02-11', isActive: true },
  { id: 'm-33', memberCode: 'KP-1033', fullName: 'Beatrice Pendelton', phone: '(555) 901-2346', email: 'beatrice.p@gmail.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2020-02-11', isActive: true },
  { id: 'm-34', memberCode: 'KP-1034', fullName: 'Emmanuel Nwosu', phone: '(555) 901-2347', email: 'enwosu@gmail.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2022-08-15', isActive: true },
  { id: 'm-35', memberCode: 'KP-1035', fullName: 'Grace Nwosu', phone: '(555) 901-2348', email: 'gnwosu@gmail.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2022-08-15', isActive: true },
  { id: 'm-36', memberCode: 'KP-1036', fullName: 'Lucas Bennett', phone: '(555) 901-2349', email: 'lbennett@gmail.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2023-11-09', isActive: true },
  { id: 'm-37', memberCode: 'KP-1037', fullName: 'Sophia Bennett', phone: '(555) 901-2350', email: 'sbennett@gmail.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2023-11-09', isActive: true },
  { id: 'm-38', memberCode: 'KP-1038', fullName: 'Kofi Mensah', phone: '(555) 901-2351', email: 'kmensah@yahoo.com', groupId: 'general', roleInGroup: 'Member', joinedDate: '2024-07-04', isActive: true },
];

// Helper to calculate punctuality status based on call time
export function calculatePunctuality(
  checkInDate: string,
  checkInTimeStr: string, // "HH:MM"
  serviceStartTimeStr: string, // "08:00"
  callTimeMinutesBefore: number // e.g. 45 min
): { status: 'early' | 'on-time' | 'late-mild' | 'late-severe'; diffMinutes: number } {
  const [sH, sM] = serviceStartTimeStr.split(':').map(Number);
  const [cH, cM] = checkInTimeStr.split(':').map(Number);

  const serviceMinutes = sH * 60 + sM;
  const targetCallMinutes = serviceMinutes - callTimeMinutesBefore;
  const actualCheckInMinutes = cH * 60 + cM;

  const diffMinutes = actualCheckInMinutes - targetCallMinutes;
  // diffMinutes <= -10: early
  // diffMinutes between -10 and +10: on-time
  // diffMinutes between 11 and 25: late-mild
  // diffMinutes > 25: late-severe

  if (diffMinutes < -10) {
    return { status: 'early', diffMinutes };
  } else if (diffMinutes <= 10) {
    return { status: 'on-time', diffMinutes };
  } else if (diffMinutes <= 25) {
    return { status: 'late-mild', diffMinutes };
  } else {
    return { status: 'late-severe', diffMinutes };
  }
}

// Initial records for Today's Sunday Service (2026-11-10, 08:00 AM start)
export const INITIAL_TODAY_RECORDS: AttendanceRecord[] = [
  // Ushers (Call time: 07:15 AM)
  {
    id: 'att-101',
    memberId: 'm-01',
    memberName: 'Caleb Vance',
    memberCode: 'KP-1001',
    groupId: 'ushers',
    groupName: 'Ushering & Sanctuary Protocol',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:05:12',
    checkInTimeFormatted: '07:05 AM',
    arrivalDifferenceMinutes: -10,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
    notes: 'Opened sanctuary doors and set out order of service bulletins',
  },
  {
    id: 'att-102',
    memberId: 'm-02',
    memberName: 'Derrick Osei',
    memberCode: 'KP-1002',
    groupId: 'ushers',
    groupName: 'Ushering & Sanctuary Protocol',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:12:30',
    checkInTimeFormatted: '07:12 AM',
    arrivalDifferenceMinutes: -3,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-103',
    memberId: 'm-03',
    memberName: 'Rebecca Sterling',
    memberCode: 'KP-1003',
    groupId: 'ushers',
    groupName: 'Ushering & Sanctuary Protocol',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:16:15',
    checkInTimeFormatted: '07:16 AM',
    arrivalDifferenceMinutes: 1,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-104',
    memberId: 'm-04',
    memberName: 'Jonathan Pierce',
    memberCode: 'KP-1004',
    groupId: 'ushers',
    groupName: 'Ushering & Sanctuary Protocol',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:32:40',
    checkInTimeFormatted: '07:32 AM',
    arrivalDifferenceMinutes: 17,
    punctualityStatus: 'late-mild',
    checkInMethod: 'Self Kiosk',
    notes: 'Encountered traffic delay on Highway 4',
  },

  // Media Team (Call time: 07:15 AM)
  {
    id: 'att-105',
    memberId: 'm-12',
    memberName: 'Marcus Thorne',
    memberCode: 'KP-1012',
    groupId: 'media',
    groupName: 'Media, Sound & Broadcast',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:00:00',
    checkInTimeFormatted: '07:00 AM',
    arrivalDifferenceMinutes: -15,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
    notes: 'Power up audio console and livestream check completed',
  },
  {
    id: 'att-106',
    memberId: 'm-13',
    memberName: 'Bryan Foster',
    memberCode: 'KP-1013',
    groupId: 'media',
    groupName: 'Media, Sound & Broadcast',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:11:20',
    checkInTimeFormatted: '07:11 AM',
    arrivalDifferenceMinutes: -4,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-107',
    memberId: 'm-14',
    memberName: 'Chloe Henderson',
    memberCode: 'KP-1014',
    groupId: 'media',
    groupName: 'Media, Sound & Broadcast',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:14:05',
    checkInTimeFormatted: '07:14 AM',
    arrivalDifferenceMinutes: -1,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },

  // Choir / Worship Team (Call time: 07:20 AM)
  {
    id: 'att-108',
    memberId: 'm-06',
    memberName: 'Naomi Adebayo',
    memberCode: 'KP-1006',
    groupId: 'choir',
    groupName: 'Praise & Worship Choir',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:08:15',
    checkInTimeFormatted: '07:08 AM',
    arrivalDifferenceMinutes: -12,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
    notes: 'Led pre-service vocal warm-ups and prayer',
  },
  {
    id: 'att-109',
    memberId: 'm-07',
    memberName: 'David Kimani',
    memberCode: 'KP-1007',
    groupId: 'choir',
    groupName: 'Praise & Worship Choir',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:18:50',
    checkInTimeFormatted: '07:18 AM',
    arrivalDifferenceMinutes: -2,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-110',
    memberId: 'm-08',
    memberName: 'Rachel Zimmerman',
    memberCode: 'KP-1008',
    groupId: 'choir',
    groupName: 'Praise & Worship Choir',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:21:10',
    checkInTimeFormatted: '07:21 AM',
    arrivalDifferenceMinutes: 1,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-111',
    memberId: 'm-09',
    memberName: 'Solomon Mensah',
    memberCode: 'KP-1009',
    groupId: 'choir',
    groupName: 'Praise & Worship Choir',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:38:35',
    checkInTimeFormatted: '07:38 AM',
    arrivalDifferenceMinutes: 18,
    punctualityStatus: 'late-mild',
    checkInMethod: 'Self Kiosk',
  },
  {
    id: 'att-112',
    memberId: 'm-10',
    memberName: 'Esther Lawson',
    memberCode: 'KP-1010',
    groupId: 'choir',
    groupName: 'Praise & Worship Choir',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:23:20',
    checkInTimeFormatted: '07:23 AM',
    arrivalDifferenceMinutes: 3,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },

  // Children's Ministry (Call time: 07:30 AM)
  {
    id: 'att-113',
    memberId: 'm-16',
    memberName: 'Hannah Montgomery',
    memberCode: 'KP-1016',
    groupId: 'childrens',
    groupName: "Children's Ministry & Teachers",
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:15:00',
    checkInTimeFormatted: '07:15 AM',
    arrivalDifferenceMinutes: -15,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
    notes: 'Sunday school craft kits sanitized and ready',
  },
  {
    id: 'att-114',
    memberId: 'm-17',
    memberName: 'Sarah Jenkins',
    memberCode: 'KP-1017',
    groupId: 'childrens',
    groupName: "Children's Ministry & Teachers",
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:28:30',
    checkInTimeFormatted: '07:28 AM',
    arrivalDifferenceMinutes: -2,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-115',
    memberId: 'm-18',
    memberName: 'Joshua Taylor',
    memberCode: 'KP-1018',
    groupId: 'childrens',
    groupName: "Children's Ministry & Teachers",
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:34:12',
    checkInTimeFormatted: '07:34 AM',
    arrivalDifferenceMinutes: 4,
    punctualityStatus: 'on-time',
    checkInMethod: 'Self Kiosk',
  },

  // Hospitality & Greeters (Call time: 07:25 AM)
  {
    id: 'att-116',
    memberId: 'm-20',
    memberName: 'Grace Njoroge',
    memberCode: 'KP-1020',
    groupId: 'greeters',
    groupName: 'Hospitality & Welcome Desk',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:17:00',
    checkInTimeFormatted: '07:17 AM',
    arrivalDifferenceMinutes: -8,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
    notes: 'Coffee & tea service brewed and prepared',
  },
  {
    id: 'att-117',
    memberId: 'm-21',
    memberName: 'Linda Washington',
    memberCode: 'KP-1021',
    groupId: 'greeters',
    groupName: 'Hospitality & Welcome Desk',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:24:15',
    checkInTimeFormatted: '07:24 AM',
    arrivalDifferenceMinutes: -1,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-118',
    memberId: 'm-22',
    memberName: 'Robert DeLuca',
    memberCode: 'KP-1022',
    groupId: 'greeters',
    groupName: 'Hospitality & Welcome Desk',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:48:00',
    checkInTimeFormatted: '07:48 AM',
    arrivalDifferenceMinutes: 23,
    punctualityStatus: 'late-mild',
    checkInMethod: 'Self Kiosk',
  },

  // Pastoral Care & Elders (Call time: 07:30 AM)
  {
    id: 'att-119',
    memberId: 'm-24',
    memberName: 'Pastor Samuel Evans',
    memberCode: 'KP-1024',
    groupId: 'pastoral',
    groupName: 'Pastoral Care & Elders',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:00:00',
    checkInTimeFormatted: '07:00 AM',
    arrivalDifferenceMinutes: -30,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
    notes: 'Leading pastoral prayer in the prayer room',
  },
  {
    id: 'att-120',
    memberId: 'm-25',
    memberName: 'Elder Matthew Adeyemi',
    memberCode: 'KP-1025',
    groupId: 'pastoral',
    groupName: 'Pastoral Care & Elders',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:14:00',
    checkInTimeFormatted: '07:14 AM',
    arrivalDifferenceMinutes: -16,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-121',
    memberId: 'm-26',
    memberName: 'Pastor Deborah Miller',
    memberCode: 'KP-1026',
    groupId: 'pastoral',
    groupName: 'Pastoral Care & Elders',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:22:10',
    checkInTimeFormatted: '07:22 AM',
    arrivalDifferenceMinutes: -8,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },

  // Youth Leaders (Call time: 07:40 AM)
  {
    id: 'att-122',
    memberId: 'm-28',
    memberName: 'Elijah Brooks',
    memberCode: 'KP-1028',
    groupId: 'youth',
    groupName: 'Youth & NextGen Leaders',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:35:40',
    checkInTimeFormatted: '07:35 AM',
    arrivalDifferenceMinutes: -4,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-123',
    memberId: 'm-29',
    memberName: 'Chloe Brooks',
    memberCode: 'KP-1029',
    groupId: 'youth',
    groupName: 'Youth & NextGen Leaders',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:36:05',
    checkInTimeFormatted: '07:36 AM',
    arrivalDifferenceMinutes: -4,
    punctualityStatus: 'on-time',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-124',
    memberId: 'm-30',
    memberName: 'Daniel Okafor',
    memberCode: 'KP-1030',
    groupId: 'youth',
    groupName: 'Youth & NextGen Leaders',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:54:18',
    checkInTimeFormatted: '07:54 AM',
    arrivalDifferenceMinutes: 14,
    punctualityStatus: 'late-mild',
    checkInMethod: 'Self Kiosk',
  },

  // General Congregation (Call time: 08:00 AM)
  {
    id: 'att-125',
    memberId: 'm-32',
    memberName: 'Arthur Pendelton',
    memberCode: 'KP-1032',
    groupId: 'general',
    groupName: 'Sanctuary Congregation',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:44:22',
    checkInTimeFormatted: '07:44 AM',
    arrivalDifferenceMinutes: -16,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-126',
    memberId: 'm-33',
    memberName: 'Beatrice Pendelton',
    memberCode: 'KP-1033',
    groupId: 'general',
    groupName: 'Sanctuary Congregation',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:44:25',
    checkInTimeFormatted: '07:44 AM',
    arrivalDifferenceMinutes: -16,
    punctualityStatus: 'early',
    checkInMethod: 'Usher Station',
  },
  {
    id: 'att-127',
    memberId: 'm-34',
    memberName: 'Emmanuel Nwosu',
    memberCode: 'KP-1034',
    groupId: 'general',
    groupName: 'Sanctuary Congregation',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:58:40',
    checkInTimeFormatted: '07:58 AM',
    arrivalDifferenceMinutes: -1,
    punctualityStatus: 'on-time',
    checkInMethod: 'Self Kiosk',
  },
  {
    id: 'att-128',
    memberId: 'm-35',
    memberName: 'Grace Nwosu',
    memberCode: 'KP-1035',
    groupId: 'general',
    groupName: 'Sanctuary Congregation',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T07:58:42',
    checkInTimeFormatted: '07:58 AM',
    arrivalDifferenceMinutes: -1,
    punctualityStatus: 'on-time',
    checkInMethod: 'Self Kiosk',
  },
  {
    id: 'att-129',
    memberId: 'm-36',
    memberName: 'Lucas Bennett',
    memberCode: 'KP-1036',
    groupId: 'general',
    groupName: 'Sanctuary Congregation',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T08:14:15',
    checkInTimeFormatted: '08:14 AM',
    arrivalDifferenceMinutes: 14,
    punctualityStatus: 'late-mild',
    checkInMethod: 'Self Kiosk',
    notes: 'Arrived during opening worship anthem',
  },
  {
    id: 'att-130',
    memberId: 'm-38',
    memberName: 'Kofi Mensah',
    memberCode: 'KP-1038',
    groupId: 'general',
    groupName: 'Sanctuary Congregation',
    sessionId: 'session-2026-11-10-first',
    date: '2026-11-10',
    checkInTimestamp: '2026-11-10T08:32:10',
    checkInTimeFormatted: '08:32 AM',
    arrivalDifferenceMinutes: 32,
    punctualityStatus: 'late-severe',
    checkInMethod: 'Self Kiosk',
    notes: 'Arrived during pastoral announcements',
  },
];

// Historical trends across the last 5 Sundays
export const HISTORICAL_SUNDAYS: HistoricalSundaySummary[] = [
  {
    date: '2026-10-12',
    serviceName: 'Sunday Morning Service',
    totalPresent: 34,
    totalExpected: 38,
    punctualityRate: 88,
    onTimeOrEarlyCount: 30,
    lateCount: 4,
    topGroupAttendance: 'Media & Technical',
    groupStats: [
      { groupId: 'ushers', groupName: 'Ushering & Sanctuary Protocol', present: 5, total: 5, avgArrivalDeltaMins: -8, onTimeRate: 100 },
      { groupId: 'choir', groupName: 'Praise & Worship Choir', present: 6, total: 6, avgArrivalDeltaMins: -2, onTimeRate: 83 },
      { groupId: 'media', groupName: 'Media, Sound & Broadcast', present: 4, total: 4, avgArrivalDeltaMins: -14, onTimeRate: 100 },
      { groupId: 'childrens', groupName: "Children's Ministry & Teachers", present: 4, total: 4, avgArrivalDeltaMins: -5, onTimeRate: 100 },
      { groupId: 'greeters', groupName: 'Hospitality & Welcome Desk', present: 3, total: 4, avgArrivalDeltaMins: 3, onTimeRate: 67 },
      { groupId: 'pastoral', groupName: 'Pastoral Care & Elders', present: 4, total: 4, avgArrivalDeltaMins: -18, onTimeRate: 100 },
      { groupId: 'youth', groupName: 'Youth & NextGen Leaders', present: 3, total: 4, avgArrivalDeltaMins: 6, onTimeRate: 67 },
      { groupId: 'general', groupName: 'Sanctuary Congregation', present: 5, total: 7, avgArrivalDeltaMins: 4, onTimeRate: 60 },
    ],
  },
  {
    date: '2026-10-19',
    serviceName: 'Sunday Morning Service',
    totalPresent: 36,
    totalExpected: 38,
    punctualityRate: 92,
    onTimeOrEarlyCount: 33,
    lateCount: 3,
    topGroupAttendance: 'Pastoral & Elders',
    groupStats: [
      { groupId: 'ushers', groupName: 'Ushering & Sanctuary Protocol', present: 5, total: 5, avgArrivalDeltaMins: -10, onTimeRate: 100 },
      { groupId: 'choir', groupName: 'Praise & Worship Choir', present: 6, total: 6, avgArrivalDeltaMins: -4, onTimeRate: 100 },
      { groupId: 'media', groupName: 'Media, Sound & Broadcast', present: 4, total: 4, avgArrivalDeltaMins: -12, onTimeRate: 100 },
      { groupId: 'childrens', groupName: "Children's Ministry & Teachers", present: 3, total: 4, avgArrivalDeltaMins: -3, onTimeRate: 100 },
      { groupId: 'greeters', groupName: 'Hospitality & Welcome Desk', present: 4, total: 4, avgArrivalDeltaMins: -1, onTimeRate: 75 },
      { groupId: 'pastoral', groupName: 'Pastoral Care & Elders', present: 4, total: 4, avgArrivalDeltaMins: -15, onTimeRate: 100 },
      { groupId: 'youth', groupName: 'Youth & NextGen Leaders', present: 4, total: 4, avgArrivalDeltaMins: 2, onTimeRate: 75 },
      { groupId: 'general', groupName: 'Sanctuary Congregation', present: 6, total: 7, avgArrivalDeltaMins: 2, onTimeRate: 83 },
    ],
  },
  {
    date: '2026-10-26',
    serviceName: 'Sunday Morning Service',
    totalPresent: 32,
    totalExpected: 38,
    punctualityRate: 81,
    onTimeOrEarlyCount: 26,
    lateCount: 6,
    topGroupAttendance: 'Ushering & Protocol',
    groupStats: [
      { groupId: 'ushers', groupName: 'Ushering & Sanctuary Protocol', present: 4, total: 5, avgArrivalDeltaMins: -6, onTimeRate: 100 },
      { groupId: 'choir', groupName: 'Praise & Worship Choir', present: 5, total: 6, avgArrivalDeltaMins: 7, onTimeRate: 60 },
      { groupId: 'media', groupName: 'Media, Sound & Broadcast', present: 4, total: 4, avgArrivalDeltaMins: -10, onTimeRate: 100 },
      { groupId: 'childrens', groupName: "Children's Ministry & Teachers", present: 4, total: 4, avgArrivalDeltaMins: 2, onTimeRate: 75 },
      { groupId: 'greeters', groupName: 'Hospitality & Welcome Desk', present: 3, total: 4, avgArrivalDeltaMins: 5, onTimeRate: 67 },
      { groupId: 'pastoral', groupName: 'Pastoral Care & Elders', present: 4, total: 4, avgArrivalDeltaMins: -16, onTimeRate: 100 },
      { groupId: 'youth', groupName: 'Youth & NextGen Leaders', present: 3, total: 4, avgArrivalDeltaMins: 11, onTimeRate: 33 },
      { groupId: 'general', groupName: 'Sanctuary Congregation', present: 5, total: 7, avgArrivalDeltaMins: 8, onTimeRate: 60 },
    ],
  },
  {
    date: '2026-11-02',
    serviceName: 'Communion Sunday Service',
    totalPresent: 37,
    totalExpected: 38,
    punctualityRate: 95,
    onTimeOrEarlyCount: 35,
    lateCount: 2,
    topGroupAttendance: 'Ushering & Protocol',
    groupStats: [
      { groupId: 'ushers', groupName: 'Ushering & Sanctuary Protocol', present: 5, total: 5, avgArrivalDeltaMins: -12, onTimeRate: 100 },
      { groupId: 'choir', groupName: 'Praise & Worship Choir', present: 6, total: 6, avgArrivalDeltaMins: -6, onTimeRate: 100 },
      { groupId: 'media', groupName: 'Media, Sound & Broadcast', present: 4, total: 4, avgArrivalDeltaMins: -15, onTimeRate: 100 },
      { groupId: 'childrens', groupName: "Children's Ministry & Teachers", present: 4, total: 4, avgArrivalDeltaMins: -7, onTimeRate: 100 },
      { groupId: 'greeters', groupName: 'Hospitality & Welcome Desk', present: 4, total: 4, avgArrivalDeltaMins: -4, onTimeRate: 100 },
      { groupId: 'pastoral', groupName: 'Pastoral Care & Elders', present: 4, total: 4, avgArrivalDeltaMins: -20, onTimeRate: 100 },
      { groupId: 'youth', groupName: 'Youth & NextGen Leaders', present: 4, total: 4, avgArrivalDeltaMins: 0, onTimeRate: 75 },
      { groupId: 'general', groupName: 'Sanctuary Congregation', present: 6, total: 7, avgArrivalDeltaMins: -2, onTimeRate: 83 },
    ],
  },
  {
    date: '2026-11-09',
    serviceName: 'Harvest & Gratitude Sunday',
    totalPresent: 35,
    totalExpected: 38,
    punctualityRate: 89,
    onTimeOrEarlyCount: 31,
    lateCount: 4,
    topGroupAttendance: 'Media, Sound & Broadcast',
    groupStats: [
      { groupId: 'ushers', groupName: 'Ushering & Sanctuary Protocol', present: 5, total: 5, avgArrivalDeltaMins: -9, onTimeRate: 100 },
      { groupId: 'choir', groupName: 'Praise & Worship Choir', present: 5, total: 6, avgArrivalDeltaMins: -1, onTimeRate: 80 },
      { groupId: 'media', groupName: 'Media, Sound & Broadcast', present: 4, total: 4, avgArrivalDeltaMins: -14, onTimeRate: 100 },
      { groupId: 'childrens', groupName: "Children's Ministry & Teachers", present: 4, total: 4, avgArrivalDeltaMins: -4, onTimeRate: 100 },
      { groupId: 'greeters', groupName: 'Hospitality & Welcome Desk', present: 3, total: 4, avgArrivalDeltaMins: 2, onTimeRate: 67 },
      { groupId: 'pastoral', groupName: 'Pastoral Care & Elders', present: 4, total: 4, avgArrivalDeltaMins: -17, onTimeRate: 100 },
      { groupId: 'youth', groupName: 'Youth & NextGen Leaders', present: 4, total: 4, avgArrivalDeltaMins: 5, onTimeRate: 75 },
      { groupId: 'general', groupName: 'Sanctuary Congregation', present: 6, total: 7, avgArrivalDeltaMins: 5, onTimeRate: 67 },
    ],
  },
];

// Pre-configured simulated users for role system
export const DEFAULT_USERS = [
  {
    id: 'user-admin-1',
    name: 'Pastor Samuel Evans',
    role: 'admin' as const,
    email: 'pastor.samuel@koinonia.org',
    title: 'Senior Pastor & Administrator',
    memberId: 'm-24',
  },
  {
    id: 'user-admin-2',
    name: 'Elder Matthew Adeyemi',
    role: 'admin' as const,
    email: 'elder.adeyemi@koinonia.org',
    title: 'Executive Pastor / Operations',
    memberId: 'm-25',
  },
  {
    id: 'user-leader-choir',
    name: 'Sister Naomi Adebayo',
    role: 'leader' as const,
    assignedGroupId: 'choir',
    email: 'naomi.a@koinonia.org',
    title: 'Worship Team & Choir Director',
    memberId: 'm-06',
  },
  {
    id: 'user-leader-ushers',
    name: 'Deacon Caleb Vance',
    role: 'leader' as const,
    assignedGroupId: 'ushers',
    email: 'caleb.v@koinonia.org',
    title: 'Head of Ushering & Protocol',
    memberId: 'm-01',
  },
  {
    id: 'user-leader-media',
    name: 'Marcus Thorne',
    role: 'leader' as const,
    assignedGroupId: 'media',
    email: 'marcus.t@koinonia.org',
    title: 'Media & Production Lead',
    memberId: 'm-12',
  },
  {
    id: 'user-member-1',
    name: 'Arthur Pendelton',
    role: 'member' as const,
    email: 'arthur.p@gmail.com',
    title: 'Congregation Member',
    memberId: 'm-32',
  },
  {
    id: 'user-member-2',
    name: 'Rachel Zimmerman',
    role: 'member' as const,
    email: 'rzimmerman@gmail.com',
    title: 'Choir Vocalist / Member',
    memberId: 'm-08',
  },
];

// Multi-week historical attendance records generator (for deep 4w, 8w, 12w customizable analytics)
export function getInitialAttendanceRecords(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [...INITIAL_TODAY_RECORDS];

  // Past Sunday dates for history
  const pastSundays = [
    { date: '2026-11-09', sessionId: 'session-2026-11-09' },
    { date: '2026-11-02', sessionId: 'session-2026-11-02' },
    { date: '2026-10-26', sessionId: 'session-2026-10-26' },
    { date: '2026-10-19', sessionId: 'session-2026-10-19' },
    { date: '2026-10-12', sessionId: 'session-2026-10-12' },
    { date: '2026-10-05', sessionId: 'session-2026-10-05' },
    { date: '2026-09-28', sessionId: 'session-2026-09-28' },
    { date: '2026-09-21', sessionId: 'session-2026-09-21' },
  ];

  pastSundays.forEach((ps, weekIndex) => {
    INITIAL_MEMBERS.forEach((member, memberIndex) => {
      // Deterministic attendance rate based on member index and week to simulate realistic variety
      // Some members are 100% faithful, others have occasional absences, a couple are irregular
      const attendanceSeed = (memberIndex * 7 + weekIndex * 13) % 100;
      let shouldAttend = true;

      // Leaders attend 95% of the time, regular members 80%, a couple at 40-50%
      if (member.roleInGroup === 'Leader' || member.roleInGroup === 'Pastor') {
        shouldAttend = attendanceSeed > 5;
      } else if (member.id === 'm-38' || member.id === 'm-23') {
        shouldAttend = attendanceSeed > 50; // irregular members
      } else {
        shouldAttend = attendanceSeed > 18;
      }

      if (!shouldAttend) return;

      const group = INITIAL_SERVICE_GROUPS.find(g => g.id === member.groupId);
      const callTime = group ? group.callTimeMinutesBefore : 0;

      // Target duty time in minutes from midnight (08:00 is 480 minutes)
      const targetMins = 480 - callTime;

      // Arrival variation (-15 to +20 mins)
      const variation = ((memberIndex * 11 + weekIndex * 17) % 36) - 15;
      const actualMins = targetMins + variation;

      const h = Math.floor(actualMins / 60);
      const m = Math.abs(actualMins % 60);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayH = h % 12 === 0 ? 12 : h % 12;
      const formattedTime = `${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;

      let status: 'early' | 'on-time' | 'late-mild' | 'late-severe' = 'on-time';
      if (variation < -10) status = 'early';
      else if (variation <= 10) status = 'on-time';
      else if (variation <= 25) status = 'late-mild';
      else status = 'late-severe';

      records.push({
        id: `att-hist-${ps.date}-${member.id}`,
        memberId: member.id,
        memberName: member.fullName,
        memberCode: member.memberCode,
        groupId: member.groupId,
        groupName: group?.name || 'General Congregation',
        sessionId: ps.sessionId,
        date: ps.date,
        checkInTimestamp: `${ps.date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`,
        checkInTimeFormatted: formattedTime,
        arrivalDifferenceMinutes: variation,
        punctualityStatus: status,
        checkInMethod: variation < -5 ? 'Usher Station' : 'Self Kiosk',
      });
    });
  });

  return records;
}

