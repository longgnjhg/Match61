import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  DAILY_CHALLENGE_REWARD,
  ensureDailyChallengeState,
  getActiveDailyChallengeStreak,
  getDailyChallengeLevel,
  isDailyChallengeCompletedToday,
} from '../game/dailyChallenge';
import { useUtcDay } from '../hooks/useUtcDay';
import {
  BASE_LEVEL_COUNT,
  getCampaignSummary,
  getChapterProgress,
  getEndlessLevels,
  getLevelBonusCoins,
  getLevelById,
  getLevelDifficulty,
  getLevelLayoutPreview,
  getLevelMechanicTags,
  getLevelObstaclesSummary,
  getNextRecommendedLevel,
  LEVEL_CHAPTERS,
  LEVELS,
} from '../game/levels';
import {
  buildCustomLevelConfig,
  createDraftFromTemplate,
  FEATURED_STUDIO_TEMPLATE,
  type CustomLevelDraft,
} from '../game/levelStudio';
import { STAR_CHESTS, type StarChestMilestone } from '../game/rewards';
import { RUSH_ARENAS } from '../game/rushMode';
import { soundEngine } from '../game/sound';
import { BOSS_COMBO_BURST_DAMAGE, ensureSugarModeStats, getBossMaxHp, getBossName } from '../game/sugarModes';
import { DEFAULT_VISUAL_THEME } from '../game/themes';
import { MAX_TUTORIAL_LEVEL, type TutorialProgressState } from '../game/tutorial';
import type { DailyChallengeState, LevelConfig, LevelDifficulty, SugarModeStats, VisualThemeId } from '../game/types';
import {
  AcademyCapIcon,
  CalendarBlitzIcon,
  CheckGemIcon,
  CrownBadgeIcon,
  DockMapIcon,
  EndlessInfinityIcon,
  FeverFlameIcon,
  FilterFunnelGemIcon,
  GridViewIcon,
  GuideBookIcon,
  HudStarIcon,
  ObjectiveIcon,
  ObstacleIcon,
  ObstacleShieldGemIcon,
  PadlockGemIcon,
  PathViewIcon,
  PlayGemIcon,
  RestartSwirlIcon,
  RushBoltIcon,
  SugarCoinIcon,
  TreasureChestIcon,
  WorkshopBrushIcon,
} from './GameIcons';
import { PopupShell } from './PopupShell';

/** Endless levels listed at a time. Someone deep into endless mode has thousands. */
const ENDLESS_PAGE = 24;

// Preview the same board the Workshop builds, without allocating a player's draft ID.
const featuredBoard = buildCustomLevelConfig({ ...FEATURED_STUDIO_TEMPLATE, updatedAt: 0 });

type LevelMapFilter = 'all' | 'unlocked' | 'needs-3star' | 'challenge';
type LevelMapLayout = 'path' | 'grid';

const PREVIEW_TONE_CLASSES: Record<string, string> = {
  empty: 'bg-transparent',
  dragon: 'bg-emerald-400 shadow-[0_0_3px_rgba(52,211,153,0.75)]',
  special: 'bg-fuchsia-400 shadow-[0_0_3px_rgba(232,121,249,0.75)]',
  portal: 'bg-cyan-300 shadow-[0_0_5px_rgba(56,242,255,0.95)] ring-[0.5px] ring-white/85',
  ice: 'bg-sky-300',
  chocolate: 'bg-amber-800 ring-[0.5px] ring-amber-400/50',
  meringue: 'bg-teal-300',
  berry: 'bg-rose-400',
  frosting: 'bg-pink-300',
};

const MiniBoardSilhouette: React.FC<{
  level: LevelConfig;
  unlocked: boolean;
  size?: 'sm' | 'md';
}> = React.memo(({ level, unlocked, size = 'sm' }) => {
  const preview = getLevelLayoutPreview(level);
  const cellPx = size === 'md' ? 6 : 4.5;
  const widthPx =
    size === 'md'
      ? Math.max(48, preview.cols * 7.5 + 8)
      : Math.max(36, preview.cols * 6 + 6);
  return (
    <div
      aria-hidden="true"
      className={`grid gap-[1.5px] rounded-lg border p-1 ${
        size === 'sm' ? 'mt-1.5' : ''
      } ${
        unlocked
          ? 'border-white/15 bg-black/35 shadow-inner'
          : 'border-white/5 bg-black/20 opacity-55'
      }`}
      style={{
        gridTemplateColumns: `repeat(${preview.cols}, minmax(0, 1fr))`,
        width: `${widthPx}px`,
      }}
    >
      {preview.cellTones.map((tone, idx) => (
        <span
          key={idx}
          className={`block rounded-[1.5px] ${
            tone === 'tile'
              ? unlocked
                ? 'bg-sky-100/42'
                : 'bg-slate-500/35'
              : PREVIEW_TONE_CLASSES[tone] ?? 'bg-amber-300/90'
          }`}
          style={{ width: `${cellPx}px`, height: `${cellPx}px` }}
        />
      ))}
    </div>
  );
});

const CHAPTER_TRAIL_COLORS = [
  { active: '#38bdf8', glow: 'rgba(56,189,248,0.45)', hillA: 'rgba(56,189,248,0.14)', hillB: 'rgba(244,114,182,0.1)' },
  { active: '#f472b6', glow: 'rgba(244,114,182,0.45)', hillA: 'rgba(244,114,182,0.15)', hillB: 'rgba(192,132,252,0.1)' },
  { active: '#fbbf24', glow: 'rgba(251,191,36,0.45)', hillA: 'rgba(251,191,36,0.15)', hillB: 'rgba(251,146,60,0.1)' },
  { active: '#34d399', glow: 'rgba(52,211,153,0.45)', hillA: 'rgba(52,211,153,0.15)', hillB: 'rgba(45,212,191,0.1)' },
  { active: '#c084fc', glow: 'rgba(192,132,252,0.45)', hillA: 'rgba(192,132,252,0.16)', hillB: 'rgba(99,102,241,0.12)' },
];

// Matches Tailwind's `sm` breakpoint, where five levels fit in a row.
const wideTrailQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(min-width: 640px)')
    : null;

function useWideTrail(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      wideTrailQuery?.addEventListener('change', onChange);
      return () => wideTrailQuery?.removeEventListener('change', onChange);
    },
    () => wideTrailQuery?.matches ?? true,
    () => true,
  );
}

function medallionClass({ unlocked, isCurrent, difficulty, isMastered }: {
  unlocked: boolean;
  isCurrent: boolean;
  difficulty: LevelDifficulty;
  isMastered: boolean;
}): string {
  if (!unlocked) return 'border-white/15 bg-gradient-to-b from-slate-800/90 to-slate-950/95 text-slate-400';
  if (isCurrent) return 'border-amber-200 bg-gradient-to-b from-cyan-400 via-sky-500 to-indigo-600 text-white shadow-[0_6px_0_rgba(30,58,138,0.85),0_0_24px_rgba(56,189,248,0.55)]';
  if (difficulty === 'boss') return 'border-amber-300 bg-gradient-to-b from-amber-400 via-orange-500 to-rose-600 text-white shadow-[0_5px_0_rgba(124,45,18,0.85),0_0_16px_rgba(251,191,36,0.35)]';
  if (difficulty === 'hard') return 'border-rose-300 bg-gradient-to-b from-rose-400 via-pink-500 to-fuchsia-700 text-white shadow-[0_5px_0_rgba(131,24,67,0.85),0_0_14px_rgba(244,63,94,0.3)]';
  if (isMastered) return 'border-emerald-200 bg-gradient-to-b from-emerald-400 via-teal-500 to-emerald-700 text-white shadow-[0_5px_0_rgba(6,78,59,0.85),0_0_14px_rgba(16,185,129,0.32)]';
  return 'border-fuchsia-200/80 bg-gradient-to-b from-violet-400 via-purple-500 to-indigo-700 text-white shadow-[0_5px_0_rgba(49,46,129,0.85)]';
}

/** Where each stop of the phone trail sits across the card, in percent. It winds every six stops. */
const TRAIL_X = [17, 33, 67, 83, 67, 33] as const;
const TRAIL_STEP = 84;
const trailX = (index: number): number => TRAIL_X[index % TRAIL_X.length];

/** The trail from the first stop to the one at `last`, leaving and reaching every stop straight down. */
function trailPath(last: number): string {
  const y = (index: number) => (index + 0.5) * TRAIL_STEP;
  let path = `M ${trailX(0)} ${y(0)}`;
  for (let i = 1; i <= last; i++) {
    const bend = y(i) - TRAIL_STEP / 2;
    path += ` C ${trailX(i - 1)} ${bend}, ${trailX(i)} ${bend}, ${trailX(i)} ${y(i)}`;
  }
  return path;
}

