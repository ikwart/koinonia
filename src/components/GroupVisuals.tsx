import React from 'react';
import { ChurchMember } from '../types/church';

export type GroupSceneKind =
  | 'choir'
  | 'media'
  | 'logistics'
  | 'hospitality'
  | 'youth'
  | 'education'
  | 'prayer'
  | 'constellation';

export interface GroupVisualTheme {
  id: GroupSceneKind;
  label: string;
  actionLabel: string;
  gradientFrom: string;
  gradientTo: string;
  darkGradientFrom: string;
  darkGradientTo: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  borderTint: string;
  avatarBg: string;
  avatarText: string;
}

const FALLBACK_PALETTES: Array<{
  from: string;
  to: string;
  darkFrom: string;
  darkTo: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  borderTint: string;
  avatarBg: string;
  avatarText: string;
}> = [
  {
    from: '#F1F5F9',
    to: '#E2E8F0',
    darkFrom: '#1E293B',
    darkTo: '#172030',
    accent: '#475569',
    accentSoft: 'rgba(71, 85, 105, 0.12)',
    accentText: '#334155',
    borderTint: 'rgba(71, 85, 105, 0.18)',
    avatarBg: '#E2E8F0',
    avatarText: '#334155',
  },
  {
    from: '#EEF2FF',
    to: '#E0E7FF',
    darkFrom: '#1E233F',
    darkTo: '#181C33',
    accent: '#4F5BD5',
    accentSoft: 'rgba(79, 91, 213, 0.12)',
    accentText: '#3730A3',
    borderTint: 'rgba(79, 91, 213, 0.2)',
    avatarBg: '#E0E7FF',
    avatarText: '#3730A3',
  },
  {
    from: '#F0FDFA',
    to: '#CCFBF1',
    darkFrom: '#122929',
    darkTo: '#102022',
    accent: '#0D9488',
    accentSoft: 'rgba(13, 148, 136, 0.12)',
    accentText: '#0F766E',
    borderTint: 'rgba(13, 148, 136, 0.2)',
    avatarBg: '#CCFBF1',
    avatarText: '#0F766E',
  },
  {
    from: '#FDF2F8',
    to: '#FCE7F3',
    darkFrom: '#2C1826',
    darkTo: '#211420',
    accent: '#BE185D',
    accentSoft: 'rgba(190, 24, 93, 0.11)',
    accentText: '#9D174D',
    borderTint: 'rgba(190, 24, 93, 0.18)',
    avatarBg: '#FCE7F3',
    avatarText: '#9D174D',
  },
  {
    from: '#F7FEE7',
    to: '#ECFCCB',
    darkFrom: '#1F2A18',
    darkTo: '#182115',
    accent: '#4D7C0F',
    accentSoft: 'rgba(77, 124, 15, 0.12)',
    accentText: '#3F6212',
    borderTint: 'rgba(77, 124, 15, 0.2)',
    avatarBg: '#ECFCCB',
    avatarText: '#3F6212',
  },
  {
    from: '#EFF6FF',
    to: '#DBEAFE',
    darkFrom: '#17233B',
    darkTo: '#131C30',
    accent: '#2563EB',
    accentSoft: 'rgba(37, 99, 235, 0.12)',
    accentText: '#1D4ED8',
    borderTint: 'rgba(37, 99, 235, 0.2)',
    avatarBg: '#DBEAFE',
    avatarText: '#1D4ED8',
  },
];

export const GROUP_THEME_PRESETS: Record<
  Exclude<GroupSceneKind, 'constellation'>,
  GroupVisualTheme
