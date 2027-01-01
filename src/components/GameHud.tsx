import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BurstSparks } from './BurstSparks';
import {
  computeHudComboBurstParticles,
  computeHudRingGlow,
  computeStarProgressPreview,
  getMilestoneCheerMessage,
  scaleAnimationDt,
  stepAnimatedCounter,
} from '../game/animation';
import { targetInstruction, type TargetChoice } from '../game/targetGuide';
import { getLevelDifficulty } from '../game/levels';
import { getWinStreakTier } from '../game/rewards';
import {
  COMBO_PREVIEW_META,
  getRushRankTier,
  getRushWaveForScore,
  getSpecialForgePreviewMeta,
  RUSH_CLUTCH_THRESHOLD_SECONDS,
  RUSH_DURATION_SECONDS,
} from '../game/rushMode';
import { resolveDockHoverPreview, type DockHoverTarget } from '../game/gameFeel';
import { formatNextStarDelta, formatRushNextRankDelta } from '../game/hudFormat';
import { BOSS_MAX_HP, computeDuelLeadMetrics, duelTurnsLeft, getBossName, getZenHarmonyTier, isBossEnraged } from '../game/sugarModes';
import { soundEngine } from '../game/sound';
import { getVisualTheme } from '../game/themes';
import { UI_ICON_PATHS } from '../game/spriteAtlas';
import type {
  BoosterId,
  BoosterInventory,
  LevelConfig,
  VisualThemeId,
} from '../game/types';
import type { HudSnapshot } from './GameCanvas';
import { FullscreenButton } from './FullscreenButton';
import {
  AudioSpeakerIcon,
  AutoBotIcon,
  BoosterIcon,
  CheckGemIcon,
  CloseGemIcon,
  DailyGiftIcon,
  DockMapIcon,
  DockTrophyIcon,
  FeverFlameIcon,
  HintSparkIcon,
  HudStarIcon,
  LicoriceKingIcon,
  MusicNoteGemIcon,
  ObjectiveIcon,
  PauseGemIcon,
  RushBoltIcon,
  TimerCrystalIcon,
} from './GameIcons';

interface GameHudProps {
  level: LevelConfig;
  hud: HudSnapshot;
  visualTheme: VisualThemeId;
  winStreak: number;
  dailyClaimable: boolean;
  dailyReadyCount?: number;
  claimableChestsCount: number;
  claimableTrophiesCount?: number;
  boosters: BoosterInventory;
  armedBooster: BoosterId | null;
  tutorialHighlightBooster?: BoosterId | null;
  /** The first lesson points the player at the goals. */
  tutorialHighlightGoals?: boolean;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  onRequestHint?: () => void;
  onTriggerFeverBlast?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  musicEnabled?: boolean;
  onToggleMusic?: () => void;
  onPause: () => void;
  onOpenMap: () => void;
  onOpenDaily: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onSelectBooster: (booster: BoosterId) => void;
  onCancelBooster: () => void;
  spotlightedObjectiveId?: string | null;
  targetChoices?: TargetChoice[];
  targetIndex?: number;
  onTargetIndex?: (index: number) => void;
  onSpotlightObjective?: (objectiveId: string) => void;
  onFinishZenSession?: () => void;
  onShuffleZenBoard?: () => void;
}

