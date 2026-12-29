import React, { useId } from 'react';
import {
  BOOSTER_ICON_PATHS,
  getCandyIconPath,
  UI_ICON_PATHS,
} from '../game/spriteAtlas';
import type { BoosterId, CandyColor, LevelObjective } from '../game/types';
import { ObstacleIcon } from './ObstacleIcons';
export {
  ObstacleIcon,
  OBSTACLE_ICON_STYLE_META,
  type ObstacleIconStyleMeta,
  type ObstacleSilhouetteKind,
} from './ObstacleIcons';

function useSvgIds(prefix: string) {
  const raw = useId().replace(/:/g, '');
  return (name: string) => `${prefix}-${name}-${raw}`;
}

/**
 * An icon as one ready-made picture. A screen that repeats an icon hundreds of times (the Level
 * Map has 300 stars) would otherwise spend most of its opening time building their parts.
 */
const svgPicture = (parts: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28">${parts}</svg>`)}`;

const PictureIcon: React.FC<{ src: string; className: string }> = ({ src, className }) => (
  <img src={src} alt="" aria-hidden="true" draggable={false} decoding="sync" className={className} />
);

const STAR_OUTLINE =
  'M14 2.1 L17.6 9.1 L25.3 10.3 L19.7 15.8 L21 23.5 L14 19.8 L7 23.5 L8.3 15.8 L2.7 10.3 L10.4 9.1 Z';

const FILLED_STAR = svgPicture(`
  <linearGradient id="g" x1="0.12" y1="0" x2="0.88" y2="1"><stop offset="0" stop-color="#fffbeb"/><stop offset="0.28" stop-color="#fde047"/><stop offset="0.68" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <linearGradient id="f" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.72"/><stop offset="1" stop-color="#fef08a" stop-opacity="0.15"/></linearGradient>
  <path d="${STAR_OUTLINE}" fill="url(#g)" stroke="#78350f" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M14 4.2 L16.5 9.8 L22.4 10.7 L17.8 14.7 L14 13.4 L10.2 14.7 L5.6 10.7 L11.5 9.8 Z" fill="url(#f)"/>
  <path d="M14 13.4 L19.4 21.8 L14 18.6 L8.6 21.8 Z" fill="#92400e" opacity="0.22"/>
  <ellipse cx="11.4" cy="9.9" rx="1.75" ry="1.15" transform="rotate(-24 11.4 9.9)" fill="#fff"/>
  <circle cx="15.4" cy="7.4" r="0.85" fill="#fff" opacity="0.9"/>`);

const emptyStar = (top: string, bottom: string, edge: string, inner: string) => svgPicture(`
  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${top}/><stop offset="1" ${bottom}/></linearGradient>
  <path d="${STAR_OUTLINE}" fill="url(#g)" stroke="${edge}" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M14 5.4 L16.2 9.9 L21.1 10.7 L17.6 14.1 L18.4 19 L14 16.7 L9.6 19 L10.4 14.1 L6.9 10.7 L11.8 9.9 Z" fill="none" stroke="${inner}" stroke-width="1" stroke-linejoin="round"/>`);

const EMPTY_STAR_ON_DARK = emptyStar(
  'stop-color="#1e293b" stop-opacity="0.92"', 'stop-color="#0f172a" stop-opacity="0.95"',
  '#64748b', 'rgba(148,163,184,0.32)',
);
const EMPTY_STAR_ON_LIGHT = emptyStar(
  'stop-color="#581c87" stop-opacity="0.4"', 'stop-color="#3b0764" stop-opacity="0.28"',
  'rgba(255,255,255,0.88)', 'rgba(255,255,255,0.42)',
);

export const HudStarIcon: React.FC<{
  filled: boolean;
  isDark?: boolean;
  className?: string;
}> = ({ filled, isDark = false, className = 'h-4 w-4' }) => (
  <PictureIcon
    src={filled ? FILLED_STAR : isDark ? EMPTY_STAR_ON_DARK : EMPTY_STAR_ON_LIGHT}
    className={`opacity-100 ${className}`}
  />
);

export const FeverFlameIcon: React.FC<{
  variant?: 'gold' | 'streak';
  className?: string;
}> = ({ variant = 'gold', className = 'h-4 w-4' }) => {
  const id = useSvgIds('flame');
  const outerTop = variant === 'gold' ? '#fef08a' : '#fdba74';
  const outerMid = variant === 'gold' ? '#f97316' : '#f43f5e';
  const outerBot = variant === 'gold' ? '#be123c' : '#881337';
  return (
    <svg viewBox="0 0 28 28" className={`opacity-100 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id('outer')} x1="0.45" y1="0" x2="0.55" y2="1">
          <stop offset="0%" stopColor={outerTop} />
          <stop offset="48%" stopColor={outerMid} />
          <stop offset="100%" stopColor={outerBot} />
        </linearGradient>
        <linearGradient id={id('inner')} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      <path
        d="M15.4 2.2 C16.1 7.2 22.1 9 22.1 16.1 C22.1 21.5 18.4 25.2 13.8 25.2 C9 25.2 5.9 21.6 5.9 16.7 C5.9 12.9 8.2 9.9 10.1 8.1 C10 10.4 11.3 11.5 12.1 11.2 C11.1 8.2 12.4 4.5 15.4 2.2 Z"
        fill={`url(#${id('outer')})`}
        stroke="#7c2d12"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M14.4 11.8 C15.7 14.3 18.2 15.8 18.2 18.9 C18.2 21.7 16.3 23.5 13.9 23.5 C11.5 23.5 9.9 21.6 9.9 19.2 C9.9 17 11.2 15.2 12.4 14.3 C12.4 15.5 13.2 16 13.8 15.6 C13.5 14.2 13.7 12.8 14.4 11.8 Z"
        fill={`url(#${id('inner')})`}
      />
      <circle cx="13.8" cy="20.4" r="1.4" fill="#ffffff" opacity="0.92" />
      <circle cx="21.5" cy="6.8" r="1.25" fill="#fde047" />
    </svg>
  );
};

export const SugarCoinIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('coin');
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={id('face')} cx="34%" cy="28%" r="74%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="32%" stopColor="#fde047" />
          <stop offset="74%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
        <linearGradient id={id('shine')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle
        cx="14"
        cy="14"
        r="11.2"
        fill={`url(#${id('face')})`}
        stroke="#78350f"
        strokeWidth="1.75"
      />
      <circle cx="14" cy="14" r="8.2" fill="none" stroke="#fef08a" strokeWidth="1.35" opacity="0.92" />
      <path d="M7.8 9.2 A9 9 0 0 1 17.5 6.4 L11.4 18.8 A9 9 0 0 1 7.8 9.2 Z" fill={`url(#${id('shine')})`} />
      <path
        d="M14 7.8 L15.8 11.5 L19.9 12.1 L16.9 14.9 L17.6 19 L14 17 L10.4 19 L11.1 14.9 L8.1 12.1 L12.2 11.5 Z"
        fill="#fffbeb"
        stroke="#b45309"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <circle cx="9.6" cy="8.2" r="1.2" fill="#ffffff" opacity="0.9" />
    </svg>
  );
};

export const DailyGiftIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <img
    src={UI_ICON_PATHS.dailyGift}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain opacity-100 select-none ${className}`}
  />
);

export const DockMapIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('dock-map');
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={`shrink-0 opacity-100 select-none ${className}`}>
      <defs>
        <linearGradient id={id('parchment')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="55%" stopColor="#fef0c7" />
          <stop offset="100%" stopColor="#f5c97a" />
        </linearGradient>
        <linearGradient id={id('fold')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={id('pin')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff6b9d" />
          <stop offset="55%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#9f1239" />
        </linearGradient>
      </defs>
      {/* Tri-fold royal treasure map */}
      <path
        d="M4.5 9.5 L12.5 6.8 L23.5 9.8 L31.5 7.2 L31.5 27.5 L23.5 30.2 L12.5 27.2 L4.5 29.8 Z"
        fill={`url(#${id('parchment')})`}
        stroke="#78350f"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Shaded center fold for 3D depth */}
      <path d="M12.5 7.6 L23.5 10.4 L23.5 29.3 L12.5 26.4 Z" fill={`url(#${id('fold')})`} opacity="0.28" />
      <path d="M12.5 7.2 V27.1 M23.5 10 V29.8" stroke="#b45309" strokeWidth="1.2" opacity="0.55" />
      {/* Dotted candy kingdom path */}
      <path
        d="M8.5 23.5 Q13 18.5 17 20.5 T26.5 14"
        fill="none"
        stroke="#9333ea"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="2.5 3.4"
      />
      {/* Destination ruby pin */}
      <path
        d="M25.5 5.2 C22.3 5.2 19.9 7.6 19.9 10.7 C19.9 14.7 25.5 19.8 25.5 19.8 C25.5 19.8 31.1 14.7 31.1 10.7 C31.1 7.6 28.7 5.2 25.5 5.2 Z"
        fill={`url(#${id('pin')})`}
        stroke="#fffbeb"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="10.4" r="2.2" fill="#fffbeb" />
      <circle cx="9.2" cy="13.2" r="1.5" fill="#10b981" stroke="#fff" strokeWidth="0.7" />
    </svg>
  );
};

