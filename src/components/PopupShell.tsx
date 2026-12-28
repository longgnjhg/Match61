import React, { useEffect, useRef } from 'react';
import { DEFAULT_VISUAL_THEME, getVisualTheme } from '../game/themes';
import type { VisualThemeId } from '../game/types';
import { CloseGemIcon } from './GameIcons';
import { useExitGhost } from '../hooks/useExitGhost';

export type PopupAccent =
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'indigo'
  | 'violet'
  | 'cyan'
  | 'fuchsia'
  | 'sky';

interface NeonAccentSpec {
  primary: string;
  secondary: string;
  glowOuter: string;
  glowAmbient: string;
  textHalo: string;
  headerBg: string;
  subtextClass: string;
  iconBorder: string;
  iconBg: string;
  tailFill: string;
  tailStroke: string;
}

const NEON_ACCENT_SPECS: Record<PopupAccent, NeonAccentSpec> = {
  rose: {
    primary: '#ff3b9a',
    secondary: '#00f5ff',
    glowOuter: 'rgba(255, 59, 154, 0.36)',
    glowAmbient: 'rgba(0, 245, 255, 0.2)',
    textHalo: 'rgba(255, 59, 154, 0.68)',
    headerBg: 'bg-gradient-to-r from-[#280b36] via-[#1b0c34] to-[#0a183b]',
    subtextClass: 'text-pink-200/90',
    iconBorder: 'border-pink-400/75',
    iconBg: 'bg-pink-500/18',
    tailFill: '#5c0b3a',
    tailStroke: '#ff3b9a',
  },
  amber: {
    primary: '#ffbe0b',
    secondary: '#ff3b9a',
    glowOuter: 'rgba(255, 190, 11, 0.34)',
    glowAmbient: 'rgba(255, 59, 154, 0.2)',
    textHalo: 'rgba(255, 190, 11, 0.65)',
    headerBg: 'bg-gradient-to-r from-[#2c1908] via-[#220e2e] to-[#0d1236]',
    subtextClass: 'text-amber-200/90',
    iconBorder: 'border-amber-400/80',
    iconBg: 'bg-amber-400/18',
    tailFill: '#5a2b07',
    tailStroke: '#ffbe0b',
  },
  emerald: {
    primary: '#00f5a0',
    secondary: '#00e5ff',
    glowOuter: 'rgba(0, 245, 160, 0.34)',
    glowAmbient: 'rgba(0, 229, 255, 0.2)',
    textHalo: 'rgba(0, 245, 160, 0.66)',
    headerBg: 'bg-gradient-to-r from-[#062926] via-[#091f38] to-[#111338]',
    subtextClass: 'text-emerald-200/90',
    iconBorder: 'border-emerald-400/80',
    iconBg: 'bg-emerald-400/18',
    tailFill: '#064e3b',
    tailStroke: '#00f5a0',
  },
  indigo: {
    primary: '#818cf8',
    secondary: '#e879f9',
    glowOuter: 'rgba(129, 140, 248, 0.38)',
    glowAmbient: 'rgba(232, 121, 249, 0.22)',
    textHalo: 'rgba(129, 140, 248, 0.72)',
    headerBg: 'bg-gradient-to-r from-[#17134a] via-[#210f44] to-[#0e1942]',
    subtextClass: 'text-indigo-200/90',
    iconBorder: 'border-indigo-400/80',
    iconBg: 'bg-indigo-400/18',
    tailFill: '#312e81',
    tailStroke: '#818cf8',
  },
  violet: {
    primary: '#e879f9',
    secondary: '#00f5ff',
    glowOuter: 'rgba(232, 121, 249, 0.38)',
    glowAmbient: 'rgba(0, 245, 255, 0.22)',
    textHalo: 'rgba(232, 121, 249, 0.7)',
    headerBg: 'bg-gradient-to-r from-[#270c47] via-[#1b0e3e] to-[#091c40]',
    subtextClass: 'text-fuchsia-200/90',
    iconBorder: 'border-fuchsia-400/80',
    iconBg: 'bg-fuchsia-400/18',
    tailFill: '#581c87',
    tailStroke: '#e879f9',
  },
  cyan: {
    primary: '#00f5ff',
    secondary: '#a855f7',
    glowOuter: 'rgba(0, 245, 255, 0.38)',
    glowAmbient: 'rgba(168, 85, 247, 0.22)',
    textHalo: 'rgba(0, 245, 255, 0.72)',
    headerBg: 'bg-gradient-to-r from-[#062242] via-[#101844] to-[#210f42]',
    subtextClass: 'text-cyan-200/90',
    iconBorder: 'border-cyan-400/80',
    iconBg: 'bg-cyan-400/18',
    tailFill: '#0c4a6e',
    tailStroke: '#00f5ff',
  },
  fuchsia: {
    primary: '#f43fff',
    secondary: '#00f5ff',
    glowOuter: 'rgba(244, 63, 255, 0.36)',
    glowAmbient: 'rgba(0, 245, 255, 0.22)',
    textHalo: 'rgba(244, 63, 255, 0.68)',
    headerBg: 'bg-gradient-to-r from-[#2e0b42] via-[#1f0e3d] to-[#091a3e]',
    subtextClass: 'text-fuchsia-200/90',
    iconBorder: 'border-fuchsia-400/80',
    iconBg: 'bg-fuchsia-500/18',
    tailFill: '#701a75',
    tailStroke: '#f43fff',
  },
  sky: {
    primary: '#38bdf8',
    secondary: '#e879f9',
    glowOuter: 'rgba(56, 189, 248, 0.36)',
    glowAmbient: 'rgba(232, 121, 249, 0.2)',
    textHalo: 'rgba(56, 189, 248, 0.7)',
    headerBg: 'bg-gradient-to-r from-[#082447] via-[#111944] to-[#1e1040]',
    subtextClass: 'text-sky-200/90',
    iconBorder: 'border-sky-400/80',
    iconBg: 'bg-sky-400/18',
    tailFill: '#075985',
    tailStroke: '#38bdf8',
  },
};