> = {
  choir: {
    id: 'choir',
    label: 'Worship & Music',
    actionLabel: 'Rehearsal Pulse',
    gradientFrom: '#EEF2FF',
    gradientTo: '#E0E7FF',
    darkGradientFrom: '#1F2340',
    darkGradientTo: '#181B33',
    accent: '#4F46E5',
    accentSoft: 'rgba(79, 70, 229, 0.13)',
    accentText: '#4338CA',
    borderTint: 'rgba(79, 70, 229, 0.22)',
    avatarBg: '#E0E7FF',
    avatarText: '#3730A3',
  },
  media: {
    id: 'media',
    label: 'Media & Tech',
    actionLabel: 'Signal Preview',
    gradientFrom: '#F0F9FF',
    gradientTo: '#E0F2FE',
    darkGradientFrom: '#132638',
    darkGradientTo: '#111F2E',
    accent: '#0284C7',
    accentSoft: 'rgba(2, 132, 199, 0.13)',
    accentText: '#0369A1',
    borderTint: 'rgba(2, 132, 199, 0.22)',
    avatarBg: '#E0F2FE',
    avatarText: '#075985',
  },
  logistics: {
    id: 'logistics',
    label: 'Protocol & Flow',
    actionLabel: 'Trace Route',
    gradientFrom: '#ECFDF5',
    gradientTo: '#D1FAE5',
    darkGradientFrom: '#122923',
    darkGradientTo: '#10211D',
    accent: '#059669',
    accentSoft: 'rgba(5, 150, 105, 0.13)',
    accentText: '#047857',
    borderTint: 'rgba(5, 150, 105, 0.22)',
    avatarBg: '#D1FAE5',
    avatarText: '#065F46',
  },
  hospitality: {
    id: 'hospitality',
    label: 'Care & Welcome',
    actionLabel: 'Warmth Glow',
    gradientFrom: '#FFFBEB',
    gradientTo: '#FEF3C7',
    darkGradientFrom: '#2C2214',
    darkGradientTo: '#221B11',
    accent: '#D97706',
    accentSoft: 'rgba(217, 119, 6, 0.13)',
    accentText: '#B45309',
    borderTint: 'rgba(217, 119, 6, 0.22)',
    avatarBg: '#FEF3C7',
    avatarText: '#92400E',
  },
  youth: {
    id: 'youth',
    label: 'Youth & NextGen',
    actionLabel: 'Orbit Vibe',
    gradientFrom: '#FFF1F2',
    gradientTo: '#FFE4E6',
    darkGradientFrom: '#2D1A21',
    darkGradientTo: '#23141B',
    accent: '#E11D48',
    accentSoft: 'rgba(225, 29, 72, 0.11)',
    accentText: '#BE123C',
    borderTint: 'rgba(225, 29, 72, 0.2)',
    avatarBg: '#FFE4E6',
    avatarText: '#9F1239',
  },
  education: {
    id: 'education',
    label: 'Kids & Teaching',
    actionLabel: 'Spark Glow',
    gradientFrom: '#F0FDFA',
    gradientTo: '#CCFBF1',
    darkGradientFrom: '#122928',
    darkGradientTo: '#0F2020',
    accent: '#0D9488',
    accentSoft: 'rgba(13, 148, 136, 0.12)',
    accentText: '#0F766E',
    borderTint: 'rgba(13, 148, 136, 0.22)',
    avatarBg: '#CCFBF1',
    avatarText: '#115E59',
  },
  prayer: {
    id: 'prayer',
    label: 'Prayer & Outreach',
    actionLabel: 'Lantern Pulse',
    gradientFrom: '#F5F3FF',
    gradientTo: '#EDE9FE',
    darkGradientFrom: '#231C38',
    darkGradientTo: '#1C162D',
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.12)',
    accentText: '#6D28D9',
    borderTint: 'rgba(124, 58, 237, 0.22)',
    avatarBg: '#EDE9FE',
    avatarText: '#5B21B6',
  },
};

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Automatically maps any existing or newly typed group name + category
 * to a curated soft color palette and bespoke interactive SVG scene.
 */