export const DockTrophyIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('dock-trophy');
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={`shrink-0 opacity-100 select-none ${className}`}>
      <defs>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7b8" />
          <stop offset="42%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={id('base')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9d174d" />
          <stop offset="100%" stopColor="#4c0519" />
        </linearGradient>
      </defs>
      {/* Left & right royal handles */}
      <path
        d="M10.5 9.2 H6.8 C5.5 9.2 4.8 10.5 5.2 12.2 C5.8 15.2 8.2 17.6 11.4 18"
        fill="none"
        stroke={`url(#${id('gold')})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M25.5 9.2 H29.2 C30.5 9.2 31.2 10.5 30.8 12.2 C30.2 15.2 27.8 17.6 24.6 18"
        fill="none"
        stroke={`url(#${id('gold')})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Chalice cup */}
      <path
        d="M9.8 6.5 H26.2 L24.9 16.5 C24.4 20.6 21.5 23.2 18 23.2 C14.5 23.2 11.6 20.6 11.1 16.5 Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350f"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Cup specular highlight */}
      <path d="M12.6 8.8 L13.4 16.2 C13.7 18.2 14.8 19.6 16.1 20.3" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
      {/* Center emblem star */}
      <path
        d="M18 10.2 L19.4 13.1 L22.6 13.5 L20.2 15.7 L20.8 18.9 L18 17.3 L15.2 18.9 L15.8 15.7 L13.4 13.5 L16.6 13.1 Z"
        fill="#fffbeb"
        stroke="#b45309"
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      {/* Stem & pedestal */}
      <rect x="15.8" y="23.1" width="4.4" height="4.2" rx="1" fill={`url(#${id('gold')})`} stroke="#78350f" strokeWidth="1.4" />
      <rect x="10.2" y="27" width="15.6" height="4.5" rx="2" fill={`url(#${id('base')})`} stroke="#fde68a" strokeWidth="1.4" />
      <rect x="13" y="28.6" width="10" height="1.3" rx="0.65" fill="#fde68a" opacity="0.9" />
    </svg>
  );
};

export const DockPaletteIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <img
    src={UI_ICON_PATHS.palette}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain opacity-100 select-none ${className}`}
  />
);

export const CandyObjectiveIcon: React.FC<{ color: CandyColor; className?: string }> = ({
  color,
  className = 'h-6 w-6',
}) => (
  <img
    src={getCandyIconPath(color, 'none')}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain opacity-100 select-none ${className}`}
  />
);