export interface NeonPopupThemeTokens {
  primary: string;
  secondary: string;
  glowOuter: string;
  glowAmbient: string;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  secondaryBtnClass: string;
  isRoyal: boolean;
  shellStyle: React.CSSProperties;
}

/**
 * Resolves the active popup palette, harmonizing with the selected visual theme:
 * - Neon themes drive the rim with their signature electric laser tubes.
 * - Classic/pastel themes use rich royal velvet surfaces & warm gold/jewel trim
 *   while guaranteeing WCAG AA contrast for all light modal typography.
 */
export function getNeonPopupTokens(
  visualTheme: VisualThemeId = DEFAULT_VISUAL_THEME,
  accent: PopupAccent = 'cyan',
): NeonPopupThemeTokens {
  const vTheme = getVisualTheme(visualTheme);
  const spec = NEON_ACCENT_SPECS[accent];

  const useThemeTubes = vTheme.category === 'neon';
  const isRoyal = !vTheme.isDark;
  const primary = useThemeTubes ? vTheme.swatchSecondary : isRoyal && accent === 'cyan' ? '#f472b6' : spec.primary;
  const secondary = useThemeTubes ? vTheme.swatchAccent : isRoyal ? '#fbbf24' : spec.secondary;

  const bgByTheme: Record<VisualThemeId, [string, string, string]> = {
    'neon-pulse': ['#0d1336', '#080c24', '#050817'],
    'neon-prism': ['#1d0938', '#130626', '#0a0317'],
    'neon-aurora': ['#06222c', '#04161e', '#030d13'],
    'neon-sunset': ['#1e0a33', '#140624', '#0b0316'],
    'neon-circuit': ['#071336', '#050c24', '#030716'],
    'midnight-velvet': ['#0d1536', '#080e26', '#050818'],
    'obsidian-cocoa': ['#171326', '#100c1b', '#090710'],
    'nebula-prism': ['#190d36', '#110826', '#090417'],
    classic: ['#25113a', '#180a28', '#0f061b'],
    'sunlit-citrus': ['#2b1424', '#1d0d1a', '#110710'],
    'sakura-breeze': ['#2a1030', '#1c0a22', '#110516'],
  };

  const [bgTop, bgMid, bgBot] = bgByTheme[vTheme.id] ?? bgByTheme.classic;
  const secondaryBtnClass = vTheme.isDark
    ? vTheme.modalSecondaryBtnClass
    : 'border-amber-300/40 bg-[#2e1645] text-amber-50 hover:border-amber-200/75 hover:bg-[#3c1d59]';

  const glowOuter = useThemeTubes
    ? `${primary}5c`
    : isRoyal
      ? 'rgba(251, 191, 36, 0.28)'
      : spec.glowOuter;
  const glowAmbient = useThemeTubes
    ? `${secondary}36`
    : isRoyal
      ? 'rgba(244, 114, 182, 0.22)'
      : spec.glowAmbient;

  const shellStyle = {
    '--neon-primary': primary,
    '--neon-secondary': secondary,
    '--neon-bg-top': bgTop,
    '--neon-bg-mid': bgMid,
    '--neon-bg-bot': bgBot,
    '--neon-glow-outer': glowOuter,
    '--neon-glow-ambient': glowAmbient,
    '--neon-text-halo': `${primary}aa`,
  } as React.CSSProperties;

  return {
    primary,
    secondary,
    glowOuter,
    glowAmbient,
    bgTop,
    bgMid,
    bgBot,
    secondaryBtnClass,
    isRoyal,
    shellStyle,
  };
}

