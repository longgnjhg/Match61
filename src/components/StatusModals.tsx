import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  MousePointerClick,
  Music,
  Play,
  PlusCircle,
  RotateCcw,
  Search,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import { computeOutcomeScoreRollup, resolveVictoryCelebrationTier } from '../game/animation';
import { DAILY_CHALLENGE_REWARD } from '../game/dailyChallenge';
import { getLevelBonusCoins, getLevelDifficulty, OBSTACLE_META } from '../game/levels';
import {
  calculateTotalCampaignCoins,
  computeOutcomeInsight,
  EXTRA_MOVES_AMOUNT,
  EXTRA_MOVES_COST,
  getWinStreakTier,
} from '../game/rewards';
import { RUSH_ARENAS } from '../game/rushMode';
import {
  DEFAULT_SFX_CATEGORY_VOLUMES,
  MUSIC_TRACK_THEMES,
  SFX_CATEGORY_META,
  SOUND_PROFILES,
  soundEngine,
  type MusicTrackTheme,
  type SfxCategory,
  type SfxCategoryVolumes,
  type SoundProfile,
} from '../game/sound';
import { UI_ICON_PATHS } from '../game/spriteAtlas';
import {
  BOSS_MAX_HP,
  BOSS_TOP_HP,
  computeBossComboBurstDamage,
  getBossMaxHp,
  getBossName,
  getBossRank,
  getZenHarmonyTier,
} from '../game/sugarModes';
import { DEFAULT_VISUAL_THEME, getVisualTheme } from '../game/themes';
import type { ComebackSpecial } from '../game/comeback';
import { getAllTutorialLessons } from '../game/tutorial';
import {
  ALL_OBSTACLE_TYPES,
  SOLID_FROST_OBSTACLES,
  type LevelConfig,
  type ObstacleType,
  type VisualThemeId,
} from '../game/types';
import type { RunOutcome } from './GameCanvas';
import { FullscreenButton } from './FullscreenButton';
import {
  AudioSpeakerIcon,
  CheckGemIcon,
  CrownBadgeIcon,
  DailyGiftIcon,
  DockMapIcon,
  DockPaletteIcon,
  DropTargetIcon,
  FeverFlameIcon,
  GraphicsSlidersIcon,
  GuideBookIcon,
  HomeCastleIcon,
  HudStarIcon,
  ObjectiveIcon,
  ObstacleIcon,
  PlayGemIcon,
  PracticeSwipeIcon,
  RestartSwirlIcon,
  RushBoltIcon,
  ShopBagIcon,
  SpecialCandyGuideIcon,
  SugarCoinIcon,
  WorkshopBrushIcon,
} from './GameIcons';
import { getNeonPopupTokens, NeonCornerBrackets, PopupRibbonCap, PopupShell } from './PopupShell';
import { VictoryCelebrationCanvas } from './VictoryCelebrationCanvas';
import { useExitGhost } from '../hooks/useExitGhost';

interface PauseModalProps {
  level: LevelConfig;
  visualTheme: VisualThemeId;
  muted?: boolean;
  musicEnabled?: boolean;
  clickSwapSfxEnabled?: boolean;
  sfxVolume?: number;
  musicVolume?: number;
  soundProfile?: SoundProfile;
  sfxCategoryVolumes?: SfxCategoryVolumes;
  musicTrackTheme?: MusicTrackTheme;
  onToggleMute?: () => void;
  onToggleMusic?: () => void;
  onToggleClickSwapSfx?: () => void;
  onChangeSfxVolume?: (vol: number) => void;
  onChangeMusicVolume?: (vol: number) => void;
  onChangeSfxCategoryVolume?: (category: SfxCategory, vol: number) => void;
  onChangeSoundProfile?: (profile: SoundProfile) => void;
  onChangeMusicTrackTheme?: (trackTheme: MusicTrackTheme) => void;
  onResetAudioSettings?: () => void;
  onAudioAuditionChange?: (active: boolean) => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenThemes: () => void;
  onOpenGraphics?: () => void;
  onOpenShop: () => void;
  onOpenMap: () => void;
  onOpenStudio?: () => void;
  onOpenGuide?: () => void;
  hasLevelTutorial?: boolean;
  tutorialsEnabled?: boolean;
  onReplayTutorial?: () => void;
  onToggleTutorials?: () => void;
  rushVariantIndex?: number;
  onSelectRushArena?: (index: number) => void;
  onFinishZenSession?: () => void;
  onGoTitle: () => void;
}