const BOOSTER_META: Array<{
  id: BoosterId;
  keyHint: string;
  name: string;
  effect: string;
  bg: string;
}> = [
  {
    id: 'hammer',
    keyHint: '1',
    name: 'Lollipop Hammer',
    effect: 'Smash any candy or ice tile',
    bg: 'bg-gradient-to-b from-emerald-400 to-emerald-600 border-emerald-200 shadow-[0_3px_0_#065f46]',
  },
  {
    id: 'colorBomb',
    keyHint: '2',
    name: 'Color Bomb',
    effect: 'Turn any candy into a Color Bomb',
    bg: 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-200 shadow-[0_3px_0_#92400e]',
  },
  {
    id: 'stripeBrush',
    keyHint: '3',
    name: 'Stripe Brush',
    effect: 'Paint any candy into a Striped Candy',
    bg: 'bg-gradient-to-b from-sky-400 to-sky-600 border-sky-200 shadow-[0_3px_0_#075985]',
  },
  {
    id: 'shuffle',
    keyHint: '4',
    name: 'Board Shuffle',
    effect: 'Shuffle candies without losing a move',
    bg: 'bg-gradient-to-b from-lime-500 to-emerald-700 border-lime-200 shadow-[0_3px_0_#14532d]',
  },
  {
    id: 'magicWand',
    keyHint: '5',
    name: 'Magic Wand',
    effect: 'Zap 3 priority objectives with lightning',
    bg: 'bg-gradient-to-b from-violet-500 to-purple-700 border-purple-200 shadow-[0_3px_0_#4c1d95]',
  },
  {
    id: 'candyUfo',
    keyHint: '6',
    name: 'Candy UFO',
    effect: 'Drop & detonate 3 Wrapped Candy Bombs',
    bg: 'bg-gradient-to-b from-cyan-400 via-sky-500 to-fuchsia-600 border-cyan-200 shadow-[0_3px_0_#155e75]',
  },
];

const DOCK_BOOSTERS = BOOSTER_META;

const MASCOT_COMPANIONS = [
  {
    name: 'Tiffi Pop',
    src: UI_ICON_PATHS.map,
    switchCheer: 'Sweet! Tiffi is on duty!',
    feverCheer: 'Fever 100%! Tap BLAST!',
    cascadeCheer: 'Sugar-tastic chain!',
  },
  {
    name: 'Gummi Rex',
    src: UI_ICON_PATHS.trophy,
    switchCheer: 'Roar! Crush those gems!',
    feverCheer: 'ROAR! Unleash BLAST!',
    cascadeCheer: 'Dino-sized cascade!',
  },
  {
    name: 'Mochi Cat',
    src: UI_ICON_PATHS.mascotMochi,
    switchCheer: 'Purr-fect combo luck!',
    feverCheer: 'Purr-charge! Tap BLAST!',
    cascadeCheer: 'Meow! So silky!',
  },
  {
    name: 'Astro Bear',
    src: UI_ICON_PATHS.mascotAstro,
    switchCheer: 'Ready for sugar liftoff!',
    feverCheer: 'Full thrust! Tap BLAST!',
    cascadeCheer: 'Cosmic chain blast!',
  },
] as const;

const PASTEL_RAINBOW_BOOSTER_CLASSES: Partial<Record<BoosterId, string>> = {
  hammer:
    'rounded-full border-white/95 bg-gradient-to-b from-[#6ee7b7] via-[#10b981] to-[#059669] shadow-[0_3px_0_#065f46,0_4px_10px_rgba(16,185,129,0.35)]',
  colorBomb:
    'rounded-full border-white/95 bg-gradient-to-b from-[#fcd34d] via-[#f59e0b] to-[#d97706] shadow-[0_3px_0_#92400e,0_4px_10px_rgba(245,158,11,0.38)]',
  stripeBrush:
    'rounded-full border-white/95 bg-gradient-to-b from-[#fda4af] via-[#f43f5e] to-[#be123c] shadow-[0_3px_0_#881337,0_4px_10px_rgba(225,29,72,0.36)]',
  shuffle:
    'rounded-full border-white/95 bg-gradient-to-b from-[#a3e635] via-[#22c55e] to-[#15803d] shadow-[0_3px_0_#14532d,0_4px_10px_rgba(34,197,94,0.35)]',
  magicWand:
    'rounded-full border-white/95 bg-gradient-to-b from-[#d8b4fe] via-[#a855f7] to-[#7e22ce] shadow-[0_3px_0_#581c87,0_4px_10px_rgba(168,85,247,0.35)]',
  candyUfo:
    'rounded-full border-white/95 bg-gradient-to-b from-[#7dd3fc] via-[#38bdf8] to-[#0284c7] shadow-[0_3px_0_#0369a1,0_4px_10px_rgba(2,132,199,0.35)]',
};

interface HudScoreClusterProps {
  score: number;
  starThresholds: [number, number, number];
  isRush: boolean;
  isZen?: boolean;
  isBoss?: boolean;
  isDuel?: boolean;
  isDark: boolean;
  isPastel: boolean;
  hudTrackBgClass: string;
  hudScoreTextClass: string;
  hudSubTextClass: string;
}

const HudScoreCluster = React.memo<HudScoreClusterProps>(({
  score,
  starThresholds,
  isRush,
  isZen = false,
  isBoss = false,
  isDuel = false,
  isDark,
  isPastel,
  hudTrackBgClass,
  hudScoreTextClass,
  hudSubTextClass,
}) => {
  const [displayScore, setDisplayScore] = useState(score);
  const displayScoreRef = useRef(score);
  const [scoreBump, setScoreBump] = useState(0);
  const prevScoreTargetRef = useRef(score);
  const lastScoreBumpMsRef = useRef(0);

  useEffect(() => {
    const delta = score - prevScoreTargetRef.current;
    if (delta > 0) {
      const nowMs = performance.now();
      if (nowMs - lastScoreBumpMsRef.current >= 140) {
        lastScoreBumpMsRef.current = nowMs;
        setScoreBump((k) => k + 1);
      }
    }
    prevScoreTargetRef.current = score;

    if (score <= displayScoreRef.current) {
      if (displayScoreRef.current !== score) {
        displayScoreRef.current = score;
        setDisplayScore(score);
      }
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const tickScore = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const next = stepAnimatedCounter(displayScoreRef.current, score, scaleAnimationDt(dt));
      if (next !== displayScoreRef.current) {
        displayScoreRef.current = next;
        setDisplayScore(next);
      }
      if (next < score) {
        rafId = requestAnimationFrame(tickScore);
      }
    };
    rafId = requestAnimationFrame(tickScore);
    return () => cancelAnimationFrame(rafId);
  }, [score]);

  const displayStarProg = computeStarProgressPreview(displayScore, starThresholds);
  const targetStarProg = computeStarProgressPreview(score, starThresholds);
  const earnedStars = targetStarProg.earnedStars;
  const scorePct = displayStarProg.pct;
  const targetScorePct = targetStarProg.pct;
  const star1Pct = targetStarProg.star1Pct;
  const star2Pct = targetStarProg.star2Pct;

  return (
    <div
      data-testid="hud-score-cluster"
      className={`relative z-10 @container min-w-16 flex-col gap-1 transform-gpu sm:flex sm:w-[164px] sm:shrink-0 ${
        // On a phone the duel board already shows this score, and the boss bar needs the room.
        isDuel ? 'hidden' : isBoss ? 'flex w-[84px]' : 'flex w-[104px]'
      }`}
      title={
        targetStarProg.nextStarIndex === null
          ? `3 Stars Earned! (${starThresholds.map((t, i) => `${i + 1}★ ${t.toLocaleString()}`).join(' · ')})`
          : `Next star at ${starThresholds[targetStarProg.nextStarIndex - 1].toLocaleString()} pts (${targetStarProg.pointsToNextStar.toLocaleString()} left)`
      }
    >
      <div className="flex w-full transform-gpu items-center justify-between gap-1">
        <div className="flex shrink-0 items-center gap-0.5" role="img" aria-label={`${earnedStars} of 3 stars`}>
          {[1, 2, 3].map((idx) => {
            const earned = idx <= earnedStars;
            return (
              <span
                key={`${idx}-${earned ? 'on' : 'off'}`}
                className={earned ? 'relative inline-flex animate-star-unlock' : 'relative inline-flex'}
              >
                {earned && (
                  <span
                    aria-hidden="true"
                    className="animate-star-burst-ring pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300/95 bg-amber-300/35"
                  />
                )}
                <HudStarIcon
                  filled={earned}
                  isDark={isDark}
                  className="relative z-10 h-[20px] w-[20px] opacity-100 sm:h-[22px] sm:w-[22px]"
                />
              </span>
            );
          })}
        </div>
        {isRush ? (
          (() => {
            const rushTier = getRushRankTier(score);
            const nextTier = rushTier.next;
            const remaining = nextTier ? Math.max(0, nextTier.minScore - score) : 0;
            return (
              <span
                data-testid="hud-rush-next-rank"
                className={`hidden text-[10px] font-bold whitespace-nowrap tabular-nums sm:inline ${
                  !nextTier || remaining <= 2500
                    ? isPastel
                      ? 'text-amber-200 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]'
                      : 'text-amber-300'
                    : hudSubTextClass
                }`}
              >
                {formatRushNextRankDelta(nextTier?.name ?? null, remaining)}
              </span>
            );
          })()
        ) : isZen ? (
          <span
            data-testid="hud-zen-tier"
            className={`hidden text-[10px] font-bold whitespace-nowrap sm:inline ${
              isPastel
                ? 'text-emerald-200 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]'
                : 'text-emerald-300'
            }`}
          >
            Zen Flow
          </span>
        ) : (
          <span
            data-testid="hud-next-star"
            className={`hidden text-[10px] font-bold whitespace-nowrap tabular-nums sm:inline ${
              targetStarProg.nearNextStar
                ? isPastel
                  ? 'text-amber-200 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]'
                  : 'text-amber-300'
                : hudSubTextClass
            }`}
          >
            {formatNextStarDelta(targetStarProg.nextStarIndex, targetStarProg.pointsToNextStar)}
          </span>
        )}
      </div>
      <div
        data-testid="hud-score-bar"
        className={`relative h-2.5 w-full shrink-0 overflow-hidden rounded-full shadow-inner transition-shadow duration-200 ${hudTrackBgClass} ${
          !isRush && (targetStarProg.nearNextStar || earnedStars >= 3)
            ? 'ring-1 ring-amber-300/80 shadow-[0_0_10px_rgba(251,191,36,0.45)]'
            : 'ring-1 ring-black/15'
        }`}
      >
        {targetScorePct > scorePct && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left rounded-full bg-gradient-to-r from-amber-200/80 via-white/90 to-yellow-200/90 transition-transform duration-300"
            style={{ transform: `scaleX(${targetScorePct / 100})` }}
          />
        )}
        <div
          className="relative h-full w-full origin-left overflow-hidden rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-500 transition-[transform,opacity] duration-200"
          style={{
            transform: `scaleX(${Math.max(0.001, scorePct / 100)})`,
            opacity: scorePct > 0 ? 1 : 0,
          }}
        >
          {scorePct > 4 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-2 rounded-full bg-white/90 shadow-[0_0_6px_rgba(255,255,255,0.9)]"
            />
          )}
        </div>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border transition-all duration-200 ${
            scorePct >= star1Pct
              ? 'border-white bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.85)]'
              : targetStarProg.nearNextStar && targetStarProg.nextStarIndex === 1
                ? 'scale-125 border-amber-200 bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                : isDark
                  ? 'border-white/40 bg-slate-900/70'
                  : 'border-white/80 bg-slate-400/70'
          }`}
          style={{ left: `${star1Pct}%` }}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border transition-all duration-200 ${
            scorePct >= star2Pct
              ? 'border-white bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.85)]'
              : targetStarProg.nearNextStar && targetStarProg.nextStarIndex === 2
                ? 'scale-125 border-amber-200 bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                : isDark
                  ? 'border-white/40 bg-slate-900/70'
                  : 'border-white/80 bg-slate-400/70'
          }`}
          style={{ left: `${star2Pct}%` }}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 right-1 h-2 w-2 -translate-y-1/2 rotate-45 border transition-all duration-200 ${
            earnedStars >= 3
              ? 'border-white bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.95)]'
              : targetStarProg.nearNextStar && targetStarProg.nextStarIndex === 3
                ? 'scale-125 border-amber-200 bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                : isDark
                  ? 'border-white/40 bg-slate-900/70'
                  : 'border-white/80 bg-slate-400/70'
          }`}
          style={{ right: '4px' }}
        />
      </div>
      <div
        data-testid="hud-score"
        className={`relative flex w-full transform-gpu items-baseline justify-between gap-1 overflow-hidden whitespace-nowrap font-display text-xs font-bold leading-none tabular-nums sm:text-base ${hudScoreTextClass}`}
      >
        <div className="flex min-w-0 items-baseline gap-1">
          <span className={`shrink-0 text-[10px] font-extrabold tracking-wider uppercase @max-[92px]:sr-only sm:text-[10px] sm:tracking-widest ${hudSubTextClass}`}>
            SCORE
          </span>
          <span
            key={scoreBump}
            className={`truncate ${scoreBump > 0 ? 'inline-block animate-score-bump animate-score-glow' : 'inline-block'}`}
          >
            {displayScore.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
});

// Count only new progress toward the goal, even when a cascade overfills it.
function GoalGain({ value }: { value: number }) {
  const last = useRef(value);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    const delta = value - last.current;
    last.current = value;
    setGain(Math.max(0, delta));
    if (delta <= 0) return;
    const timer = window.setTimeout(() => setGain(0), 1150);
    return () => window.clearTimeout(timer);
  }, [value]);
  return gain > 0 ? (
    <span key={value} aria-hidden="true" className="goal-gain pointer-events-none absolute -top-1.5 -right-0.5 z-20 rounded-full border border-white bg-emerald-700 px-1 text-[11px] leading-4 font-black text-white shadow-sm">
      +{gain}
    </span>
  ) : null;
}

const GameHudBase: React.FC<GameHudProps> = ({
  level,
  hud,
  visualTheme,
  winStreak,
  dailyClaimable,
  dailyReadyCount = 0,
  claimableChestsCount,
  claimableTrophiesCount = 0,
  boosters,
  armedBooster,
  tutorialHighlightBooster = null,
  tutorialHighlightGoals = false,
  autoPlay = false,
  onToggleAutoPlay,
  onRequestHint,
  onTriggerFeverBlast,
  muted = false,
  onToggleMute,
  musicEnabled = false,
  onToggleMusic,
  onPause,
  onOpenMap,
  onOpenDaily,
  onOpenShop,
  onOpenLeaderboard,
  onSelectBooster,
  onCancelBooster,
  spotlightedObjectiveId = null,
  targetChoices,
  targetIndex = 0,
  onTargetIndex,
  onSpotlightObjective,
  onFinishZenSession,
  onShuffleZenBoard,
}) => {
  const prevEarnedStarsRef = useRef(0);
  const prevLevelIdRef = useRef(level.id);

  const vTheme = getVisualTheme(visualTheme);
  const isPastel = !vTheme.isDark;
  const levelDifficulty = getLevelDifficulty(level);
  const streakTier = getWinStreakTier(winStreak);
  const earnedStars = computeStarProgressPreview(hud.score, level.starThresholds).earnedStars;

  const prevCompletedObjectivesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (prevLevelIdRef.current !== level.id || hud.score === 0) {
      prevLevelIdRef.current = level.id;
      prevEarnedStarsRef.current = earnedStars;
      prevCompletedObjectivesRef.current = new Set();
      return;
    }
    if (earnedStars > prevEarnedStarsRef.current && earnedStars >= 1 && earnedStars <= 3) {
      const starTier = earnedStars as 1 | 2 | 3;
      soundEngine.playStarUnlock(starTier);
      showMascotCheer(getMilestoneCheerMessage({ type: 'star', stars: starTier }));
    }
    prevEarnedStarsRef.current = earnedStars;
  }, [earnedStars, level.id, hud.score]);

  useEffect(() => {
    if (level.isRushMode || Boolean(level.sugarMode) || level.objectives.length === 0 || hud.score === 0) {
      prevCompletedObjectivesRef.current = new Set();
      return;
    }
    let newlyCompleted = 0;
    let totalCompleted = 0;
    for (const obj of level.objectives) {
      const cur = obj.kind.type === 'score' ? hud.score : hud.objectives[obj.id] ?? 0;
      if (cur >= obj.target) {
        totalCompleted += 1;
        if (!prevCompletedObjectivesRef.current.has(obj.id)) {
          prevCompletedObjectivesRef.current.add(obj.id);
          newlyCompleted += 1;
        }
      }
    }
    if (newlyCompleted > 0) {
      showMascotCheer(
        getMilestoneCheerMessage({
          type: 'objective',
          completedCount: totalCompleted,
          totalCount: level.objectives.length,
        }),
      );
    }
  }, [hud.objectives, hud.score, level.id, level.isRushMode, level.objectives, level.sugarMode]);

  const isRush = Boolean(level.isRushMode);
  const sugarMode = level.sugarMode;
  const isBossMode = sugarMode === 'boss';
  const isDuelMode = sugarMode === 'duel';
  const isZenMode = sugarMode === 'zen';
  const rushTimeLeft = hud.timeLeft ?? level.rushDurationSeconds ?? RUSH_DURATION_SECONDS;
  const isRushClutch = isRush && rushTimeLeft > 0 && rushTimeLeft <= RUSH_CLUTCH_THRESHOLD_SECONDS;
  const turnsLeft = isDuelMode ? duelTurnsLeft(hud.movesLeft, hud.duelTurn !== 'bot') : hud.movesLeft;
  const isLowMoves = isZenMode ? false : isRush ? isRushClutch : turnsLeft <= (isDuelMode ? 2 : 5);
  const rushRank = isRush ? getRushRankTier(hud.score) : null;
  const rushWaveFallback = isRush ? getRushWaveForScore(hud.score) : null;
  const rushWave = hud.rushWave ?? rushWaveFallback?.wave ?? 1;
  const rushMult = hud.rushScoreMultiplier ?? rushWaveFallback?.scoreMultiplier ?? 1;
  const rushWavePct = hud.rushWaveProgressPct ?? rushWaveFallback?.progressPct ?? 0;
  const rushCrushed = hud.rushObstaclesCleared ?? 0;

  const bossMaxHp = hud.bossMaxHp ?? level.bossMaxHp ?? BOSS_MAX_HP;
  const bossHp = hud.bossHp ?? bossMaxHp;
  const bossHpPct = Math.max(0, Math.min(100, (bossHp / Math.max(1, bossMaxHp)) * 100));
  const bossTurnCounter = hud.bossTurnCounter ?? 3;
  const bossEnraged = isBossMode && (hud.bossEnraged ?? isBossEnraged(bossHp, bossMaxHp));
  const [bossLagPct, setBossLagPct] = useState(100);
  useEffect(() => {
    if (!isBossMode) {
      setBossLagPct(100);
      return;
    }
    if (bossHpPct >= bossLagPct) {
      setBossLagPct(bossHpPct);
      return;
    }
    const timer = window.setTimeout(() => {
      setBossLagPct(bossHpPct);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [isBossMode, bossHpPct, bossLagPct]);

  const duelTurn = hud.duelTurn ?? 'you';
  const isDuelBotTurn = isDuelMode && duelTurn === 'bot';
  const duelYouScore = hud.duelYouScore ?? hud.score;
  const duelBotScore = hud.duelBotScore ?? 0;
  const duelLead = useMemo(
    () => computeDuelLeadMetrics(duelYouScore, duelBotScore),
    [duelYouScore, duelBotScore],
  );
  const [activeDuelGain, setActiveDuelGain] = useState<{
    owner: 'you' | 'bot';
    points: number;
    seq: number;
  } | null>(null);
  useEffect(() => {
    if (!isDuelMode || !hud.duelLastGain) {
      setActiveDuelGain(null);
      return;
    }
    setActiveDuelGain(hud.duelLastGain);
    const timer = window.setTimeout(() => {
      setActiveDuelGain((cur) => (cur?.seq === hud.duelLastGain?.seq ? null : cur));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [isDuelMode, hud.duelLastGain]);
  const zenTier = isZenMode ? getZenHarmonyTier(hud.score) : null;

  const [activeBonusPulse, setActiveBonusPulse] = useState<{
    seconds: number;
    reason: string;
    isClutch: boolean;
    seq: number;
  } | null>(null);
  useEffect(() => {
    if (!isRush || !hud.rushLastBonus) {
      setActiveBonusPulse(null);
      return;
    }
    setActiveBonusPulse(hud.rushLastBonus);
    const timer = window.setTimeout(() => {
      setActiveBonusPulse((cur) => (cur?.seq === hud.rushLastBonus?.seq ? null : cur));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [isRush, hud.rushLastBonus]);

  const comboMeta = hud.comboPreview ? COMBO_PREVIEW_META[hud.comboPreview] : null;
  const forgeMeta = !comboMeta ? getSpecialForgePreviewMeta(hud.forgePreview) : null;
  const activeCascade = hud.activeCascade ?? 0;
  const isFeverHot = hud.feverMeter >= 35 || hud.feverMultiplier > 1;
  const isFeverReady = hud.feverMeter >= 100 && Boolean(onTriggerFeverBlast);
  const hasFeverBonus = hud.feverMultiplier > 1;
  const feverBonusLabel =
    hud.feverMultiplier >= 2
      ? '2×'
      : hud.feverMultiplier >= 1.5
        ? '+50%'
        : hud.feverMultiplier >= 1.25
          ? '+25%'
          : '1×';

  const [mascotIndex, setMascotIndex] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('sugar_crest_mascot_v1') ?? '0');
      return Number.isFinite(saved) && saved >= 0 ? Math.floor(saved) % 4 : 0;
    } catch {
      return 0;
    }
  });
  const activeMascot = MASCOT_COMPANIONS[mascotIndex % MASCOT_COMPANIONS.length];

  const [mascotCheer, setMascotCheer] = useState<{ text: string; seq: number } | null>(null);
  const [hoveredDockTarget, setHoveredDockTarget] = useState<DockHoverTarget | null>(null);
  const [feverReadyBurstSeq, setFeverReadyBurstSeq] = useState(0);
  const dockHoverPreview = useMemo(
    () => (armedBooster || comboMeta || forgeMeta ? null : resolveDockHoverPreview(hoveredDockTarget)),
    [armedBooster, comboMeta, forgeMeta, hoveredDockTarget],
  );
  const cheerSeqRef = useRef(0);
  const cheerTimerRef = useRef<number | null>(null);
  const prevFeverReadyRef = useRef(false);
  const lastCascadeCheeredRef = useRef(0);

  const feverBurstParticles = useMemo(
    () => (feverReadyBurstSeq > 0 ? computeHudComboBurstParticles(4, isPastel) : []),
    [feverReadyBurstSeq, isPastel],
  );

  const showMascotCheer = (text: string) => {
    cheerSeqRef.current += 1;
    const seq = cheerSeqRef.current;
    setMascotCheer({ text, seq });
    if (cheerTimerRef.current !== null) {
      window.clearTimeout(cheerTimerRef.current);
    }
    cheerTimerRef.current = window.setTimeout(() => {
      setMascotCheer((cur) => (cur?.seq === seq ? null : cur));
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (cheerTimerRef.current !== null) {
        window.clearTimeout(cheerTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isFeverReady && !prevFeverReadyRef.current) {
      setFeverReadyBurstSeq((n) => n + 1);
      showMascotCheer(activeMascot.feverCheer);
    }
    prevFeverReadyRef.current = isFeverReady;
  }, [isFeverReady, activeMascot.feverCheer]);

  useEffect(() => {
    if (activeCascade >= 3 && activeCascade > lastCascadeCheeredRef.current) {
      lastCascadeCheeredRef.current = activeCascade;
      showMascotCheer(activeMascot.cascadeCheer);
    } else if (activeCascade === 0) {
      lastCascadeCheeredRef.current = 0;
    }
  }, [activeCascade, activeMascot.cascadeCheer]);

  const handleCycleMascot = () => {
    const next = (mascotIndex + 1) % MASCOT_COMPANIONS.length;
    setMascotIndex(next);
    soundEngine.playMascotChirp(next);
    showMascotCheer(MASCOT_COMPANIONS[next].switchCheer);
    try {
      localStorage.setItem('sugar_crest_mascot_v1', String(next));
    } catch {
      // Ignore storage errors
    }
  };

  const choiceCount = targetChoices?.length ?? 0;
  const choiceIndex = targetIndex < choiceCount ? targetIndex : 0;
  const suggestion = targetChoices?.[choiceIndex];
  const focusedGoal = level.objectives.find(o => o.id === spotlightedObjectiveId);
  const goalRemaining = focusedGoal ? Math.max(0, focusedGoal.target -
    (focusedGoal.kind.type === 'score' ? hud.score : hud.objectives[focusedGoal.id] ?? 0)) : 0;

  const armedMeta = armedBooster
    ? BOOSTER_META.find((b) => b.id === armedBooster) ?? null
    : null;

  return (
    <div className="game-hud pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-2 pt-[max(0.25rem,env(safe-area-inset-top))] pb-[max(var(--hud-bottom-offset,38px),env(safe-area-inset-bottom))] sm:px-3 sm:pt-[max(0.375rem,env(safe-area-inset-top))] sm:pb-[max(var(--hud-bottom-offset,44px),env(safe-area-inset-bottom))]">
      {/* Top Unified HUD Strip */}
      <div className="hud-rail animate-hud-in mx-auto flex w-full max-w-[690px] flex-col items-center gap-1.5 sm:max-w-[776px] max-[360px]:[zoom:0.86]">
        <div
          className={`hud-strip pointer-events-auto relative flex w-full items-center justify-between gap-1 border-2 px-2 py-2 sm:gap-2.5 sm:px-4 ${
            isPastel ? 'rounded-[28px]' : 'rounded-3xl'
          } ${vTheme.hudStripClass} ${tutorialHighlightGoals ? 'z-20' : ''}`}
        >
          {/* Glossy candy specular highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
          >
            <div
              className={`absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b to-white/0 ${
                isPastel ? 'from-white/25' : 'from-white/10'
              }`}
            />
          </div>

          {/* Left: Stars + Score Progress with Star Threshold Ticks */}
          <HudScoreCluster
            score={hud.score}
            starThresholds={level.starThresholds}
            isRush={isRush}
            isZen={isZenMode}
            isBoss={isBossMode}
            isDuel={isDuelMode}
            isDark={vTheme.isDark}
            isPastel={isPastel}
            hudTrackBgClass={vTheme.hudTrackBgClass}
            hudScoreTextClass={vTheme.hudScoreTextClass}
            hudSubTextClass={vTheme.hudSubTextClass}
          />

          {/* Center: Endless Rush Wave & Bonus Status OR Circular Progress Rings for Level Objectives */}
          {isRush && rushRank ? (
            <div
              data-testid="hud-rush-status"
              className={`relative z-10 flex min-w-0 flex-col items-center gap-1 px-2.5 py-1.5 sm:px-3.5 ${
                isPastel
                  ? 'rounded-2xl border-2 border-pink-100/95 bg-gradient-to-b from-[#be185d]/95 via-[#9d174d]/95 to-[#831843]/95 shadow-[inset_0_2px_6px_rgba(76,5,38,0.45),0_2px_8px_rgba(131,24,67,0.28)]'
                  : 'rounded-2xl border border-cyan-300/35 bg-slate-950/75 shadow-[inset_0_1.5px_6px_rgba(0,0,0,0.45)]'
              }`}
              aria-label="Endless Sugar Rush Progress"
            >
              <div className="flex items-center gap-2">
                <span
                  data-testid="hud-rush-wave"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/55 px-2 py-0.5 font-display text-[11px] font-bold text-slate-950 shadow-sm whitespace-nowrap tabular-nums sm:px-2.5 sm:text-xs"
                  style={{ backgroundColor: rushRank.current.badgeColor }}
                >
                  <RushBoltIcon className="h-3.5 w-3.5 opacity-100 sm:h-4 sm:w-4" />
                  W{rushWave} · {rushMult.toFixed(1)}×
                </span>
                {(hud.bonusTimeEarned ?? 0) > 0 && (
                  <span
                    data-testid="hud-rush-bonus-total"
                    className={`inline-flex items-center gap-0.5 text-[11px] font-extrabold tabular-nums whitespace-nowrap [text-shadow:0_1px_2px_rgba(15,23,42,0.65)] ${
                      activeBonusPulse?.isClutch
                        ? 'text-amber-200'
                        : 'text-emerald-200'
                    }`}
                  >
                    <TimerCrystalIcon
                      urgent={Boolean(activeBonusPulse?.isClutch)}
                      className="h-4 w-4 opacity-100"
                    />+{hud.bonusTimeEarned}s
                  </span>
                )}
              </div>
              <div
                aria-hidden="true"
                className="relative h-2 w-28 overflow-hidden rounded-full bg-black/35 ring-1 ring-white/20 sm:w-40"
              >
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-cyan-300 via-amber-300 to-fuchsia-300 transition-[width] duration-200 ease-out"
                  style={{ width: `${Math.max(5, Math.min(100, rushWavePct))}%` }}
                >
                  <span className="absolute inset-x-1 top-0.5 h-0.5 rounded-full bg-white/75" />
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wide tabular-nums whitespace-nowrap">
                {activeBonusPulse ? (
                  <span
                    key={activeBonusPulse.seq}
                    data-testid="hud-rush-bonus-pulse"
                    className={`animate-score-bump font-extrabold tracking-wide [text-shadow:0_1px_2px_rgba(15,23,42,0.65)] ${
                      activeBonusPulse.isClutch ? 'text-amber-200' : 'text-emerald-200'
                    }`}
                  >
                    +{activeBonusPulse.seconds}s {activeBonusPulse.reason || 'BONUS'}
                  </span>
                ) : (
                  <span
                    data-testid="hud-rush-meta"
                    className="text-white/95 [text-shadow:0_1px_2px_rgba(15,23,42,0.55)]"
                  >
                    {rushRank.current.name}
                    <span className="max-[374px]:hidden"> · Crushed {rushCrushed}</span>
                  </span>
                )}
              </div>
            </div>
          ) : isBossMode ? (
            <div
              data-testid="hud-boss-bar"
              data-enraged={bossEnraged ? 'true' : undefined}
              className={`relative z-10 grid min-w-0 flex-1 max-w-[290px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1 rounded-2xl border-2 px-1.5 py-1 sm:px-2.5 sm:py-1.5 ${
                bossEnraged
                  ? 'border-rose-400 bg-gradient-to-b from-[#5b0d2c]/95 via-[#3b0824]/95 to-[#1f0618]/95 shadow-[0_0_18px_rgba(244,63,94,0.5)]'
                  : bossTurnCounter <= 1
                    ? 'border-amber-300 bg-gradient-to-b from-[#4c1039]/95 via-[#310a2d]/95 to-[#1c0721]/95 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                    : 'border-fuchsia-300/75 bg-gradient-to-b from-[#33104c]/95 via-[#220a36]/95 to-[#150724]/95 shadow-[inset_0_1.5px_6px_rgba(0,0,0,0.5)]'
              }`}
              aria-label={`${getBossName(bossMaxHp)} HP ${bossHp} of ${bossMaxHp}${bossEnraged ? ' (Enraged)' : ''}`}
            >
              {/* Matched candies fly here, so the anchor itself never moves. */}
              <span
                data-objective-id="boss-hp"
                data-testid="hud-boss-king"
                aria-hidden="true"
                className="row-span-2 grid size-8 shrink-0 place-items-center sm:size-12"
              >
                <span
                  key={hud.bossHitSeq ?? 0}
                  className={(hud.bossHitSeq ?? 0) > 0 ? 'animate-boss-flinch size-full' : 'size-full'}
                >
                  <LicoriceKingIcon
                    mood={hud.bossStunned ? 'stunned' : bossEnraged ? 'enraged' : 'calm'}
                    className="size-full"
                  />
                </span>
              </span>
              <div className="flex items-center justify-center sm:justify-between gap-1 text-[10px] font-extrabold tracking-wide uppercase">
                <span className="hud-boss-name hidden items-center gap-1 truncate text-fuchsia-100 sm:inline-flex">
                  <span className="truncate">{getBossName(bossMaxHp).replace('Licorice ', '')}</span>
                  {bossEnraged && (
                    <span
                      data-testid="hud-boss-enraged-badge"
                      className="shrink-0 rounded bg-rose-500 px-1 py-px text-[10px] font-black text-white shadow-xs"
                    >
                      ENRAGED
                    </span>
                  )}
                </span>
                <span
                  data-testid="hud-boss-curse-timer"
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black tabular-nums whitespace-nowrap ${
                    bossTurnCounter <= 1
                      ? 'animate-pulse bg-amber-400 text-slate-950'
                      : bossEnraged
                        ? 'bg-rose-500/35 text-rose-100'
                        : 'bg-white/12 text-fuchsia-200'
                  }`}
                >
                  {hud.bossStunned
                    ? 'Stunned!'
                    : bossEnraged
                      ? `Curse ×3 in ${bossTurnCounter}`
                      : `Curse in ${bossTurnCounter}`}
                </span>
              </div>
              <div className="relative h-4 w-full overflow-hidden rounded-full border border-white/25 bg-black/55 shadow-inner">
                <div
                  data-testid="hud-boss-hp-lag"
                  className="absolute inset-y-0 left-0 rounded-full bg-amber-200/85 transition-[width] duration-300 ease-out"
                  style={{ width: `${bossLagPct}%` }}
                />
                <div
                  key={hud.bossHitSeq ?? 0}
                  data-testid="hud-boss-hp-fill"
                  className={`relative h-full rounded-full transition-[width] duration-150 ease-out ${
                    bossEnraged
                      ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-400'
                      : 'bg-gradient-to-r from-rose-600 via-fuchsia-500 to-purple-400'
                  }`}
                  style={{ width: `${bossHpPct}%` }}
                >
                  <span className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/45" />
                </div>
                <span
                  data-testid="hud-boss-hp-text"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap text-[10px] font-black text-white tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
                >
                  <span className="hud-boss-hp-short sm:hidden">{bossHp.toLocaleString()}</span>
                  <span className="hud-boss-hp-long hidden sm:inline">
                    {bossHp.toLocaleString()} / {bossMaxHp.toLocaleString()} HP
                  </span>
                </span>
              </div>
            </div>
          ) : isDuelMode ? (
            <div
              data-testid="hud-duel-board"
              className="relative z-10 flex min-w-0 flex-1 max-w-[274px] flex-col items-center gap-0.5 sm:gap-1 rounded-2xl border-2 border-amber-300/65 bg-slate-950/88 px-1.5 py-1 text-white shadow-[inset_0_1.5px_6px_rgba(0,0,0,0.5)] sm:px-2.5"
              aria-label={`Duel Score: You ${duelYouScore} versus Camila ${duelBotScore}`}
            >
              <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 sm:gap-1.5">
                <div
                  data-testid="hud-duel-you"
                  className={`relative flex min-w-0 flex-col items-center rounded-lg sm:rounded-xl border px-1 py-0.5 sm:px-1.5 transition-all ${
                    duelTurn === 'you'
                      ? 'border-emerald-300 bg-emerald-500/25 shadow-[0_0_10px_rgba(52,211,153,0.45)]'
                      : 'border-white/10 bg-white/5 opacity-75'
                  }`}
                >
                  <span className="text-[10px] font-black tracking-wider text-emerald-200 uppercase">You</span>
                  <span className="max-w-full truncate font-display text-[11px] font-bold leading-tight text-white tabular-nums sm:text-sm">
                    {duelYouScore.toLocaleString()}
                  </span>
                  {activeDuelGain?.owner === 'you' && (
                    <span
                      key={activeDuelGain.seq}
                      className="goal-gain pointer-events-none absolute -top-2 -right-1 z-20 rounded-full border border-white/80 bg-emerald-600 px-1 text-[10px] leading-3.5 font-black text-white shadow tabular-nums"
                    >
                      +{activeDuelGain.points}
                    </span>
                  )}
                </div>
                <span className="font-display text-[10px] font-black text-amber-300">VS</span>
                <div
                  data-testid="hud-duel-bot"
                  className={`relative flex min-w-0 flex-col items-center rounded-lg sm:rounded-xl border px-1 py-0.5 sm:px-1.5 transition-all ${
                    duelTurn === 'bot'
                      ? 'border-rose-300 bg-rose-500/28 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                      : 'border-white/10 bg-white/5 opacity-75'
                  }`}
                >
                  <span className="text-[10px] font-black tracking-wider text-rose-200 uppercase">Camila</span>
                  <span className="max-w-full truncate font-display text-[11px] font-bold leading-tight text-white tabular-nums sm:text-sm">
                    {duelBotScore.toLocaleString()}
                  </span>
                  {activeDuelGain?.owner === 'bot' && (
                    <span
                      key={activeDuelGain.seq}
                      className="goal-gain pointer-events-none absolute -top-2 -right-1 z-20 rounded-full border border-white/80 bg-rose-600 px-1 text-[10px] leading-3.5 font-black text-white shadow tabular-nums"
                    >
                      +{activeDuelGain.points}
                    </span>
                  )}
                </div>
              </div>
              {/* Tug-of-war lead ratio bar */}
              <div
                data-testid="hud-duel-tug-bar"
                aria-hidden="true"
                className="flex h-1.5 w-full overflow-hidden rounded-full bg-black/50 ring-1 ring-white/15"
              >
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-[width] duration-300 ease-out"
                  style={{ width: `${duelLead.youSharePct}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-rose-400 to-rose-600 transition-[width] duration-300 ease-out"
                  style={{ width: `${duelLead.botSharePct}%` }}
                />
              </div>
              <span
                data-testid="hud-duel-turn"
                className={`whitespace-nowrap text-[10px] font-black tracking-wider uppercase tabular-nums ${
                  duelTurn === 'bot' ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {duelTurn === 'bot' ? (
                  <>
                    <span className="sm:hidden">Camila&apos;s Turn…</span>
                    <span className="hidden sm:inline">Camila Thinking…</span>
                  </>
                ) : duelLead.status === 'leading' ? (
                  `Your Turn · +${duelLead.leadDelta.toLocaleString()}`
                ) : duelLead.status === 'trailing' ? (
                  `Your Turn · ${duelLead.leadDelta.toLocaleString()}`
                ) : (
                  'Your Turn · Even'
                )}
              </span>
            </div>
          ) : isZenMode ? (
            <div
              data-testid="hud-zen-status"
              className="relative z-10 flex items-center gap-1 sm:gap-2 rounded-2xl border-2 border-emerald-300/65 bg-emerald-950/85 px-1.5 py-1 text-emerald-50 shadow-[inset_0_1.5px_6px_rgba(0,0,0,0.4)] sm:px-3 sm:py-1.5"
              aria-label="Zen Sugar Garden"
            >
              <div className="hud-zen-name hidden flex-col leading-tight sm:flex">
                <span className="text-[10px] font-black tracking-wider text-emerald-300 uppercase whitespace-nowrap">
                  Zen Garden
                </span>
                <span className="text-[10px] font-semibold text-emerald-100/90 whitespace-nowrap">
                  {zenTier?.name ?? 'Relax & Match'}
                </span>
              </div>
              {onShuffleZenBoard && (
                <button
                  type="button"
                  data-testid="hud-zen-shuffle-btn"
                  title="Free gentle board shuffle"
                  aria-label="Shuffle Zen board for free"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onShuffleZenBoard();
                  }}
                  className="min-h-9 max-sm:min-h-10 min-w-10 rounded-xl border border-teal-200/75 bg-teal-500/25 px-1.5 py-1 sm:px-2 text-[10px] sm:text-[11px] font-extrabold text-teal-50 transition-colors hover:bg-teal-500/45 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-200 whitespace-nowrap"
                >
                  Shuffle
                </button>
              )}
              {onFinishZenSession && (
                <button
                  type="button"
                  data-testid="hud-zen-finish-btn"
                  onClick={onFinishZenSession}
                  className="min-h-9 max-sm:min-h-10 min-w-10 rounded-xl border border-emerald-200/80 bg-emerald-500/30 px-1.5 py-1 sm:px-2.5 text-[10px] sm:text-[11px] font-extrabold text-white transition-colors hover:bg-emerald-500/45 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 whitespace-nowrap"
                >
                  Finish
                </button>
              )}
            </div>
          ) : (
            <div
              className={`relative z-10 flex items-center justify-center ${
                level.objectives.length >= 3 ? 'gap-1 sm:gap-3' : 'gap-2 sm:gap-3'
              } ${
                isPastel
                  ? `${
                      vTheme.hudObjContainerClass ??
                      'rounded-full border-2 border-pink-100 bg-gradient-to-b from-[#d9387b] to-[#be185d] px-3 py-1.5 shadow-[inset_0_2px_6px_rgba(88,12,48,0.38)]'
                    } ${level.objectives.length >= 2 ? 'max-sm:!px-1.5 max-sm:!py-1' : ''}`
                  : ''
              }`}
              aria-label="Level Objectives"
            >
              {tutorialHighlightGoals && (
                <span aria-hidden="true" data-testid="practice-goal-pointer" className="practice-goal-pointer">
                  <svg viewBox="0 0 24 24" className="h-8 w-8" strokeLinejoin="round">
                    <path d="M12 2.5 21 12h-5v9H8v-9H3Z" fill="#f43f5e" stroke="#fff" strokeWidth="2.4" />
                  </svg>
                </span>
              )}
              {level.objectives.map((obj) => {
                const cur =
                  obj.kind.type === 'score' ? hud.score : hud.objectives[obj.id] ?? 0;
                const clampedCur = Math.min(cur, obj.target);
                const remaining = Math.max(0, obj.target - clampedCur);
                const pct = Math.min(1, cur / obj.target);
                const done = cur >= obj.target;
                const radius = 20;
                const circ = 2 * Math.PI * radius;
                const dashOffset = circ * (1 - pct);
                const ringTip = computeHudRingGlow(pct, radius);
                const compactObj = level.objectives.length >= 3;
                const isSpotlighted = spotlightedObjectiveId === obj.id;
                return (
                  <button
                    key={obj.id}
                    type="button"
                    disabled={done}
                    aria-pressed={isSpotlighted}
                    data-objective-id={obj.id}
                    data-testid={`hud-objective-${obj.id}`}
                    aria-label={
                      done
                        ? `${obj.label}: Complete`
                        : `${obj.label}: ${clampedCur} of ${obj.target}. Tap to spotlight on board`
                    }
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (!done && onSpotlightObjective) {
                        soundEngine.playObjectiveSpotlight();
                        onSpotlightObjective(obj.id);
                      }
                    }}
                    className={`hud-tactile group relative flex flex-col items-center ${
                      !done && onSpotlightObjective
                        ? 'cursor-pointer hover:scale-108 active:scale-95'
                        : 'cursor-default'
                    }`}
                    title={
                      done
                        ? `${obj.label}: Complete!`
                        : `${obj.label}: ${clampedCur}/${obj.target} (${remaining} left) · Tap to spotlight`
                    }
                  >
                    <div
                      key={obj.id}
                      className={`relative flex items-center justify-center rounded-full shadow-inner transition-all duration-200 ${
                        compactObj ? 'h-9.5 w-9.5 sm:h-12 sm:w-12' : 'h-11 w-11 sm:h-12 sm:w-12'
                      } ${
                        vTheme.hudObjWellClass
                      } ${
                        done
                          ? 'animate-ring-complete ring-2 ring-emerald-400/95 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                          : isSpotlighted
                            ? 'ring-2 ring-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.8)]'
                            : remaining === 1
                              ? 'animate-goal-final-pulse ring-2 ring-amber-300/95 shadow-[0_0_15px_rgba(251,191,36,0.72)]'
                              : pct > 0
                                ? 'ring-1 ring-amber-200/70'
                                : ''
                      }`}
                    >
                      {done && (
                        <span
                          aria-hidden="true"
                          className="animate-objective-burst pointer-events-none absolute -inset-1.5 rounded-full border-2 border-emerald-300/95 bg-emerald-300/20"
                        />
                      )}
                      <svg className="absolute inset-0" viewBox="0 0 48 48">
                        <circle
                          cx="24"
                          cy="24"
                          r={radius}
                          fill="none"
                          stroke={vTheme.isDark ? '#2a3655' : vTheme.hudObjTrackColor ?? '#fce7f3'}
                          strokeWidth="4.5"
                        />
                        <circle
                          cx="24"
                          cy="24"
                          r={radius}
                          fill="none"
                          stroke={
                            done
                              ? '#10b981'
                              : isSpotlighted
                                ? '#22d3ee'
                                : isPastel
                                  ? vTheme.hudObjRingColor ?? '#f43f5e'
                                  : '#ec4899'
                          }
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={dashOffset}
                          transform="rotate(-90 24 24)"
                          className="transition-[stroke-dashoffset] duration-300 ease-out"
                        />
                        {ringTip.showTip && (
                          <g opacity={ringTip.glowAlpha}>
                            <circle
                              cx={ringTip.tipX}
                              cy={ringTip.tipY}
                              r="4.2"
                              fill={done ? '#34d399' : isSpotlighted ? '#67e8f9' : '#fef08a'}
                              opacity="0.52"
                            />
                            <circle
                              cx={ringTip.tipX}
                              cy={ringTip.tipY}
                              r="2.1"
                              fill="#ffffff"
                            />
                          </g>
                        )}
                      </svg>
                      <ObjectiveIcon
                        kind={obj.kind}
                        className={`relative z-10 opacity-100 drop-shadow-[0_1.5px_2.5px_rgba(15,23,42,0.38)] transition-transform duration-150 group-hover:scale-110 ${
                          compactObj ? 'h-[26px] w-[26px] sm:h-[34px] sm:w-[34px]' : 'h-[31px] w-[31px] sm:h-[34px] sm:w-[34px]'
                        }`}
                      />
                    </div>
                    <span
                      className={`-mt-2 z-10 rounded-full border text-[10px] font-extrabold tabular-nums shadow sm:text-[11px] ${
                        done
                          ? 'animate-badge-pop inline-flex h-[19px] w-[19px] items-center justify-center border-white/75 bg-emerald-500 p-0 text-white sm:h-[21px] sm:w-[21px]'
                          : isSpotlighted
                            ? 'border-cyan-200 bg-cyan-400 px-1.5 py-0.5 text-slate-950'
                            : isPastel
                              ? `${vTheme.hudObjBadgeClass ?? 'border-amber-200 bg-[#fff9eb] text-[#9d174d]'} px-1.5 py-0.5`
                              : 'border-white/30 bg-rose-600 px-1.5 py-0.5 text-white'
                      }`}
                    >
                      {done ? (
                        <CheckGemIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      ) : obj.kind.type === 'score' ? (
                        `${Math.round(pct * 100)}%`
                      ) : (
                        `${clampedCur}/${obj.target}`
                      )}
                    </span>
                    {obj.kind.type !== 'score' && <GoalGain key={level.id} value={clampedCur} />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Right: Level + Moves Counter + Utility Buttons + Mascot Medallion */}
          <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div
              className={`relative flex min-w-[50px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 px-2 py-1 text-center transition-all duration-150 min-[400px]:px-2.5 sm:min-w-[60px] sm:px-3 ${
                isLowMoves
                  ? vTheme.isDark
                    ? 'animate-moves-urgent border-rose-400 bg-rose-600/40 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.58),inset_0_1.5px_0_rgba(255,255,255,0.35)]'
                    : 'animate-moves-urgent border-white bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_3px_0_#881337,0_0_18px_rgba(225,29,72,0.55),inset_0_1.5px_0_rgba(255,255,255,0.45)]'
                  : `${vTheme.hudMovesBoxClass} shadow-[inset_0_1.5px_0_rgba(255,255,255,0.42),0_2px_6px_rgba(15,23,42,0.18)]`
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[inherit] bg-gradient-to-b from-white/20 to-white/0"
              />
              <span
                data-testid="hud-level-badge"
                className="relative z-10 inline-flex items-center gap-x-1 text-[10px] font-extrabold tracking-wider uppercase whitespace-nowrap opacity-95 max-[399px]:flex-col"
              >
                {isRush
                  ? isRushClutch
                    ? 'CLUTCH'
                    : 'RUSH'
                  : isBossMode
                    ? 'BOSS'
                    : isDuelMode
                      ? 'DUEL'
                      : isZenMode
                        ? 'ZEN'
                        : level.isDailyChallenge
                          ? 'DAILY'
                          : level.isCustomLevel
                            ? 'STUDIO'
                            : `Lv ${level.id}`}
                {!isRush && !sugarMode && !level.isDailyChallenge && !level.isCustomLevel && levelDifficulty === 'boss' && (
                  <span className="rounded bg-amber-400 px-1 py-px text-[10px] leading-none font-black text-slate-950">
                    BOSS
                  </span>
                )}
                {!isRush && !sugarMode && !level.isDailyChallenge && !level.isCustomLevel && levelDifficulty === 'hard' && (
                  <span className="rounded bg-rose-700 px-1 py-px text-[10px] leading-none font-black text-white">
                    HARD
                  </span>
                )}
              </span>
              <span
                key={isRush ? `rush-${Math.ceil(rushTimeLeft)}` : isZenMode ? 'zen-inf' : `moves-${turnsLeft}`}
                data-testid="hud-moves"
                aria-label={
                  isRush
                    ? `${Math.ceil(rushTimeLeft)} seconds left`
                    : isZenMode
                      ? 'Infinite moves'
                      : `${turnsLeft} ${isDuelMode ? 'of your turns' : 'moves'} left`
                }
                className={`relative z-10 font-display text-[23px] leading-none font-bold tabular-nums sm:text-[26px] ${
                  isLowMoves
                    ? vTheme.isDark
                      ? 'animate-low-moves text-rose-200 [text-shadow:0_0_10px_rgba(244,63,94,0.75)]'
                      : 'animate-low-moves text-white [text-shadow:0_1.5px_2px_rgba(136,19,55,0.65)]'
                    : `animate-score-bump ${vTheme.hudMovesNumClass}`
                }`}
              >
                {isRush
                  ? rushTimeLeft <= 10
                    ? `${rushTimeLeft.toFixed(1)}s`
                    : `${Math.ceil(rushTimeLeft)}s`
                  : isZenMode
                    ? '∞'
                    : turnsLeft}
              </span>
              {!isRush && (
                <span className="mb-1 text-[10px] leading-tight font-extrabold tracking-wider uppercase">
                  {isZenMode ? 'Relax' : isDuelMode ? 'Turns' : 'Moves'}
                </span>
              )}
              {(() => {
                const movesRatio = isZenMode
                  ? 1
                  : isRush
                    ? Math.max(0, Math.min(1, rushTimeLeft / 90))
                    : Math.max(0, Math.min(1, hud.movesLeft / Math.max(1, level.moves)));
                const barFill = isLowMoves
                  ? 'bg-gradient-to-r from-rose-300 via-white to-rose-200'
                  : movesRatio <= 0.4
                    ? 'bg-gradient-to-r from-amber-300 to-orange-400'
                    : 'bg-gradient-to-r from-emerald-300 via-teal-300 to-sky-300';
                return (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-1.5 bottom-0.5 h-[3.5px] overflow-hidden rounded-full ${
                      isLowMoves ? 'bg-black/32' : 'bg-black/18'
                    }`}
                  >
                    <span
                      className={`block h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${barFill}`}
                      style={{ transform: `scaleX(${movesRatio})` }}
                    />
                  </span>
                );
              })()}
            </div>

            {onToggleMusic && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-music-btn"
                aria-pressed={musicEnabled && !muted}
                aria-label={musicEnabled && !muted ? 'Turn background music off' : 'Turn background music on'}
                title={musicEnabled && !muted ? 'Music On [N]' : 'Music Off [N]'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMusic();
                }}
                className={`hud-tactile hidden h-[42px] w-[42px] shrink-0 items-center justify-center border transition-all duration-150 hover:-translate-y-0.5 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:flex ${
                  isPastel ? 'rounded-full' : 'rounded-xl'
                } ${
                  musicEnabled && !muted
                    ? isPastel
                      ? 'border-fuchsia-200 bg-gradient-to-b from-fuchsia-400 to-purple-600 text-white shadow-[0_2px_0_#7e22ce,0_0_12px_rgba(217,70,239,0.45)]'
                      : 'border-fuchsia-300/80 bg-gradient-to-b from-fuchsia-500/90 to-indigo-700/95 text-white shadow-[0_0_12px_rgba(217,70,239,0.45)]'
                    : isPastel
                      ? 'border-white/90 bg-white/85 text-[#7e22ce]/75 shadow-[0_2px_0_rgba(107,33,168,0.18)] hover:bg-white hover:text-[#6b21a8]'
                      : 'border-white/20 bg-[#111942]/85 text-slate-400 hover:bg-[#1a2761] hover:text-cyan-200'
                }`}
              >
                <MusicNoteGemIcon
                  muted={!(musicEnabled && !muted)}
                  className="h-[22px] w-[22px] shrink-0 opacity-100"
                />
              </button>
            )}

            {onToggleMute && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-mute-btn"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className={`hud-tactile ${
                  level.objectives.length >= 3 || isRush || isBossMode || isDuelMode ? 'hidden sm:flex' : 'flex'
                } h-[34px] w-[34px] shrink-0 items-center justify-center border transition-all duration-150 hover:-translate-y-0.5 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[42px] sm:w-[42px] ${
                  isPastel ? 'rounded-full' : 'rounded-xl'
                } ${
                  muted
                    ? 'border-rose-300/90 bg-rose-600/90 text-white shadow-[0_2px_0_#9f1239]'
                    : isPastel
                      ? 'border-white/90 bg-white/90 text-[#6b21a8] shadow-[0_2px_0_rgba(107,33,168,0.2)] hover:bg-white'
                      : 'border-cyan-400/50 bg-[#111942]/95 text-cyan-200 hover:bg-[#1a2761]'
                }`}
              >
                <AudioSpeakerIcon muted={muted} className="h-[17px] w-[17px] shrink-0 opacity-100 sm:h-[20px] sm:w-[20px]" />
              </button>
            )}

            <FullscreenButton
              testId="hud-fullscreen-btn"
              tabIndex={-1}
              iconClassName="h-[20px] w-[20px] shrink-0"
              className={`hud-tactile hidden h-[42px] w-[42px] shrink-0 items-center justify-center border transition-all duration-150 hover:-translate-y-0.5 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                // Boss health, duel scores and long goal lists need the room; the pause menu has it too
                level.objectives.length >= 3 || isBossMode || isDuelMode ? '' : 'md:flex'
              } ${
                isPastel
                  ? 'rounded-full border-white/90 bg-white/90 text-[#6b21a8] shadow-[0_2px_0_rgba(107,33,168,0.2)] hover:bg-white'
                  : 'rounded-xl border-cyan-400/50 bg-[#111942]/95 text-cyan-200 hover:bg-[#1a2761]'
              }`}
            />

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-pause-btn"
              aria-label="Pause game"
              title="Pause [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className={`hud-tactile flex h-[44px] w-[44px] shrink-0 items-center justify-center border hover:-translate-y-0.5 hover:scale-105 hover:brightness-108 active:translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[52px] sm:w-[52px] ${
                isPastel
                  ? vTheme.hudPauseBtnClass ??
                    'rounded-full border-white/90 bg-gradient-to-b from-[#fda4af] to-[#e11d48] text-white shadow-[0_2px_0_#9f1239]'
                  : 'rounded-xl border-emerald-200/75 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_2px_0_#065f46]'
              }`}
            >
              <PauseGemIcon className="h-[23px] w-[23px] opacity-100 drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.28)] sm:h-[27px] sm:w-[27px]" />
            </button>

            <div className="relative hidden shrink-0 sm:flex">
              <button
                type="button"
                tabIndex={-1}
                key={`mascot-${mascotIndex}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleCycleMascot();
                }}
                aria-label={`Mascot companion: ${activeMascot.name}. Click to switch`}
                title={`${activeMascot.name} · Click to switch companion`}
                className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 p-0.5 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isFeverHot
                    ? 'border-amber-300 bg-gradient-to-b from-amber-200 via-pink-200 to-rose-300 shadow-[0_0_14px_rgba(251,191,36,0.65)] animate-bounce'
                    : isLowMoves
                      ? 'border-rose-400 bg-gradient-to-b from-rose-100 to-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.45)] animate-low-moves'
                      : isPastel
                        ? vTheme.hudMascotClass ??
                          'border-[#fff4d6] bg-gradient-to-b from-[#ffe4f0] to-[#ffc2dc] shadow-[0_3px_10px_rgba(190,24,93,0.3)]'
                        : 'border-cyan-300/70 bg-gradient-to-b from-indigo-900 to-fuchsia-900 shadow-[0_3px_12px_rgba(56,189,248,0.3)]'
                } ${activeCascade > 0 && !isFeverHot && !isLowMoves ? 'animate-obj-bump' : ''}`}
              >
                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full">
                  <img
                    src={activeMascot.src}
                    alt={activeMascot.name}
                    draggable={false}
                    className="h-full w-full scale-[1.2] rounded-full object-contain opacity-100"
                  />
                </span>
                {(isFeverHot || activeCascade >= 2 || isLowMoves) && (
                  <span
                    aria-hidden="true"
                    className={`absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-white shadow ${
                      isFeverHot
                        ? 'bg-gradient-to-br from-amber-400 to-rose-500 text-white'
                        : activeCascade >= 2
                          ? 'bg-gradient-to-br from-fuchsia-500 to-indigo-500 text-white'
                          : 'bg-rose-500 text-white'
                    }`}
                  >
                    {isFeverHot ? (
                      <FeverFlameIcon variant="gold" className="h-[15px] w-[15px] opacity-100" />
                    ) : activeCascade >= 2 ? (
                      <HintSparkIcon className="h-[15px] w-[15px] opacity-100" />
                    ) : (
                      <RushBoltIcon className="h-[15px] w-[15px] opacity-100" />
                    )}
                  </span>
                )}
              </button>
              {mascotCheer && (
                <div
                  key={`cheer-${mascotCheer.seq}`}
                  data-testid="hud-mascot-cheer"
                  className={`animate-pop-in pointer-events-none absolute top-[calc(100%+68px)] right-0 z-30 origin-top-right whitespace-nowrap rounded-2xl border px-2.5 py-1 text-[11px] font-extrabold shadow-lg ${
                    isPastel
                      ? 'border-pink-200 bg-white/95 text-[#9d174d] shadow-[0_6px_16px_rgba(190,24,93,0.22)]'
                      : 'border-amber-300/80 bg-slate-950/95 text-amber-200 shadow-[0_6px_18px_rgba(0,0,0,0.5)]'
                  }`}
                >
                  {mascotCheer.text}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Slim Secondary Strip: Daily + Fever! Meter + Hint + Auto + Win Streak */}
        {focusedGoal && goalRemaining > 0 ? (
          <div
            key={focusedGoal.id}
            data-testid="target-guide"
            className={`target-guide pointer-events-auto flex min-h-[42px] max-w-full items-center gap-1.5 rounded-2xl border-2 border-cyan-200 px-1.5 py-1 shadow-md ${vTheme.isDark ? 'bg-slate-950 text-white' : 'bg-white text-indigo-950'}`}
          >
            <button
              type="button"
              className="flex flex-1 items-center gap-1.5 text-left"
              onClick={() => onSpotlightObjective?.(focusedGoal.id)}
            >
              <ObjectiveIcon kind={focusedGoal.kind} className="size-7 shrink-0" />
              <span aria-live="polite" className="flex flex-col text-[11px] leading-tight sm:text-xs">
                <strong className="font-extrabold">{focusedGoal.label} · {goalRemaining.toLocaleString()} left</strong>
                <span>{targetInstruction(focusedGoal.kind)}</span>
                {suggestion?.description && (
                  <span key={choiceIndex} data-testid="target-payoff" className={`font-extrabold ${vTheme.isDark ? 'text-cyan-200' : 'text-teal-700'}`}>
                    {suggestion.description}
                  </span>
                )}
              </span>
              <span className="sr-only">Close target guide</span>
            </button>
            {choiceCount > 1 && (
              <button
                type="button"
                data-testid="next-target-move"
                aria-label={`Next move for ${focusedGoal.label}, showing ${choiceIndex + 1} of ${choiceCount}`}
                className="flex min-h-10 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-white/60 bg-gradient-to-b from-indigo-500 to-violet-800 px-2 text-[11px] leading-tight font-bold text-white shadow-sm active:scale-95"
                onClick={() => {
                  soundEngine.playObjectiveSpotlight();
                  onTargetIndex?.((choiceIndex + 1) % choiceCount);
                }}
              >
                <span>Next ›</span>
                <span className="tabular-nums text-cyan-100">{choiceIndex + 1}/{choiceCount}</span>
              </button>
            )}
            <button type="button" aria-label="Close target guide" className="grid h-10 w-6 shrink-0 place-items-center" onClick={() => onSpotlightObjective?.(focusedGoal.id)}>
              <CloseGemIcon className="size-4" />
            </button>
          </div>
        ) : (
        <div className="hud-tools pointer-events-auto flex w-full items-center justify-between gap-1 px-0.5 sm:gap-2 sm:px-1">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDaily();
            }}
            aria-label={
              dailyReadyCount > 1
                ? `Daily Rewards (${dailyReadyCount} ready)`
                : dailyClaimable || dailyReadyCount === 1
                  ? 'Daily Ready'
                  : 'Daily Rewards'
            }
            className={`hud-tactile relative flex h-[38px] items-center gap-1.5 border px-2.5 text-[11px] font-extrabold hover:-translate-y-0.5 hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
              isPastel ? 'rounded-full shadow-[0_2px_0_rgba(190,24,93,0.22),inset_0_1px_0_rgba(255,255,255,0.7)]' : 'rounded-xl shadow'
            } ${
              dailyClaimable || dailyReadyCount > 0
                ? vTheme.isDark
                  ? 'border-rose-400/70 bg-rose-950/90 text-rose-100 hover:bg-rose-900/90'
                  : vTheme.hudDailyReadyBtnClass ??
                    'border-pink-200 bg-gradient-to-b from-white to-[#ffe4f0] text-[#be185d] hover:brightness-105'
                : vTheme.hudDailyBtnClass
            }`}
          >
            <DailyGiftIcon className="h-[14px] w-[14px] shrink-0 opacity-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)] sm:h-[18px] sm:w-[18px]" />
            <span className={winStreak > 0 ? 'hidden min-[500px]:inline' : ''}>
              {dailyReadyCount > 1 ? (
                <>
                  Daily <span className="hidden tabular-nums sm:inline">({dailyReadyCount})</span>
                </>
              ) : dailyClaimable || dailyReadyCount === 1 ? (
                <>
                  Daily<span className="hidden sm:inline"> Ready</span>
                </>
              ) : (
                'Daily'
              )}
            </span>
            {(dailyClaimable || dailyReadyCount > 0) && (
              <span
                aria-hidden="true"
                className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow-xs tabular-nums"
              >
                {dailyReadyCount > 0 ? dailyReadyCount : '!'}
              </span>
            )}
          </button>

          {/* Fever! Multiplier Bar — transforms into clickable Overdrive BLAST! button at 100% */}
          {isFeverReady ? (
            <div className="relative inline-flex shrink-0 items-center justify-center overflow-visible">
              {feverReadyBurstSeq > 0 && (
                <span
                  key={`fever-ready-burst-${feverReadyBurstSeq}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible"
                >
                  <span className="animate-combo-burst-ring absolute h-9 w-28 rounded-full border-2 border-amber-200 shadow-[0_0_16px_rgba(250,204,21,0.9)]" />
                  <span className="animate-combo-burst-ring-outer absolute h-10 w-32 rounded-full border border-rose-300/90 shadow-[0_0_18px_rgba(244,63,94,0.8)]" />
                  <BurstSparks particles={feverBurstParticles} />
                </span>
              )}
              <button
                type="button"
                tabIndex={-1}
                disabled={isDuelBotTurn}
                data-testid="hud-fever-btn"
                aria-label="Unleash Fever Overdrive Blast"
                title={isDuelBotTurn ? 'Waiting for Camila…' : 'Fever 100% Charged! Unleash Overdrive Blast [F]'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (!isDuelBotTurn) onTriggerFeverBlast?.();
                }}
                className={`hud-tactile animate-fever-glow animate-combo-counter-impact relative z-10 flex h-[38px] shrink-0 items-center gap-1.5 overflow-hidden border-2 border-amber-200 bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-600 px-3 text-[11px] font-extrabold text-white ring-2 ring-amber-300/80 transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.04] hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 sm:h-9 sm:gap-2 sm:px-3.5 sm:text-xs ${
                  isPastel
                    ? 'rounded-full shadow-[0_2px_0_#9f1239,0_0_18px_rgba(251,191,36,0.75)]'
                    : 'rounded-xl shadow-[0_0_20px_rgba(251,191,36,0.8)]'
                }`}
              >
                <FeverFlameIcon variant="gold" className="relative z-10 h-[15px] w-[15px] shrink-0 opacity-100 sm:h-[18px] sm:w-[18px]" />
                <span className="relative z-10 font-display tracking-wide whitespace-nowrap drop-shadow-[0_1px_1.5px_rgba(136,19,55,0.7)]">
                  BLAST!
                </span>
                <span className="relative z-10 hidden rounded-md bg-amber-200 px-1.5 py-0.5 text-[10px] leading-none font-black text-slate-950 shadow-xs sm:inline">
                  OVERDRIVE [F]
                </span>
              </button>
            </div>
          ) : (
            <div
              data-testid="hud-fever-bar"
              className={`relative flex h-[38px] shrink-0 items-center gap-1.5 overflow-hidden border px-2.5 text-[11px] font-bold text-white transition-all duration-200 sm:h-9 sm:gap-2 sm:px-3.5 sm:text-xs ${
                isPastel ? 'rounded-full shadow-[0_2px_0_rgba(15,23,42,0.22),inset_0_1.5px_0_rgba(255,255,255,0.38)]' : 'rounded-xl shadow'
              } ${
                isFeverHot
                  ? 'animate-fever-glow border-amber-200 bg-gradient-to-r from-rose-600 via-fuchsia-600 to-amber-500 ring-1 ring-amber-300/60'
                  : isPastel
                    ? vTheme.hudFeverBarClass ??
                      'border-pink-200/90 bg-gradient-to-b from-[#ec4899] to-[#be185d]'
                    : 'border-slate-700 bg-slate-900/92'
              }`}
              aria-label={`Fever meter ${hud.feverMeter} percent`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[inherit] bg-gradient-to-b from-white/30 to-white/0"
              />
              <span className="relative z-10 inline-flex items-center gap-0.5 font-extrabold text-amber-100 [text-shadow:0_1px_2px_rgba(15,23,42,0.5)] whitespace-nowrap sm:gap-1">
                <FeverFlameIcon variant="gold" className="h-[14px] w-[14px] opacity-100 sm:h-[18px] sm:w-[18px]" />
                <span className="hud-fever-word hidden min-[440px]:inline">Fever!</span>
              </span>
              <div
                className={`relative z-10 h-2 w-8 overflow-hidden rounded-full ring-1 ring-black/25 shadow-inner min-[420px]:w-12 sm:w-24 ${
                  isPastel ? vTheme.hudFeverTrackClass ?? 'bg-[#831843]/55' : 'bg-slate-700/90'
                }`}
              >
                <div
                  className="relative h-full w-full origin-left overflow-hidden rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 transition-[transform,opacity] duration-150"
                  style={{
                    transform: `scaleX(${Math.max(0.001, hud.feverMeter / 100)})`,
                    opacity: hud.feverMeter > 0 ? 1 : 0,
                  }}
                >
                  {hud.feverMeter > 4 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-2 rounded-full bg-white/95 shadow-[0_0_8px_rgba(255,255,255,0.95)]"
                    />
                  )}
                </div>
                {[25, 50, 75].map((tick) => (
                  <span
                    key={tick}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 w-px bg-white/35"
                    style={{ left: `${tick}%` }}
                  />
                ))}
              </div>
              <span className="relative z-10 hidden font-extrabold tabular-nums text-[10px] text-white [text-shadow:0_1px_2px_rgba(15,23,42,0.5)] min-[380px]:inline sm:text-[11px]">
                {hud.feverMeter}%
              </span>
              <span
                className={`relative z-10 rounded-md px-1 py-0.5 text-[10px] leading-none font-extrabold tabular-nums shadow-xs sm:px-1.5 sm:text-[10px] ${
                  hasFeverBonus
                    ? 'bg-amber-300 text-slate-950'
                    : 'bg-white/25 text-white [text-shadow:0_1px_1.5px_rgba(15,23,42,0.4)]'
                }`}
              >
                {feverBonusLabel}
              </span>
            </div>
          )}

          {activeCascade >= 2 && (
            <div
              key={`cascade-chain-${activeCascade}`}
              data-testid="hud-cascade-chain"
              aria-live="polite"
              className={`animate-badge-pop hidden shrink-0 items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-black tracking-wide uppercase tabular-nums shadow-md sm:inline-flex ${
                activeCascade >= 4
                  ? 'border-cyan-200 bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-amber-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.65)]'
                  : activeCascade === 3
                    ? 'border-fuchsia-200 bg-gradient-to-r from-fuchsia-600 to-rose-500 text-white shadow-[0_0_14px_rgba(232,121,249,0.55)]'
                    : 'border-amber-200 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
              }`}
            >
              <span>{activeCascade}×</span>
              <span>{activeCascade >= 4 ? 'MEGA' : 'CHAIN'}</span>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {onRequestHint && (
              <button
                type="button"
                tabIndex={-1}
                disabled={isDuelBotTurn}
                data-testid="hud-hint-btn"
                aria-label={isDuelBotTurn ? "Hint unavailable during Camila's turn" : 'Show move hint'}
                title={isDuelBotTurn ? 'Waiting for Camila…' : 'Show Best Move Hint [H]'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (!isDuelBotTurn) onRequestHint();
                }}
                className={`hud-tactile flex h-[38px] items-center gap-1 border px-2.5 text-[11px] font-extrabold hover:-translate-y-0.5 hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap sm:h-9 sm:px-2.5 sm:text-xs ${
                  isPastel ? 'rounded-full shadow-[0_2px_0_rgba(190,24,93,0.22),inset_0_1px_0_rgba(255,255,255,0.7)]' : 'rounded-xl shadow'
                } ${
                  hud.hintAvailable && !isDuelBotTurn
                    ? 'border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                    : vTheme.hudDailyBtnClass
                }`}
              >
                <HintSparkIcon className="h-[15px] w-[15px] shrink-0 opacity-100 sm:h-[16px] sm:w-[16px]" />
                <span>Hint</span>
              </button>
            )}

            {onToggleAutoPlay && (
              <button
                type="button"
                tabIndex={-1}
                disabled={isDuelBotTurn}
                data-testid="hud-autoplay-btn"
                aria-pressed={autoPlay}
                title={isDuelBotTurn ? 'Waiting for Camila…' : 'Toggle Sugar Bot Auto-Play [O]'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (!isDuelBotTurn) onToggleAutoPlay();
                }}
                className={`hud-tactile flex h-[38px] items-center gap-1 border px-2.5 text-[11px] font-extrabold hover:-translate-y-0.5 hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap sm:h-9 sm:px-3 sm:text-xs ${
                  isPastel ? 'rounded-full shadow-[0_2px_0_rgba(190,24,93,0.22),inset_0_1px_0_rgba(255,255,255,0.7)]' : 'rounded-xl shadow'
                } ${
                  autoPlay
                    ? 'animate-auto-glow border-cyan-100 bg-gradient-to-b from-cyan-300 via-teal-400 to-emerald-500 text-slate-950'
                    : vTheme.hudDailyBtnClass
                }`}
              >
                <AutoBotIcon active={autoPlay} className="h-[16px] w-[16px] shrink-0 opacity-100 sm:h-[18px] sm:w-[18px]" />
                <span>Auto{autoPlay && <span className="hidden sm:inline"> ON</span>}</span>
              </button>
            )}

            {/* Win Streak (only shown once an active streak begins) */}
            {winStreak > 0 && (
              <div
                data-testid="hud-win-streak"
                title={`${streakTier.name}: ${streakTier.summary}`}
                className={`flex h-[38px] items-center gap-1 border px-2 text-[11px] font-extrabold tabular-nums whitespace-nowrap shrink-0 sm:h-9 sm:px-3 sm:text-xs ${
                  isPastel ? 'rounded-full shadow-[0_2px_0_rgba(180,83,9,0.22)]' : 'rounded-xl shadow'
                } ${vTheme.hudWinBadgeClass}`}
              >
                <FeverFlameIcon variant="streak" className="h-[14px] w-[14px] shrink-0 opacity-100 sm:h-[18px] sm:w-[18px]" />
                <span>
                  {winStreak}<span className="hidden min-[500px]:inline"> WIN</span>
                </span>
                {streakTier.specials.length > 0 && (
                  <span className="hidden rounded-md bg-amber-400/95 px-1.5 py-0.5 text-[10px] leading-none font-extrabold text-slate-950 sm:inline">
                    +{streakTier.specials.length}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        )}
        {/* SUGAR CRUSH! Theme-Matched Royal Confectionary / Electric Neon Ribbon Banner */}
        {hud.sugarCrushActive && (
          <div
            className={`animate-sugar-pulse mt-1 inline-flex items-center justify-center ${
              isPastel
                ? 'drop-shadow-[0_6px_14px_rgba(190,24,93,0.42)]'
                : 'drop-shadow-[0_0_20px_rgba(255,42,157,0.65)]'
            }`}
          >
            <svg viewBox="0 0 24 28" aria-hidden="true" className="-mr-2.5 h-7 w-6 shrink-0 translate-y-1">
              <path
                d="M24 3 L3 3 L10 14 L2 25 L24 25 Z"
                fill={isPastel ? '#be123c' : '#1b0838'}
                stroke={isPastel ? '#fef08a' : '#00f5ff'}
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path d="M24 19 L14 25 L24 25 Z" fill="rgba(0,0,0,0.35)" />
            </svg>
            <div
              className={`relative z-10 inline-flex items-center gap-2 overflow-hidden rounded-full border-2 px-4 py-1 ${
                isPastel
                  ? 'border-[#fef08a] bg-gradient-to-r from-[#e11d48] via-[#ec4899] to-[#f59e0b] shadow-[0_4px_0_#9f1239,inset_0_2px_0_rgba(255,255,255,0.55)]'
                  : 'border-[#00f5ff] bg-gradient-to-r from-[#0c0a2a] via-[#2b0947] to-[#0b1538] shadow-[0_0_16px_rgba(0,245,255,0.5),inset_0_1.5px_0_rgba(255,255,255,0.45)]'
              }`}
            >
              <HintSparkIcon className="relative z-10 h-4.5 w-4.5 shrink-0" />
              <span
                className={`relative z-10 font-display text-sm font-bold tracking-wider text-white whitespace-nowrap ${
                  isPastel ? '[text-shadow:0_1.5px_2px_rgba(136,19,55,0.65)]' : 'neon-text-glow'
                }`}
              >
                SUGAR CRUSH!
              </span>
              <span
                className={`relative z-10 rounded-full border px-2 py-0.5 font-display text-xs font-extrabold text-slate-950 tabular-nums whitespace-nowrap ${
                  isPastel
                    ? 'border-white/90 bg-gradient-to-b from-amber-200 to-amber-400 shadow-sm'
                    : 'border-[#ff3b9a] bg-gradient-to-r from-[#ff2a9d] to-[#ffbe0b] shadow-[0_0_10px_rgba(255,42,157,0.65)]'
                }`}
              >
                +{hud.sugarCrushBonus.toLocaleString()}
              </span>
            </div>
            <svg viewBox="0 0 24 28" aria-hidden="true" className="-ml-2.5 h-7 w-6 shrink-0 translate-y-1">
              <path
                d="M0 3 L21 3 L14 14 L22 25 L0 25 Z"
                fill={isPastel ? '#d97706' : '#1b0838'}
                stroke={isPastel ? '#fef08a' : '#ff3b9a'}
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path d="M0 19 L10 25 L0 25 Z" fill="rgba(0,0,0,0.35)" />
            </svg>
          </div>
        )}

      </div>

      {/* Bottom Armed Booster Guidance / Live Special Combo Preview + Unified Booster Dock */}
      <div className="hud-dock-rail mx-auto flex w-full flex-col items-center gap-1.5">
        {armedMeta ? (
          <div
            data-testid="hud-armed-booster-banner"
            className={`animate-pop-in pointer-events-auto relative flex max-w-[calc(100vw-20px)] items-center gap-2 overflow-hidden rounded-2xl border-2 px-3 py-1.5 text-xs font-bold text-white shadow-[0_10px_24px_rgba(15,23,42,0.38),inset_0_1.5px_0_rgba(255,255,255,0.48)] sm:px-3.5 ${
              armedMeta.id === 'hammer'
                ? 'border-emerald-200/95 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600'
                : armedMeta.id === 'colorBomb'
                  ? 'border-amber-200/95 bg-gradient-to-r from-amber-600 via-fuchsia-600 to-purple-600'
                  : armedMeta.id === 'stripeBrush'
                    ? 'border-sky-200/95 bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-600'
                    : 'border-rose-200/95 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-600'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0.5 h-1 rounded-full bg-white/30"
            />
            <BoosterIcon id={armedMeta.id} className="relative z-10 h-4.5 w-4.5 shrink-0 drop-shadow" />
            <span className="relative z-10 min-w-0 leading-tight">
              <strong className="font-extrabold">{armedMeta.name}:</strong>{' '}
              <span className="opacity-95">{armedMeta.effect}</span>
            </span>
            <span className="relative z-10 hidden rounded-md bg-black/22 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white/90 sm:inline">
              Esc
            </span>
            <button
              type="button"
              onClick={onCancelBooster}
              aria-label="Cancel booster"
              className="hud-tactile relative z-10 ml-0.5 inline-flex min-h-8 shrink-0 items-center gap-1 rounded-xl bg-black/24 px-2 py-0.5 text-[11px] font-extrabold text-white transition-colors hover:bg-black/38 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <CloseGemIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Cancel</span>
            </button>
          </div>
        ) : comboMeta ? (
          <div
            data-testid="hud-combo-preview"
            className={`animate-pop-in pointer-events-none relative flex origin-bottom items-center gap-1.5 overflow-hidden rounded-2xl border-2 border-white/80 bg-gradient-to-r px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_10px_24px_rgba(15,23,42,0.36),inset_0_1.5px_0_rgba(255,255,255,0.55)] ${comboMeta.accent}`}
          >
            <RushBoltIcon className="relative z-10 h-4 w-4 shrink-0 drop-shadow" />
            <span className="relative z-10">{comboMeta.title}</span>
            <span className="relative z-10 hidden opacity-95 sm:inline">· {comboMeta.detail}</span>
          </div>
        ) : forgeMeta ? (
          <div
            data-testid="hud-forge-preview"
            className={`animate-pop-in pointer-events-none relative flex origin-bottom items-center gap-1.5 overflow-hidden rounded-2xl border-2 border-white/80 bg-gradient-to-r px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_10px_24px_rgba(15,23,42,0.34),inset_0_1.5px_0_rgba(255,255,255,0.5)] ${forgeMeta.accent}`}
          >
            <HintSparkIcon className="relative z-10 h-4 w-4 shrink-0 drop-shadow" />
            <span className="relative z-10">{forgeMeta.title}</span>
            <span className="relative z-10 hidden opacity-95 sm:inline">· {forgeMeta.detail}</span>
          </div>
        ) : dockHoverPreview ? (
          <div
            data-testid="hud-dock-hover-preview"
            className={`animate-pop-in pointer-events-none relative flex max-w-[calc(100vw-24px)] origin-bottom items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-[0_6px_16px_rgba(15,23,42,0.34)] ${
              dockHoverPreview.tone === 'restock'
                ? 'border-amber-300/90 bg-slate-950/92 text-amber-100'
                : isPastel
                  ? 'border-white/90 bg-[#3b1259]/92 text-white'
                  : 'border-cyan-300/65 bg-slate-950/92 text-slate-100'
            }`}
          >
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] leading-none font-black tracking-wide ${
                dockHoverPreview.tone === 'restock'
                  ? 'bg-amber-400 text-slate-950'
                  : dockHoverPreview.tone === 'map'
                    ? 'bg-emerald-400 text-slate-950'
                    : dockHoverPreview.tone === 'leaderboard'
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-fuchsia-400 text-slate-950'
              }`}
            >
              {dockHoverPreview.badge}
            </span>
            <span className="truncate font-extrabold text-white">{dockHoverPreview.title}</span>
            <span className="hidden truncate text-[11px] font-medium text-white/85 sm:inline">
              · {dockHoverPreview.detail}
            </span>
          </div>
        ) : null}

        <div
          data-testid="bottom-hud-dock"
          onMouseLeave={() => setHoveredDockTarget(null)}
          className={`animate-dock-in pointer-events-auto relative flex w-fit max-w-[calc(100vw-12px)] items-center justify-center gap-1 border-2 px-2.5 py-2 min-[400px]:gap-1.5 min-[400px]:px-3 min-[420px]:gap-2 min-[420px]:px-3.5 sm:gap-3.5 sm:px-5 sm:py-2.5 ${
            isPastel ? 'rounded-full' : 'rounded-[1.75rem]'
          } ${vTheme.hudDockClass}`}
        >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        >
          {isPastel && (
            <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-white/0" />
          )}
        </div>
        {/* Left Navigation Utilities: Map, Leaderboard */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label={
              claimableChestsCount > 0
                ? `Open level map (${claimableChestsCount} star chest ready)`
                : 'Open level map'
            }
            title="Level Map"
            onMouseEnter={() => setHoveredDockTarget({ kind: 'map', claimableChests: claimableChestsCount })}
            onFocus={() => setHoveredDockTarget({ kind: 'map', claimableChests: claimableChestsCount })}
            onBlur={() => setHoveredDockTarget(null)}
            onClick={(e) => {
              e.currentTarget.blur();
              setHoveredDockTarget(null);
              onOpenMap();
            }}
            className={`hud-tactile group relative flex h-[38px] w-[38px] shrink-0 items-center justify-center border-2 shadow-sm transition-all duration-150 hover:-translate-y-1 hover:scale-105 hover:brightness-106 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 min-[400px]:h-[40px] min-[400px]:w-[40px] min-[420px]:h-[43px] min-[420px]:w-[43px] sm:h-[54px] sm:w-[54px] ${
              isPastel
                ? `rounded-full ${vTheme.hudDockUtilClass}`
                : `rounded-2xl ${vTheme.hudDockUtilClass}`
            }`}
          >
            <DockMapIcon className="h-[25px] w-[25px] opacity-100 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.28)] transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6 min-[400px]:h-[27px] min-[400px]:w-[27px] min-[420px]:h-[30px] min-[420px]:w-[30px] sm:h-[36px] sm:w-[36px]" />
            {claimableChestsCount > 0 && (
              <span
                aria-hidden="true"
                className="animate-badge-pop absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full border border-white bg-amber-400 px-1 text-[10px] font-extrabold text-slate-950 shadow sm:h-5 sm:min-w-[20px] sm:text-[11px]"
              >
                {claimableChestsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={
              claimableTrophiesCount > 0
                ? `Open Hall of Fame (${claimableTrophiesCount} trophy ready)`
                : 'Open global leaderboard'
            }
            title="Leaderboard & Trophies"
            onMouseEnter={() => setHoveredDockTarget({ kind: 'leaderboard', claimableTrophies: claimableTrophiesCount })}
            onFocus={() => setHoveredDockTarget({ kind: 'leaderboard', claimableTrophies: claimableTrophiesCount })}
            onBlur={() => setHoveredDockTarget(null)}
            onClick={(e) => {
              e.currentTarget.blur();
              setHoveredDockTarget(null);
              onOpenLeaderboard();
            }}
            className={`hud-tactile group relative flex h-[38px] w-[38px] shrink-0 items-center justify-center border-2 shadow-sm transition-all duration-150 hover:-translate-y-1 hover:scale-105 hover:brightness-106 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 min-[400px]:h-[40px] min-[400px]:w-[40px] min-[420px]:h-[43px] min-[420px]:w-[43px] sm:h-[54px] sm:w-[54px] ${
              isPastel
                ? `rounded-full ${vTheme.hudDockUtilClass}`
                : `rounded-2xl ${vTheme.hudDockUtilClass}`
            }`}
          >
            <DockTrophyIcon className="h-[24px] w-[24px] opacity-100 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.28)] transition-transform duration-150 group-hover:scale-110 group-hover:rotate-6 min-[400px]:h-[26px] min-[400px]:w-[26px] min-[420px]:h-[29px] min-[420px]:w-[29px] sm:h-[36px] sm:w-[36px]" />
            {claimableTrophiesCount > 0 && (
              <span
                aria-hidden="true"
                className="animate-badge-pop absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full border border-white bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow sm:h-5 sm:min-w-[20px] sm:text-[11px]"
              >
                {claimableTrophiesCount}
              </span>
            )}
          </button>
        </div>

        <div className={`hud-dock-divider h-7 w-px shrink-0 sm:h-11 ${vTheme.hudDockDividerClass}`} aria-hidden="true" />

        {/* Power-Up Boosters (1–6) with Live Stock Badges & Key Hints */}
        <div className="hud-dock-boosters flex items-center gap-1.5 sm:gap-2">
          {DOCK_BOOSTERS.map((b) => {
            const count = boosters[b.id];
            const isArmed = armedBooster === b.id;
            const isTutorialHighlighted = tutorialHighlightBooster === b.id && !isArmed;
            const outOfStock = count <= 0;
            const boosterHover: DockHoverTarget = {
              kind: 'booster',
              id: b.id,
              name: b.name,
              effect: b.effect,
              keyHint: b.keyHint,
              count,
            };
            return (
              <button
                key={b.id}
                type="button"
                tabIndex={-1}
                disabled={isDuelBotTurn}
                data-testid={`booster-${b.id}`}
                data-tutorial-highlight={isTutorialHighlighted ? 'true' : undefined}
                aria-label={
                  isDuelBotTurn
                    ? `${b.name} unavailable while Camila moves`
                    : outOfStock
                      ? `${b.name} (out of stock) - Open Booster Shop`
                      : `${b.name} (${count} left) - ${b.effect}`
                }
                title={
                  isDuelBotTurn
                    ? 'Waiting for Camila…'
                    : outOfStock
                      ? `${b.name}: Click to restock in Booster Shop`
                      : `${b.name} [${b.keyHint}]: ${b.effect}`
                }
                onMouseEnter={() => {
                  if (!isDuelBotTurn) setHoveredDockTarget(boosterHover);
                }}
                onFocus={() => {
                  if (!isDuelBotTurn) setHoveredDockTarget(boosterHover);
                }}
                onBlur={() => setHoveredDockTarget(null)}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setHoveredDockTarget(null);
                  if (isDuelBotTurn) return;
                  if (outOfStock) onOpenShop();
                  else onSelectBooster(b.id);
                }}
                className={`hud-tactile group relative flex h-[38px] w-[38px] shrink-0 items-center justify-center border-2 text-white disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 min-[390px]:h-[40px] min-[390px]:w-[40px] min-[420px]:h-[44px] min-[420px]:w-[44px] sm:h-[56px] sm:w-[56px] ${
                  isPastel
                    ? (visualTheme === 'classic' ? PASTEL_RAINBOW_BOOSTER_CLASSES[b.id] : undefined) ??
                      vTheme.hudDockBoosterClass ??
                      'rounded-full border-white/95 bg-gradient-to-b from-[#7dd3fc] via-[#38bdf8] to-[#0284c7] shadow-[0_3px_0_#0369a1,0_4px_10px_rgba(2,132,199,0.35)]'
                    : `rounded-2xl ${b.bg}`
                } ${
                  isArmed
                    ? 'scale-110 animate-armed-glow ring-2 ring-amber-200'
                    : isTutorialHighlighted
                      ? 'scale-110 ring-4 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.95)] animate-pulse'
                      : outOfStock
                        ? 'opacity-78 grayscale-[35%] hover:-translate-y-1 hover:scale-106 hover:opacity-100 hover:grayscale-0 active:scale-95'
                        : 'hover:-translate-y-1.5 hover:scale-108 hover:brightness-108 active:translate-y-0.5 active:scale-95'
                }`}
              >
                {isTutorialHighlighted && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg border-2 border-white bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950 shadow-lg"
                  >
                    Tap!
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-1 h-2 rounded-full bg-white/40"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 bottom-1 h-1.5 rounded-full bg-white/25"
                />
                <BoosterIcon
                  id={b.id}
                  className="relative z-10 h-[25px] w-[25px] opacity-100 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)] transition-transform duration-150 group-hover:scale-110 min-[390px]:h-[27px] min-[390px]:w-[27px] min-[420px]:h-[33px] min-[420px]:w-[33px] sm:h-[48px] sm:w-[48px]"
                />
                <span
                  className={`absolute -right-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full border-[1.5px] px-0.5 text-[10px] leading-none font-extrabold tabular-nums shadow sm:-right-1 sm:h-5.5 sm:min-w-[22px] sm:border-2 sm:px-1 sm:text-[11px] ${
                    isPastel
                      ? outOfStock
                        ? '-bottom-1 border-white bg-amber-400 text-slate-950 sm:-bottom-1'
                        : '-bottom-1 border-amber-200 bg-[#fff9eb] text-[#7c2d12] sm:-bottom-1'
                      : outOfStock
                        ? '-top-1 border-white bg-amber-500 text-white sm:-top-1.5'
                        : '-top-1 border-white bg-rose-600 text-white sm:-top-1.5'
                  }`}
                >
                  {outOfStock ? '+' : count}
                </span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -left-1.5 z-20 hidden h-4.5 min-w-[18px] items-center justify-center px-1 text-[10px] leading-none font-extrabold text-white sm:flex ${
                    isPastel
                      ? '-top-1.5 rounded-full border border-white/85 bg-[#4c1d95]/88 shadow-[0_1.5px_4px_rgba(59,7,100,0.45)]'
                      : '-bottom-1 rounded-md border border-white/70 bg-slate-950/92 text-slate-100 shadow-[0_1.5px_0_rgba(0,0,0,0.65)]'
                  }`}
                >
                  {b.keyHint}
                </span>
              </button>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
};

export const GameHud = React.memo(GameHudBase);