export const DropTargetIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <img
    src={UI_ICON_PATHS.dropTargetHud}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain opacity-100 select-none ${className}`}
  />
);

export const ComboObjectiveIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => {
  const id = useSvgIds('combo-obj');
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`opacity-100 select-none ${className}`}>
      <defs>
        <radialGradient id={id('burst')} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="45%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#7c3aed" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="26" fill={`url(#${id('burst')})`} stroke="#fef08a" strokeWidth="3" />
      <path
        d="M36 9 L19 34 H31 L27 55 L46 29 H34 Z"
        fill="#fef08a"
        stroke="#78350f"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="18" r="3.4" fill="#67e8f9" />
      <circle cx="49" cy="46" r="3.4" fill="#67e8f9" />
    </svg>
  );
};

export const ObjectiveIcon: React.FC<{
  kind: LevelObjective['kind'];
  className?: string;
}> = ({ kind, className = 'h-6 w-6' }) => {
  if (kind.type === 'ice') return <ObstacleIcon obstacle="ice" className={className} />;
  if (kind.type === 'obstacle') {
    return <ObstacleIcon obstacle={kind.obstacle} className={className} />;
  }
  if (kind.type === 'drop') return <DropTargetIcon className={className} />;
  if (kind.type === 'candy') return <CandyObjectiveIcon color={kind.color} className={className} />;
  if (kind.type === 'combo') return <ComboObjectiveIcon className={className} />;
  if (kind.type === 'special') {
    const sp = kind.special ?? 'any';
    if (sp === 'wrapped') return <SpecialCandyGuideIcon kind="wrapped" className={className} />;
    if (sp === 'fish') return <SpecialCandyGuideIcon kind="fish" className={className} />;
    if (sp === 'color-bomb') return <SpecialCandyGuideIcon kind="color-bomb" className={className} />;
    return <SpecialCandyGuideIcon kind="striped" className={className} />;
  }
  return <HudStarIcon filled className={className} />;
};

export const BoosterIcon: React.FC<{ id: BoosterId; className?: string }> = ({
  id,
  className = 'h-7 w-7',
}) => (
  <img
    src={BOOSTER_ICON_PATHS[id]}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain opacity-100 select-none ${id === 'colorBomb' ? 'scale-[0.8]' : ''} ${className}`}
  />
);

export const MysteryCandyIcon: React.FC<{ color?: CandyColor; className?: string }> = ({
  color = 'red',
  className = 'h-6 w-6',
}) => (
  <img
    src={getCandyIconPath(color, 'mystery')}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

export const SpecialCandyGuideIcon: React.FC<{
  kind: 'striped' | 'wrapped' | 'fish' | 'color-bomb' | 'mystery';
  className?: string;
}> = ({ kind, className = 'h-7 w-7' }) => {
  const id = useSvgIds('guide-sp');
  if (kind === 'striped') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`opacity-100 select-none ${className}`}
      >
        <defs>
          <radialGradient id={id('red')} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ff6b8b" />
            <stop offset="55%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#be123c" />
          </radialGradient>
          <clipPath id={id('clip')}>
            <ellipse cx="32" cy="32" rx="23" ry="18" transform="rotate(-14 32 32)" />
          </clipPath>
        </defs>
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="18"
          transform="rotate(-14 32 32)"
          fill={`url(#${id('red')})`}
          stroke="#881337"
          strokeWidth="2.5"
        />
        <g clipPath={`url(#${id('clip')})`}>
          <path d="M6 20 Q32 16 58 20" stroke="#ffffff" strokeOpacity="0.92" strokeWidth="5.2" fill="none" strokeLinecap="round" />
          <path d="M6 32 Q32 28 58 32" stroke="#ffffff" strokeOpacity="0.95" strokeWidth="5.6" fill="none" strokeLinecap="round" />
          <path d="M6 44 Q32 40 58 44" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="5.2" fill="none" strokeLinecap="round" />
        </g>
        <ellipse cx="24" cy="22" rx="9" ry="4" transform="rotate(-20 24 22)" fill="#ffffff" fillOpacity="0.45" />
      </svg>
    );
  }
  const src =
    kind === 'wrapped'
      ? getCandyIconPath('yellow', 'wrapped')
      : kind === 'fish'
        ? getCandyIconPath('green', 'fish')
        : kind === 'mystery'
          ? getCandyIconPath('purple', 'mystery')
          : getCandyIconPath('red', 'color-bomb');
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain select-none ${kind === 'color-bomb' ? 'scale-[0.8]' : ''} ${className}`}
    />
  );
};

/* ---------- Bespoke Royal Candy UI & Action Icons ---------- */

export const PlayGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('play-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('g')} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
      </defs>
      <path
        d="M7.5 4.8 C7.5 3.4 9 2.6 10.2 3.3 L23.4 11.9 C24.6 12.7 24.6 15.3 23.4 16.1 L10.2 24.7 C9 25.4 7.5 24.6 7.5 23.2 Z"
        fill={`url(#${id('g')})`}
        stroke="#78350f"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 6.8 L19.4 13.1 L9.6 14.4 Z"
        fill="#ffffff"
        opacity="0.7"
      />
    </svg>
  );
};

export const PauseGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('pause-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('bar')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#f5d0fe" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      <rect x="6" y="4.5" width="6.2" height="19" rx="2.6" fill={`url(#${id('bar')})`} stroke="#581c87" strokeWidth="1.5" />
      <rect x="15.8" y="4.5" width="6.2" height="19" rx="2.6" fill={`url(#${id('bar')})`} stroke="#581c87" strokeWidth="1.5" />
      <rect x="7.4" y="6.2" width="1.8" height="7" rx="0.9" fill="#ffffff" opacity="0.85" />
      <rect x="17.2" y="6.2" width="1.8" height="7" rx="0.9" fill="#ffffff" opacity="0.85" />
    </svg>
  );
};

export const RushBoltIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('rush-bolt');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('bolt')} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="42%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <path
        d="M16.5 2.4 L5.5 15.2 H13.2 L11.4 25.6 L22.5 12.6 H14.8 Z"
        fill={`url(#${id('bolt')})`}
        stroke="#7c2d12"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path d="M15.1 5.8 L9.1 13.4 H13.8 Z" fill="#ffffff" opacity="0.72" />
    </svg>
  );
};