/**
 * Precision corner ornaments: cyber-arcade brackets for neon/dark themes,
 * or faceted royal confectionary diamond pips for classic pastel themes.
 */
export const NeonCornerBrackets: React.FC<{
  primary: string;
  secondary: string;
  variant?: 'neon' | 'royal';
}> = ({ primary, secondary, variant = 'neon' }) => {
  if (variant === 'royal') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-20">
        <svg viewBox="0 0 20 20" className="absolute top-0 left-0 h-4.5 w-4.5">
          <path d="M2 12 Q2 2 12 2" fill="none" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <polygon points="5.5,2.5 8.5,5.5 5.5,8.5 2.5,5.5" fill={primary} stroke="#fffbeb" strokeWidth="0.8" />
        </svg>
        <svg viewBox="0 0 20 20" className="absolute top-0 right-0 h-4.5 w-4.5">
          <path d="M8 2 Q18 2 18 12" fill="none" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <polygon points="14.5,2.5 17.5,5.5 14.5,8.5 11.5,5.5" fill={primary} stroke="#fffbeb" strokeWidth="0.8" />
        </svg>
        <svg viewBox="0 0 20 20" className="absolute bottom-0 left-0 h-4.5 w-4.5">
          <path d="M2 8 Q2 18 12 18" fill="none" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <polygon points="5.5,11.5 8.5,14.5 5.5,17.5 2.5,14.5" fill={primary} stroke="#fffbeb" strokeWidth="0.8" />
        </svg>
        <svg viewBox="0 0 20 20" className="absolute right-0 bottom-0 h-4.5 w-4.5">
          <path d="M8 18 Q18 18 18 8" fill="none" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <polygon points="14.5,11.5 17.5,14.5 14.5,17.5 11.5,14.5" fill={primary} stroke="#fffbeb" strokeWidth="0.8" />
        </svg>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-20">
      <svg viewBox="0 0 20 20" className="absolute top-0 left-0 h-5 w-5">
        <path d="M1.5 14 L1.5 9 Q1.5 1.5 9 1.5 L14 1.5" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" />
        <circle cx="4.5" cy="4.5" r="1.4" fill="#ffffff" opacity="0.85" />
      </svg>
      <svg viewBox="0 0 20 20" className="absolute top-0 right-0 h-5 w-5">
        <path d="M6 1.5 L11 1.5 Q18.5 1.5 18.5 9 L18.5 14" fill="none" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
        <circle cx="15.5" cy="4.5" r="1.4" fill="#ffffff" opacity="0.85" />
      </svg>
      <svg viewBox="0 0 20 20" className="absolute bottom-0 left-0 h-5 w-5">
        <path d="M1.5 6 L1.5 11 Q1.5 18.5 9 18.5 L14 18.5" fill="none" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
        <circle cx="4.5" cy="15.5" r="1.4" fill="#ffffff" opacity="0.85" />
      </svg>
      <svg viewBox="0 0 20 20" className="absolute right-0 bottom-0 h-5 w-5">
        <path d="M6 18.5 L11 18.5 Q18.5 18.5 18.5 11 L18.5 6" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" />
        <circle cx="15.5" cy="15.5" r="1.4" fill="#ffffff" opacity="0.85" />
      </svg>
    </div>
  );
};

export interface PopupRibbonCapProps {
  title: string;
  accent?: PopupAccent;
  visualTheme?: VisualThemeId;
  icon?: React.ReactNode;
  className?: string;
}

/**
 * Sculpted Neon Arcade Marquee Plaque for compact centerpiece popups (Pause, Outcome, Graphics).
 */