/** Phones: one winding trail, with each level's name and goals in the open space beside its stop. */
const PhoneChapterTrail: React.FC<SagaChapterPathProps> = ({
  chapterId, levels, highestLevel, currentLevelId, levelStars, tutorialCompletedLevels,
  onPreviewLevel, onSelectLevel,
}) => {
  const palette = CHAPTER_TRAIL_COLORS[(chapterId - 1) % CHAPTER_TRAIL_COLORS.length];
  const height = levels.length * TRAIL_STEP;
  const isUnlocked = (id: number) => id <= highestLevel || id === currentLevelId;
  const lastUnlocked = levels.findLastIndex((lvl) => isUnlocked(lvl.id));
  // Goal icons are many small shapes: drawn for every chapter, they made the map slow to open.
  const here = levels.some((lvl) => lvl.id === currentLevelId);

  return (
    <div className="relative -mx-2" style={{ height }} data-testid={`saga-path-ch-${chapterId}`}>
      <svg
        aria-hidden="true"
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
        strokeLinecap="round"
      >
        <path d={trailPath(levels.length - 1)} stroke="rgba(0,0,0,0.3)" strokeWidth="16" vectorEffect="non-scaling-stroke" />
        <path d={trailPath(levels.length - 1)} stroke="rgba(255,255,255,0.22)" strokeWidth="6" strokeDasharray="2 12" vectorEffect="non-scaling-stroke" />
      </svg>
      {lastUnlocked > 0 && (
        <svg
          aria-hidden="true"
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className={`pointer-events-none absolute inset-0 h-full w-full ${here ? 'animate-trail-flow-down' : ''}`}
          fill="none"
          strokeLinecap="round"
        >
          <path d={trailPath(lastUnlocked)} stroke={palette.active} strokeWidth="8" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {levels.map((lvl, index) => {
        const unlocked = isUnlocked(lvl.id);
        const isCurrent = lvl.id === currentLevelId;
        const difficulty = getLevelDifficulty(lvl);
        const stars = levelStars[String(lvl.id)] ?? 0;
        const x = trailX(index);
        const labelOnRight = x < 50;
        const size = difficulty === 'boss' ? 64 : 52;
        return (
          <button
            key={lvl.id}
            type="button"
            data-current-level={isCurrent ? 'true' : undefined}
            data-difficulty={difficulty}
            disabled={!unlocked}
            onFocus={() => onPreviewLevel(lvl)}
            onClick={() => {
              soundEngine.playLevelSelect();
              onSelectLevel(lvl.id);
            }}
            className={`absolute flex items-center gap-2.5 rounded-2xl transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none ${
              labelOnRight ? 'right-0 text-left' : 'left-0 flex-row-reverse text-right'
            } ${unlocked ? 'cursor-pointer active:scale-97' : 'cursor-not-allowed'}`}
            style={{
              top: index * TRAIL_STEP,
              height: TRAIL_STEP,
              [labelOnRight ? 'left' : 'right']: `calc(${labelOnRight ? x : 100 - x}% - ${size / 2}px)`,
            }}
          >
            <span
              className={`relative flex shrink-0 items-center justify-center rounded-full border-2 ${
                isCurrent ? 'animate-trail-arrive' : ''
              } ${medallionClass({
                unlocked, isCurrent, difficulty, isMastered: stars >= 3,
              })}`}
              style={{ width: size, height: size }}
            >
              <span aria-hidden="true" className={`absolute inset-x-2 top-1 h-3 rounded-full ${unlocked ? 'bg-white/35' : 'bg-white/10'}`} />
              {isCurrent && (
                <span aria-hidden="true" className="animate-saga-beacon absolute -inset-1.5 rounded-full border-2 border-dashed border-amber-300/90" />
              )}
              {difficulty === 'boss' && (
                <CrownBadgeIcon className="absolute -top-3.5 left-1/2 h-5 w-5 -translate-x-1/2" />
              )}
              <span className="relative font-display text-lg font-extrabold tabular-nums drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.45)]">
                {lvl.id}
              </span>
              {!unlocked && <PadlockGemIcon className="absolute -right-1 -bottom-1 h-4.5 w-4.5" />}
              {unlocked && tutorialCompletedLevels?.includes(lvl.id) && lvl.id <= MAX_TUTORIAL_LEVEL && (
                <CheckGemIcon className="absolute -right-1 -bottom-1 h-4.5 w-4.5" />
              )}
            </span>

            <span className={`flex min-w-0 flex-col gap-0.5 ${labelOnRight ? 'items-start' : 'items-end'}`}>
              <span className={`line-clamp-2 text-xs leading-tight font-bold ${unlocked ? 'text-white' : 'text-slate-300/80'}`}>
                {lvl.name.replace(/^(?:Boss|Hard) · /, '')}
              </span>
              <span className={`flex items-center gap-1.5 text-[11px] font-bold tabular-nums ${unlocked ? 'text-slate-200/90' : 'text-slate-400'}`}>
                {difficulty === 'boss' && <span className="text-amber-300">Boss</span>}
                {difficulty === 'hard' && <span className="text-rose-300">Hard</span>}
                {lvl.moves} moves
              </span>
              {here && stars === 0 ? (
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-white/85 tabular-nums">
                  {lvl.objectives.map((goal) => (
                    <span key={goal.id} className="inline-flex items-center gap-0.5">
                      <ObjectiveIcon kind={goal.kind} className="h-4 w-4" />
                      {goal.target}
                    </span>
                  ))}
                </span>
              ) : (
                unlocked && (
                  <span className="flex items-center gap-0.5" role="img" aria-label={`${stars} of 3 stars`}>
                    {[1, 2, 3].map((s) => (
                      <HudStarIcon key={s} filled={s <= stars} isDark className="h-3.5 w-3.5" />
                    ))}
                  </span>
                )
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

interface SagaChapterPathProps {
  chapterId: number;
  levels: LevelConfig[];
  highestLevel: number;
  currentLevelId: number;
  levelStars: Record<string, number>;
  tutorialCompletedLevels?: number[];
  onPreviewLevel: (lvl: LevelConfig) => void;
  onSelectLevel: (levelId: number) => void;
}

/** Wide screens: rows of five on a winding trail, every other row running right to left. */
const WideChapterTrail: React.FC<SagaChapterPathProps> = ({
  chapterId,
  levels,
  highestLevel,
  currentLevelId,
  levelStars,
  tutorialCompletedLevels,
  onPreviewLevel,
  onSelectLevel,
}) => {
  const palette = CHAPTER_TRAIL_COLORS[(chapterId - 1) % CHAPTER_TRAIL_COLORS.length];
  const perRow = 5;
  const rows: LevelConfig[][] = [];
  for (let i = 0; i < levels.length; i += perRow) {
    rows.push(levels.slice(i, i + perRow));
  }
  const here = levels.some((lvl) => lvl.id === currentLevelId);

  return (
    <div className="relative space-y-2 pt-1 pb-1" data-testid={`saga-path-ch-${chapterId}`}>
      {rows.map((rowLevels, rowIdx) => {
        const reversed = rowIdx % 2 === 1;
        const displayLevels = reversed ? [...rowLevels].reverse() : rowLevels;
        const hasNextRow = rowIdx < rows.length - 1;
        const nextRowFirst = hasNextRow ? rows[rowIdx + 1][0] : null;
        const turnUnlocked =
          nextRowFirst !== null &&
          (nextRowFirst.id <= highestLevel || nextRowFirst.id === currentLevelId);

        // Compute horizontal path fill % for this row
        const unlockedCount = rowLevels.filter(
          (l) => l.id <= highestLevel || l.id === currentLevelId,
        ).length;
        const rowFillRatio =
          rowLevels.length <= 1
            ? unlockedCount > 0
              ? 1
              : 0
            : Math.max(0, Math.min(1, (unlockedCount - 1) / (rowLevels.length - 1)));

        return (
          <div key={rowIdx} className="relative">
            {/* Horizontal curved candy trail connecting nodes across the row */}
            {displayLevels.length > 1 && (
              <svg
                aria-hidden="true"
                viewBox="0 0 500 44"
                preserveAspectRatio="none"
                className="pointer-events-none absolute top-[20px] right-[8%] left-[8%] z-0 h-11 w-[84%]"
              >
                <path
                  d={
                    reversed
                      ? 'M 495 22 C 420 6, 360 38, 250 22 C 140 6, 80 38, 5 22'
                      : 'M 5 22 C 80 6, 140 38, 250 22 C 360 6, 420 38, 495 22'
                  }
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray="10 9"
                />
                {rowFillRatio > 0 && (
                  <path
                    d={
                      reversed
                        ? 'M 495 22 C 420 6, 360 38, 250 22 C 140 6, 80 38, 5 22'
                        : 'M 5 22 C 80 6, 140 38, 250 22 C 360 6, 420 38, 495 22'
                    }
                    fill="none"
                    stroke={palette.active}
                    strokeWidth="6"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray={`${Math.round(rowFillRatio * 100)} 100`}
                    className={here ? 'animate-trail-flow' : undefined}
                    style={{ animationDelay: `${0.25 + rowIdx * 0.45}s`, filter: `drop-shadow(0 0 6px ${palette.glow})` }}
                  />
                )}
              </svg>
            )}

            {/* Turn to the next row, bowing around the outside of the level's name */}
            {hasNextRow && (
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className={`pointer-events-none absolute top-[34px] z-0 h-[calc(100%+8px)] w-7 overflow-visible ${
                  here && turnUnlocked ? 'animate-trail-turn' : ''
                } ${
                  reversed ? 'left-[calc(10%-54px)] -scale-x-100' : 'right-[calc(10%-54px)]'
                }`}
              >
                <path
                  d="M 0 0 C 130 4, 130 96, 0 100"
                  fill="none"
                  stroke={turnUnlocked ? palette.active : 'rgba(255,255,255,0.16)'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={turnUnlocked ? undefined : '10 9'}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}

            <div className="relative z-10 grid grid-cols-5 gap-2">
              {displayLevels.map((lvl, idx) => {
                const unlocked = lvl.id <= highestLevel || lvl.id === currentLevelId;
                const stars = levelStars[String(lvl.id)] ?? 0;
                const isCurrent = lvl.id === currentLevelId;
                const difficulty = getLevelDifficulty(lvl);
                const isMastered = stars >= 3;
                const isAcademyDone =
                  lvl.id <= MAX_TUTORIAL_LEVEL &&
                  Boolean(tutorialCompletedLevels?.includes(lvl.id));
                // Gentle vertical undulation on desktop so nodes sit naturally along the winding wave
                const waveOffsetClass =
                  idx % 2 === 1 ? 'translate-y-1.5' : '-translate-y-0.5';

                const medallionBg = medallionClass({ unlocked, isCurrent, difficulty, isMastered });

                return (
                  <div
                    key={lvl.id}
                    className={`flex flex-col items-center ${waveOffsetClass}`}
                  >
                    <button
                      type="button"
                      data-current-level={isCurrent ? 'true' : undefined}
                      data-difficulty={difficulty}
                      disabled={!unlocked}
                      onMouseEnter={() => onPreviewLevel(lvl)}
                      onFocus={() => onPreviewLevel(lvl)}
                      onClick={() => {
                        soundEngine.playLevelSelect();
                        onSelectLevel(lvl.id);
                      }}
                      className={`group relative flex w-full max-w-[104px] flex-col items-center rounded-2xl px-1.5 pt-2 pb-1.5 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                        unlocked
                          ? 'cursor-pointer hover:-translate-y-1 active:scale-95'
                          : 'cursor-not-allowed opacity-75'
                      }`}
                    >
                      {/* Current-level orbiting golden beacon & NEXT tag */}
                      {isCurrent && (
                        <>
                          <span
                            aria-hidden="true"
                            className="animate-saga-beacon pointer-events-none absolute top-0.5 h-[62px] w-[62px] rounded-full border-2 border-dashed border-amber-300/90"
                          />
                          <span className="animate-badge-pop absolute -top-2.5 z-20 rounded-full border border-amber-200 bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-950 uppercase shadow-[0_2px_8px_rgba(251,191,36,0.65)]">
                            Next
                          </span>
                        </>
                      )}

                      {/* Floating golden crown crest above Boss medallions */}
                      {!isCurrent && difficulty === 'boss' && (
                        <span
                          aria-hidden="true"
                          className="animate-boss-crown pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_2px_6px_rgba(251,191,36,0.75)]"
                        >
                          <CrownBadgeIcon className="h-4.5 w-4.5" />
                        </span>
                      )}

                      {/* Difficulty crest on top-right of medallion */}
                      {!isCurrent && (difficulty === 'boss' || difficulty === 'hard') && (
                        <span
                          className={`absolute top-0 right-1 z-20 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-black tracking-wider uppercase shadow-sm ${
                            difficulty === 'boss'
                              ? 'border-amber-100 bg-amber-400 text-amber-950'
                              : 'border-rose-200 bg-rose-500 text-white'
                          }`}
                        >
                          {difficulty === 'boss' ? 'Boss' : 'Hard'}
                        </span>
                      )}

                      {/* Sculpted 3D Jewel Medallion */}
                      <div
                        className={`relative flex h-13 w-13 items-center justify-center rounded-full border-2 transition-transform duration-150 group-hover:scale-105 ${medallionBg}`}
                      >
                        {/* Glossy top dome highlight */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-2 top-1 h-3 rounded-full bg-white/35"
                        />
                        {unlocked ? (
                          <span className="relative z-10 font-display text-lg font-extrabold tracking-tight tabular-nums drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.45)]">
                            {lvl.id}
                          </span>
                        ) : (
                          <div className="relative z-10 flex flex-col items-center">
                            <PadlockGemIcon className="h-4 w-4 opacity-80" />
                            <span className="text-[10px] font-extrabold leading-none tabular-nums">
                              {lvl.id}
                            </span>
                          </div>
                        )}
                        {isAcademyDone && unlocked && (
                          <span
                            title="Academy lesson mastered"
                            className="absolute -bottom-1 -right-1 z-20 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-slate-950/90 ring-1 ring-emerald-300"
                          >
                            <CheckGemIcon className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>

                      {/* 3-Star Arch Crown beneath medallion */}
                      <div className="mt-1.5 flex items-center justify-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <HudStarIcon
                            key={s}
                            filled={s <= stars}
                            isDark
                            className={`${s === 2 ? '-translate-y-0.5 h-4 w-4' : 'h-3.5 w-3.5'}`}
                          />
                        ))}
                      </div>

                      {/* Stage Name + Move Count */}
                      <span
                        className={`mt-0.5 line-clamp-3 min-h-[2lh] w-full max-w-[84px] text-center text-[10px] leading-tight font-bold text-balance ${
                          unlocked ? 'text-white/95' : 'text-slate-400'
                        }`}
                      >
                        {/* The badge above already says Boss or Hard */}
                        {isCurrent ? lvl.name : lvl.name.replace(/^(?:Boss|Hard) · /, '')}
                      </span>
                      <span className="text-[10px] font-bold text-slate-300/75 tabular-nums">
                        {lvl.moves} moves
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const SagaChapterPath: React.FC<SagaChapterPathProps> = (props) =>
  useWideTrail() ? <WideChapterTrail {...props} /> : <PhoneChapterTrail {...props} />;

interface LevelMapModalProps {
  highestLevel: number;
  currentLevelId: number;
  totalStars: number;
  levelStars: Record<string, number>;
  levelBestScores?: Record<string, number>;
  claimedStarChests: number[];
  dailyChallengeState?: DailyChallengeState;
  savedCustomLevels?: CustomLevelDraft[];
  rushBestScore?: number;
  rushBestWave?: number;
  sugarModeStats?: SugarModeStats;
  visualTheme?: VisualThemeId;
  tutorialProgress?: TutorialProgressState;
  onToggleTutorials?: () => void;
  onResetTutorials?: () => void;
  onClaimStarChest: (chestId: number) => StarChestMilestone | null;
  onStartDailyChallenge: () => void;
  onStartRush?: () => void;
  onStartBoss?: () => void;
  onStartDuel?: () => void;
  onStartZen?: () => void;
  onSelectRushArena?: (index: number) => void;
  onOpenStudio?: () => void;
  onPlayCustomLevel?: (draft: CustomLevelDraft) => void;
  onSelectLevel: (levelId: number, replayTutorial?: boolean) => void;
  onClose: () => void;
}

export const LevelMapModal: React.FC<LevelMapModalProps> = ({
  highestLevel,
  currentLevelId,
  totalStars,
  levelStars,
  levelBestScores,
  claimedStarChests,
  dailyChallengeState,
  savedCustomLevels = [],
  rushBestScore = 0,
  rushBestWave = 1,
  sugarModeStats,
  visualTheme = DEFAULT_VISUAL_THEME,
  tutorialProgress,
  onToggleTutorials,
  onResetTutorials,
  onClaimStarChest,
  onStartDailyChallenge,
  onStartRush,
  onStartBoss,
  onStartDuel,
  onStartZen,
  onSelectRushArena,
  onOpenStudio,
  onPlayCustomLevel,
  onSelectLevel,
  onClose,
}) => {
  const modeStats = ensureSugarModeStats(sugarModeStats);
  const isDark = true;
  const [recentChest, setRecentChest] = useState<StarChestMilestone | null>(null);
  const [levelFilter, setLevelFilter] = useState<LevelMapFilter>('all');
  const [mapLayout, setMapLayout] = useState<LevelMapLayout>('path');
  const today = useUtcDay();
  const dailyLevel = useMemo(() => getDailyChallengeLevel(today), [today]);
  const dcState = ensureDailyChallengeState(dailyChallengeState);
  const dailyStreak = getActiveDailyChallengeStreak(dcState);
  const dailyDoneToday = isDailyChallengeCompletedToday(dcState);
  const dailyBestToday = dcState.bestScores[dailyLevel.dailyDateKey ?? ''] ?? 0;
  const maxEndlessId = Math.max(BASE_LEVEL_COUNT + 1, highestLevel, currentLevelId);
  const [endlessShown, setEndlessShown] = useState(ENDLESS_PAGE);

  const campaignSummary = useMemo(
    () => getCampaignSummary(highestLevel, levelStars),
    [highestLevel, levelStars],
  );
  const recommendedTarget = useMemo(
    () => getNextRecommendedLevel(highestLevel, currentLevelId, levelStars),
    [highestLevel, currentLevelId, levelStars],
  );
  const [spotlightLevel, setSpotlightLevel] = useState<LevelConfig>(() =>
    getLevelById(recommendedTarget.levelId),
  );
  const handcraftedStars = campaignSummary.handcraftedStars;
  const maxHandcraftedStars = campaignSummary.maxHandcraftedStars;

  useEffect(() => {
    setSpotlightLevel(getLevelById(recommendedTarget.levelId));
  }, [recommendedTarget.levelId]);

  const matchesLevelFilter = (lvl: LevelConfig): boolean => {
    const unlocked = lvl.id <= highestLevel || lvl.id === currentLevelId;
    const stars = levelStars[String(lvl.id)] ?? 0;
    const difficulty = getLevelDifficulty(lvl);
    if (levelFilter === 'unlocked') return unlocked;
    if (levelFilter === 'needs-3star') return unlocked && stars < 3;
    if (levelFilter === 'challenge') return difficulty === 'hard' || difficulty === 'boss';
    return true;
  };
  const visibleCampaignCount = useMemo(
    () => LEVELS.filter(matchesLevelFilter).length,
    [levelFilter, highestLevel, currentLevelId, levelStars],
  );
  const { levels: endlessLevels, hasEarlier: hasEarlierEndless } = useMemo(
    () => getEndlessLevels(maxEndlessId, endlessShown, matchesLevelFilter, currentLevelId),
    [maxEndlessId, endlessShown, levelFilter, highestLevel, currentLevelId, levelStars],
  );
  const scrollToChapter = (chapterAnchor: string) => {
    soundEngine.playFilterSwitch();
    if (levelFilter !== 'all') {
      setLevelFilter('all');
    }
    window.setTimeout(() => {
      const target = document.querySelector(`[data-chapter-anchor="${chapterAnchor}"]`);
      target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 30);
  };
  const claimedSet = new Set(claimedStarChests);
  const claimableChestsCount = STAR_CHESTS.filter(
    (c) => totalStars >= c.starsRequired && !claimedSet.has(c.id),
  ).length;
  const nextChest =
    STAR_CHESTS.find((c) => !claimedSet.has(c.id)) ?? STAR_CHESTS[STAR_CHESTS.length - 1];
  const trackPct = Math.min(100, Math.round((totalStars / 60) * 100));

  const handleOpenChest = (chestId: number) => {
    const claimed = onClaimStarChest(chestId);
    if (claimed) setRecentChest(claimed);
  };

  // Open on the player's own level at once. Gliding there from the top passed a whole campaign.
  useLayoutEffect(() => {
    if (currentLevelId <= 5) return;
    document
      .querySelector('[data-current-level="true"]')
      ?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [currentLevelId]);

  // On phones the chapters are one scrolling row, so bring the player's own chapter into view.
  const chapterNavRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const nav = chapterNavRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && current) nav.scrollLeft = current.offsetLeft - 48;
  }, [currentLevelId]);

  const spotlightUnlocked =
    spotlightLevel.id <= highestLevel || spotlightLevel.id === currentLevelId;
  const spotlightStars = levelStars[String(spotlightLevel.id)] ?? 0;
  const spotlightBestScore = levelBestScores?.[String(spotlightLevel.id)] ?? 0;
  const spotlightDifficulty = getLevelDifficulty(spotlightLevel);
  const spotlightBonusCoins = getLevelBonusCoins(spotlightLevel);
  const spotlightObstacles = useMemo(
    () => getLevelObstaclesSummary(spotlightLevel),
    [spotlightLevel],
  );

  return (
    <PopupShell
      ariaLabel="Level Map"
      title="Level Map"
      titleAddon={
        <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-900 tabular-nums shadow-sm sm:px-2 sm:text-xs">
          <HudStarIcon filled className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          {handcraftedStars}/{maxHandcraftedStars}
        </span>
      }
      subtitle={`${BASE_LEVEL_COUNT} levels, then endless`}
      icon={<DockMapIcon className="h-6 w-6 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.2)] sm:h-7 sm:w-7" />}
      accent="rose"
      visualTheme={visualTheme}
      maxWidthClass="max-w-2xl"
      maxHeightClass="max-h-[88dvh]"
      closeLabel="Close level map"
      bodyClassName="flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:space-y-4 sm:p-5"
      subHeader={
        <div className="neon-scroll flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-black/25 px-3.5 py-2 sm:px-5">
          <button
            type="button"
            data-testid="map-jump-current-btn"
            onClick={() => {
              soundEngine.playFilterSwitch();
              if (levelFilter !== 'all') setLevelFilter('all');
              window.setTimeout(() => {
                document
                  .querySelector('[data-current-level="true"]')
                  ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }, 30);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2.5 min-h-[34px] py-1 text-[11px] font-extrabold text-emerald-100 tabular-nums transition-colors hover:bg-emerald-500/30 whitespace-nowrap"
          >
            <PlayGemIcon className="h-3 w-3" />
            <span>Current Lv {currentLevelId}</span>
          </button>
          <button
            type="button"
            data-testid="map-jump-levels-btn"
            onClick={() => scrollToChapter('chapter-1')}
            className="shrink-0 rounded-lg border border-cyan-400/40 bg-cyan-500/20 px-2.5 min-h-[34px] py-1 text-[11px] font-extrabold text-cyan-100 transition-colors hover:bg-cyan-500/30 whitespace-nowrap"
          >
            Levels 1–{BASE_LEVEL_COUNT}
          </button>
          <button
            type="button"
            data-testid="map-jump-special-modes-btn"
            onClick={() => scrollToChapter('special-modes')}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-pink-400/40 bg-pink-500/20 px-2.5 min-h-[34px] py-1 text-[11px] font-extrabold text-pink-100 transition-colors hover:bg-pink-500/30 whitespace-nowrap"
          >
            <RushBoltIcon className="h-3.5 w-3.5" />
            <span>Special Modes ↓</span>
          </button>
          <button
            type="button"
            data-testid="map-jump-chests-btn"
            onClick={() => {
              soundEngine.playFilterSwitch();
              document
                .querySelector('[aria-label="Star Treasure Chests"]')
                ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
            }}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 min-h-[34px] py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
              claimableChestsCount > 0
                ? 'border-amber-300 bg-amber-400/25 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.35)] hover:bg-amber-400/35'
                : 'border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            <TreasureChestIcon className="h-3.5 w-3.5" />
            <span>Star Chests</span>
            {claimableChestsCount > 0 && (
              <span className="rounded bg-amber-300 px-1 py-0.2 text-[10px] font-black text-slate-950 tabular-nums">
                {claimableChestsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => scrollToChapter('endless')}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-fuchsia-400/35 bg-fuchsia-500/15 px-2.5 min-h-[34px] py-1 text-[11px] font-bold text-fuchsia-200 transition-colors hover:bg-fuchsia-500/25 whitespace-nowrap"
          >
            <EndlessInfinityIcon className="h-3.5 w-3.5" />
            <span>Endless Mode</span>
          </button>
        </div>
      }
      headerRight={
        <button
          type="button"
          onClick={() => {
            soundEngine.playLevelSelect();
            onSelectLevel(recommendedTarget.levelId);
          }}
          className="candy-btn-green inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1.5 font-display text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs"
        >
          <PlayGemIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>{recommendedTarget.label}</span>
        </button>
      }
      onClose={onClose}
    >
      {/* Live Interactive Stage Spotlight Bar (updates when hovering/focusing any Saga Path node) */}
      {mapLayout === 'path' && visibleCampaignCount > 0 && (
        <section
          aria-label="Selected Stage Preview"
          data-testid="map-stage-spotlight"
          className="relative overflow-hidden rounded-2xl border-2 border-cyan-300/40 bg-gradient-to-r from-[#13193f] via-[#1c1a4b] to-[#13294b] p-2.5 text-white shadow-[0_10px_28px_rgba(4,9,28,0.55)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <MiniBoardSilhouette level={spotlightLevel} unlocked={spotlightUnlocked} size="md" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-base font-extrabold text-white tabular-nums">
                    Lv {spotlightLevel.id} · {spotlightLevel.name}
                  </span>
                  {(spotlightDifficulty === 'boss' || spotlightDifficulty === 'hard') && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                        spotlightDifficulty === 'boss'
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {spotlightDifficulty}
                    </span>
                  )}
                  <span className="rounded-md bg-white/12 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-200 tabular-nums">
                    {spotlightLevel.moves} moves
                  </span>
                  {spotlightLevel.portals && spotlightLevel.portals.length > 0 && (
                    <span
                      data-testid="map-spotlight-portals"
                      className="rounded-md border border-cyan-300/45 bg-cyan-400/20 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-100"
                    >
                      Warp Portals ×{spotlightLevel.portals.length}
                    </span>
                  )}
                  {spotlightBonusCoins > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-300 tabular-nums">
                      <SugarCoinIcon className="h-3.5 w-3.5" />+{spotlightBonusCoins}
                    </span>
                  )}
                  {spotlightBestScore > 0 && (
                    <span
                      data-testid="map-spotlight-best"
                      className="rounded-md border border-emerald-400/40 bg-emerald-500/18 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-200 tabular-nums"
                    >
                      Best {spotlightBestScore.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {spotlightLevel.objectives.slice(0, 3).map((obj) => (
                    <span
                      key={obj.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-100 tabular-nums"
                    >
                      <ObjectiveIcon kind={obj.kind} className="h-3.5 w-3.5" />
                      <span>{obj.label}</span>
                      <span className="text-amber-200">×{obj.target}</span>
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-0.5 pl-1">
                    {[1, 2, 3].map((s) => (
                      <HudStarIcon key={s} filled={s <= spotlightStars} isDark className="h-3.5 w-3.5" />
                    ))}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!spotlightUnlocked}
              onClick={() => {
                soundEngine.playLevelSelect();
                onSelectLevel(spotlightLevel.id);
              }}
              className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs font-bold whitespace-nowrap transition-transform ${
                spotlightUnlocked
                  ? spotlightLevel.id === recommendedTarget.levelId
                    ? 'border border-emerald-300/55 bg-emerald-500/18 text-emerald-100 hover:bg-emerald-500/30 active:scale-95'
                    : 'candy-btn-green'
                  : 'cursor-not-allowed border border-white/15 bg-white/10 text-slate-400'
              }`}
            >
              {spotlightUnlocked ? (
                <>
                  <PlayGemIcon className="h-4 w-4" />
                  <span>Play Lv {spotlightLevel.id}</span>
                </>
              ) : (
                <>
                  <PadlockGemIcon className="h-4 w-4" />
                  <span>Locked</span>
                </>
              )}
            </button>
          </div>

          {/* Obstacles Present on This Stage (visual obstacle guide + clear rules) */}
          {spotlightObstacles.length > 0 && (
            <div
              data-testid="map-spotlight-obstacles"
              className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/12 pt-2"
            >
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-sky-200/90 uppercase">
                <ObstacleShieldGemIcon className="h-3.5 w-3.5" />
                <span>Board Obstacles:</span>
              </span>
              {spotlightObstacles.slice(0, 4).map((item) => (
                <span
                  key={item.obstacle}
                  title={item.ruleDetail}
                  className={`animate-obstacle-chip-in inline-flex items-center gap-1.5 rounded-xl border px-2 py-0.5 text-[10px] font-bold ${
                    item.mode === 'trap'
                      ? 'border-rose-400/45 bg-rose-950/55 text-rose-100'
                      : item.maxLayers >= 2
                        ? 'border-sky-300/40 bg-sky-950/55 text-sky-100'
                        : 'border-white/18 bg-white/8 text-slate-100'
                  }`}
                >
                  <ObstacleIcon obstacle={item.obstacle} className="h-4 w-4 shrink-0" />
                  <span className="font-extrabold">{item.label}</span>
                  {item.maxLayers >= 2 && (
                    <span className="rounded bg-amber-400/25 px-1 text-[10px] font-black text-amber-200 tabular-nums">
                      {item.maxLayers} HP
                    </span>
                  )}
                  <span className="text-[10px] font-semibold opacity-75">
                    · {item.ruleShort}
                  </span>
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Campaign Mastery, Filter, Layout Switcher & Chapter Quick-Jump Bar */}
      <section
        aria-label="Campaign Level Filters"
        data-testid="map-filter-bar"
        className="flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs sm:gap-2 sm:px-3.5 sm:py-2 text-slate-100"
      >
        <div className="flex items-center justify-between gap-2 sm:flex-wrap">
          <div className="neon-scroll flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto sm:flex-wrap">
            <span className="mr-1 hidden sm:inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-300">
              <FilterFunnelGemIcon className="h-4 w-4" />
              View:
            </span>
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unlocked', label: 'Unlocked' },
                { id: 'needs-3star', label: 'Needs 3★' },
                { id: 'challenge', label: 'Boss / Hard' },
              ] as const
            ).map((tab) => {
              const active = levelFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setLevelFilter(tab.id);
                    soundEngine.playFilterSwitch();
                  }}
                  className={`shrink-0 rounded-lg border px-2.5 min-h-[34px] py-1 text-[11px] font-extrabold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    active
                      ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100 shadow-sm'
                      : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/12'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Segmented Saga Path vs Compact Grid Switcher */}
            <div
              role="group"
              aria-label="Map layout mode"
              className="inline-flex items-center rounded-xl border border-white/15 bg-black/35 p-0.5"
            >
              <button
                type="button"
                data-testid="map-layout-path-btn"
                aria-pressed={mapLayout === 'path'}
                onClick={() => {
                  setMapLayout('path');
                  soundEngine.playFilterSwitch();
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 min-h-[36px] min-w-[36px] py-1 text-[11px] font-extrabold transition-colors ${
                  mapLayout === 'path'
                    ? 'bg-gradient-to-r from-fuchsia-500/80 to-cyan-500/80 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <PathViewIcon className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only">Saga Path</span>
              </button>
              <button
                type="button"
                data-testid="map-layout-grid-btn"
                aria-pressed={mapLayout === 'grid'}
                onClick={() => {
                  setMapLayout('grid');
                  soundEngine.playFilterSwitch();
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 min-h-[36px] min-w-[36px] py-1 text-[11px] font-extrabold transition-colors ${
                  mapLayout === 'grid'
                    ? 'bg-gradient-to-r from-fuchsia-500/80 to-cyan-500/80 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <GridViewIcon className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only">Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mastery Summary & Chapter Quick-Jump Strip */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-1.5">
          <nav
            ref={chapterNavRef}
            aria-label="Jump to chapter"
            data-testid="map-chapter-jump"
            className="neon-scroll relative flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto sm:flex-wrap"
          >
            <span className="mr-0.5 hidden sm:inline text-[11px] font-bold text-slate-400">Chapters:</span>
            {LEVEL_CHAPTERS.map((ch) => {
              const prog = getChapterProgress(ch, highestLevel, levelStars);
              const isCurrent = currentLevelId >= ch.startId && currentLevelId <= ch.endId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  aria-current={isCurrent ? 'location' : undefined}
                  onClick={() => scrollToChapter(`chapter-${ch.id}`)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 min-h-[34px] py-1 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:pointer-fine:min-h-[28px] sm:px-1.5 sm:py-0.5 sm:text-[10.5px] ${
                    prog.mastered
                      ? 'border-amber-300/65 bg-amber-500/18 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)] hover:bg-amber-500/28'
                      : isCurrent
                        ? 'border-emerald-300/70 bg-emerald-500/25 text-emerald-50 hover:bg-emerald-500/35'
                        : 'border-white/12 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/12'
                  }`}
                >
                  {prog.mastered && <CrownBadgeIcon className="h-3.5 w-3.5 shrink-0" />}
                  <span>Ch {ch.id}</span>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className={prog.mastered ? 'text-amber-300' : 'text-slate-400'}>
                    {prog.completedLevels}/{prog.totalLevels}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => scrollToChapter('endless')}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-fuchsia-400/25 bg-fuchsia-500/12 px-2 min-h-[34px] py-1 text-[11px] font-bold whitespace-nowrap text-fuchsia-200 transition-colors hover:bg-fuchsia-500/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300 sm:pointer-fine:min-h-[28px] sm:px-1.5 sm:py-0.5 sm:text-[10.5px]"
            >
              <span>Endless</span>
            </button>
          </nav>

          <div className="hidden items-center gap-2 text-[11px] font-bold text-slate-300 tabular-nums sm:flex">
            <span>
              3★ Mastery:{' '}
              <strong className="text-amber-300">
                {campaignSummary.threeStarCampaignLevels}/{BASE_LEVEL_COUNT}
              </strong>
            </span>
            {campaignSummary.nextNeedsThreeStarLevelId && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playLevelSelect();
                  onSelectLevel(campaignSummary.nextNeedsThreeStarLevelId!);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300/60 bg-amber-500/20 px-2 min-h-[34px] py-1 text-[10px] font-extrabold whitespace-nowrap text-amber-200 transition-colors hover:bg-amber-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <PlayGemIcon className="h-3 w-3" />
                3★ Lv {campaignSummary.nextNeedsThreeStarLevelId}
              </button>
            )}
          </div>
        </div>
      </section>

      {visibleCampaignCount === 0 && endlessLevels.length === 0 && (
        <div
          data-testid="map-empty-filter"
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/15 bg-slate-900/65 px-4 py-8 text-center text-slate-200"
        >
          <p className="font-display text-base font-bold text-white">No levels match this filter yet</p>
          <p className="text-xs text-slate-300">
            {levelFilter === 'needs-3star'
              ? 'Every unlocked level already has 3 stars — awesome mastery!'
              : 'Try switching back to All levels to explore every stage.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setLevelFilter('all');
              soundEngine.playFilterSwitch();
            }}
            className="mt-1 rounded-xl border border-cyan-300/60 bg-cyan-500/20 px-3.5 py-1.5 text-xs font-extrabold text-cyan-100 transition-colors hover:bg-cyan-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Show All Levels
          </button>
        </div>
      )}

      {LEVEL_CHAPTERS.map((sec) => {
        const allChapterLevels = LEVELS.filter(
          (l) => l.id >= sec.startId && l.id <= sec.endId,
        );
        const chapterLevels = allChapterLevels.filter(matchesLevelFilter);
        if (chapterLevels.length === 0) return null;
        const chapProg = getChapterProgress(sec, highestLevel, levelStars);
        const trailPal = CHAPTER_TRAIL_COLORS[(sec.id - 1) % CHAPTER_TRAIL_COLORS.length];

        return (
          <section
            key={sec.title}
            data-chapter-anchor={`chapter-${sec.id}`}
            className={`relative overflow-hidden rounded-2xl border p-4 ${isDark ? sec.darkAccent : sec.accent}`}
          >
            {/* Subtle Kingdom Vista rolling candy-hill silhouette */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 90"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 top-0 h-20 w-full opacity-90"
            >
              <path
                d="M0 70 Q130 10 270 55 T600 35 L600 0 L0 0 Z"
                fill={trailPal.hillA}
              />
              <path
                d="M0 48 Q190 88 380 34 T600 62 L600 0 L0 0 Z"
                fill={trailPal.hillB}
              />
            </svg>

            <div className="relative z-10 mb-2 flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-white/20 bg-black/35 px-2 py-0.5 text-[10px] font-black tracking-wider text-white/90 uppercase tabular-nums">
                    Chapter {sec.id} · Lv {sec.startId}–{sec.endId}
                  </span>
                  <h3 className="font-display text-lg leading-tight font-bold">
                    {sec.title.replace(/^Chapter \d+ · | \(Lv .*\)$/g, '')}
                  </h3>
                  {chapProg.mastered && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/70 bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                      <CrownBadgeIcon className="h-3.5 w-3.5" />
                      Mastered
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs opacity-80">{sec.subtitle}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-[11px] font-extrabold tabular-nums">
                <span className="hidden opacity-75 sm:inline">
                  {chapProg.completedLevels}/{chapProg.totalLevels} cleared
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/35 px-2 py-0.5 text-amber-200">
                  <HudStarIcon filled isDark={isDark} className="h-3.5 w-3.5" />
                  {chapProg.earnedStars}/{chapProg.maxStars}
                </span>
              </div>
            </div>

            <div
              role="img"
              aria-label={`${sec.title} star mastery ${chapProg.pct}%`}
              className="relative z-10 mb-3.5 h-2 w-full overflow-hidden rounded-full bg-black/35"
            >
              <div
                className={`relative h-full overflow-hidden rounded-full bg-gradient-to-r transition-all duration-300 ${sec.barClass}`}
                style={{ width: `${chapProg.pct}%` }}
              >
                {chapProg.pct > 0 && (
                  <span className="animate-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                )}
              </div>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 bottom-0 left-1/3 w-0.5 ${
                  chapProg.pct >= 33 ? 'bg-white/75' : 'bg-white/25'
                }`}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 bottom-0 left-2/3 w-0.5 ${
                  chapProg.pct >= 66 ? 'bg-white/75' : 'bg-white/25'
                }`}
              />
            </div>

            {mapLayout === 'path' ? (
              <div className="relative z-10">
                <SagaChapterPath
                  chapterId={sec.id}
                  levels={chapterLevels}
                  highestLevel={highestLevel}
                  currentLevelId={currentLevelId}
                  levelStars={levelStars}
                  tutorialCompletedLevels={tutorialProgress?.completedLevels}
                  onPreviewLevel={setSpotlightLevel}
                  onSelectLevel={(id) => onSelectLevel(id)}
                />
              </div>
            ) : (
              <div className="relative z-10 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                {chapterLevels.map((lvl) => {
                  const unlocked = lvl.id <= highestLevel || lvl.id === currentLevelId;
                  const stars = levelStars[String(lvl.id)] ?? 0;
                  const isCurrent = lvl.id === currentLevelId;
                  const difficulty = getLevelDifficulty(lvl);
                  const bonusCoins = getLevelBonusCoins(lvl);
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      data-current-level={isCurrent ? 'true' : undefined}
                      data-difficulty={difficulty}
                      disabled={!unlocked}
                      onClick={() => {
                        soundEngine.playLevelSelect();
                        onSelectLevel(lvl.id);
                      }}
                      className={`group flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                        unlocked
                          ? isCurrent
                            ? 'border-cyan-400 bg-slate-900/95 text-white shadow-[0_0_18px_rgba(34,211,238,0.28)] hover:-translate-y-1 hover:shadow-[0_6px_22px_rgba(34,211,238,0.35)] active:scale-[0.98]'
                            : difficulty === 'boss'
                              ? 'border-amber-400/75 bg-gradient-to-b from-amber-950/65 to-slate-900/90 text-white shadow-sm hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_6px_18px_rgba(251,191,36,0.24)] active:scale-[0.98]'
                              : difficulty === 'hard'
                                ? 'border-rose-400/55 bg-slate-900/85 text-white shadow-sm hover:-translate-y-1 hover:border-rose-300 hover:shadow-[0_6px_18px_rgba(244,63,94,0.22)] active:scale-[0.98]'
                                : 'border-white/15 bg-slate-900/80 text-white shadow-sm hover:-translate-y-1 hover:border-cyan-400/60 hover:shadow-[0_6px_16px_rgba(34,211,238,0.18)] active:scale-[0.98]'
                          : 'cursor-not-allowed border-white/10 bg-black/30 text-slate-500'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <div className="flex items-center gap-1 font-display text-base font-bold text-white tabular-nums whitespace-nowrap">
                          {unlocked ? (
                            <>
                              <span className="whitespace-nowrap">Lv {lvl.id}</span>
                              {isCurrent && (
                                <PlayGemIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                              )}
                            </>
                          ) : (
                            <>
                              <PadlockGemIcon className="h-3.5 w-3.5 shrink-0" />
                              <span className="text-sm text-slate-400 whitespace-nowrap">{lvl.id}</span>
                            </>
                          )}
                        </div>
                        <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-300 tabular-nums whitespace-nowrap">
                          {lvl.moves}m
                        </span>
                      </div>

                      {(difficulty === 'boss' || difficulty === 'hard') && (
                        <div className="mt-1 flex items-center justify-center gap-1">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] leading-none font-extrabold tracking-wider uppercase ${
                              difficulty === 'boss'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-rose-500/90 text-white'
                            }`}
                          >
                            {difficulty === 'boss' ? 'Boss' : 'Hard'}
                          </span>
                          {bonusCoins > 0 && (
                            <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                              +{bonusCoins}c
                            </span>
                          )}
                        </div>
                      )}

                      <span className="mt-0.5 w-full truncate text-[11px] font-bold text-slate-200">
                        {lvl.name}
                      </span>
                      {lvl.tutorialLessonTitle && lvl.id <= MAX_TUTORIAL_LEVEL ? (
                        <span
                          title={lvl.tutorialLessonTitle}
                          className={`mt-0.5 flex w-full items-center justify-center gap-0.5 truncate text-[10px] font-semibold ${
                            tutorialProgress?.completedLevels.includes(lvl.id)
                              ? 'text-emerald-300'
                              : 'text-cyan-200/85'
                          }`}
                        >
                          {tutorialProgress?.completedLevels.includes(lvl.id) && (
                            <CheckGemIcon className="h-3 w-3 shrink-0" />
                          )}
                          <span className="truncate">{lvl.tutorialLessonTitle}</span>
                        </span>
                      ) : (
                        <span className="mt-0.5 w-full truncate text-[10px] font-medium text-slate-400">
                          {getLevelMechanicTags(lvl).slice(0, 2).join(' · ')}
                        </span>
                      )}

                      <MiniBoardSilhouette level={lvl} unlocked={unlocked} />

                      {/* Level Target Preview Icons */}
                      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                        {lvl.objectives.slice(0, 3).map((obj) => (
                          <span
                            key={obj.id}
                            title={`${obj.label}: ${obj.target}`}
                            className="inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/10 px-1 py-0.5 text-[10px] font-extrabold text-slate-100 tabular-nums"
                          >
                            <ObjectiveIcon kind={obj.kind} className="h-3.5 w-3.5" />
                            {obj.target}
                          </span>
                        ))}
                      </div>

                      <div className="mt-2 flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <HudStarIcon key={s} filled={s <= stars} isDark={isDark} className="h-4 w-4" />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {/* Beginner Tutorial Academy Controls */}
      {tutorialProgress && (
        <section
          aria-label="Beginner Tutorial Academy"
          data-testid="map-tutorial-bar"
          className="flex flex-col gap-2 rounded-2xl border border-emerald-400/35 bg-gradient-to-r from-emerald-950/55 via-teal-950/45 to-slate-900/60 px-3 py-2.5 text-emerald-50 sm:flex-row sm:items-center sm:justify-between sm:px-3.5"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-300/50 bg-emerald-500/25 shadow-sm">
              <AcademyCapIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-white">
                Beginner Academy · {tutorialProgress.completedLevels.length}/{MAX_TUTORIAL_LEVEL} Lessons
              </h3>
              <p className="text-[11px] font-medium text-emerald-200/85">
                Guided moves &amp; mechanic spotlights across Levels 1–{MAX_TUTORIAL_LEVEL}.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onToggleTutorials && (
              <button
                type="button"
                data-testid="map-toggle-tutorials-btn"
                aria-pressed={tutorialProgress.enabled}
                onClick={onToggleTutorials}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                  tutorialProgress.enabled
                    ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35'
                    : 'border-white/20 bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                <GuideBookIcon className="h-4 w-4" />
                <span>Tutorials: {tutorialProgress.enabled ? 'ON' : 'OFF'}</span>
              </button>
            )}
            {onResetTutorials && tutorialProgress.completedLevels.length > 0 && (
              <button
                type="button"
                data-testid="map-reset-tutorials-btn"
                onClick={onResetTutorials}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-slate-200 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <RestartSwirlIcon className="h-3.5 w-3.5" />
                <span>Reset Lessons</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Star Treasure Chests Track */}
      <section
        aria-label="Star Treasure Chests"
        className="rounded-2xl border-2 border-amber-400/35 bg-gradient-to-br from-amber-950/45 via-slate-900/75 to-amber-950/35 p-4 text-amber-100"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/45 bg-amber-500/20 shadow-sm">
              <TreasureChestIcon
                ready={totalStars >= nextChest.starsRequired && !claimedSet.has(nextChest.id)}
                className="h-6 w-6"
              />
            </div>
            <div>
              <h3 className="font-display text-base font-bold leading-tight text-amber-100">
                Star Treasure Chests
              </h3>
              <p className="text-[11px] font-semibold text-amber-200/80">
                {totalStars >= nextChest.starsRequired && !claimedSet.has(nextChest.id)
                  ? `${nextChest.title} is ready to open!`
                  : `Earn ${Math.max(0, nextChest.starsRequired - totalStars)} more stars for ${nextChest.title}`}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-black/35 px-2.5 py-1 text-xs font-extrabold text-amber-200 tabular-nums shadow-xs">
            <HudStarIcon filled isDark={isDark} className="h-3.5 w-3.5" />
            {totalStars} Total
          </span>
        </div>

        <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-black/45 shadow-inner">
          <div
            className="relative h-full origin-left overflow-hidden rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 transition-transform duration-300"
            style={{ transform: `scaleX(${trackPct / 100})` }}
          >
            <span className="animate-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
          </div>
        </div>

        {recentChest && (
          <div
            role="status"
            className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3 py-2 text-xs font-bold text-emerald-200"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckGemIcon className="h-4 w-4 shrink-0" />
              Opened {recentChest.title}!
            </span>
            <span className="tabular-nums">{recentChest.summary}</span>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STAR_CHESTS.map((chest) => {
            const isClaimed = claimedSet.has(chest.id);
            const isReady = totalStars >= chest.starsRequired && !isClaimed;
            return (
              <div
                key={chest.id}
                className={`flex flex-col justify-between rounded-xl border p-2.5 transition-all ${
                  isReady
                    ? 'border-amber-300 bg-amber-900/45 shadow-[0_0_16px_rgba(251,191,36,0.28)] ring-2 ring-amber-400/45'
                    : isClaimed
                      ? 'border-emerald-400/35 bg-emerald-950/40'
                      : 'border-white/12 bg-black/30'
                }`}
              >
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 tabular-nums">
                    <TreasureChestIcon
                      ready={isReady}
                      opened={isClaimed}
                      className={`h-4.5 w-4.5 ${isReady ? 'animate-chest-ready' : ''}`}
                    />
                    {chest.starsRequired}★
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-tight font-bold text-slate-100">
                    {chest.title}
                  </span>
                </div>
                <p className="mt-1 text-[10px] font-semibold leading-snug text-slate-300">
                  {chest.summary}
                </p>
                <div className="mt-2">
                  {isClaimed ? (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-500/20 py-1 text-[11px] font-extrabold text-emerald-300">
                      <CheckGemIcon className="h-3.5 w-3.5" /> Opened
                    </span>
                  ) : isReady ? (
                    <button
                      type="button"
                      onClick={() => handleOpenChest(chest.id)}
                      aria-label={`Open ${chest.title} (${chest.starsRequired} stars)`}
                      className="candy-btn-green w-full rounded-lg py-1 font-display text-xs font-bold text-white"
                    >
                      Open Chest
                    </button>
                  ) : (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-white/10 py-1 text-[10px] font-bold text-slate-300 tabular-nums">
                      <PadlockGemIcon className="h-3 w-3" /> {chest.starsRequired - totalStars} more ★
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Special Modes: Daily Blitz, Endless Sugar Rush & Candy Workshop */}
      <div data-chapter-anchor="special-modes" className="space-y-3.5 sm:space-y-4">
        {onPlayCustomLevel && (
          <section
            aria-label="Featured puzzle"
            className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2.5 rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-[#642075] via-[#411957] to-[#8a2855] p-3.5 text-white shadow-lg sm:grid-cols-[auto_1fr_auto] sm:p-4"
          >
            <MiniBoardSilhouette level={featuredBoard} unlocked size="md" />
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-amber-200">
                Featured puzzle · {featuredBoard.moves} moves
              </p>
              <h3 className="font-display text-xl font-bold">{featuredBoard.name}</h3>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {featuredBoard.objectives.map((obj) => (
                  <span key={obj.id} className="inline-flex items-center gap-1 rounded-lg bg-black/30 px-1.5 py-1 text-xs font-bold">
                    <ObjectiveIcon kind={obj.kind} className="h-4 w-4" />
                    <span className="sr-only">{obj.label}</span>
                    ×{obj.target}
                  </span>
                ))}
              </div>
            </div>
            <p className="col-span-2 text-xs font-medium text-pink-100">{FEATURED_STUDIO_TEMPLATE.tagline}</p>
            <button
              type="button"
              aria-label={`Play ${featuredBoard.name}`}
              onClick={() => onPlayCustomLevel(createDraftFromTemplate(FEATURED_STUDIO_TEMPLATE))}
              className="candy-btn-green col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-5 py-2 font-display text-base font-bold sm:col-span-1 sm:col-start-3 sm:row-span-2 sm:row-start-1"
            >
              <PlayGemIcon className="h-5 w-5" />
              Play
            </button>
          </section>
        )}
        {/* Today's Daily Blitz Challenge */}
        <section
          aria-label="Daily Blitz Challenge"
          data-testid="daily-challenge-card"
          className="relative overflow-hidden rounded-2xl border-2 border-fuchsia-300 bg-gradient-to-br from-[#2b1055] via-[#4a1468] to-[#7c1d5f] p-3.5 text-white shadow-lg sm:p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-fuchsia-200">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <CalendarBlitzIcon className="h-4 w-4 shrink-0" />
                  Today’s Daily Blitz · {dailyLevel.dailyDateKey}
                </span>
                {dailyStreak > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums whitespace-nowrap">
                      <FeverFlameIcon className="h-4 w-4" />
                      {dailyStreak} Day Streak
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                {dailyLevel.name}
              </h3>
              {dailyLevel.dailyTwist && (
                <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold text-amber-200">
                  <RushBoltIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>{dailyLevel.dailyTwist.title}:</strong> {dailyLevel.dailyTwist.summary}
                  </span>
                </p>
              )}
            </div>

            <button
              type="button"
              data-testid="play-daily-challenge-btn"
              onClick={onStartDailyChallenge}
              className={`inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap sm:w-auto ${
                dailyDoneToday
                  ? 'border border-white/30 bg-white/15 text-white hover:bg-white/25'
                  : 'candy-btn-green'
              }`}
            >
              <PlayGemIcon className="h-4 w-4" />
              <span>{dailyDoneToday ? 'Replay Daily' : 'Play Daily'}</span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {dailyLevel.objectives.map((obj) => (
                <span
                  key={obj.id}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/12 px-2 py-1 text-[11px] font-bold text-white tabular-nums"
                >
                  <ObjectiveIcon kind={obj.kind} className="h-3.5 w-3.5" />
                  <span>{obj.label}</span>
                  <span className="text-amber-200">×{obj.target}</span>
                </span>
              ))}
            </div>

            <div className="text-xs font-bold tabular-nums">
              {dailyDoneToday ? (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckGemIcon className="h-4 w-4" />
                  Cleared Today · Best {dailyBestToday.toLocaleString()}
                </span>
              ) : (
                <span className="text-amber-200">
                  First Clear: {DAILY_CHALLENGE_REWARD.summary}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Endless Sugar Rush Score-Attack Card */}
        {onStartRush && (
          <section
            aria-label="Endless Sugar Rush"
            className="flex flex-col gap-3 rounded-2xl border-2 border-pink-300 bg-gradient-to-r from-[#ff6ba8] via-[#ec4899] to-[#f43f5e] p-4 text-white shadow-md"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-amber-200">
                  <RushBoltIcon className="h-4 w-4" />
                  <span>7×7 ENDLESS SCORE-ATTACK · 5 ARENAS</span>
                </div>
                <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                  Endless Sugar Rush
                </h3>
                <p className="text-xs font-semibold text-pink-100 tabular-nums">
                  {rushBestScore > 0
                    ? `Best ${rushBestScore.toLocaleString()} · Wave ${Math.max(1, rushBestWave)} · Combos and hazards add time, less on each wave.`
                    : 'Beat the clock across 5 compact 7×7 arenas. Combos and hazards add time, but less on each wave!'}
                </p>
              </div>
              <button
                type="button"
                onClick={onStartRush}
                className="candy-btn-amber inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-bold whitespace-nowrap"
              >
                <RushBoltIcon className="h-4 w-4" />
                <span>Play Endless Rush</span>
              </button>
            </div>
            {onSelectRushArena && (
              <div className="grid grid-cols-5 gap-1.5 border-t border-white/20 pt-2.5">
                {RUSH_ARENAS.map((arena, idx) => (
                  <button
                    key={arena.name}
                    type="button"
                    data-testid={`map-rush-arena-${idx}`}
                    title={`Play ${arena.name} — ${arena.tagline}`}
                    onClick={() => {
                      soundEngine.playLevelSelect();
                      onSelectRushArena(idx);
                    }}
                    className="group flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border border-white/25 bg-black/20 px-1 py-1.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-200 hover:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                  >
                    <svg
                      viewBox="0 0 29 29"
                      className="h-6 w-6 shrink-0 transition-transform duration-150 group-hover:scale-110"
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
                              fill={isHoney ? '#fde047' : '#ffffff'}
                              opacity={isHoney ? 0.98 : 0.85}
                            />
                          );
                        }),
                      )}
                    </svg>
                    <span className="w-full truncate text-center text-[10px] font-extrabold leading-tight text-white">
                      {arena.name.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Extra Sugar5 Game Modes: Boss Fight, VS Gummi Bot Duel, and Zen Sugar Garden */}
        {(onStartBoss || onStartDuel || onStartZen) && (
          <section
            aria-label="Extra Sugar Game Modes"
            data-testid="sugar-modes-hub"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {onStartBoss && (
              <div
                data-testid="mode-card-boss"
                className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-purple-300/75 bg-gradient-to-br from-[#3b0764] via-[#581c87] to-[#831843] p-3.5 text-white shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-black tracking-wider text-amber-200 uppercase">
                    <span className="inline-flex items-center gap-1">
                      <CrownBadgeIcon className="h-3.5 w-3.5" />
                      Boss Fight
                    </span>
                    <span className="rounded bg-black/30 px-1.5 py-0.5 tabular-nums">
                      {getBossMaxHp(modeStats.bossWins).toLocaleString('en-US')} HP
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    {getBossName(getBossMaxHp(modeStats.bossWins))}
                  </h3>
                  <p className="mt-1 text-[11px] font-medium text-purple-100/90 leading-snug">
                    24 moves. Combos deal +{BOSS_COMBO_BURST_DAMAGE} HP and stun him, holding off his Licorice Curse. He
                    returns stronger after each defeat.
                  </p>
                  <p className="mt-2 text-[10px] font-bold text-amber-200 tabular-nums">
                    {modeStats.bossWins > 0
                      ? `Wins: ${modeStats.bossWins} · Best ${modeStats.bossBestScore.toLocaleString()}`
                      : 'First Defeat Bonus: +70 Coins'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="play-boss-mode-btn"
                  onClick={onStartBoss}
                  className="candy-btn-purple inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-xs font-bold"
                >
                  <PlayGemIcon className="h-3.5 w-3.5" />
                  <span>Fight Boss</span>
                </button>
              </div>
            )}

            {onStartDuel && (
              <div
                data-testid="mode-card-duel"
                className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-amber-300/75 bg-gradient-to-br from-[#7c2d12] via-[#b45309] to-[#be123c] p-3.5 text-white shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-black tracking-wider text-amber-200 uppercase">
                    <span className="inline-flex items-center gap-1">
                      <FeverFlameIcon variant="streak" className="h-3.5 w-3.5" />
                      1v1 Duel
                    </span>
                    <span className="rounded bg-black/30 px-1.5 py-0.5 tabular-nums">8 Turns Each</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-white">VS Camila</h3>
                  <p className="mt-1 text-[11px] font-medium text-amber-100/90 leading-snug">
                    Trade swaps turn-by-turn on a shared 8×7 board. Highest score after 16 moves wins!
                  </p>
                  <p className="mt-2 text-[10px] font-bold text-amber-200 tabular-nums">
                    {modeStats.duelGamesPlayed > 0
                      ? `Wins: ${modeStats.duelWins}/${modeStats.duelGamesPlayed} · Best ${modeStats.duelBestScore.toLocaleString()}`
                      : 'Outscore Camila for +50 Coins'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="play-duel-mode-btn"
                  onClick={onStartDuel}
                  className="candy-btn-amber inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-xs font-bold"
                >
                  <PlayGemIcon className="h-3.5 w-3.5" />
                  <span>Start Duel</span>
                </button>
              </div>
            )}

            {onStartZen && (
              <div
                data-testid="mode-card-zen"
                className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-emerald-300/75 bg-gradient-to-br from-[#064e3b] via-[#0f766e] to-[#0369a1] p-3.5 text-white shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-black tracking-wider text-emerald-200 uppercase">
                    <span className="inline-flex items-center gap-1">
                      <EndlessInfinityIcon className="h-3.5 w-3.5" />
                      Zen Mode
                    </span>
                    <span className="rounded bg-black/30 px-1.5 py-0.5 tabular-nums">∞ Moves</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-white">Zen Sugar Garden</h3>
                  <p className="mt-1 text-[11px] font-medium text-emerald-100/90 leading-snug">
                    Zero timers, zero defeat, auto-shuffle, and lush symmetrical glazes for pure relaxation.
                  </p>
                  <p className="mt-2 text-[10px] font-bold text-emerald-200 tabular-nums">
                    {modeStats.zenBestScore > 0
                      ? `Zen Best: ${modeStats.zenBestScore.toLocaleString()} pts`
                      : 'Endless stress-free cascades'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="play-zen-mode-btn"
                  onClick={onStartZen}
                  className="candy-btn-green inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-xs font-bold"
                >
                  <PlayGemIcon className="h-3.5 w-3.5" />
                  <span>Enter Garden</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Candy Workshop Custom Levels Card */}
        {onOpenStudio && (
          <section
            aria-label="Candy Workshop"
            data-testid="map-workshop-card"
            className="rounded-2xl border-2 border-cyan-200 bg-gradient-to-br from-slate-900 via-[#161a3b] to-[#281345] p-4 text-white shadow-md"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-cyan-300">
                  <WorkshopBrushIcon className="h-4 w-4" />
                  <span>CANDY WORKSHOP · LEVEL STUDIO</span>
                </div>
                <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                  Build &amp; Share Your Own Stages
                </h3>
                <p className="text-xs font-medium text-slate-300">
                  Paint symmetrical shaped boards, place obstacles &amp; crowns, and share level codes.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenStudio}
                className="candy-btn-sky inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-bold whitespace-nowrap"
              >
                <WorkshopBrushIcon className="h-4 w-4" />
                <span>Open Workshop</span>
              </button>
            </div>
            {savedCustomLevels.length > 0 && onPlayCustomLevel && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/15 pt-2.5">
                <span className="text-[11px] font-bold text-slate-300">Quick Play:</span>
                {savedCustomLevels.slice(0, 4).map((custom) => (
                  <button
                    key={custom.id}
                    type="button"
                    onClick={() => onPlayCustomLevel(custom)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-white/20"
                  >
                    <PlayGemIcon className="h-3.5 w-3.5" />
                    <span className="max-w-[120px] truncate">{custom.name}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Auto-Generated Endless Levels (Lv 101–200+) */}
      {endlessLevels.length > 0 && (
        <section
          data-chapter-anchor="endless"
          className="rounded-2xl border border-fuchsia-400/30 bg-fuchsia-950/35 p-4 text-fuchsia-100"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 font-display text-lg font-bold">
                <EndlessInfinityIcon className="h-5 w-5" />
                <span>Auto-Generated Mode (Lv {BASE_LEVEL_COUNT + 1}–{BASE_LEVEL_COUNT + 100}+)</span>
              </h3>
              <p className="text-xs opacity-80">
                Levels {BASE_LEVEL_COUNT + 1} and beyond auto-generate fresh sculpted boards &amp; rotating obstacles every stage
              </p>
            </div>
          </div>
          {hasEarlierEndless && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setEndlessShown((shown) => shown + ENDLESS_PAGE);
              }}
              className="mb-3 min-h-10 w-full rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/15 px-3 text-sm font-bold text-fuchsia-100 transition-colors hover:bg-fuchsia-500/25 focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:outline-none"
            >
              Show earlier levels
            </button>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {endlessLevels.map((lvl) => {
              const unlocked = lvl.id <= highestLevel || lvl.id === currentLevelId;
              const stars = levelStars[String(lvl.id)] ?? 0;
              const isCurrent = lvl.id === currentLevelId;
              const difficulty = getLevelDifficulty(lvl);
              const bonusCoins = getLevelBonusCoins(lvl);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  data-current-level={isCurrent ? 'true' : undefined}
                  data-difficulty={difficulty}
                  disabled={!unlocked}
                  onClick={() => {
                    soundEngine.playLevelSelect();
                    onSelectLevel(lvl.id);
                  }}
                  className={`flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition-transform ${
                    unlocked
                      ? isCurrent
                        ? 'border-fuchsia-400 bg-slate-900/95 text-white shadow-md hover:-translate-y-0.5'
                        : difficulty === 'boss'
                          ? 'border-amber-400/80 bg-gradient-to-b from-amber-950/65 to-slate-900/90 text-white shadow-sm hover:-translate-y-0.5 hover:border-amber-300'
                          : difficulty === 'hard'
                            ? 'border-rose-400/60 bg-slate-900/85 text-white shadow-sm hover:-translate-y-0.5 hover:border-rose-300'
                            : 'border-white/15 bg-slate-900/80 text-white shadow-sm hover:-translate-y-0.5 hover:border-fuchsia-400/60'
                      : 'cursor-not-allowed border-white/10 bg-black/30 text-slate-500'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <div className="flex items-center gap-1 font-display text-base font-bold text-white tabular-nums">
                      {unlocked ? (
                        <>
                          <span>Lv {lvl.id}</span>
                          {isCurrent && <PlayGemIcon className="h-3.5 w-3.5" />}
                        </>
                      ) : (
                        <>
                          <PadlockGemIcon className="h-3.5 w-3.5" />
                          <span className="text-sm text-slate-400">{lvl.id}</span>
                        </>
                      )}
                    </div>
                    <span className="rounded bg-fuchsia-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-fuchsia-200 tabular-nums">
                      {lvl.moves}m
                    </span>
                  </div>

                  {(difficulty === 'boss' || difficulty === 'hard') && (
                    <div className="mt-1 flex items-center justify-center gap-1">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] leading-none font-extrabold tracking-wider uppercase ${
                          difficulty === 'boss'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-rose-500/90 text-white'
                        }`}
                      >
                        {difficulty === 'boss' ? 'Boss' : 'Hard'}
                      </span>
                      {bonusCoins > 0 && (
                        <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                          +{bonusCoins}c
                        </span>
                      )}
                    </div>
                  )}

                  <span className="mt-0.5 w-full truncate text-[11px] font-bold text-slate-300">
                    {lvl.name}
                  </span>
                  <span className="mt-0.5 w-full truncate text-[10px] font-medium text-fuchsia-200/75">
                    {getLevelMechanicTags(lvl).slice(0, 2).join(' · ')}
                  </span>

                  <MiniBoardSilhouette level={lvl} unlocked={unlocked} />

                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                    {lvl.objectives.slice(0, 3).map((obj) => (
                      <span
                        key={obj.id}
                        title={`${obj.label}: ${obj.target}`}
                        className="inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/10 px-1 py-0.5 text-[10px] font-extrabold text-slate-100 tabular-nums"
                      >
                        <ObjectiveIcon kind={obj.kind} className="h-3.5 w-3.5" />
                        {obj.target}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2 flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <HudStarIcon key={s} filled={s <= stars} isDark={isDark} className="h-4 w-4" />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </PopupShell>
  );
};