export const WorkshopBrushIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('ws-brush');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('handle')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={id('tip')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="55%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#9333ea" />
        </linearGradient>
      </defs>
      <path
        d="M22.2 3.8 C23.6 5.2 23.6 7.3 22.2 8.7 L14.1 16.8 L11.2 13.9 L19.3 5.8 C20.2 4.9 21.4 3.4 22.2 3.8 Z"
        fill={`url(#${id('handle')})`}
        stroke="#78350f"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M10.8 14.3 C8.4 14.8 6.8 16.5 6.4 19 C6.1 20.6 5 21.7 3.8 22.4 C6.4 24.1 10.6 24.4 13.1 21.8 C14.5 20.3 14.7 18.2 13.7 16.9 Z"
        fill={`url(#${id('tip')})`}
        stroke="#701a75"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="9.6" cy="18.6" r="1.2" fill="#ffffff" opacity="0.85" />
    </svg>
  );
};

export const GraphicsSlidersIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('gfx-sliders');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('g1')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={id('g2')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <linearGradient id={id('g3')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M4 7.5 H24 M4 14 H24 M4 20.5 H24" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="10" cy="7.5" r="3.4" fill={`url(#${id('g1')})`} stroke="#0c4a6e" strokeWidth="1.35" />
      <circle cx="18.5" cy="14" r="3.4" fill={`url(#${id('g2')})`} stroke="#831843" strokeWidth="1.35" />
      <circle cx="12.5" cy="20.5" r="3.4" fill={`url(#${id('g3')})`} stroke="#78350f" strokeWidth="1.35" />
      <circle cx="9.2" cy="6.6" r="0.9" fill="#ffffff" />
      <circle cx="17.7" cy="13.1" r="0.9" fill="#ffffff" />
      <circle cx="11.7" cy="19.6" r="0.9" fill="#ffffff" />
    </svg>
  );
};

export const GuideBookIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('guide-book');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('cover')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      <rect x="4.5" y="3.5" width="19" height="21" rx="3.2" fill={`url(#${id('cover')})`} stroke="#2e1065" strokeWidth="1.6" />
      <path d="M8.5 3.5 V24.5" stroke="#fde047" strokeWidth="1.6" opacity="0.85" />
      <path d="M16 9.5 L17.3 12.2 L20.2 12.6 L18.1 14.6 L18.6 17.5 L16 16.1 L13.4 17.5 L13.9 14.6 L11.8 12.6 L14.7 12.2 Z" fill="#fef08a" stroke="#78350f" strokeWidth="0.9" strokeLinejoin="round" />
      <rect x="20.5" y="12.5" width="3.5" height="3.2" rx="1" fill="#facc15" stroke="#78350f" strokeWidth="1" />
    </svg>
  );
};

export const AutoBotIcon: React.FC<{ active?: boolean; className?: string }> = ({
  active = false,
  className = 'h-4 w-4',
}) => {
  const id = useSvgIds('auto-bot');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('head')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={active ? '#a7f3d0' : '#e0f2fe'} />
          <stop offset="100%" stopColor={active ? '#10b981' : '#38bdf8'} />
        </linearGradient>
      </defs>
      <path d="M14 4.2 V8.2" stroke={active ? '#065f46' : '#0369a1'} strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="14" cy="3.6" r="2.1" fill="#fde047" stroke="#78350f" strokeWidth="1.1" />
      <rect x="4.5" y="8" width="19" height="15.5" rx="5.2" fill={`url(#${id('head')})`} stroke={active ? '#064e3b' : '#0c4a6e'} strokeWidth="1.6" />
      <rect x="7.8" y="11.6" width="12.4" height="7.4" rx="3.4" fill="#0f172a" />
      <circle cx="11.4" cy="15.3" r="1.7" fill={active ? '#34d399' : '#38bdf8'} />
      <circle cx="16.6" cy="15.3" r="1.7" fill={active ? '#34d399' : '#38bdf8'} />
      <circle cx="11" cy="14.7" r="0.6" fill="#ffffff" />
      <circle cx="16.2" cy="14.7" r="0.6" fill="#ffffff" />
    </svg>
  );
};

export const AudioSpeakerIcon: React.FC<{ muted?: boolean; className?: string }> = ({
  muted = false,
  className = 'h-4 w-4',
}) => {
  const id = useSvgIds('speaker');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('horn')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={muted ? '#fda4af' : '#bae6fd'} />
          <stop offset="100%" stopColor={muted ? '#e11d48' : '#0284c7'} />
        </linearGradient>
      </defs>
      <path
        d="M4.5 10.6 H9.2 L15.4 5.4 C16.3 4.7 17.5 5.3 17.5 6.4 V21.6 C17.5 22.7 16.3 23.3 15.4 22.6 L9.2 17.4 H4.5 C3.6 17.4 3 16.8 3 15.9 V12.1 C3 11.2 3.6 10.6 4.5 10.6 Z"
        fill={`url(#${id('horn')})`}
        stroke={muted ? '#881337' : '#0c4a6e'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M20.2 10.5 L25 17.5 M25 10.5 L20.2 17.5" stroke="#fb7185" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M20.4 10.6 C22.1 12.4 22.1 15.6 20.4 17.4" fill="none" stroke="#38bdf8" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M23.2 8.2 C25.9 11.3 25.9 16.7 23.2 19.8" fill="none" stroke="#fde047" strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const ShopBagIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('shop-bag');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('bag')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M10 10 V7.8 C10 5.5 11.8 3.8 14 3.8 C16.2 3.8 18 5.5 18 7.8 V10" fill="none" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M6.2 9.8 H21.8 L23.4 22.2 C23.6 23.5 22.6 24.6 21.3 24.6 H6.7 C5.4 24.6 4.4 23.5 4.6 22.2 Z"
        fill={`url(#${id('bag')})`}
        stroke="#78350f"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M14 13.4 L15.2 15.8 L17.8 16.2 L15.9 18 L16.3 20.5 L14 19.3 L11.7 20.5 L12.1 18 L10.2 16.2 L12.8 15.8 Z" fill="#fffbeb" />
    </svg>
  );
};