export const PopupRibbonCap: React.FC<PopupRibbonCapProps> = ({
  title,
  accent = 'rose',
  visualTheme,
  icon,
  className = '',
}) => {
  const spec = NEON_ACCENT_SPECS[accent];
  const tokens = visualTheme ? getNeonPopupTokens(visualTheme, accent) : null;
  const tubeCore = tokens ? tokens.primary : spec.primary;
  const tubeAlt = tokens ? tokens.secondary : spec.secondary;

  const isRoyal = Boolean(tokens?.isRoyal);
  const wingFill = isRoyal ? '#7e1d52' : spec.tailFill;
  const wingStroke = isRoyal ? '#fde68a' : tubeAlt;

  return (
    <div
      className={`relative inline-flex max-w-[92%] items-center justify-center ${className}`}
      style={
        {
          '--ribbon-core': tubeCore,
          '--ribbon-glow': `${tubeCore}99`,
          '--ribbon-ambient': `${tubeAlt}55`,
          '--neon-text-halo': isRoyal ? 'rgba(253, 230, 138, 0.55)' : `${tubeCore}cc`,
        } as React.CSSProperties
      }
    >
      {/* Left ribbon wing */}
      <svg
        viewBox="0 0 30 32"
        aria-hidden="true"
        className={`-mr-3.5 h-8 w-7.5 shrink-0 translate-y-1.5 ${
          isRoyal ? 'drop-shadow-[0_4px_8px_rgba(40,8,52,0.5)]' : 'drop-shadow-[0_0_8px_rgba(0,245,255,0.4)]'
        }`}
      >
        <path
          d="M30 5 L5 5 L12 16 L3 27 L30 27 Z"
          fill={wingFill}
          stroke={wingStroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M30 21 L19 27 L30 27 Z" fill="rgba(0,0,0,0.45)" />
      </svg>

      {/* Main marquee capsule */}
      <div
        className={`${
          isRoyal ? 'royal-ribbon-plaque' : 'neon-ribbon-plaque'
        } popup-header-gloss relative z-10 inline-flex min-w-[196px] max-w-full items-center justify-center gap-2 overflow-hidden px-6 py-2 max-[360px]:px-5`}
      >
        <span
          aria-hidden="true"
          className="animate-hud-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 h-2 w-2 -translate-y-1/2 rotate-45 rounded-[2px] opacity-85"
          style={{
            backgroundColor: isRoyal ? '#fde68a' : tubeAlt,
            boxShadow: isRoyal ? '0 0 6px rgba(253,230,138,0.75)' : `0 0 8px ${tubeAlt}`,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2.5 h-2 w-2 -translate-y-1/2 rotate-45 rounded-[2px] opacity-85"
          style={{
            backgroundColor: isRoyal ? '#fde68a' : tubeAlt,
            boxShadow: isRoyal ? '0 0 6px rgba(253,230,138,0.75)' : `0 0 8px ${tubeAlt}`,
          }}
        />
        {icon && (
          <span
            className="relative z-10 shrink-0"
            style={{
              filter: isRoyal
                ? 'drop-shadow(0 2px 4px rgba(40,8,52,0.55))'
                : `drop-shadow(0 0 6px ${tubeCore})`,
            }}
          >
            {icon}
          </span>
        )}
        <h2 className="neon-text-glow relative z-10 truncate font-display text-2xl font-bold tracking-wide text-white max-[360px]:text-xl max-[360px]:tracking-normal sm:text-[26px]">
          {title}
        </h2>
      </div>

      {/* Right ribbon wing */}
      <svg
        viewBox="0 0 30 32"
        aria-hidden="true"
        className={`-ml-3.5 h-8 w-7.5 shrink-0 translate-y-1.5 ${
          isRoyal ? 'drop-shadow-[0_4px_8px_rgba(40,8,52,0.5)]' : 'drop-shadow-[0_0_8px_rgba(255,42,157,0.4)]'
        }`}
      >
        <path
          d="M0 5 L25 5 L18 16 L27 27 L0 27 Z"
          fill={wingFill}
          stroke={wingStroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M0 21 L11 27 L0 27 Z" fill="rgba(0,0,0,0.45)" />
      </svg>
    </div>
  );
};

export interface PopupShellProps {
  ariaLabel: string;
  title: string;
  titleAddon?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: React.ReactNode;
  accent?: PopupAccent;
  visualTheme?: VisualThemeId;
  maxWidthClass?: string;
  maxHeightClass?: string;
  zIndexClass?: string;
  headerRight?: React.ReactNode;
  subHeader?: React.ReactNode;
  footer?: React.ReactNode;
  closeLabel?: string;
  locked?: boolean;
  testId?: string;
  bodyClassName?: string;
  /** Lets the keyboard scroll a body that has nothing to focus in it. */
  bodyLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Unified Electric Neon Arcade Popup Shell for all full-sheet modals.
 * Features double-tube luminous rim lighting, cyber corner brackets, laser hairline divider,
 * micro-grid glazed header crest, Escape / backdrop dismissal, and theme-synced neon tubes.
 */
export const PopupShell: React.FC<PopupShellProps> = ({
  ariaLabel,
  title,
  titleAddon,
  subtitle,
  icon,
  accent = 'cyan',
  visualTheme = DEFAULT_VISUAL_THEME,
  maxWidthClass = 'max-w-2xl',
  maxHeightClass = 'max-h-[90dvh]',
  zIndexClass = 'z-40',
  headerRight,
  subHeader,
  footer,
  closeLabel = 'Close',
  locked = false,
  testId,
  bodyClassName = 'flex-1 overflow-y-auto p-4 sm:p-5',
  bodyLabel,
  onClose,
  children,
}) => {
  const exitRef = useExitGhost<HTMLDivElement>('popup');
  const spec = NEON_ACCENT_SPECS[accent];
  const tokens = getNeonPopupTokens(visualTheme, accent);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previouslyFocused =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Stopped while locked too, or the game's own shortcut would close the popup.
        e.stopPropagation();
        if (!locked) onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [locked, onClose]);

  return (
    <div
      ref={exitRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
      className={`popup-backdrop animate-backdrop-in fixed inset-0 ${zIndexClass} flex items-center justify-center bg-[#030512]/84 p-3 sm:p-6`}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        data-testid={testId}
        style={tokens.shellStyle}
        className={`popup-panel neon-popup-shell ${
          tokens.isRoyal ? 'royal-popup-shell' : ''
        } animate-modal-spring relative flex ${maxHeightClass} w-full ${maxWidthClass} flex-col overflow-hidden rounded-[2rem] text-slate-100 focus:outline-none`}
      >
        {/* Theme-Matched Corner Ornaments */}
        <div className="opacity-80">
          <NeonCornerBrackets
            primary={tokens.primary}
            secondary={tokens.secondary}
            variant={tokens.isRoyal ? 'royal' : 'neon'}
          />
        </div>

        {/* Crisp Glazed Crest Header */}
        <div
          className={`popup-head neon-header-surface relative flex shrink-0 items-center justify-between gap-2 px-3.5 py-3 text-white sm:gap-3 sm:px-5 sm:py-4 ${
            tokens.isRoyal
              ? 'bg-gradient-to-r from-[#4a1654] via-[#341145] to-[#26113b]'
              : spec.headerBg
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-1 h-1 rounded-full bg-white/18"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="animate-hud-sheen absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/18 to-transparent" />
          </div>
          <div className="relative z-10 flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            {/* Icon jewel medallion */}
            <div
              className={`popup-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:h-11 sm:w-11 sm:rounded-2xl ${spec.iconBorder} ${spec.iconBg}`}
              style={{
                boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.35), 0 4px 14px ${tokens.glowOuter}`,
              }}
            >
              {icon}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="neon-text-glow font-display text-lg font-bold leading-tight tracking-wide text-white sm:text-2xl">
                  {title}
                </h2>
                {titleAddon}
              </div>
              {subtitle && (
                <p className={`popup-subtitle mt-0.5 truncate text-[11px] font-medium leading-snug opacity-90 sm:whitespace-normal sm:text-xs ${spec.subtextClass}`}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
            {headerRight}
            <button
              type="button"
              aria-label={closeLabel}
              disabled={locked}
              onClick={onClose}
              className={`neon-close-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:h-10 sm:w-10 ${
                locked ? 'cursor-not-allowed opacity-40' : ''
              }`}
            >
              <CloseGemIcon className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Theme-Matched Header Divider */}
        <div
          aria-hidden="true"
          className={`${
            tokens.isRoyal ? 'royal-gold-divider' : 'neon-laser-divider'
          } w-full shrink-0 opacity-90`}
        />

        {/* Optional Integrated Sub-Header (Tabs / Filter Bar) */}
        {subHeader}

        {/* Scrollable Content Tray */}
        <div
          {...(bodyLabel ? { tabIndex: 0, role: 'region', 'aria-label': bodyLabel } : {})}
          className={`popup-body ${bodyClassName} neon-scroll ${
            footer ? 'shadow-[inset_0_-14px_14px_-12px_rgba(0,0,0,0.75)]' : ''
          }`}
        >
          {children}
        </div>

        {/* Optional Sculpted Footer Bar */}
        {footer && (
          <div className="popup-foot shrink-0 border-t border-white/12 bg-black/45 px-4 py-3 sm:px-5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