export function getGroupVisualTheme(
  groupName: string,
  category?: string,
  overrideKind?: GroupSceneKind | 'auto'
): GroupVisualTheme {
  if (overrideKind && overrideKind !== 'auto') {
    if (overrideKind === 'constellation') {
      const p = FALLBACK_PALETTES[hashString(groupName || 'custom') % FALLBACK_PALETTES.length];
      return {
        id: 'constellation',
        label: 'Community Fellowship',
        actionLabel: 'Link Nodes',
        gradientFrom: p.from,
        gradientTo: p.to,
        darkGradientFrom: p.darkFrom,
        darkGradientTo: p.darkTo,
        accent: p.accent,
        accentSoft: p.accentSoft,
        accentText: p.accentText,
        borderTint: p.borderTint,
        avatarBg: p.avatarBg,
        avatarText: p.avatarText,
      };
    }
    return GROUP_THEME_PRESETS[overrideKind];
  }

  const hay = `${groupName || ''} ${category || ''}`.toLowerCase();

  if (/(choir|sing|music|worship|band|praise|vocal|instrument|orchestra|melody)/.test(hay)) {
    return GROUP_THEME_PRESETS.choir;
  }
  if (/(media|tech|camera|sound|audio|video|stream|broadcast|\bav\b|projection|technical|light)/.test(hay)) {
    return GROUP_THEME_PRESETS.media;
  }
  if (/(logistics|usher|protocol|security|operation|setup|parking|traffic|safety|facility|steward)/.test(hay)) {
    return GROUP_THEME_PRESETS.logistics;
  }
  if (/(hospitality|welcome|welfare|care|kitchen|fellowship|greet|host|refreshment|food|benevolence)/.test(hay)) {
    return GROUP_THEME_PRESETS.hospitality;
  }
  if (/(youth|teen|young|campus|student|nextgen|college)/.test(hay)) {
    return GROUP_THEME_PRESETS.youth;
  }
  if (/(kids|children|child|sunday school|study|bible|teach|education|discipleship|nursery|academy)/.test(hay)) {
    return GROUP_THEME_PRESETS.education;
  }
  if (/(prayer|intercess|counsel|altar|outreach|mission|evangel|pastor|elder|healing|visitation)/.test(hay)) {
    return GROUP_THEME_PRESETS.prayer;
  }

  // Category fallback
  if (category === 'worship') return GROUP_THEME_PRESETS.choir;
  if (category === 'technical') return GROUP_THEME_PRESETS.media;
  if (category === 'hospitality') return GROUP_THEME_PRESETS.hospitality;
  if (category === 'youth') return GROUP_THEME_PRESETS.youth;
  if (category === 'teaching') return GROUP_THEME_PRESETS.education;
  if (category === 'outreach' || category === 'pastoral') return GROUP_THEME_PRESETS.prayer;

  // Smart custom deterministic fallback constellation
  const p = FALLBACK_PALETTES[hashString((groupName || 'fellowship').toLowerCase()) % FALLBACK_PALETTES.length];
  return {
    id: 'constellation',
    label: category ? category.charAt(0).toUpperCase() + category.slice(1) : 'Fellowship Group',
    actionLabel: 'Link Nodes',
    gradientFrom: p.from,
    gradientTo: p.to,
    darkGradientFrom: p.darkFrom,
    darkGradientTo: p.darkTo,
    accent: p.accent,
    accentSoft: p.accentSoft,
    accentText: p.accentText,
    borderTint: p.borderTint,
    avatarBg: p.avatarBg,
    avatarText: p.avatarText,
  };
}

interface GroupSvgSceneProps {
  theme: GroupVisualTheme;
  active?: boolean;
  className?: string;
}

/**
 * Editorial-grade inline SVG micro-scene rendered inside each group card stage.
 * Pure CSS transform/opacity/stroke-dashoffset animations only.
 */