export const CrownBadgeIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('crown-badge');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('gold')} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="38%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={id('facet')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M3.8 19.6 L5.6 9.4 L10.6 14 L14 6.6 L17.4 14 L22.4 9.4 L24.2 19.6 C24.3 20.9 23.3 22 22 22 H6 C4.7 22 3.7 20.9 3.8 19.6 Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350f"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M6.4 18.2 L7.4 12.2 L10.8 15.4 L14 9.2 L17.2 15.4 L20.6 12.2 L21.6 18.2 Z"
        fill={`url(#${id('facet')})`}
      />
      <circle cx="14" cy="5.8" r="1.75" fill="#f43f5e" stroke="#881337" strokeWidth="0.9" />
      <circle cx="13.4" cy="5.2" r="0.55" fill="#ffffff" />
      <circle cx="5.4" cy="8.4" r="1.45" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="0.8" />
      <circle cx="4.9" cy="7.9" r="0.45" fill="#ffffff" />
      <circle cx="22.6" cy="8.4" r="1.45" fill="#34d399" stroke="#064e3b" strokeWidth="0.8" />
      <circle cx="22.1" cy="7.9" r="0.45" fill="#ffffff" />
      <circle cx="14" cy="15.8" r="1.35" fill="#fb7185" stroke="#881337" strokeWidth="0.7" />
      <rect x="6.5" y="18.3" width="15" height="2" rx="1" fill="#fffbeb" opacity="0.8" />
    </svg>
  );
};

export const CrownSparklePip: React.FC<{ color?: string; className?: string }> = ({
  color = '#fef08a',
  className = 'h-2.5 w-2.5',
}) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M8 0.6 L9.8 6.2 L15.4 8 L9.8 9.8 L8 15.4 L6.2 9.8 L0.6 8 L6.2 6.2 Z"
      fill={color}
    />
    <circle cx="8" cy="8" r="1.8" fill="#ffffff" />
  </svg>
);

export const RestartSwirlIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M6.4 12.2 A8.4 8.4 0 1 1 8.4 20.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M3.8 8.2 L6.2 13.8 L11.8 11.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const HomeCastleIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('home-castle');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('roof')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <path d="M3.5 13.5 L14 4.2 L24.5 13.5" fill="none" stroke={`url(#${id('roof')})`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 12.5 V22.4 C6.5 23.3 7.2 24 8.1 24 H19.9 C20.8 24 21.5 23.3 21.5 22.4 V12.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M11.6 24 V17.5 C11.6 16.2 12.7 15.2 14 15.2 C15.3 15.2 16.4 16.2 16.4 17.5 V24" fill="#fde047" stroke="#78350f" strokeWidth="1.2" />
    </svg>
  );
};

export const HintSparkIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('hint-spark');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('s')} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      <path
        d="M14 2.6 L16.7 11.3 L25.4 14 L16.7 16.7 L14 25.4 L11.3 16.7 L2.6 14 L11.3 11.3 Z"
        fill={`url(#${id('s')})`}
        stroke="#78350f"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="22.4" cy="6.2" r="1.6" fill="#67e8f9" />
      <circle cx="6.2" cy="22.2" r="1.3" fill="#f9a8d4" />
    </svg>
  );
};

export const PracticeSwipeIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('prac-swipe');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('arc')} x1="0" y1="0.5" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#ff6ec7" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
      </defs>
      <path d="M4.5 18 Q13.5 7 22.5 14" fill="none" stroke={`url(#${id('arc')})`} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M18.2 9.4 L23.6 14.4 L16.8 16.8" fill="none" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="5.2" cy="18" r="2.6" fill="#ff6ec7" stroke="#ffffff" strokeWidth="1.2" />
    </svg>
  );
};

export const PracticeTapIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <circle cx="14" cy="14" r="10.2" fill="none" stroke="#ff6ec7" strokeWidth="2" strokeDasharray="4 3" />
    <circle cx="14" cy="14" r="6.2" fill="none" stroke="#38bdf8" strokeWidth="2.1" />
    <circle cx="14" cy="14" r="3" fill="#fde047" stroke="#ffffff" strokeWidth="1.1" />
  </svg>
);