const RushArenaPicker: React.FC<{
  activeIndex: number;
  isRoyal: boolean;
  onSelect: (index: number) => void;
}> = ({ activeIndex, isRoyal, onSelect }) => {
  const normalizedActive = ((activeIndex % RUSH_ARENAS.length) + RUSH_ARENAS.length) % RUSH_ARENAS.length;
  return (
    <div
      data-testid="rush-arena-picker"
      className={`rounded-2xl border bg-black/35 p-3 text-left ${
        isRoyal ? 'border-amber-300/25' : 'border-cyan-400/25'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-xs">
        <span className="font-display font-bold text-white">7×7 Rush Arenas</span>
        <span className="text-[11px] font-medium text-slate-300 truncate">
          {RUSH_ARENAS[normalizedActive]?.name} · {RUSH_ARENAS[normalizedActive]?.tagline}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Select 7×7 Rush Arena">
        {RUSH_ARENAS.map((arena, idx) => {
          const selected = idx === normalizedActive;
          return (
            <button
              key={arena.name}
              type="button"
              role="radio"
              aria-checked={selected}
              data-testid={`rush-arena-option-${idx}`}
              title={`${arena.name} — ${arena.tagline}`}
              onClick={() => {
                soundEngine.playLevelSelect();
                onSelect(idx);
              }}
              className={`group flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                selected
                  ? isRoyal
                    ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                    : 'border-cyan-300 bg-cyan-400/20 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                  : 'border-white/12 bg-white/5 hover:border-white/30 hover:bg-white/10'
              }`}
            >
              <svg
                viewBox="0 0 29 29"
                className="h-7 w-7 shrink-0 transition-transform duration-150 group-hover:scale-105"
                aria-hidden="true"
              >
                {arena.layout.map((rowStr, r) =>
                  Array.from(rowStr).map((ch, c) => {
                    if (ch === ' ') return null;
                    const isHoney = ch === 'H';
                    return (
                      <rect
                        key={`${r}-${c}`}
                        x={1 + c * 4}
                        y={1 + r * 4}
                        width={3}
                        height={3}
                        rx={0.8}
                        fill={
                          isHoney
                            ? '#fbbf24'
                            : selected
                              ? isRoyal
                                ? '#fef08a'
                                : '#67e8f9'
                              : '#cbd5e1'
                        }
                        opacity={isHoney ? 0.98 : selected ? 0.92 : 0.55}
                      />
                    );
                  }),
                )}
              </svg>
              <span
                className={`w-full truncate text-center text-[10px] font-bold leading-tight ${
                  selected ? 'text-white' : 'text-slate-300'
                }`}
              >
                {arena.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const PauseModal: React.FC<PauseModalProps> = ({
  level,
  visualTheme,
  muted = false,
  musicEnabled = false,
  clickSwapSfxEnabled = true,
  sfxVolume = 0.88,
  musicVolume = 0.52,
  soundProfile = 'juicy',
  sfxCategoryVolumes = DEFAULT_SFX_CATEGORY_VOLUMES,
  musicTrackTheme = 'auto',
  onToggleMute,
  onToggleMusic,
  onToggleClickSwapSfx,
  onChangeSfxVolume,
  onChangeMusicVolume,
  onChangeSfxCategoryVolume,
  onChangeSoundProfile,
  onChangeMusicTrackTheme,
  onResetAudioSettings,
  onAudioAuditionChange,
  onResume,
  onRestart,
  onOpenThemes,
  onOpenGraphics,
  onOpenShop,
  onOpenMap,
  onOpenStudio,
  onOpenGuide,
  hasLevelTutorial = false,
  tutorialsEnabled = true,
  onReplayTutorial,
  onToggleTutorials,
  rushVariantIndex = 0,
  onSelectRushArena,
  onFinishZenSession,
  onGoTitle,
}) => {
  const exitRef = useExitGhost<HTMLDivElement>('popup');
  const [activeTab, setActiveTab] = useState<'menu' | 'audio'>('menu');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const neon = getNeonPopupTokens(visualTheme, 'rose');
  const stageTag = level.sugarMode === 'boss'
    ? 'Boss Fight · Licorice King'
    : level.sugarMode === 'duel'
      ? '1v1 Duel · VS Camila'
      : level.sugarMode === 'zen'
        ? 'Zen Sanctuary · Infinite Moves'
        : level.isRushMode
          ? `Endless Rush · ${level.name}`
          : level.isDailyChallenge
            ? `Daily Blitz · ${level.name}`
            : level.isCustomLevel
              ? `Workshop · ${level.name}`
              : `Level ${level.id} · ${level.name}`;

  const activeTrackMeta =
    MUSIC_TRACK_THEMES.find((t) => t.id === musicTrackTheme) ?? MUSIC_TRACK_THEMES[0];

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    onAudioAuditionChange?.(activeTab === 'audio');
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
    return () => {
      onAudioAuditionChange?.(false);
    };
  }, [activeTab, onAudioAuditionChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        e.stopPropagation();
        onResume();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onResume]);

  const accentActiveBtnClass = neon.isRoyal
    ? 'bg-gradient-to-b from-amber-300 to-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
    : 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(0,245,255,0.45)]';

  const cardSurfaceClass = `rounded-2xl border bg-black/40 p-3.5 text-left text-slate-100 ${
    neon.isRoyal ? 'border-amber-300/25' : 'border-cyan-400/25'
  }`;

  const isDefaultAudio =
    !muted &&
    clickSwapSfxEnabled &&
    Math.round(sfxVolume * 100) === 88 &&
    Math.round(musicVolume * 100) === 52 &&
    soundProfile === 'juicy' &&
    musicTrackTheme === 'auto' &&
    SFX_CATEGORY_META.every(
      (cat) => Math.round((sfxCategoryVolumes[cat.id] ?? 1) * 100) === 100,
    );

  return (
    <div
      ref={exitRef}
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      onClick={(e) => {
        if (e.target === e.currentTarget) onResume();
      }}
      className="animate-backdrop-in fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#030512]/84 p-4 pt-10"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        style={neon.shellStyle}
        className={`compact-popup pause-card neon-popup-shell animate-modal-spring relative my-auto flex max-h-[91dvh] w-full flex-col rounded-[2rem] text-center text-slate-100 transition-[max-width] duration-200 focus:outline-none ${
          activeTab === 'audio' ? 'max-w-md' : 'max-w-sm'
        }`}
      >
        <NeonCornerBrackets
          primary={neon.primary}
          secondary={neon.secondary}
          variant={neon.isRoyal ? 'royal' : 'neon'}
        />

        {/* Sculpted Neon Marquee Ribbon Crest */}
        <div className="pointer-events-none absolute -top-6 right-2 left-2 z-20 flex justify-center">
          <PopupRibbonCap
            title={activeTab === 'audio' ? 'Audio Mix' : 'Paused'}
            accent="rose"
            visualTheme={visualTheme}
            className="pointer-events-auto"
          />
        </div>

        <button
          type="button"
          aria-label="Resume game"
          onClick={onResume}
          className="neon-close-btn absolute -top-3.5 -right-3.5 z-30 flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <X className="h-4.5 w-4.5 stroke-[3]" />
        </button>

        {/* Top Header & Tab Switcher */}
        <div className="compact-popup-head shrink-0 px-5 pt-9 pb-2 max-[360px]:px-3.5">
          <p className={`pause-stage text-xs font-bold tracking-wide ${neon.isRoyal ? 'text-amber-200' : 'text-cyan-300'}`}>
            {stageTag}
          </p>

          <div
            role="tablist"
            aria-label="Pause Menu Tabs"
            className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-white/12 bg-black/45 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'menu'}
              data-testid="pause-tab-menu"
              onClick={() => {
                soundEngine.playFilterSwitch();
                setActiveTab('menu');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                activeTab === 'menu'
                  ? accentActiveBtnClass
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <PlayGemIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Game Menu</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audio'}
              data-testid="pause-tab-audio"
              onClick={() => {
                soundEngine.playFilterSwitch();
                setActiveTab('audio');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                activeTab === 'audio'
                  ? accentActiveBtnClass
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Volume2 className="h-4 w-4 shrink-0" />
              <span>Audio Settings</span>
            </button>
          </div>
        </div>

        {/* Scrollable Tab Content */}
        <div ref={scrollBodyRef} className="compact-popup-body neon-scroll min-h-0 flex-1 overflow-y-auto px-5 py-2 max-[360px]:px-3.5">
          {activeTab === 'menu' ? (
            <>
              {/* Compact Quick Audio Strip */}
              {(onToggleMute || onToggleMusic) && (
                <div
                  data-testid="pause-audio-mix"
                  className={`${cardSurfaceClass} flex items-center justify-between gap-2 p-2.5`}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {onToggleMute && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleMute();
                          if (muted) soundEngine.playMatch(2);
                        }}
                        aria-label={muted ? 'Muted. Unmute sound effects' : `${Math.round(sfxVolume * 100)}%. Mute sound effects`}
                        title={muted ? 'Unmute all audio' : 'Mute all audio'}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-extrabold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                          !muted
                            ? 'border-cyan-300/35 bg-cyan-400/15 text-cyan-100 hover:bg-cyan-400/25'
                            : 'border-white/15 bg-white/8 text-slate-400 hover:text-white'
                        }`}
                      >
                        <AudioSpeakerIcon muted={muted} className="h-4 w-4 shrink-0" />
                        <span className="tabular-nums">
                          {muted ? 'Muted' : `${Math.round(sfxVolume * 100)}%`}
                        </span>
                      </button>
                    )}

                    {onToggleMusic && (
                      <button
                        type="button"
                        onClick={onToggleMusic}
                        aria-label={musicEnabled ? 'Disable background music' : 'Enable background music'}
                        title={musicEnabled ? 'Turn music off' : 'Turn music on'}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-extrabold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                          musicEnabled && !muted
                            ? 'border-fuchsia-300/35 bg-fuchsia-500/20 text-fuchsia-100 hover:bg-fuchsia-500/30'
                            : 'border-white/15 bg-white/8 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Music className="h-3.5 w-3.5 shrink-0" />
                        <span className="max-w-[84px] truncate max-[360px]:sr-only">{activeTrackMeta.label}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="pause-open-audio-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveTab('audio');
                    }}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-extrabold text-slate-100 whitespace-nowrap transition-colors hover:bg-white/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <Sliders className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                    <span>Mixer</span>
                  </button>
                </div>
              )}

              {level.isRushMode && onSelectRushArena && (
                <div className="mt-3">
                  <RushArenaPicker
                    activeIndex={rushVariantIndex}
                    isRoyal={neon.isRoyal}
                    onSelect={onSelectRushArena}
                  />
                </div>
              )}

              <div className="pause-rows mt-3 flex flex-col gap-2.5">
                <div className="pause-links grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className={`group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                  >
                    <DockMapIcon className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6" />
                    <span className="truncate">Level Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className={`group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                  >
                    <ShopBagIcon className="h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6" />
                    <span className="max-[360px]:text-xs">Booster Shop</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenThemes}
                    className={`group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                  >
                    <DockPaletteIcon className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-110 group-hover:rotate-6" />
                    <span className="truncate">Themes</span>
                  </button>
                  {onOpenGraphics ? (
                    <button
                      type="button"
                      data-testid="pause-graphics-btn"
                      onClick={onOpenGraphics}
                      className={`group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                    >
                      <GraphicsSlidersIcon className="h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110 group-hover:rotate-12" />
                      <span>Graphics</span>
                    </button>
                  ) : (
                    onOpenGuide && (
                      <button
                        type="button"
                        data-testid="pause-guide-btn"
                        onClick={onOpenGuide}
                        className={`group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                      >
                        <GuideBookIcon className="h-4.5 w-4.5 shrink-0" />
                        <span>Guide</span>
                      </button>
                    )
                  )}
                </div>

                <FullscreenButton
                  labelled
                  testId="pause-fullscreen-btn"
                  iconClassName="h-4.5 w-4.5 shrink-0"
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                />

                {/* Session Flow Controls: Restart & Title */}
                <div className="border-t border-white/10 pt-2.5">
                  {level.sugarMode === 'zen' && onFinishZenSession && (
                    <button
                      type="button"
                      data-testid="pause-finish-zen-btn"
                      onClick={onFinishZenSession}
                      className="candy-btn-green mb-2 flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-2xl px-4 py-2 font-display text-sm font-bold"
                    >
                      <CheckGemIcon className="h-4.5 w-4.5 shrink-0" />
                      <span>Finish &amp; Save Zen Score</span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRestart}
                      className="group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-400/40 bg-amber-500/12 px-3 py-2 font-display text-sm font-bold text-amber-100 transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-300/65 hover:bg-amber-500/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <RestartSwirlIcon className="h-4.5 w-4.5 shrink-0 text-amber-300 transition-transform duration-200 group-hover:-rotate-45" />
                      <span>Restart</span>
                    </button>
                    <button
                      type="button"
                      onClick={onGoTitle}
                      className="group flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-white/15 bg-white/7 px-3 py-2 font-display text-sm font-bold text-slate-200 transition-all duration-150 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/14 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      <HomeCastleIcon className="h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                      <span>Title</span>
                    </button>
                  </div>
                </div>

                {(hasLevelTutorial || onToggleTutorials) && (
                  <div className="grid grid-cols-2 gap-2">
                    {hasLevelTutorial && onReplayTutorial && (
                      <button
                        type="button"
                        data-testid="pause-replay-tutorial-btn"
                        onClick={onReplayTutorial}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-xs font-bold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:text-sm ${neon.secondaryBtnClass}`}
                      >
                        <PracticeSwipeIcon className="h-4.5 w-4.5 shrink-0" />
                        <span className="truncate">Replay Lesson</span>
                      </button>
                    )}
                    {onToggleTutorials && (
                      <button
                        type="button"
                        data-testid="pause-toggle-tutorials-btn"
                        aria-pressed={tutorialsEnabled}
                        onClick={onToggleTutorials}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-xs font-bold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:text-sm ${
                          hasLevelTutorial ? '' : 'col-span-2'
                        } ${neon.secondaryBtnClass}`}
                      >
                        <span>Tutorials: {tutorialsEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                    )}
                  </div>
                )}

                {onOpenGuide && onOpenGraphics && (
                  <button
                    type="button"
                    data-testid="pause-guide-btn"
                    onClick={onOpenGuide}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-sm font-bold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                  >
                    <GuideBookIcon className="h-4.5 w-4.5" />
                    <span>Candy &amp; Obstacle Guide</span>
                  </button>
                )}

                {level.isCustomLevel && onOpenStudio && (
                  <button
                    type="button"
                    onClick={onOpenStudio}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-sm font-bold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
                  >
                    <WorkshopBrushIcon className="h-4.5 w-4.5" />
                    <span>Edit in Workshop</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div data-testid="pause-audio-panel" className="space-y-3 text-left">
              {/* Unboxed Summary Status */}
              <div className="text-center text-[11px] font-bold tracking-wide text-slate-300">
                <span className="tabular-nums">
                  SFX {muted ? 'Muted' : `${Math.round(sfxVolume * 100)}%`}
                </span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">
                  Music {muted || !musicEnabled ? 'Off' : `${Math.round(musicVolume * 100)}%`}
                </span>
                <span aria-hidden="true"> · </span>
                <span className={neon.isRoyal ? 'text-amber-200' : 'text-cyan-200'}>
                  {activeTrackMeta.label}
                </span>
              </div>

              {/* Master Output Controls */}
              <div className={`${cardSurfaceClass} space-y-3`}>
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMute?.();
                      if (muted) soundEngine.playMatch(2);
                    }}
                    aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                    className="inline-flex min-h-8 w-24 shrink-0 items-center gap-1.5 rounded-lg py-0.5 text-xs font-extrabold whitespace-nowrap transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <AudioSpeakerIcon muted={muted} className="h-4 w-4 shrink-0" />
                    <span>Master SFX</span>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : Math.round(sfxVolume * 100)}
                    aria-label="Master sound effects volume"
                    data-testid="pause-master-sfx-slider"
                    onChange={(e) => onChangeSfxVolume?.(Number(e.target.value) / 100)}
                    onPointerUp={() => soundEngine.playMatch(2)}
                    className="candy-slider min-w-0 flex-1 cursor-pointer"
                  />
                  <span className="w-9 shrink-0 text-right text-[11px] font-extrabold tabular-nums text-slate-200/90">
                    {muted ? '0%' : `${Math.round(sfxVolume * 100)}%`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    aria-label={musicEnabled ? 'Disable background music' : 'Enable background music'}
                    className="inline-flex min-h-8 w-24 shrink-0 items-center gap-1.5 rounded-lg py-0.5 text-xs font-extrabold whitespace-nowrap transition-colors hover:text-fuchsia-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <Music
                      className={`h-4 w-4 shrink-0 ${
                        musicEnabled && !muted ? 'text-fuchsia-400' : 'text-slate-400'
                      }`}
                    />
                    <span>Music</span>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted || !musicEnabled ? 0 : Math.round(musicVolume * 100)}
                    aria-label="Background music volume"
                    data-testid="pause-music-volume-slider"
                    onChange={(e) => onChangeMusicVolume?.(Number(e.target.value) / 100)}
                    className="candy-slider min-w-0 flex-1 cursor-pointer"
                  />
                  <span className="w-9 shrink-0 text-right text-[11px] font-extrabold tabular-nums text-slate-200/90">
                    {muted || !musicEnabled ? '0%' : `${Math.round(musicVolume * 100)}%`}
                  </span>
                </div>

                {onToggleClickSwapSfx && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={clickSwapSfxEnabled && !muted}
                    data-testid="pause-toggle-click-swap-sfx"
                    onClick={onToggleClickSwapSfx}
                    className="flex w-full items-center justify-between gap-2.5 rounded-lg border-t border-white/10 pt-2.5 text-left transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <MousePointerClick
                        className={`h-4 w-4 shrink-0 ${
                          clickSwapSfxEnabled && !muted ? 'text-cyan-300' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold leading-tight">
                          Clicks &amp; Swaps SFX
                        </div>
                        <div className="text-[10px] font-medium leading-tight text-slate-300/80">
                          Menu button clicks &amp; candy swap sounds
                        </div>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                        clickSwapSfxEnabled && !muted
                          ? neon.isRoyal
                            ? 'border-amber-200 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.45)]'
                            : 'border-cyan-300 bg-cyan-400 shadow-[0_0_10px_rgba(0,245,255,0.4)]'
                          : 'border-white/20 bg-white/15'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                          clickSwapSfxEnabled && !muted ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                  </button>
                )}
              </div>

              {/* Custom Sound Effect Channel Volumes */}
              {onChangeSfxCategoryVolume && (
                <div data-testid="pause-sfx-channels" className={`${cardSurfaceClass} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-300 uppercase">
                      Custom SFX Channels
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Tap play to preview
                    </span>
                  </div>

                  {SFX_CATEGORY_META.map((cat) => {
                    const catVol = muted ? 0 : sfxCategoryVolumes[cat.id] ?? 1;
                    const pct = Math.round(catVol * 100);
                    return (
                      <div
                        key={cat.id}
                        className="border-t border-white/8 pt-2 first:border-t-0 first:pt-0"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold leading-tight text-slate-100">
                              {cat.label}
                            </div>
                            <div className="truncate text-[10px] font-medium text-slate-400">
                              {cat.hint}
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid={`pause-sfx-sample-${cat.id}`}
                            aria-label={`Preview ${cat.label} sound`}
                            onClick={() => soundEngine.playCategorySample(cat.id)}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-cyan-200 transition-colors hover:bg-white/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={pct}
                            aria-label={`${cat.label} volume`}
                            data-testid={`pause-sfx-slider-${cat.id}`}
                            onChange={(e) =>
                              onChangeSfxCategoryVolume(cat.id, Number(e.target.value) / 100)
                            }
                            onPointerUp={() => soundEngine.playCategorySample(cat.id)}
                            className="candy-slider min-w-0 flex-1 cursor-pointer"
                          />
                          <span className="w-9 shrink-0 text-right text-[11px] font-extrabold tabular-nums text-slate-200/90">
                            {pct}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Background Track Theme Switcher */}
              {onChangeMusicTrackTheme && (
                <div data-testid="pause-music-tracks" className={`${cardSurfaceClass} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-300 uppercase">
                      Background Track Theme
                    </span>
                    <span className="text-[10px] font-semibold text-fuchsia-200/85">
                      {musicEnabled && !muted ? 'Live preview' : 'Select to play'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {MUSIC_TRACK_THEMES.map((track) => {
                      const active = musicTrackTheme === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          data-testid={`pause-track-${track.id}`}
                          aria-pressed={active}
                          onClick={() => onChangeMusicTrackTheme(track.id)}
                          className={`flex min-h-[54px] flex-col justify-between rounded-xl border px-2.5 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            active
                              ? neon.isRoyal
                                ? 'border-amber-200 bg-gradient-to-br from-amber-300/25 to-amber-500/20 text-white shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                                : 'border-cyan-300 bg-gradient-to-br from-cyan-400/25 to-fuchsia-500/20 text-white shadow-[0_0_12px_rgba(0,245,255,0.28)]'
                              : 'border-white/12 bg-white/6 text-slate-200 hover:bg-white/12'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="min-w-0 truncate text-xs font-extrabold">{track.label}</span>
                            <span
                              className={`shrink-0 text-[10px] font-bold tracking-tight ${
                                active
                                  ? neon.isRoyal
                                    ? 'text-amber-200'
                                    : 'text-cyan-200'
                                  : 'text-slate-400'
                              }`}
                            >
                              {track.keyBadge}
                            </span>
                          </div>
                          <span className="mt-0.5 line-clamp-1 text-[10px] font-medium text-slate-300/80">
                            {track.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sound Tone Profile */}
              {onChangeSoundProfile && (
                <div className={`${cardSurfaceClass} space-y-2`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold tracking-wider text-slate-300 uppercase">
                      Sound Tone Profile
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="pause-audio-ui-demo"
                        disabled={muted}
                        onClick={() => soundEngine.playUiPreviewDemo()}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 min-h-8 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200 transition-colors hover:bg-white/16 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>UI</span>
                      </button>
                      <button
                        type="button"
                        data-testid="pause-audio-foley-demo"
                        disabled={muted}
                        onClick={() => soundEngine.playObstaclePreviewDemo()}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 min-h-8 px-2 py-0.5 text-[10px] font-extrabold text-fuchsia-200 transition-colors hover:bg-white/16 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Foley</span>
                      </button>
                      <button
                        type="button"
                        data-testid="pause-audio-blast-demo"
                        disabled={muted}
                        onClick={() => soundEngine.playBlastPreviewDemo()}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 min-h-8 px-2 py-0.5 text-[10px] font-extrabold text-amber-200 transition-colors hover:bg-white/16 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Blast</span>
                      </button>
                      <button
                        type="button"
                        data-testid="pause-audio-combo-demo"
                        disabled={muted}
                        onClick={() => soundEngine.playCascadePreviewDemo()}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 min-h-8 px-2 py-0.5 text-[10px] font-extrabold text-cyan-200 transition-colors hover:bg-white/16 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Combo</span>
                      </button>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1.5"
                    role="group"
                    aria-label="Sound tone profile"
                  >
                    {SOUND_PROFILES.map((p) => {
                      const active = soundProfile === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          title={p.hint}
                          aria-pressed={active}
                          onClick={() => onChangeSoundProfile(p.id)}
                          className={`min-h-[34px] flex-1 rounded-xl px-2 py-1 text-[11px] font-extrabold whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                            active
                              ? accentActiveBtnClass
                              : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-300/85">
                    <p data-testid="pause-sound-profile-hint">
                      {SOUND_PROFILES.find((p) => p.id === soundProfile)?.hint}
                    </p>
                    <span
                      data-testid="pause-sound-world-timbre"
                      className="text-[10px] font-extrabold text-cyan-200/90"
                    >
                      Voice: {soundEngine.getActiveWorldTimbre().label}
                    </span>
                  </div>
                </div>
              )}

              {/* Reset Audio Defaults */}
              {onResetAudioSettings && (
                <button
                  type="button"
                  data-testid="pause-audio-reset"
                  disabled={isDefaultAudio}
                  onClick={() => {
                    onResetAudioSettings();
                    soundEngine.playClick();
                  }}
                  className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3 py-1.5 text-xs font-bold text-slate-300 transition-colors hover:bg-white/12 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Audio Mix</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Always-accessible Resume Footer */}
        <div className="compact-popup-foot shrink-0 border-t border-white/8 px-5 pt-3 pb-5 shadow-[0_-8px_20px_rgba(3,5,18,0.45)]">
          <button
            type="button"
            data-testid="pause-resume-btn"
            onClick={onResume}
            className="candy-btn-green flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 font-display text-lg font-bold"
          >
            <PlayGemIcon className="h-5.5 w-5.5" />
            <span>Resume</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  level: LevelConfig;
  outcome: RunOutcome;
  hasNextLevel: boolean;
  bestScore: number;
  coins: number;
  /** Offers coin packs when the player cannot afford to carry on; absent while nothing is sold. */
  onGetCoins?: () => void;
  winStreak?: number;
  /** Win streak this loss ended; extra moves bring it back. */
  brokenStreak?: number;
  /** Specials the next try starts with, after several losses in a row. */
  comeback?: readonly ComebackSpecial[];
  dailyFirstClearBonus?: boolean;
  rushSummary?: {
    tierName: string;
    badgeColor: string;
    coinsEarned: number;
    isNewBest: boolean;
    waveReached?: number;
    obstaclesCleared?: number;
  } | null;
  sugarModeSummary?: {
    coinsEarned: number;
    isNewBest: boolean;
  } | null;
  campaignNextLevelId?: number;
  visualTheme?: VisualThemeId;
  rushVariantIndex?: number;
  onSelectRushArena?: (index: number) => void;
  onNextLevel: () => void;
  onContinueExtraMoves: () => void;
  onRetry: () => void;
  onOpenStudio?: () => void;
  onOpenLeaderboard: () => void;
  onGoTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  level,
  outcome,
  hasNextLevel,
  bestScore,
  coins,
  winStreak = 0,
  brokenStreak = 0,
  comeback = [],
  dailyFirstClearBonus = false,
  rushSummary = null,
  sugarModeSummary = null,
  campaignNextLevelId = 1,
  visualTheme = DEFAULT_VISUAL_THEME,
  rushVariantIndex = 0,
  onSelectRushArena,
  onNextLevel,
  onContinueExtraMoves,
  onGetCoins,
  onRetry,
  onOpenStudio,
  onOpenLeaderboard,
  onGoTitle,
}) => {
  const exitRef = useExitGhost<HTMLDivElement>('popup');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  const isVictoryBannerEarly =
    outcome.won ||
    level.sugarMode === 'zen' ||
    (level.sugarMode === 'duel' && outcome.duelResult === 'tie') ||
    (Boolean(level.isRushMode) && outcome.stars >= 1);
  const levelDifficulty = level.sugarMode === 'boss' ? 'boss' : getLevelDifficulty(level);
  const celebrationTier = isVictoryBannerEarly
    ? resolveVictoryCelebrationTier(levelDifficulty, {
        levelId: level.id,
        stars: outcome.stars,
        isDailyChallenge: level.isDailyChallenge,
        isRushMode: level.isRushMode,
      })
    : 'standard';
  const isHighTierVictory = celebrationTier === 'high-tier' || celebrationTier === 'boss';
  const isBossVictory = celebrationTier === 'boss';
  const neon = getNeonPopupTokens(visualTheme, isVictoryBannerEarly ? 'rose' : 'indigo');
  const vTheme = { ...getVisualTheme(visualTheme), isDark: true, modalSecondaryBtnClass: neon.secondaryBtnClass };
  const streakTier = getWinStreakTier(winStreak);
  const tileBoxClass = neon.isRoyal
    ? 'border-amber-300/30 bg-white/8 text-white'
    : 'border-cyan-400/25 bg-white/8 text-white';
  const zenOutcomeTier = level.sugarMode === 'zen' ? getZenHarmonyTier(outcome.score) : null;
  const outcomeInsight =
    level.sugarMode === 'zen' && zenOutcomeTier
      ? zenOutcomeTier.nextName
        ? {
            badge: 'ZEN HARMONY',
            tone: 'emerald' as const,
            message: `${zenOutcomeTier.name} reached · +${zenOutcomeTier.pointsToNext.toLocaleString()} pts to bloom into ${zenOutcomeTier.nextName}.`,
          }
        : {
            badge: 'MAX HARMONY',
            tone: 'gold' as const,
            message: `${zenOutcomeTier.name} achieved — pure cascade serenity!`,
          }
      : computeOutcomeInsight({
          won: outcome.won,
          score: outcome.score,
          stars: outcome.stars,
          bestScore,
          starThresholds: level.starThresholds,
          objectivesCompleted: outcome.objectivesCompleted,
          // Bosses, duels and Zen have one all-or-nothing goal, so "one goal left" says nothing there.
          objectivesTotal: level.sugarMode ? 0 : outcome.objectivesTotal,
          isRushMode: level.isRushMode,
          goals: level.isRushMode || level.sugarMode ? undefined : outcome.goals,
        });

  const milestoneBonusCoins = outcome.won ? getLevelBonusCoins(level) : 0;
  const streakBonusCoins = outcome.won ? streakTier.bonusCoins : 0;
  const totalCampaignCoins = calculateTotalCampaignCoins(
    outcome.won,
    outcome.stars,
    milestoneBonusCoins,
    streakBonusCoins,
  );

  const [displayScore, setDisplayScore] = useState(0);
  useEffect(() => {
    const target = Math.max(0, outcome.score);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (target === 0 || prefersReducedMotion) {
      setDisplayScore(target);
      return;
    }
    const duration = 680;
    const startTs = performance.now();
    let rafId = 0;
    let settled = false;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startTs);
      const nextVal = computeOutcomeScoreRollup(target, elapsed, duration);
      setDisplayScore(nextVal);
      if (elapsed < duration && nextVal < target) {
        rafId = requestAnimationFrame(tick);
      } else {
        settled = true;
      }
    };
    rafId = requestAnimationFrame(tick);
    const settleTimer = window.setTimeout(() => {
      if (!settled) {
        cancelAnimationFrame(rafId);
        setDisplayScore(target);
      }
    }, duration + 140);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
    };
  }, [outcome.score]);

  useEffect(() => {
    const mountedAt = performance.now();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (performance.now() - mountedAt < 420) return;
      if (
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      e.preventDefault();
      soundEngine.playClick();
      if (level.isRushMode || level.sugarMode) {
        onRetry();
      } else if (outcome.won && hasNextLevel) {
        onNextLevel();
      } else {
        onRetry();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasNextLevel, level.isRushMode, level.sugarMode, onNextLevel, onRetry, outcome.won]);

  const showConfetti =
    outcome.won ||
    level.sugarMode === 'zen' ||
    (Boolean(level.isRushMode) && outcome.stars >= 1);
  const crestGoldSparkles = isBossVictory
    ? [
        { top: '-12%', left: '-34%', size: 'h-3.5 w-3.5', sx: '-7px', sy: '-6px', delay: '0ms' },
        { bottom: '0%', right: '-30%', size: 'h-3 w-3', sx: '7px', sy: '6px', delay: '360ms' },
        { top: '-6%', right: '-32%', size: 'h-2.5 w-2.5', sx: '6px', sy: '-6px', delay: '620ms' },
      ]
    : [
        { top: '-8%', left: '-30%', size: 'h-3 w-3', sx: '-6px', sy: '-5px', delay: '0ms' },
        { bottom: '2%', right: '-26%', size: 'h-2.5 w-2.5', sx: '6px', sy: '5px', delay: '480ms' },
      ];
  const starGoldSparkles = [
    { top: '16%', left: '16%', size: 'h-2.5 w-2.5', sx: '-5px', sy: '-6px', delay: '120ms' },
    { top: '8%', right: '18%', size: 'h-2.5 w-2.5', sx: '5px', sy: '-6px', delay: '380ms' },
    { bottom: '16%', left: '48%', size: 'h-2 w-2', sx: '0px', sy: '5px', delay: '680ms' },
  ];

  const isSugarTie = level.sugarMode === 'duel' && outcome.duelResult === 'tie';
  const isVictoryBanner =
    outcome.won || isSugarTie || level.sugarMode === 'zen' || (Boolean(level.isRushMode) && outcome.stars >= 1);
  const crestEyebrowLabel = level.sugarMode === 'boss'
    ? 'Licorice Throne'
    : level.sugarMode === 'duel'
      ? outcome.duelResult === 'tie'
        ? 'Candy Arena Draw'
        : 'Candy Arena Champion'
      : level.sugarMode === 'zen'
        ? 'Zen Sanctuary'
        : isBossVictory
          ? level.isRushMode
            ? 'Grand Rush Crown'
            : 'Boss Tier Cleared'
          : isHighTierVictory
            ? level.isDailyChallenge
              ? 'Daily Blitz Master'
              : 'High Tier Cleared'
            : 'Congratulations';
  const mascotPath = level.isRushMode || level.sugarMode === 'duel'
    ? UI_ICON_PATHS.trophy
    : outcome.won || level.sugarMode === 'zen'
      ? UI_ICON_PATHS.map
      : UI_ICON_PATHS.mascotMochi;
  const headingTitle = level.sugarMode === 'boss'
    ? outcome.won
      ? 'Boss Defeated!'
      : 'The King Stands!'
    : level.sugarMode === 'duel'
      ? outcome.duelResult === 'win'
        ? 'You Won the Duel!'
        : outcome.duelResult === 'tie'
          ? 'Sweet Tie!'
          : 'Camila Wins!'
      : level.sugarMode === 'zen'
        ? 'Zen Session Complete'
        : level.isRushMode
          ? "Time's Up!"
          : outcome.won
            ? level.isDailyChallenge
              ? 'Daily Blitz Cleared!'
              : level.isCustomLevel
                ? 'Workshop Cleared!'
                : isBossVictory
                  ? 'Royal Triumph!'
                  : 'Sugar Victory!'
            : 'Out of Moves';

  return (
    <div
      ref={exitRef}
      role="dialog"
      aria-modal="true"
      aria-label={outcome.won ? 'Level Complete' : 'Out of Moves'}
      className="outcome-backdrop animate-backdrop-in fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#030512]/78 p-4 pt-20"
    >
      <VictoryCelebrationCanvas
        active={showConfetti}
        tier={celebrationTier}
        seed={level.id * 37 + outcome.score}
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        data-testid="outcome-modal-card"
        data-celebration-tier={celebrationTier}
        style={neon.shellStyle}
        className={`neon-popup-shell relative z-10 my-auto w-full max-w-md rounded-[2rem] px-5 pt-20 pb-5 text-center text-slate-100 focus:outline-none ${
          isVictoryBanner ? 'animate-win-panel-in' : 'animate-pop-in'
        }`}
      >
        <NeonCornerBrackets
          primary={neon.primary}
          secondary={neon.secondary}
          variant={neon.isRoyal ? 'royal' : 'neon'}
        />

        {isVictoryBanner && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -z-10 rounded-[2.6rem] blur-xl ${
              isBossVictory
                ? '-inset-4 bg-gradient-to-tr from-amber-400/32 via-fuchsia-500/22 to-cyan-300/26'
                : isHighTierVictory
                  ? '-inset-3.5 bg-gradient-to-tr from-amber-400/26 via-rose-500/18 to-amber-300/24'
                  : '-inset-3 bg-gradient-to-tr from-amber-400/20 via-fuchsia-500/10 to-amber-300/20'
            }`}
          />
        )}

        {/* Top Mascot Medallion & Sculpted Congratulatory Marquee Banner */}
        <div
          className={`pointer-events-none absolute -top-15 right-2 left-2 z-20 flex flex-col items-center ${
            isVictoryBanner ? 'animate-win-crest-in' : ''
          }`}
          style={isVictoryBanner ? { animationDelay: '70ms' } : undefined}
        >
          {isVictoryBanner && (
            <div
              data-testid="victory-tier-eyebrow"
              className={`relative mb-1.5 inline-flex items-center gap-1.5 overflow-hidden rounded-full border px-3 py-0.5 text-[10px] font-extrabold tracking-[0.22em] uppercase ${
                isBossVictory
                  ? 'border-amber-200 bg-gradient-to-r from-[#4a1038] via-[#831843] to-[#4a1038] text-amber-100 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
                  : isHighTierVictory
                    ? 'border-amber-300 bg-gradient-to-r from-[#381048] via-[#6b21a8] to-[#381048] text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.65)]'
                    : 'border-amber-300/90 bg-gradient-to-r from-[#2e1042] via-[#581c87] to-[#2e1042] text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/45 to-transparent"
              />
              <span aria-hidden="true" className="relative z-10">★</span>
              <span className="relative z-10">{crestEyebrowLabel}</span>
              <span aria-hidden="true" className="relative z-10">★</span>
            </div>
          )}
          <div className="outcome-medal relative flex items-center justify-center">
            {isVictoryBanner && (
              <>
                <span
                  aria-hidden="true"
                  className="animate-win-halo pointer-events-none absolute -inset-2 rounded-full bg-gradient-to-tr from-amber-400/45 via-fuchsia-400/35 to-cyan-300/45 blur-md"
                />
                <div
                  aria-hidden="true"
                  data-testid="victory-crest-sparkles"
                  className="pointer-events-none absolute inset-0 z-30"
                >
                  {crestGoldSparkles.map((sp, i) => (
                    <svg
                      key={i}
                      viewBox="0 0 24 24"
                      className={`animate-crown-sparkle absolute drop-shadow-[0_0_8px_rgba(253,224,71,0.95)] ${sp.size}`}
                      style={
                        {
                          top: sp.top,
                          left: sp.left,
                          right: sp.right,
                          bottom: sp.bottom,
                          animationDelay: sp.delay,
                          '--spark-x': sp.sx,
                          '--spark-y': sp.sy,
                        } as React.CSSProperties
                      }
                    >
                      <path
                        d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4Z"
                        fill="#fef08a"
                      />
                      <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
                    </svg>
                  ))}
                </div>
              </>
            )}
            <div
              className={`relative z-20 flex h-17 w-17 items-center justify-center rounded-full border-2 ${
                isVictoryBanner
                  ? 'border-amber-300 bg-gradient-to-b from-[#2e1042] via-[#1c0c38] to-[#0b102c]'
                  : 'border-cyan-300 bg-gradient-to-b from-[#102048] via-[#12143a] to-[#0a0c26]'
              }`}
              style={{
                boxShadow: isVictoryBanner
                  ? 'inset 0 2px 0 rgba(255,255,255,0.45), 0 0 24px rgba(251,191,36,0.55), 0 0 18px rgba(255,59,154,0.65), 0 6px 16px rgba(2,6,23,0.7)'
                  : 'inset 0 2px 0 rgba(255,255,255,0.4), 0 0 22px rgba(0,245,255,0.6), 0 6px 16px rgba(2,6,23,0.7)',
              }}
            >
              <img
                src={mascotPath}
                alt=""
                aria-hidden="true"
                className={`h-12 w-12 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${
                  isVictoryBanner ? 'animate-mascot-bob' : ''
                }`}
              />
            </div>
          </div>

          <PopupRibbonCap
            title={headingTitle}
            accent={isVictoryBanner ? 'rose' : 'indigo'}
            visualTheme={visualTheme}
            className="-mt-2"
          />
        </div>

        <p
          className={`mt-1.5 text-xs font-bold tracking-wide ${
            isVictoryBanner ? 'animate-win-stagger' : ''
          } ${neon.isRoyal ? 'text-amber-200/95' : vTheme.isDark ? 'text-cyan-300' : 'text-rose-600'}`}
          style={isVictoryBanner ? { animationDelay: '130ms' } : undefined}
        >
          {level.sugarMode === 'boss'
            ? `Boss Fight · ${getBossName(level.bossMaxHp ?? BOSS_MAX_HP)} (${(level.bossMaxHp ?? BOSS_MAX_HP).toLocaleString('en-US')} HP)`
            : level.sugarMode === 'duel'
              ? '1v1 Turn-Based Duel · VS Camila'
              : level.sugarMode === 'zen'
                ? 'Zen Sugar Garden · Infinite Moves'
                : level.isRushMode
                  ? `Sugar Rush 60s · ${level.name}`
                  : level.isDailyChallenge
                    ? `Daily Blitz · ${level.name}`
                    : level.isCustomLevel
                      ? `Workshop · ${level.name}`
                      : `Level ${level.id} · ${level.name}`}
        </p>

        {/* Arched Star Rating Showcase with Crisp Rotating Sunburst Rays & Gold Sparkles */}
        <div className="outcome-stars relative mt-3 flex items-end justify-center gap-2.5 overflow-hidden py-2">
          {isVictoryBanner && (
            <>
              {/* Fades the rays out before the row's clip can cut them into a hard rectangle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_closest-side,#000_25%,transparent)]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 200"
                  className="animate-victory-rays pointer-events-none absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 opacity-25"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <polygon
                      key={i}
                      points="100,100 91,8 109,8"
                      fill={vTheme.isDark ? '#fde047' : '#f59e0b'}
                      transform={`rotate(${i * 30} 100 100)`}
                    />
                  ))}
                </svg>
              </div>
              <div
                aria-hidden="true"
                data-testid="victory-star-sparkles"
                className="pointer-events-none absolute inset-0 z-20"
              >
                {starGoldSparkles.map((sp, i) => (
                  <svg
                    key={i}
                    viewBox="0 0 24 24"
                    className={`animate-crown-sparkle absolute drop-shadow-[0_0_7px_rgba(253,224,71,0.95)] ${sp.size}`}
                    style={
                      {
                        top: sp.top,
                        left: sp.left,
                        right: sp.right,
                        bottom: sp.bottom,
                        animationDelay: sp.delay,
                        '--spark-x': sp.sx,
                        '--spark-y': sp.sy,
                      } as React.CSSProperties
                    }
                  >
                    <path
                      d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6Z"
                      fill="#fde047"
                    />
                    <circle cx="12" cy="12" r="2" fill="#ffffff" />
                  </svg>
                ))}
              </div>
            </>
          )}
          {[1, 2, 3].map((idx) => {
            const earned = idx <= outcome.stars;
            const isCenter = idx === 2;
            const starDelayMs = 190 + (idx - 1) * 165;
            return (
              <span
                key={idx}
                className={`relative z-10 inline-flex items-center justify-center ${
                  isCenter ? '-translate-y-2' : 'translate-y-0.5'
                }`}
              >
                {earned && (
                  <span
                    aria-hidden="true"
                    className="animate-star-burst-ring pointer-events-none absolute -inset-2 rounded-full border-2 border-amber-300/95 bg-amber-300/30"
                    style={{ animationDelay: `${starDelayMs + 150}ms`, opacity: 0 }}
                  />
                )}
                <span
                  className={earned ? 'inline-flex animate-star-pop' : 'inline-flex'}
                  style={earned ? { animationDelay: `${starDelayMs}ms` } : undefined}
                >
                  <HudStarIcon
                    filled={earned}
                    isDark={vTheme.isDark}
                    className={`${
                      isCenter ? 'h-14 w-14' : 'h-11 w-11'
                    } drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)]`}
                  />
                </span>
              </span>
            );
          })}
        </div>

        {/* Stage Targets Breakdown or Rush Rank Badge */}
        {level.isRushMode && rushSummary ? (
          <div
            className={`mt-4 flex flex-wrap items-center justify-center gap-2 ${
              isVictoryBanner ? 'animate-win-stagger' : ''
            }`}
            style={isVictoryBanner ? { animationDelay: '240ms' } : undefined}
          >
            <span
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 px-3.5 py-1 font-display text-sm font-bold text-slate-950 shadow"
              style={{ backgroundColor: rushSummary.badgeColor }}
            >
              <RushBoltIcon className="h-4.5 w-4.5" />
              {rushSummary.tierName}
            </span>
            {rushSummary.isNewBest && (
              <span className="rounded-xl bg-amber-400 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow">
                ★ New Record!
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                vTheme.isDark
                  ? 'border-amber-400/45 bg-amber-950/60 text-amber-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <SugarCoinIcon className="h-3.5 w-3.5" />+{rushSummary.coinsEarned} Coins
            </span>
            <p className="mt-1 w-full text-center text-xs font-bold text-cyan-200/90 tabular-nums">
              Wave {rushSummary.waveReached ?? outcome.rushWaveReached ?? 1} · Obstacles Crushed{' '}
              {rushSummary.obstaclesCleared ?? outcome.rushObstaclesCleared ?? 0} · Max Chain{' '}
              {outcome.maxCascade}×
            </p>
            {Math.round((outcome.autoShare ?? 0) * 100) > 0 && (
              <p data-testid="outcome-rush-auto-note" className="w-full text-center text-xs font-bold text-amber-200">
                Auto made {Math.round((outcome.autoShare ?? 0) * 100)}% of the moves. Play by hand to earn more coins!
              </p>
            )}
          </div>
        ) : level.sugarMode === 'duel' ? (
          <div
            data-testid="outcome-duel-summary"
            className="mt-4 flex flex-col items-center gap-2"
          >
            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl border border-amber-300/35 bg-black/30 p-3">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-black tracking-wider text-emerald-300 uppercase">Your Score</span>
                <span className="font-display text-xl font-bold text-white tabular-nums">
                  {(outcome.duelYouScore ?? outcome.score).toLocaleString()}
                </span>
              </div>
              <span className="font-display text-sm font-black text-amber-300">VS</span>
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-black tracking-wider text-rose-300 uppercase">Camila</span>
                <span className="font-display text-xl font-bold text-white tabular-nums">
                  {(outcome.duelBotScore ?? 0).toLocaleString()}
                </span>
              </div>
            </div>
            <p className="text-xs font-bold text-amber-100/90 tabular-nums">
              {(() => {
                const margin = (outcome.duelYouScore ?? outcome.score) - (outcome.duelBotScore ?? 0);
                if (margin > 0) return `Victory margin: +${margin.toLocaleString()} pts ahead of Camila`;
                if (margin < 0) return `Camila edged ahead by ${Math.abs(margin).toLocaleString()} pts`;
                return 'Dead even — rematch to break the tie!';
              })()}
            </p>
            {sugarModeSummary && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {sugarModeSummary.isNewBest && (
                  <span className="rounded-xl bg-amber-400 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow">
                    ★ New Duel Best!
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-950/60 px-2.5 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
                  <SugarCoinIcon className="h-3.5 w-3.5" />+{sugarModeSummary.coinsEarned} Coins
                </span>
              </div>
            )}
          </div>
        ) : level.sugarMode === 'boss' ? (
          <div
            data-testid="outcome-boss-summary"
            className="mt-4 flex flex-col items-center gap-2"
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className={`rounded-xl border px-3 py-1 text-xs font-extrabold tabular-nums ${
                outcome.won
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
              }`}>
                {outcome.won
                  ? `${getBossName(outcome.bossMaxHp ?? BOSS_MAX_HP)} Vanquished! ${
                      (outcome.bossMaxHp ?? BOSS_MAX_HP) < BOSS_TOP_HP
                        ? `He will return with ${getBossMaxHp(getBossRank(outcome.bossMaxHp ?? BOSS_MAX_HP) + 1).toLocaleString('en-US')} HP`
                        : 'His strongest form is beaten'
                    }`
                  : `Boss HP Left: ${(outcome.bossHpRemaining ?? 0).toLocaleString()} / ${(outcome.bossMaxHp ?? BOSS_MAX_HP).toLocaleString()} (${Math.max(1, Math.floor(((outcome.bossHpRemaining ?? 0) / Math.max(1, outcome.bossMaxHp ?? BOSS_MAX_HP)) * 100))}%)`}
              </span>
              {sugarModeSummary && sugarModeSummary.coinsEarned > 0 && (
                <span className="inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-950/60 px-2.5 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
                  <SugarCoinIcon className="h-3.5 w-3.5" />+{sugarModeSummary.coinsEarned} Coins
                </span>
              )}
            </div>
            {!outcome.won && (
              <p className="text-[11px] font-semibold text-fuchsia-200/90">
                Tip: Special combos deal an extra {computeBossComboBurstDamage(true)} damage while the King is enraged!
              </p>
            )}
          </div>
        ) : level.sugarMode === 'zen' ? (
          <div
            data-testid="outcome-zen-summary"
            className="mt-4 flex flex-wrap items-center justify-center gap-2"
          >
            {zenOutcomeTier && (
              <span className="rounded-xl border border-emerald-300/50 bg-emerald-950/65 px-2.5 py-1 text-xs font-extrabold text-emerald-200">
                Harmony · {zenOutcomeTier.name}
              </span>
            )}
            {sugarModeSummary?.isNewBest && (
              <span className="rounded-xl bg-emerald-400 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow">
                ★ New Zen Record!
              </span>
            )}
            {sugarModeSummary && sugarModeSummary.coinsEarned > 0 && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-950/60 px-2.5 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
                <SugarCoinIcon className="h-3.5 w-3.5" />+{sugarModeSummary.coinsEarned} Coins
              </span>
            )}
          </div>
        ) : (
          <div
            className={`outcome-goals mt-4 flex flex-wrap items-center justify-center gap-1.5 ${
              isVictoryBanner ? 'animate-win-stagger' : ''
            }`}
            style={isVictoryBanner ? { animationDelay: '240ms' } : undefined}
          >
            {level.objectives.map((obj) => {
              const goal = outcome.goals?.find((g) => g.id === obj.id);
              const met = outcome.won || goal?.left === 0;
              return (
              <span
                key={obj.id}
                className={`relative inline-flex items-center gap-1 overflow-hidden rounded-xl border px-2.5 py-1 text-xs font-bold tabular-nums ${
                  met
                    ? vTheme.isDark
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : tileBoxClass
                }`}
              >
                <ObjectiveIcon kind={obj.kind} className="h-4 w-4" />
                <span>{obj.label}</span>
                {met || !goal ? (
                  <span className="opacity-75">×{obj.target.toLocaleString()}</span>
                ) : (
                  <>
                    <span className="text-amber-200">
                      {goal.done.toLocaleString()}/{goal.target.toLocaleString()}
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 h-[3px] bg-amber-300"
                      style={{ width: `${Math.round((goal.done / goal.target) * 100)}%` }}
                    />
                  </>
                )}
                {met && <CheckGemIcon className="h-4 w-4" />}
              </span>
              );
            })}
            {!level.isDailyChallenge && !level.isCustomLevel && (
              <>
                {level.objectives.length >= 2 && (
                  <span aria-hidden="true" className="basis-full h-0" />
                )}
                <span
                  data-testid="outcome-coins-earned"
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1 text-xs font-extrabold tabular-nums ${
                    vTheme.isDark
                      ? 'border-amber-400/50 bg-amber-950/65 text-amber-200 shadow-[0_2px_10px_rgba(251,191,36,0.18)]'
                      : 'border-amber-300 bg-amber-50 text-amber-900'
                  }`}
                >
                  <SugarCoinIcon className="h-3.5 w-3.5" />+{totalCampaignCoins} Coins
                  {milestoneBonusCoins + streakBonusCoins > 0 && (
                    <span className="ml-0.5 rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-black text-amber-100">
                      +{milestoneBonusCoins + streakBonusCoins} Bonus
                    </span>
                  )}
                </span>
              </>
            )}
          </div>
        )}

        {/* Mastery / Progress Stat Tiles */}
        <div className="outcome-stats mt-4 grid grid-cols-3 gap-2 sm:gap-2.5 tabular-nums">
          <div
            className={`relative overflow-hidden min-w-0 rounded-2xl border px-2 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] sm:p-3 ${
              isVictoryBanner ? 'animate-win-stagger' : ''
            } ${
              isVictoryBanner
                ? vTheme.isDark
                  ? 'border-amber-300/65 bg-gradient-to-b from-amber-500/22 via-fuchsia-950/58 to-[#0b1028]/90 shadow-[0_0_18px_rgba(251,191,36,0.22),inset_0_1px_0_rgba(255,255,255,0.3)]'
                  : 'border-amber-300 bg-gradient-to-b from-amber-50 via-amber-100/75 to-white shadow-[0_4px_14px_rgba(217,119,6,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]'
                : tileBoxClass
            }`}
            style={isVictoryBanner ? { animationDelay: '300ms' } : undefined}
          >
            {isVictoryBanner && (
              <span
                aria-hidden="true"
                className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/30 to-transparent"
              />
            )}
            <div className={`text-[11px] font-extrabold tracking-wider ${isVictoryBanner ? (vTheme.isDark ? 'text-amber-200' : 'text-amber-700') : vTheme.isDark ? 'text-slate-300' : 'text-slate-500'}`}>
              SCORE
            </div>
            <div className={`mt-0.5 font-display text-base min-[400px]:text-xl font-bold ${isVictoryBanner ? (vTheme.isDark ? 'bg-gradient-to-b from-white via-amber-200 to-amber-400 bg-clip-text text-transparent' : 'text-amber-900') : ''}`}>
              {displayScore.toLocaleString()}
            </div>
          </div>
          <div
            className={`min-w-0 rounded-2xl border px-2 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] sm:p-3 ${tileBoxClass} ${
              isVictoryBanner ? 'animate-win-stagger' : ''
            }`}
            style={isVictoryBanner ? { animationDelay: '360ms' } : undefined}
          >
            <div className={`text-[11px] font-bold ${vTheme.isDark ? 'text-slate-300' : 'text-slate-500'}`}>
              BEST
            </div>
            <div className={`mt-0.5 font-display text-[15px] min-[400px]:text-lg font-bold ${vTheme.isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              {Math.max(bestScore, outcome.score).toLocaleString()}
            </div>
          </div>
          <div
            className={`min-w-0 rounded-2xl border px-2 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] sm:p-3 ${tileBoxClass} ${
              isVictoryBanner ? 'animate-win-stagger' : ''
            }`}
            style={isVictoryBanner ? { animationDelay: '420ms' } : undefined}
          >
            <div className={`text-[11px] font-bold ${vTheme.isDark ? 'text-slate-300' : 'text-slate-500'}`}>
              {level.isRushMode
                ? 'BONUS TIME'
                : outcome.won || level.sugarMode
                  ? 'COMBO'
                  : 'TARGETS'}
            </div>
            <div className={`mt-0.5 font-display text-[15px] min-[400px]:text-lg font-bold ${vTheme.isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
              {level.isRushMode
                ? `+${outcome.bonusTimeEarned ?? 0}s`
                : outcome.won || level.sugarMode
                  ? `${outcome.maxCascade}×`
                  : `${outcome.objectivesCompleted}/${outcome.objectivesTotal}`}
            </div>
          </div>
        </div>

        {outcome.won && (outcome.sugarCrushBonus ?? 0) > 0 && (
          <p
            data-testid="outcome-sugar-crush-bonus"
            className={`animate-win-stagger mt-2.5 text-center text-xs font-extrabold tracking-wide tabular-nums ${
              vTheme.isDark ? 'text-amber-200' : 'text-amber-800'
            }`}
            style={{ animationDelay: '435ms' }}
          >
            Sugar Crush Bonus · {outcome.movesLeft} {outcome.movesLeft === 1 ? 'move' : 'moves'} left · +
            {(outcome.sugarCrushBonus ?? 0).toLocaleString()} pts
          </p>
        )}

        {/* Actionable Next-Star Delta / Defeat Close-Call Insight */}
        <div
          data-testid="outcome-insight-banner"
          className={`mt-3 flex items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold ${
            isVictoryBanner ? 'animate-win-stagger' : ''
          } ${
            outcomeInsight.tone === 'gold'
              ? vTheme.isDark
                ? 'border-amber-300/55 bg-amber-500/15 text-amber-100'
                : 'border-amber-300 bg-amber-50 text-amber-950'
              : outcomeInsight.tone === 'emerald'
                ? vTheme.isDark
                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : outcomeInsight.tone === 'amber'
                  ? vTheme.isDark
                    ? 'border-orange-400/55 bg-orange-500/18 text-amber-100'
                    : 'border-orange-300 bg-orange-50 text-orange-950'
                  : vTheme.isDark
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-100'
                    : 'border-sky-300 bg-sky-50 text-sky-950'
          }`}
          style={isVictoryBanner ? { animationDelay: '450ms' } : undefined}
        >
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${
              outcomeInsight.tone === 'gold'
                ? 'bg-amber-300 text-slate-950'
                : outcomeInsight.tone === 'emerald'
                  ? 'bg-emerald-400 text-slate-950'
                  : outcomeInsight.tone === 'amber'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-sky-300 text-slate-950'
            }`}
          >
            {outcomeInsight.badge}
          </span>
          <span className="text-left leading-snug">{outcomeInsight.message}</span>
        </div>

        {outcome.won && level.isDailyChallenge && (
          <div
            className={`animate-win-stagger mt-3.5 flex items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold ${
              vTheme.isDark
                ? 'border-fuchsia-400/55 bg-fuchsia-950/60 text-fuchsia-100'
                : 'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-950'
            }`}
            style={{ animationDelay: '460ms' }}
          >
            <DailyGiftIcon className="h-4.5 w-4.5 shrink-0" />
            <span>
              {dailyFirstClearBonus
                ? `Daily Trophy Bonus: ${DAILY_CHALLENGE_REWARD.summary}!`
                : 'Daily Blitz Replay Complete · Best Score Recorded!'}
            </span>
          </div>
        )}

        {outcome.won && !level.isDailyChallenge && !level.isCustomLevel && !level.isRushMode && !level.sugarMode && streakTier.tier > 0 && (
          <div
            className={`animate-win-stagger mt-3.5 flex items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold ${
              vTheme.isDark
                ? 'border-amber-400/50 bg-amber-950/55 text-amber-200'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
            style={{ animationDelay: '460ms' }}
          >
            <CrownBadgeIcon className="h-4.5 w-4.5 shrink-0" />
            <span>
              {winStreak > 1 ? `${winStreak} wins in a row` : streakTier.name}: {streakTier.summary}
            </span>
          </div>
        )}

        <div
          className={`outcome-actions mt-4 flex flex-col gap-2.5 ${
            isVictoryBanner ? 'animate-win-stagger' : ''
          }`}
          style={isVictoryBanner ? { animationDelay: '500ms' } : undefined}
        >
          {level.sugarMode ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRetry}
                className="candy-btn-green flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-lg font-bold"
              >
                <RestartSwirlIcon className="h-5 w-5" />
                <span>
                  {level.sugarMode === 'duel'
                    ? 'Rematch Camila'
                    : level.sugarMode === 'boss'
                      ? outcome.won
                        ? 'Fight Boss Again'
                        : 'Retry Boss Fight'
                      : 'New Zen Garden'}
                </span>
              </button>
              <button
                type="button"
                onClick={onNextLevel}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-6 py-2.5 font-display text-base font-bold ${vTheme.modalSecondaryBtnClass}`}
              >
                <span>Play Campaign (Lv {campaignNextLevelId})</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </>
          ) : level.isRushMode ? (
            <>
              {onSelectRushArena && (
                <RushArenaPicker
                  activeIndex={rushVariantIndex}
                  isRoyal={neon.isRoyal}
                  onSelect={onSelectRushArena}
                />
              )}
              <button
                type="button"
                data-start="true"
                onClick={onRetry}
                className="candy-btn-purple flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-lg font-bold"
              >
                <RushBoltIcon className="h-5.5 w-5.5" />
                <span>Next Arena Rush</span>
              </button>
              <button
                type="button"
                onClick={onNextLevel}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-6 py-2.5 font-display text-base font-bold ${vTheme.modalSecondaryBtnClass}`}
              >
                <span>Play Campaign (Lv {campaignNextLevelId})</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </>
          ) : outcome.won && hasNextLevel ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="hud-tactile candy-btn-green relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl px-6 py-3 font-display text-lg font-bold"
            >
              <span
                aria-hidden="true"
                className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/28 to-transparent"
              />
              <span className="relative z-10">
                {level.isDailyChallenge || level.isCustomLevel
                  ? `Play Campaign (Lv ${campaignNextLevelId})`
                  : `Next Level (Lv ${level.id + 1})`}
              </span>
              <ArrowRight className="relative z-10 h-5 w-5" />
            </button>
          ) : (
            <>
              {!outcome.won && (
                <button
                  type="button"
                  disabled={coins < EXTRA_MOVES_COST && !onGetCoins}
                  onClick={coins >= EXTRA_MOVES_COST ? onContinueExtraMoves : onGetCoins}
                  className={`flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-lg font-bold ${
                    coins >= EXTRA_MOVES_COST
                      ? 'candy-btn-green'
                      : onGetCoins
                        ? 'candy-btn-sky'
                        : vTheme.isDark
                        ? 'cursor-not-allowed bg-white/10 text-slate-400'
                        : 'cursor-not-allowed bg-slate-200 text-slate-400'
                  }`}
                >
                  <PlusCircle className="h-5 w-5" />
                  <span>+{EXTRA_MOVES_AMOUNT} Moves</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-black/20 px-2 py-0.5 text-sm font-extrabold tabular-nums">
                    <SugarCoinIcon className="h-4 w-4" />
                    {coins >= EXTRA_MOVES_COST
                      ? EXTRA_MOVES_COST
                      : onGetCoins
                        ? 'Get coins'
                        : `Need ${(EXTRA_MOVES_COST - coins).toLocaleString()} more`}
                  </span>
                </button>
              )}
              {!outcome.won && brokenStreak > 0 && coins >= EXTRA_MOVES_COST && (
                <p
                  data-testid="outcome-streak-saver"
                  className="-mt-1 flex items-center justify-center gap-1.5 text-xs font-bold text-amber-200"
                >
                  <FeverFlameIcon variant="streak" className="h-4 w-4 shrink-0" />
                  Keeps your {brokenStreak}-win streak alive
                </p>
              )}
              <button
                type="button"
                data-start="true"
                onClick={onRetry}
                className="candy-btn-rose flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-lg font-bold"
              >
                <RestartSwirlIcon className="h-5 w-5" />
                <span>{outcome.won ? 'Play Again' : 'Try Again'}</span>
              </button>
              {!outcome.won && comeback.length > 0 && (
                <p
                  data-testid="outcome-comeback"
                  className="-mt-1 flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-200"
                >
                  {comeback.map((special) => (
                    <ObjectiveIcon key={special} kind={{ type: 'special', special: special === 'striped-h' ? 'striped' : special }} className="h-5 w-5 shrink-0" />
                  ))}
                  Helping hand: start with {comeback.length} free specials
                </p>
              )}
            </>
          )}

          {level.isCustomLevel && onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="candy-btn-purple flex items-center justify-center gap-2 rounded-2xl px-6 py-2.5 font-display text-base font-bold"
            >
              <WorkshopBrushIcon className="h-5 w-5" />
              <span>Edit in Candy Workshop</span>
            </button>
          )}

          <div
            className={`grid gap-2.5 ${
              !level.isRushMode && outcome.won && hasNextLevel ? 'grid-cols-[1fr_auto_1fr]' : 'grid-cols-2'
            }`}
          >
            {!level.isRushMode && outcome.won && hasNextLevel && (
              <button
                type="button"
                data-testid="outcome-replay-btn"
                onClick={() => {
                  soundEngine.playClick();
                  onRetry();
                }}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${vTheme.modalSecondaryBtnClass}`}
              >
                <RestartSwirlIcon className="h-4 w-4 shrink-0" />
                <span>Replay</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className={`min-h-[44px] rounded-2xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${vTheme.modalSecondaryBtnClass}`}
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={onGoTitle}
              className={`min-h-[44px] rounded-2xl px-3 py-2.5 text-sm font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                vTheme.isDark
                  ? 'border-2 border-white/15 bg-white/10 text-slate-200 hover:bg-white/15'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {!level.isRushMode && outcome.won && hasNextLevel ? 'Title' : 'Title Screen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const OBSTACLE_GUIDE_INFO: Record<
  ObstacleType,
  { hp: string; hint: string }
> = {
  icing: {
    hp: '1–3 HP',
    hint: 'A frosted cake that fills its square. Every hit from a match beside it or a blast takes off one layer.',
  },
  nougat: {
    hp: '2 HP',
    hint: 'Nougat comes in walls. When a piece breaks, it cracks every piece touching it, so one breach can bring down the lot!',
  },
  meringue: {
    hp: '3 HP',
    hint: 'Takes 3 hits and opens a little each time. The last hit leaves the Swedish Fish inside, which swims to one of your goals!',
  },
  cage: {
    hp: '1 HP',
    hint: 'Locks a candy or Gummi Dragon in place. Match with the trapped candy, match adjacent to a caged dragon, or blast it free!',
  },
  ice: { hp: '1–2 HP', hint: 'Match the candy inside. Ice with a cap of snow takes 2 hits; cracked ice takes one.' },
  chocolate: { hp: '1 HP', hint: 'Match on top of it. If a turn melts none, the chocolate spreads to another square!' },
  jam: { hp: '1 HP', hint: 'Match on top of it to clean the square. Each one adds to your Fever meter.' },
  bubblegum: { hp: '1 HP', hint: 'Match the candy inside the bubble, or right beside it, to pop it.' },
  soda: { hp: '1 HP', hint: 'Match on top of it. The fizz splashes a blocker beside it for an extra hit!' },
  truffle: {
    hp: '2 HP',
    hint: 'Takes 2 hits: the first tears off the gold foil, the second breaks it and charges your Fever meter!',
  },
  peppermint: {
    hp: '3 HP',
    hint: 'Takes 3 hits: the wrapper, a bite, then the rest. The last hit leaves a Striped candy in its place!',
  },
  cupcake: {
    hp: '3 HP',
    hint: 'Takes 3 hits: the cherry, the cream, then the cake. The last hit leaves a Wrapped candy in its place!',
  },
  crystal: {
    hp: '3 HP',
    hint: 'Takes 3 hits, one for each spire. On the last one it shatters, and the shards hit the 4 squares around it!',
  },
  glaze: {
    hp: '1 HP',
    hint: 'Match on top of it. Each tile you clear charges your Fever meter.',
  },
};

interface GuideModalProps {
  visualTheme?: VisualThemeId;
  completedTutorialLevels?: number[];
  highestLevel?: number;
  onPracticeLevel?: (levelId: number) => void;
  onClose: () => void;
}

type ObstacleCategoryFilter = 'all' | 'solid' | 'coating' | 'special';

const SOLID_OBSTACLE_SET = new Set<ObstacleType>(SOLID_FROST_OBSTACLES);
const SPECIAL_LOCK_OBSTACLE_SET = new Set<ObstacleType>(['cage']);

function getObstacleCategory(obs: ObstacleType): Exclude<ObstacleCategoryFilter, 'all'> {
  if (SOLID_OBSTACLE_SET.has(obs)) return 'solid';
  if (SPECIAL_LOCK_OBSTACLE_SET.has(obs)) return 'special';
  return 'coating';
}

export const GuideModal: React.FC<GuideModalProps> = ({
  visualTheme = DEFAULT_VISUAL_THEME,
  completedTutorialLevels = [],
  highestLevel = 1,
  onPracticeLevel,
  onClose,
}) => {
  const isDark = true;
  const [activeTab, setActiveTab] = useState<'specials' | 'obstacles' | 'academy'>('specials');
  const [obstacleQuery, setObstacleQuery] = useState('');
  const [obstacleCategory, setObstacleCategory] = useState<ObstacleCategoryFilter>('all');
  const cardSurface = 'border-cyan-400/20 bg-black/35';
  const headingCls = 'text-white';
  const bodyCls = 'text-slate-300';
  const lessons = getAllTutorialLessons();
  const completedSet = new Set(completedTutorialLevels);

  const normalizedQuery = obstacleQuery.trim().toLowerCase();
  const filteredObstacles = ALL_OBSTACLE_TYPES.filter((obs) => {
    if (obstacleCategory !== 'all' && getObstacleCategory(obs) !== obstacleCategory) {
      return false;
    }
    if (!normalizedQuery) return true;
    const meta = OBSTACLE_META[obs];
    const info = OBSTACLE_GUIDE_INFO[obs];
    return (
      meta.label.toLowerCase().includes(normalizedQuery) ||
      obs.toLowerCase().includes(normalizedQuery) ||
      info.hint.toLowerCase().includes(normalizedQuery) ||
      info.hp.toLowerCase().includes(normalizedQuery)
    );
  });

  const selectTab = (next: 'specials' | 'obstacles' | 'academy') => {
    if (activeTab !== next) soundEngine.playFilterSwitch();
    setActiveTab(next);
  };

  return (
    <PopupShell
      ariaLabel="Power-Up and Obstacle Guide"
      title="Power-Ups & Obstacles"
      subtitle="Candies, obstacles and shortcuts"
      icon={<SpecialCandyGuideIcon kind="color-bomb" className="h-7 w-7" />}
      accent="sky"
      visualTheme={visualTheme}
      maxWidthClass="max-w-xl"
      maxHeightClass="max-h-[88dvh]"
      closeLabel="Close guide"
      bodyClassName="flex-1 space-y-4 overflow-y-auto p-5 text-sm"
      bodyLabel="Guide"
      subHeader={
        <div className="border-b border-white/10 bg-black/20 px-4 py-2.5 sm:px-5">
          <div
            role="tablist"
            aria-label="Field Guide sections"
            className="grid grid-cols-[1fr_1.15fr_1.25fr] gap-1.5 rounded-2xl border border-white/10 bg-white/5 p-1 max-[360px]:gap-0.5"
          >
            {(
              [
                { id: 'specials', label: 'Specials' },
                { id: 'obstacles', label: `Obstacles (${ALL_OBSTACLE_TYPES.length})` },
                { id: 'academy', label: 'Academy & Keys' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-testid={`guide-tab-${tab.id}`}
                  aria-selected={active}
                  onClick={() => selectTab(tab.id)}
                  className={`flex min-h-[36px] items-center justify-center rounded-xl px-2 py-1.5 font-display text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap sm:text-sm ${
                    active
                      ? 'bg-sky-400 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="candy-btn-green rounded-2xl px-7 py-2 font-display text-base font-bold"
          >
            Got It
          </button>
        </div>
      }
      onClose={onClose}
    >
      {activeTab === 'specials' && (
        <>
          <div className="space-y-2">
            <h3 className={`font-display text-base font-bold ${headingCls}`}>
              Creating Special Candies
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className={`flex items-start gap-2.5 rounded-2xl border p-3 ${cardSurface}`}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${isDark ? 'border-sky-400/30 bg-sky-950/50' : 'border-sky-200 bg-sky-50'}`}>
                  <SpecialCandyGuideIcon kind="striped" className="h-8 w-8" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`truncate font-bold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>Striped Candy</span>
                    <span className="shrink-0 text-[10px] font-extrabold text-sky-200/80">4 in a Line</span>
                  </div>
                  <p className={`mt-0.5 text-xs ${bodyCls}`}>
                    Fires a blazing laser beam across an entire row or column.
                  </p>
                </div>
              </div>
              <div className={`flex items-start gap-2.5 rounded-2xl border p-3 ${cardSurface}`}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${isDark ? 'border-amber-400/30 bg-amber-950/50' : 'border-amber-200 bg-amber-50'}`}>
                  <SpecialCandyGuideIcon kind="wrapped" className="h-8 w-8" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`truncate font-bold ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Wrapped Candy</span>
                    <span className="shrink-0 text-[10px] font-extrabold text-amber-200/80">L / T Shape</span>
                  </div>
                  <p className={`mt-0.5 text-xs ${bodyCls}`}>
                    Detonates a 3×3 shockwave clearing nearby jam and ice.
                  </p>
                </div>
              </div>
              <div className={`flex items-start gap-2.5 rounded-2xl border p-3 ${cardSurface}`}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${isDark ? 'border-emerald-400/30 bg-emerald-950/50' : 'border-emerald-200 bg-emerald-50'}`}>
                  <SpecialCandyGuideIcon kind="fish" className="h-8 w-8" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`truncate font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>Swedish Fish</span>
                    <span className="shrink-0 text-[10px] font-extrabold text-emerald-200/80">2×2 Square</span>
                  </div>
                  <p className={`mt-0.5 text-xs ${bodyCls}`}>
                    Swims directly to an objective tile and blasts it cleanly.
                  </p>
                </div>
              </div>
              <div className={`flex items-start gap-2.5 rounded-2xl border p-3 ${cardSurface}`}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${isDark ? 'border-purple-400/30 bg-purple-950/50' : 'border-purple-200 bg-purple-50'}`}>
                  <SpecialCandyGuideIcon kind="color-bomb" className="h-8 w-8" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`truncate font-bold ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>Color Bomb</span>
                    <span className="shrink-0 text-[10px] font-extrabold text-purple-200/80">5 in a Line</span>
                  </div>
                  <p className={`mt-0.5 text-xs ${bodyCls}`}>
                    Swap with any candy to zap every tile of that color with rainbow lightning!
                  </p>
                </div>
              </div>
              <div
                className={`flex items-start gap-2.5 rounded-2xl border p-3 sm:col-span-2 ${
                  isDark ? 'border-cyan-400/30 bg-cyan-950/40' : 'border-cyan-200 bg-cyan-50/55'
                }`}
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${isDark ? 'border-cyan-400/40 bg-black/40' : 'border-cyan-300 bg-white'}`}>
                  <SpecialCandyGuideIcon kind="mystery" className="h-8 w-8" />
                </div>
                <div>
                  <div className={`font-bold ${isDark ? 'text-cyan-200' : 'text-cyan-800'}`}>Mystery Candy Capsule (?) · Surprise Special!</div>
                  <p className={`mt-0.5 text-xs ${bodyCls}`}>
                    Match or blast a Mystery Candy in Candy Workshop custom boards to crack it open into a surprise Striped, Wrapped, Fish, or rare Color Bomb right on its tile!
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className={`font-display text-base font-bold ${headingCls}`}>
              Signature Power-Up Combos
            </h3>
            <div className={`space-y-2 text-xs ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              <div className={`flex justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-rose-400/30 bg-rose-950/35' : 'border-rose-200 bg-rose-50/70'}`}>
                <span className={`font-bold ${isDark ? 'text-rose-200' : 'text-rose-900'}`}>Striped + Striped</span>
                <span>Cross Laser clears full row &amp; column</span>
              </div>
              <div className={`flex justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-amber-400/30 bg-amber-950/35' : 'border-amber-200 bg-amber-50/70'}`}>
                <span className={`font-bold ${isDark ? 'text-amber-200' : 'text-amber-900'}`}>Striped + Wrapped</span>
                <span>Mega 3×3 Cross Laser sweep</span>
              </div>
              <div className={`flex justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-purple-400/30 bg-purple-950/35' : 'border-purple-200 bg-purple-50/70'}`}>
                <span className={`font-bold ${isDark ? 'text-purple-200' : 'text-purple-900'}`}>Color Bomb + Striped / Wrapped</span>
                <span>Converts an entire color into specials &amp; chain-fires!</span>
              </div>
              <div className={`flex justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-sky-400/30 bg-sky-950/35' : 'border-sky-200 bg-sky-50/70'}`}>
                <span className={`font-bold ${isDark ? 'text-sky-200' : 'text-sky-900'}`}>Color Bomb + Color Bomb</span>
                <span>Prism Storm wipes the entire board</span>
              </div>
              <div className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-orange-400/30 bg-orange-950/35' : 'border-orange-200 bg-orange-50/80'}`}>
                <span className={`inline-flex items-center gap-1.5 font-bold ${isDark ? 'text-orange-200' : 'text-orange-900'}`}>
                  <FeverFlameIcon variant="gold" className="h-4 w-4" />
                  100% Fever Overdrive [F]
                </span>
                <span>Tap BLAST! or press F to zap 4 targets &amp; forge a Special!</span>
              </div>
              <div className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-amber-400/30 bg-amber-950/35' : 'border-amber-200 bg-amber-50/80'}`}>
                <span className={`inline-flex items-center gap-1.5 font-bold ${isDark ? 'text-amber-200' : 'text-amber-900'}`}>
                  <CrownBadgeIcon className="h-4 w-4" />
                  Crown Win Streak (1–3+)
                </span>
                <span>Starts each run with bonus pre-placed Special Candies!</span>
              </div>
              <div className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${isDark ? 'border-emerald-400/30 bg-emerald-950/35' : 'border-emerald-200 bg-emerald-50/80'}`}>
                <span className={`inline-flex items-center gap-1.5 font-bold ${isDark ? 'text-emerald-200' : 'text-emerald-900'}`}>
                  <DailyGiftIcon className="h-4 w-4" />
                  Star Treasure Chests
                </span>
                <span>Open bonus Coin &amp; Booster chests on the Level Map!</span>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'obstacles' && (
        <>
          <div className="space-y-2">
            <h3 className={`font-display text-base font-bold ${headingCls}`}>
              Gummi Dragons
            </h3>
            <div
              className={`flex items-start gap-3 rounded-2xl border p-3 ${
                isDark ? 'border-amber-400/35 bg-amber-950/35' : 'border-amber-200 bg-amber-50/75'
              }`}
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm ${isDark ? 'border-amber-400/40 bg-black/40' : 'border-amber-300 bg-white'}`}>
                <DropTargetIcon className="h-8 w-8" />
              </div>
              <div>
                <div className={`font-bold ${isDark ? 'text-amber-200' : 'text-amber-900'}`}>Gummi Dragon · Drop to Exit Markers</div>
                <p className={`mt-0.5 text-xs ${isDark ? 'text-amber-100/85' : 'text-amber-950/85'}`}>
                  Clear frosting and blockers beneath each dragon so gravity carries them to the glowing pink exit markers! Locked dragons must be freed from their licorice cage first.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={`font-display text-base font-bold ${headingCls}`}>
                Board Obstacles &amp; Level Targets ({ALL_OBSTACLE_TYPES.length} Types)
              </h3>
              {(obstacleQuery || obstacleCategory !== 'all') && (
                <span className="text-xs font-bold text-cyan-300 tabular-nums">
                  Showing {filteredObstacles.length} of {ALL_OBSTACLE_TYPES.length}
                </span>
              )}
            </div>

            {/* Search & Category Filter Controls */}
            <div className="space-y-2">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={obstacleQuery}
                  onChange={(e) => setObstacleQuery(e.target.value)}
                  placeholder={`Search ${ALL_OBSTACLE_TYPES.length} obstacles (e.g. glaze, ice, truffle, 3 HP)...`}
                  aria-label="Search obstacles"
                  data-testid="guide-obstacle-search"
                  className="w-full rounded-xl border border-cyan-400/25 bg-black/45 py-2 pr-8 pl-9 text-xs font-semibold text-white placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300/40"
                />
                {obstacleQuery && (
                  <button
                    type="button"
                    aria-label="Clear obstacle search"
                    onClick={() => setObstacleQuery('')}
                    className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter obstacles by category">
                {(
                  [
                    { id: 'all', label: `All (${ALL_OBSTACLE_TYPES.length})` },
                    { id: 'solid', label: `Solid (${SOLID_FROST_OBSTACLES.length})` },
                    {
                      id: 'coating',
                      label: `Coatings (${ALL_OBSTACLE_TYPES.filter((o) => getObstacleCategory(o) === 'coating').length})`,
                    },
                    {
                      id: 'special',
                      label: `Locks (${ALL_OBSTACLE_TYPES.filter((o) => getObstacleCategory(o) === 'special').length})`,
                    },
                  ] as const
                ).map((cat) => {
                  const active = obstacleCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (obstacleCategory !== cat.id) soundEngine.playFilterSwitch();
                        setObstacleCategory(cat.id);
                      }}
                      className={`min-h-8 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                        active
                          ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                          : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredObstacles.length === 0 ? (
              <div className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-6 text-center ${cardSurface}`}>
                <p className="text-xs font-semibold text-slate-300">
                  No obstacles matched &ldquo;{obstacleQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setObstacleQuery('');
                    setObstacleCategory('all');
                  }}
                  className="rounded-xl border border-cyan-300/40 bg-cyan-400/15 px-3 py-1 text-xs font-extrabold text-cyan-200 hover:bg-cyan-400/25"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filteredObstacles.map((obs) => {
                  const meta = OBSTACLE_META[obs];
                  const info = OBSTACLE_GUIDE_INFO[obs];
                  return (
                    <div
                      key={obs}
                      className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${cardSurface}`}
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                          isDark
                            ? 'border-white/15 bg-white/10 shadow-inner'
                            : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-100/90 shadow-sm'
                        }`}
                      >
                        <ObstacleIcon
                          obstacle={obs}
                          className="h-9 w-9 drop-shadow-[0_1.5px_2.5px_rgba(15,23,42,0.3)]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`truncate font-bold ${headingCls}`}>{meta.label}</span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                              info.hp === '1 HP'
                                ? isDark
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-emerald-50 text-emerald-700'
                                : isDark
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {info.hp}
                          </span>
                        </div>
                        <p className={`mt-0.5 text-[11px] leading-snug ${bodyCls}`}>{info.hint}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'academy' && (
        <>
          <div className="space-y-2" data-testid="guide-beginner-lessons">
            <h3 className={`font-display text-base font-bold ${headingCls}`}>
              Beginner Curriculum (Levels 1–5)
            </h3>
            <p className={`text-xs ${bodyCls}`}>
              Levels 1–5 introduce core match-3 mechanics with live board spotlights. Replay any unlocked lesson anytime.
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {lessons.map((lesson) => {
                const done = completedSet.has(lesson.levelId);
                const unlocked = lesson.levelId <= highestLevel;
                return (
                  <div
                    key={lesson.levelId}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${cardSurface}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-extrabold text-cyan-300 tabular-nums">
                          Lv {lesson.levelId}
                        </span>
                        <span className={`truncate text-xs font-bold ${headingCls}`}>
                          {lesson.lessonTitle}
                        </span>
                        {done && (
                          <CheckGemIcon className="h-4 w-4 shrink-0" />
                        )}
                      </div>
                      <p className={`mt-0.5 text-[11px] leading-snug ${bodyCls}`}>
                        {lesson.summary}
                      </p>
                    </div>
                    {onPracticeLevel && unlocked && (
                      <button
                        type="button"
                        aria-label={`Practice Level ${lesson.levelId} tutorial`}
                        onClick={() => {
                          soundEngine.playLevelSelect();
                          onPracticeLevel(lesson.levelId);
                        }}
                        className="inline-flex shrink-0 items-center gap-1 min-h-8 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200 transition-colors hover:bg-emerald-500/35"
                      >
                        <PracticeSwipeIcon className="h-3.5 w-3.5" />
                        <span>Practice</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2" data-testid="guide-keyboard-shortcuts">
            <h3 className={`font-display text-base font-bold ${headingCls}`}>
              Keyboard Controls &amp; Shortcuts
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { key: 'Arrows / WASD', desc: 'Move cursor & swap' },
                { key: 'F', desc: 'Unleash Fever Overdrive' },
                { key: '1 – 6', desc: 'Arm Boosters' },
                { key: 'H', desc: 'Highlight Best Move' },
                { key: 'O', desc: 'Toggle Sugar Bot Auto' },
                { key: 'T', desc: 'Cycle Visual Theme' },
                { key: 'M', desc: 'Mute / Unmute Audio' },
                { key: 'P / Esc', desc: 'Pause / Close Modal' },
              ].map((item) => (
                <div
                  key={item.key}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${cardSurface}`}
                >
                  <kbd className="rounded-md border border-cyan-300/40 bg-cyan-950/60 px-2 py-0.5 font-mono text-[11px] font-extrabold text-cyan-200 whitespace-nowrap">
                    {item.key}
                  </kbd>
                  <span className={`text-right text-[11px] font-semibold ${bodyCls}`}>
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </PopupShell>
  );
};