export const GroupSvgScene: React.FC<GroupSvgSceneProps> = ({
  theme,
  active = false,
  className = 'w-full h-full',
}) => {
  const activeClass = active ? 'grp-scene-active' : '';
  const accent = theme.accent;

  return (
    <div
      className={`relative overflow-hidden select-none ${activeClass} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${theme.gradientFrom} 0%, ${theme.gradientTo} 100%)`,
      }}
    >
      {/* Subtle dark mode veil so pastel stages stay eye-pleasing in dark theme */}
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 pointer-events-none transition-opacity"
        style={{
          background: `linear-gradient(135deg, ${theme.darkGradientFrom} 0%, ${theme.darkGradientTo} 100%)`,
        }}
      />

      {/* Soft translucent corner aura */}
      <div
        className="absolute -top-10 -right-10 w-36 h-36 rounded-full pointer-events-none opacity-40"
        style={{
          background: `radial-gradient(circle, ${accent}38 0%, transparent 70%)`,
        }}
      />

      {theme.id === 'choir' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          {/* Subtle staff lines */}
          <g stroke={accent} strokeOpacity="0.14" strokeWidth="1">
            <line x1="20" y1="54" x2="300" y2="54" />
            <line x1="20" y1="68" x2="300" y2="68" />
            <line x1="20" y1="82" x2="300" y2="82" />
            <line x1="20" y1="96" x2="300" y2="96" />
          </g>

          {/* Soft arched halo behind equalizer */}
          <circle cx="160" cy="118" r="56" fill={accent} fillOpacity="0.06" />

          {/* Equalizer bars */}
          {[
            { x: 90, h: 36, d: '0.0s', dur: '0.88s' },
            { x: 106, h: 52, d: '0.14s', dur: '1.05s' },
            { x: 122, h: 66, d: '0.26s', dur: '0.78s' },
            { x: 138, h: 48, d: '0.08s', dur: '0.96s' },
            { x: 154, h: 74, d: '0.22s', dur: '0.82s' },
            { x: 170, h: 56, d: '0.35s', dur: '1.02s' },
            { x: 186, h: 64, d: '0.12s', dur: '0.9s' },
            { x: 202, h: 44, d: '0.28s', dur: '1.08s' },
            { x: 218, h: 30, d: '0.05s', dur: '0.86s' },
          ].map((b, i) => (
            <rect
              key={i}
              x={b.x}
              y={114 - b.h}
              width="10"
              height={b.h}
              rx="5"
              fill={accent}
              fillOpacity={0.38 + (i % 3) * 0.18}
              className="grp-eq-bar"
              style={
                {
                  '--eq-delay': b.d,
                  '--eq-dur': b.dur,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Floating musical notes */}
          <g
            className="grp-note"
            style={{ '--n-delay': '0s', '--nx': '10px' } as React.CSSProperties}
          >
            <path
              d="M72 62v-22l14-4v22"
              fill="none"
              stroke={accent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="68" cy="62" r="4" fill={accent} />
            <circle cx="82" cy="58" r="4" fill={accent} />
          </g>

          <g
            className="grp-note"
            style={{ '--n-delay': '0.8s', '--nx': '-8px' } as React.CSSProperties}
          >
            <path
              d="M248 56v-20l9 5"
              fill="none"
              stroke={accent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="244" cy="56" r="3.8" fill={accent} />
          </g>

          <g
            className="grp-note"
            style={{ '--n-delay': '1.4s', '--nx': '14px' } as React.CSSProperties}
          >
            <circle cx="196" cy="36" r="3.2" fill={accent} fillOpacity="0.8" />
            <path
              d="M199 36V22"
              stroke={accent}
              strokeWidth="2"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
          </g>

          {/* Subtle base line */}
          <line x1="72" y1="115" x2="248" y2="115" stroke={accent} strokeOpacity="0.22" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}

      {theme.id === 'media' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          {/* Subtle grid backdrop */}
          <g stroke={accent} strokeOpacity="0.09" strokeWidth="1">
            <line x1="0" y1="35" x2="320" y2="35" />
            <line x1="0" y1="70" x2="320" y2="70" />
            <line x1="0" y1="105" x2="320" y2="105" />
            <line x1="80" y1="0" x2="80" y2="140" />
            <line x1="240" y1="0" x2="240" y2="140" />
          </g>

          {/* Expanding LIVE signal ripples */}
          <circle
            cx="160"
            cy="70"
            r="46"
            fill="none"
            stroke={accent}
            strokeWidth="1.5"
            className="grp-signal-ring"
            style={{ '--r-delay': '0s' } as React.CSSProperties}
          />
          <circle
            cx="160"
            cy="70"
            r="46"
            fill="none"
            stroke={accent}
            strokeWidth="1.2"
            className="grp-signal-ring"
            style={{ '--r-delay': '0.9s' } as React.CSSProperties}
          />

          {/* Broadcast waveforms left & right */}
          {[
            { x: 46, h: 16, d: '0.1s' },
            { x: 56, h: 28, d: '0.25s' },
            { x: 66, h: 40, d: '0.0s' },
            { x: 76, h: 22, d: '0.35s' },
            { x: 86, h: 32, d: '0.15s' },
            { x: 230, h: 30, d: '0.2s' },
            { x: 240, h: 20, d: '0.05s' },
            { x: 250, h: 42, d: '0.3s' },
            { x: 260, h: 26, d: '0.12s' },
            { x: 270, h: 14, d: '0.28s' },
          ].map((w, i) => (
            <rect
              key={i}
              x={w.x}
              y={70 - w.h / 2}
              width="4.5"
              height={w.h}
              rx="2.25"
              fill={accent}
              fillOpacity="0.45"
              className="grp-wave-bar"
              style={{ '--w-delay': w.d } as React.CSSProperties}
            />
          ))}

          {/* Camera lens housing */}
          <circle cx="160" cy="70" r="39" fill="white" fillOpacity="0.72" stroke={accent} strokeOpacity="0.28" strokeWidth="2" />
          <circle cx="160" cy="70" r="31" fill={accent} fillOpacity="0.09" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 4" />

          {/* Rotating aperture blades */}
          <g className="grp-aperture">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M160 44 L177 59 L167 70 Z"
                fill={accent}
                fillOpacity="0.52"
                transform={`rotate(${deg} 160 70)`}
              />
            ))}
          </g>
          <circle cx="160" cy="70" r="10" fill={accent} />
          <circle cx="157" cy="67" r="3" fill="white" fillOpacity="0.85" />

          {/* Soft LIVE badge */}
          <g transform="translate(242, 16)">
            <rect width="54" height="20" rx="10" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="14" cy="10" r="3.2" fill={accent} />
            <text
              x="22"
              y="13.5"
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="0.08em"
              fill={accent}
            >
              LIVE
            </text>
          </g>
        </svg>
      )}

      {theme.id === 'logistics' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          {/* Isometric architectural floor grid */}
          <g stroke={accent} strokeOpacity="0.15" strokeWidth="1">
            <path d="M55 112 L160 64 L265 112 L160 132 Z" fill={accent} fillOpacity="0.06" />
            <line x1="90" y1="96" x2="195" y2="122" />
            <line x1="125" y1="80" x2="230" y2="106" />
            <line x1="125" y1="122" x2="230" y2="80" />
            <line x1="90" y1="106" x2="195" y2="76" />
          </g>

          {/* Subtle sanctuary blocks */}
          <g fill={accent} fillOpacity="0.14" stroke={accent} strokeOpacity="0.28" strokeWidth="1">
            <rect x="64" y="66" width="32" height="18" rx="4" />
            <rect x="142" y="24" width="36" height="20" rx="4" />
            <rect x="224" y="42" width="32" height="18" rx="4" />
          </g>

          {/* Animated pathway */}
          <path
            d="M80 92 C 118 92, 122 52, 160 52 C 198 52, 204 72, 240 62"
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            className="grp-route-line"
          />

          {/* Faint base dashed track */}
          <path
            d="M80 92 C 118 92, 122 52, 160 52 C 198 52, 204 72, 240 62"
            fill="none"
            stroke={accent}
            strokeOpacity="0.25"
            strokeWidth="2"
            strokeDasharray="4 6"
          />

          {/* Route checkpoint nodes */}
          {[
            { cx: 80, cy: 92, d: '0s' },
            { cx: 160, cy: 52, d: '0.4s' },
            { cx: 240, cy: 62, d: '0.8s' },
          ].map((n, i) => (
            <g key={i} className="grp-route-node" style={{ '--nd-delay': n.d } as React.CSSProperties}>
              <circle cx={n.cx} cy={n.cy} r="9" fill={accent} fillOpacity="0.18" />
              <circle cx={n.cx} cy={n.cy} r="4.8" fill="white" stroke={accent} strokeWidth="2.5" />
            </g>
          ))}

          {/* Gliding position marker */}
          <g className="grp-route-mover">
            <circle cx="80" cy="92" r="5" fill={accent} />
            <circle cx="80" cy="92" r="10" fill={accent} fillOpacity="0.2" />
          </g>
        </svg>
      )}

      {theme.id === 'hospitality' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          {/* Warm sun halo */}
          <circle cx="160" cy="84" r="50" fill={accent} fillOpacity="0.09" />
          <circle cx="160" cy="84" r="34" fill={accent} fillOpacity="0.1" />

          {/* Rising steam waves */}
          {[
            { d: 'M140 64 Q134 52 142 40 T140 20', delay: '0s' },
            { d: 'M160 60 Q153 46 162 34 T160 14', delay: '0.55s' },
            { d: 'M180 64 Q174 52 182 40 T180 20', delay: '1.1s' },
          ].map((s, i) => (
            <path
              key={i}
              d={s.d}
              fill="none"
              stroke={accent}
              strokeWidth="2.4"
              strokeLinecap="round"
              className="grp-steam"
              style={{ '--st-delay': s.delay } as React.CSSProperties}
            />
          ))}

          {/* Warm vessel + heart-in-hand emblem */}
          <g className="grp-warm-emblem">
            {/* Cup / vessel */}
            <path
              d="M126 72h68v18c0 18-15 32-34 32s-34-14-34-32V72z"
              fill="white"
              fillOpacity="0.86"
              stroke={accent}
              strokeOpacity="0.55"
              strokeWidth="2.2"
            />
            <path
              d="M194 78h10a10 10 0 0 1 0 20h-12"
              fill="none"
              stroke={accent}
              strokeOpacity="0.55"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Heart motif centered on vessel */}
            <path
              d="M160 105s-11-6.8-11-14.2a6.2 6.2 0 0 1 11-3.9 6.2 6.2 0 0 1 11 3.9c0 7.4-11 14.2-11 14.2z"
              fill={accent}
              fillOpacity="0.78"
            />
            {/* Saucer */}
            <rect x="114" y="118" width="92" height="6" rx="3" fill={accent} fillOpacity="0.28" />
          </g>
        </svg>
      )}

      {theme.id === 'youth' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          <g className="grp-orbit-ring">
            <ellipse cx="160" cy="70" rx="68" ry="26" fill="none" stroke={accent} strokeOpacity="0.24" strokeWidth="1.5" strokeDasharray="5 5" transform="rotate(-14 160 70)" />
            <circle cx="222" cy="54" r="6" fill={accent} fillOpacity="0.78" />
            <circle cx="102" cy="88" r="4.5" fill={accent} fillOpacity="0.5" />
          </g>
          <g className="grp-warm-emblem">
            <circle cx="160" cy="70" r="26" fill="white" fillOpacity="0.82" stroke={accent} strokeOpacity="0.35" strokeWidth="2" />
            <path
              d="M160 51l5.2 12.2 13.2 1.1-10 8.8 3 13-11.4-6.9-11.4 6.9 3-13-10-8.8 13.2-1.1L160 51z"
              fill={accent}
              fillOpacity="0.78"
            />
          </g>
        </svg>
      )}

      {theme.id === 'education' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          <circle cx="160" cy="70" r="46" fill={accent} fillOpacity="0.08" className="grp-lantern-ray" />
          {/* Open book illustration */}
          <g className="grp-warm-emblem">
            <path
              d="M96 44c22-4 44 0 64 14v54c-20-12-42-16-64-12V44z"
              fill="white"
              fillOpacity="0.88"
              stroke={accent}
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M224 44c-22-4-44 0-64 14v54c20-12 42-16 64-12V44z"
              fill="white"
              fillOpacity="0.88"
              stroke={accent}
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <g stroke={accent} strokeOpacity="0.32" strokeWidth="2" strokeLinecap="round">
              <line x1="112" y1="62" x2="146" y2="68" />
              <line x1="112" y1="76" x2="146" y2="82" />
              <line x1="208" y1="62" x2="174" y2="68" />
              <line x1="208" y1="76" x2="174" y2="82" />
            </g>
          </g>
          <g className="grp-note" style={{ '--n-delay': '0.2s', '--nx': '0px' } as React.CSSProperties}>
            <path d="M160 22l2.6 6.4L169 31l-6.4 2.6L160 40l-2.6-6.4L151 31l6.4-2.6L160 22z" fill={accent} fillOpacity="0.72" />
          </g>
        </svg>
      )}

      {theme.id === 'prayer' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          {/* Soft expanding lantern rays */}
          <circle cx="160" cy="70" r="52" fill={accent} fillOpacity="0.08" className="grp-lantern-ray" />
          <circle cx="160" cy="70" r="34" fill={accent} fillOpacity="0.12" className="grp-lantern-ray" style={{ animationDelay: '0.5s' }} />

          <g className="grp-warm-emblem">
            {/* Lantern silhouette */}
            <path
              d="M142 54h36l6 44h-48l6-44z"
              fill="white"
              fillOpacity="0.86"
              stroke={accent}
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M138 54l22-16 22 16" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M150 38a10 10 0 0 1 20 0" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
            {/* Inner flame */}
            <path
              d="M160 66c5 6 8 11 8 16a8 8 0 1 1-16 0c0-5 3-10 8-16z"
              fill={accent}
              fillOpacity="0.78"
            />
            <rect x="134" y="98" width="52" height="6" rx="3" fill={accent} fillOpacity="0.32" />
          </g>
        </svg>
      )}

      {theme.id === 'constellation' && (
        <svg viewBox="0 0 320 140" className="relative z-10 w-full h-full" aria-hidden="true">
          {/* Connecting geometric constellation lines */}
          <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" className="grp-const-edge">
            <line x1="88" y1="86" x2="140" y2="50" />
            <line x1="140" y1="50" x2="196" y2="66" />
            <line x1="196" y1="66" x2="236" y2="42" />
            <line x1="140" y1="50" x2="162" y2="96" />
            <line x1="162" y1="96" x2="196" y2="66" />
            <line x1="88" y1="86" x2="162" y2="96" />
          </g>

          {/* Community nodes */}
          {[
            { cx: 88, cy: 86, r: 7, dx: '-4px', dy: '-3px' },
            { cx: 140, cy: 50, r: 9.5, dx: '2px', dy: '-5px' },
            { cx: 196, cy: 66, r: 8.5, dx: '4px', dy: '3px' },
            { cx: 236, cy: 42, r: 6.5, dx: '5px', dy: '-4px' },
            { cx: 162, cy: 96, r: 8, dx: '-2px', dy: '4px' },
          ].map((n, i) => (
            <g
              key={i}
              className="grp-const-node"
              style={{ '--cx': n.dx, '--cy': n.dy } as React.CSSProperties}
            >
              <circle cx={n.cx} cy={n.cy} r={n.r + 5} fill={accent} fillOpacity="0.14" />
              <circle cx={n.cx} cy={n.cy} r={n.r} fill="white" fillOpacity="0.92" stroke={accent} strokeWidth="2.2" />
              <circle cx={n.cx} cy={n.cy} r={n.r * 0.36} fill={accent} />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface GroupAvatarStackProps {
  members: ChurchMember[];
  theme: GroupVisualTheme;
  maxVisible?: number;
}

/**
 * Overlapping coordinated initial avatar stack that fans apart gently on hover.
 */
export const GroupAvatarStack: React.FC<GroupAvatarStackProps> = ({
  members,
  theme,
  maxVisible = 4,
}) => {
  const visible = members.slice(0, maxVisible);
  const extra = Math.max(members.length - maxVisible, 0);

  if (members.length === 0) {
    return (
      <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
        Ready for members
      </span>
    );
  }

  return (
    <div className="grp-avatar-stack flex items-center">
      {visible.map((m, idx) => (
        <span
          key={m.id}
          title={m.fullName}
          className={`grp-avatar-item inline-flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-white dark:ring-[#171d27] shrink-0 ${
            idx > 0 ? '-ml-2' : ''
          }`}
          style={
            {
              '--stack-i': idx,
              backgroundColor: theme.avatarBg,
              color: theme.avatarText,
            } as React.CSSProperties
          }
        >
          {getInitials(m.fullName)}
        </span>
      ))}
      {extra > 0 && (
        <span
          className="grp-avatar-item -ml-2 inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 ring-2 ring-white dark:ring-[#171d27] tabular-nums shrink-0"
          style={{ '--stack-i': visible.length } as React.CSSProperties}
        >
          +{extra}
        </span>
      )}
    </div>
  );
};