export const CheckGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('check-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('em')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="10.6" fill={`url(#${id('em')})`} stroke="#064e3b" strokeWidth="1.6" />
      <ellipse cx="10.8" cy="8.8" rx="4.2" ry="2.1" transform="rotate(-24 10.8 8.8)" fill="rgba(255,255,255,0.45)" />
      <path d="M9.2 14.3 L12.5 17.6 L19.2 10.6" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const MusicNoteGemIcon: React.FC<{ className?: string; muted?: boolean }> = ({
  className = 'h-4 w-4',
  muted = false,
}) => {
  const id = useSvgIds('music-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('body')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={muted ? '#cbd5e1' : '#f0abfc'} />
          <stop offset="50%" stopColor={muted ? '#94a3b8' : '#a855f7'} />
          <stop offset="100%" stopColor={muted ? '#64748b' : '#4f46e5'} />
        </linearGradient>
      </defs>
      <path
        d="M11 20.5 V8.6 L22 5.4 V17.4"
        fill="none"
        stroke={`url(#${id('body')})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M11 11.4 L22 8.2" stroke={muted ? '#94a3b8' : '#38bdf8'} strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="8.4" cy="21" rx="3.7" ry="2.9" transform="rotate(-16 8.4 21)" fill={`url(#${id('body')})`} stroke={muted ? '#475569' : '#312e81'} strokeWidth="1.2" />
      <ellipse cx="19.4" cy="18" rx="3.7" ry="2.9" transform="rotate(-16 19.4 18)" fill={`url(#${id('body')})`} stroke={muted ? '#475569' : '#312e81'} strokeWidth="1.2" />
      <circle cx="7.4" cy="20" r="1" fill="rgba(255,255,255,0.75)" />
      <circle cx="18.4" cy="17" r="1" fill="rgba(255,255,255,0.75)" />
      {muted && (
        <path d="M4.8 4.8 L23.2 23.2" stroke="#f43f5e" strokeWidth="2.8" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const TimerCrystalIcon: React.FC<{ className?: string; urgent?: boolean }> = ({
  className = 'h-4 w-4',
  urgent = false,
}) => {
  const id = useSvgIds('timer-crystal');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('ring')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={urgent ? '#fda4af' : '#fef08a'} />
          <stop offset="55%" stopColor={urgent ? '#f43f5e' : '#f59e0b'} />
          <stop offset="100%" stopColor={urgent ? '#9f1239' : '#ea580c'} />
        </linearGradient>
        <radialGradient id={id('face')} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor={urgent ? '#ffe4e6' : '#fef9c3'} />
          <stop offset="100%" stopColor={urgent ? '#fecdd3' : '#fde68a'} />
        </radialGradient>
      </defs>
      <rect x="11" y="2.4" width="6" height="2.6" rx="1.2" fill={`url(#${id('ring')})`} />
      <path d="M21 6.4 L23 4.6" stroke={`url(#${id('ring')})`} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="14" cy="15.5" r="9.6" fill={`url(#${id('ring')})`} stroke={urgent ? '#881337' : '#78350f'} strokeWidth="1.4" />
      <circle cx="14" cy="15.5" r="7" fill={`url(#${id('face')})`} />
      <path d="M14 10.8 V15.5 L17.4 17.5" fill="none" stroke={urgent ? '#be123c' : '#9a3412'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="14" cy="15.5" r="1.4" fill={urgent ? '#e11d48' : '#d97706'} />
    </svg>
  );
};

export const CalendarBlitzIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('cal-blitz');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('top')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id={id('card')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
      </defs>
      <rect x="3.5" y="5.5" width="21" height="19" rx="4.5" fill={`url(#${id('card')})`} stroke="#92400e" strokeWidth="1.5" />
      <path d="M3.5 10 C3.5 7.5 5.5 5.5 8 5.5 H20 C22.5 5.5 24.5 7.5 24.5 10 V11.5 H3.5 Z" fill={`url(#${id('top')})`} />
      <rect x="8.2" y="3" width="2.6" height="4.8" rx="1.3" fill="#ffffff" stroke="#92400e" strokeWidth="1.1" />
      <rect x="17.2" y="3" width="2.6" height="4.8" rx="1.3" fill="#ffffff" stroke="#92400e" strokeWidth="1.1" />
      <path d="M14 13.3 L15.4 16.4 L18.8 16.8 L16.2 19 L17 22.3 L14 20.6 L11 22.3 L11.8 19 L9.2 16.8 L12.6 16.4 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="0.9" strokeLinejoin="round" />
    </svg>
  );
};

export const AcademyCapIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('acad-cap');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('top')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="52%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#4338ca" />
        </linearGradient>
        <linearGradient id={id('tassel')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path d="M7.2 14.2 V19.6 C7.2 21.4 10.2 23 14 23 C17.8 23 20.8 21.4 20.8 19.6 V14.2 Z" fill="#4c1d95" stroke="#2e1065" strokeWidth="1.3" />
      <path d="M2.6 11.4 L14 5.8 L25.4 11.4 L14 17 Z" fill={`url(#${id('top')})`} stroke="#2e1065" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M7 11.1 L14 7.7 L20.8 11.1" fill="none" stroke="rgba(255,255,255,0.48)" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M23 12.6 V19" stroke={`url(#${id('tassel')})`} strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="23" cy="20.4" r="1.9" fill="#fde047" stroke="#92400e" strokeWidth="0.9" />
    </svg>
  );
};

export const TreasureChestIcon: React.FC<{
  className?: string;
  ready?: boolean;
  opened?: boolean;
}> = ({ className = 'h-5 w-5', ready = false, opened = false }) => {
  const id = useSvgIds('chest-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('wood')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={opened ? '#6ee7b7' : ready ? '#fde047' : '#fbbf24'} />
          <stop offset="55%" stopColor={opened ? '#10b981' : ready ? '#f59e0b' : '#b45309'} />
          <stop offset="100%" stopColor={opened ? '#047857' : ready ? '#b45309' : '#78350f'} />
        </linearGradient>
        <linearGradient id={id('trim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {ready && (
        <circle cx="14" cy="14" r="12" fill="#fde047" fillOpacity="0.22" />
      )}
      <path
        d="M4.5 11.2 C4.5 7.4 7.5 5.4 14 5.4 C20.5 5.4 23.5 7.4 23.5 11.2 V21.4 C23.5 22.8 22.4 23.8 21 23.8 H7 C5.6 23.8 4.5 22.8 4.5 21.4 Z"
        fill={`url(#${id('wood')})`}
        stroke="#451a03"
        strokeWidth="1.5"
      />
      <rect x="4.5" y="12.2" width="19" height="3.2" fill={`url(#${id('trim')})`} stroke="#78350f" strokeWidth="0.9" />
      <rect x="8.2" y="6" width="2.2" height="17.2" fill={`url(#${id('trim')})`} fillOpacity="0.85" />
      <rect x="17.6" y="6" width="2.2" height="17.2" fill={`url(#${id('trim')})`} fillOpacity="0.85" />
      <rect x="11.6" y="11.4" width="4.8" height="5.4" rx="1.5" fill="#fffbeb" stroke="#92400e" strokeWidth="1.2" />
      <circle cx="14" cy="14.1" r="1.2" fill={opened ? '#059669' : '#f43f5e'} />
    </svg>
  );
};

const PADLOCK = svgPicture(`
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="0.55" stop-color="#94a3b8"/><stop offset="1" stop-color="#475569"/></linearGradient>
  <path d="M9.4 12.6 V9.4 C9.4 6.6 11.4 4.6 14 4.6 C16.6 4.6 18.6 6.6 18.6 9.4 V12.6" fill="none" stroke="#cbd5e1" stroke-width="2.8" stroke-linecap="round"/>
  <rect x="6" y="12" width="16" height="12.4" rx="3.8" fill="url(#g)" stroke="#334155" stroke-width="1.5"/>
  <circle cx="14" cy="17.4" r="2" fill="#1e293b"/>
  <path d="M14 18.8 V21.4" stroke="#1e293b" stroke-width="1.9" stroke-linecap="round"/>
  <rect x="8.2" y="13.6" width="5.4" height="1.5" rx="0.75" fill="rgba(255,255,255,0.52)"/>`);

export const PadlockGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <PictureIcon src={PADLOCK} className={`shrink-0 ${className}`} />
);

export const FilterFunnelGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('filter-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('f')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0abfc" />
          <stop offset="55%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <path
        d="M4.2 6.2 H23.8 L16.4 14.8 V22.4 L11.6 19.6 V14.8 Z"
        fill={`url(#${id('f')})`}
        stroke="#3b0764"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M7.2 8.2 H15.8" stroke="rgba(255,255,255,0.58)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

export const EndlessInfinityIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('endless-inf');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('inf')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      <path
        d="M8.6 18.6 C5.8 18.6 3.6 16.5 3.6 14 C3.6 11.5 5.8 9.4 8.6 9.4 C11.8 9.4 13.4 12.6 14 14 C14.6 15.4 16.2 18.6 19.4 18.6 C22.2 18.6 24.4 16.5 24.4 14 C24.4 11.5 22.2 9.4 19.4 9.4 C16.2 9.4 14.6 12.6 14 14 C13.4 15.4 11.8 18.6 8.6 18.6 Z"
        fill="none"
        stroke={`url(#${id('inf')})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8.6" cy="11.2" r="1.1" fill="#ffffff" fillOpacity="0.85" />
      <circle cx="19.4" cy="11.2" r="1.1" fill="#fef08a" fillOpacity="0.9" />
    </svg>
  );
};

export const NextArrowGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('next-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('a')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path
        d="M5 14 H20.5 M14.8 7.6 L22 14 L14.8 20.4"
        fill="none"
        stroke={`url(#${id('a')})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const SkipNextGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('skip-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('sk')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <path d="M5.5 7.4 L16.2 14 L5.5 20.6 Z" fill={`url(#${id('sk')})`} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="19" y="7.4" width="3.2" height="13.2" rx="1.4" fill="currentColor" />
    </svg>
  );
};

export const PathViewIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M5.5 21 C5.5 14 22.5 15 22.5 7.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeDasharray="3.2 2.4"
      strokeLinecap="round"
    />
    <circle cx="5.5" cy="21" r="3" fill="#34d399" stroke="currentColor" strokeWidth="1.3" />
    <circle cx="14" cy="14.2" r="2.6" fill="#fde047" stroke="currentColor" strokeWidth="1.3" />
    <circle cx="22.5" cy="7.5" r="3" fill="#f472b6" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

export const GridViewIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <rect x="4.5" y="4.5" width="8" height="8" rx="2.4" fill="currentColor" fillOpacity="0.88" />
    <rect x="15.5" y="4.5" width="8" height="8" rx="2.4" fill="currentColor" fillOpacity="0.62" />
    <rect x="4.5" y="15.5" width="8" height="8" rx="2.4" fill="currentColor" fillOpacity="0.62" />
    <rect x="15.5" y="15.5" width="8" height="8" rx="2.4" fill="currentColor" fillOpacity="0.88" />
  </svg>
);

export const CloseGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M7.5 7.5 L20.5 20.5 M20.5 7.5 L7.5 20.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M8.5 7.5 L12.5 11.5"
      fill="none"
      stroke="rgba(255,255,255,0.48)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

export const ShopBagGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('shop-bag');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('body')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="48%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
      </defs>
      <path
        d="M9.6 10 V7.8 C9.6 5.4 11.5 3.6 14 3.6 C16.5 3.6 18.4 5.4 18.4 7.8 V10"
        fill="none"
        stroke="#fef08a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M5.6 10.2 H22.4 L24 22.8 C24.2 24.1 23.2 25.2 21.8 25.2 H6.2 C4.8 25.2 3.8 24.1 4 22.8 Z"
        fill={`url(#${id('body')})`}
        stroke="#831843"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14 13.6 L16.8 17.2 L14 20.8 L11.2 17.2 Z" fill="#fef08a" stroke="#92400e" strokeWidth="1" />
      <path d="M7.6 12.2 H13.8" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

export const DiceGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('dice-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('cube')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="45%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="20"
        height="20"
        rx="5.2"
        fill={`url(#${id('cube')})`}
        stroke="#4c1d95"
        strokeWidth="1.5"
      />
      <path d="M7.5 6.8 H15.5" stroke="rgba(255,255,255,0.68)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="9.2" cy="9.6" r="1.65" fill="#fef08a" />
      <circle cx="18.8" cy="9.6" r="1.65" fill="#fef08a" />
      <circle cx="14" cy="14" r="1.85" fill="#ffffff" />
      <circle cx="9.2" cy="18.6" r="1.65" fill="#fef08a" />
      <circle cx="18.8" cy="18.6" r="1.65" fill="#fef08a" />
    </svg>
  );
};

export const TargetBullseyeGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('target-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <radialGradient id={id('ring')} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="65%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#be123c" />
        </radialGradient>
      </defs>
      <circle cx="14" cy="14" r="10.8" fill={`url(#${id('ring')})`} stroke="#881337" strokeWidth="1.4" />
      <circle cx="14" cy="14" r="7.2" fill="#fff7ed" />
      <circle cx="14" cy="14" r="4.1" fill="#fb7185" />
      <circle cx="14" cy="14" r="1.9" fill="#fde047" />
      <ellipse cx="10.4" cy="8.4" rx="2.6" ry="1.1" transform="rotate(-28 10.4 8.4)" fill="rgba(255,255,255,0.62)" />
    </svg>
  );
};

export const MedalRibbonGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('medal-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('coin')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M9 17.5 L6.5 25.5 L11.5 23.4 L14 25.8 L14 18" fill="#f43f5e" stroke="#881337" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M19 17.5 L21.5 25.5 L16.5 23.4 L14 25.8 L14 18" fill="#ec4899" stroke="#881337" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="14" cy="11.4" r="7.6" fill={`url(#${id('coin')})`} stroke="#92400e" strokeWidth="1.4" />
      <path
        d="M14 6.6 L15.5 9.6 L18.8 10.1 L16.4 12.4 L17 15.6 L14 14.1 L11 15.6 L11.6 12.4 L9.2 10.1 L12.5 9.6 Z"
        fill="#ffffff"
        fillOpacity="0.92"
      />
    </svg>
  );
};

export const SunburstGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('sun-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <radialGradient id={id('sun')} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f97316" />
        </radialGradient>
      </defs>
      <g stroke="#fbbf24" strokeWidth="2.3" strokeLinecap="round">
        <line x1="14" y1="2.8" x2="14" y2="5.6" />
        <line x1="14" y1="22.4" x2="14" y2="25.2" />
        <line x1="2.8" y1="14" x2="5.6" y2="14" />
        <line x1="22.4" y1="14" x2="25.2" y2="14" />
        <line x1="6.1" y1="6.1" x2="8.1" y2="8.1" />
        <line x1="19.9" y1="19.9" x2="21.9" y2="21.9" />
        <line x1="21.9" y1="6.1" x2="19.9" y2="8.1" />
        <line x1="8.1" y1="19.9" x2="6.1" y2="21.9" />
      </g>
      <circle cx="14" cy="14" r="5.6" fill={`url(#${id('sun')})`} stroke="#b45309" strokeWidth="1.2" />
      <ellipse cx="12.2" cy="11.8" rx="1.9" ry="1.1" fill="rgba(255,255,255,0.72)" />
    </svg>
  );
};

export const MoonCrescentGemIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => {
  const id = useSvgIds('moon-gem');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('m')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <path
        d="M19.8 18.2 C15.2 18.8 11 15.2 11 10.4 C11 7.6 12.4 5.2 14.6 3.8 C9.2 4.1 5 8.6 5 14.1 C5 19.8 9.6 24.4 15.3 24.4 C19.4 24.4 22.9 22 24.4 18.4 C23 18.7 21.4 18.7 19.8 18.2 Z"
        fill={`url(#${id('m')})`}
        stroke="#312e81"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M20.2 6.2 L21 8.2 L23 9 L21 9.8 L20.2 11.8 L19.4 9.8 L17.4 9 L19.4 8.2 Z" fill="#fef08a" />
      <circle cx="22.8" cy="14" r="1.1" fill="#7dd3fc" />
    </svg>
  );
};

export const SignInGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M14.5 5.2 H21 C22.3 5.2 23.4 6.3 23.4 7.6 V20.4 C23.4 21.7 22.3 22.8 21 22.8 H14.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M4.6 14 H17.2 M12.8 9.4 L17.6 14 L12.8 18.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SignOutGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M13.5 5.2 H7 C5.7 5.2 4.6 6.3 4.6 7.6 V20.4 C4.6 21.7 5.7 22.8 7 22.8 H13.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M10.8 14 H23.4 M18.8 9.4 L23.6 14 L18.8 18.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ObstacleShieldGemIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => {
  const id = useSvgIds('obs-shield');
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id('sh')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M14 3.4 L22.6 6.8 V13.6 C22.6 19.2 18.8 23 14 25 C9.2 23 5.4 19.2 5.4 13.6 V6.8 Z"
        fill={`url(#${id('sh')})`}
        stroke="#0c4a6e"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M14 8.2 L17.6 13.6 L14 19 L10.4 13.6 Z" fill="#fef08a" fillOpacity="0.92" />
      <path d="M8 8.4 L13.2 6.4" stroke="rgba(255,255,255,0.68)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

/** The Boss Fight's villain: a licorice head with a swirl, a crown and a mood. */
export const LicoriceKingIcon: React.FC<{
  mood?: 'calm' | 'enraged' | 'stunned';
  className?: string;
}> = ({ mood = 'calm', className = 'h-10 w-10' }) => {
  const enraged = mood === 'enraged';
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="28" r="17" fill={enraged ? '#4c0519' : '#2e1065'} stroke={enraged ? '#fb7185' : '#c084fc'} strokeWidth="2" />
      <path
        d="M24 42a14 14 0 1 1 13-9M24 38a10 10 0 1 1 9.5-7"
        fill="none"
        stroke={enraged ? '#9f1239' : '#6d28d9'}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <ellipse cx="18" cy="18.5" rx="6" ry="2.4" fill="#fff" opacity="0.28" transform="rotate(-18 18 18.5)" />
      <path d="M11 15 9 4l8 5 7-7 7 7 8-5-2 11c-8-3-18-3-26 0Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="24" cy="9.5" r="2.2" fill="#f43f5e" />
      {mood === 'stunned' ? (
        <path d="m14 23 6 6m0-6-6 6m14-6 6 6m0-6-6 6" stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <ellipse cx="17" cy="27" rx="3.6" ry="4" fill={enraged ? '#fde047' : '#fff'} />
          <ellipse cx="31" cy="27" rx="3.6" ry="4" fill={enraged ? '#fde047' : '#fff'} />
          <circle cx="18" cy="27.6" r="1.8" fill="#0f172a" />
          <circle cx="30" cy="27.6" r="1.8" fill="#0f172a" />
          <path
            d={enraged ? 'm11 20 10 4.5M37 20l-10 4.5' : 'm12 21.5 9 1.5m15-1.5-9 1.5'}
            stroke="#fbbf24"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}
      {mood === 'stunned' ? (
        <ellipse cx="24" cy="36" rx="3.4" ry="2.8" fill="#fda4af" />
      ) : enraged ? (
        <path d="M16 35h16l-2.5 5-2.5-3-3 3-3-3-2.5 3Z" fill="#fff" stroke="#881337" strokeLinejoin="round" />
      ) : (
        <path d="M17 35q7 5 14-1" fill="none" stroke="#f5d0fe" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
};
