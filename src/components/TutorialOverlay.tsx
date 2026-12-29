import React from 'react';
import { OBSTACLE_CLEAR_GUIDE, OBSTACLE_META } from '../game/levels';
import { getCandyIconPath, UI_ICON_PATHS } from '../game/spriteAtlas';
import { getVisualTheme } from '../game/themes';
import {
  MAX_TUTORIAL_LEVEL,
  describeSpecialShot,
  swipeDirection,
  type SpecialShot,
  type TutorialLesson,
  type TutorialMascotId,
  type TutorialStep,
} from '../game/tutorial';
import type { CandyColor, VisualThemeId } from '../game/types';
import {
  BoosterIcon,
  CheckGemIcon,
  CrownBadgeIcon,
  DropTargetIcon,
  FeverFlameIcon,
  HintSparkIcon,
  NextArrowGemIcon,
  ObstacleIcon,
  PracticeSwipeIcon,
  PracticeTapIcon,
  SkipNextGemIcon,
  SpecialCandyGuideIcon,
} from './GameIcons';

interface TutorialOverlayProps {
  lesson: TutorialLesson;
  step: TutorialStep;
  stepIndex: number;
  totalSteps: number;
  visualTheme: VisualThemeId;
  nudgePulse?: boolean;
  /** The right move just landed and the board is still settling. */
  landed?: boolean;
  /** The swap that would fire the special this step is about. */
  shot?: SpecialShot | null;
  onNext: () => void;
  onSkip: () => void;
}

const MASCOT_META: Record<
  TutorialMascotId,
  { name: string; src: string; ringClass: string; haloColor: string }
> = {
  tiffi: {
    name: 'Tiffi Pop',
    src: UI_ICON_PATHS.map,
    ringClass: 'border-rose-300 bg-gradient-to-br from-rose-400/25 via-fuchsia-400/20 to-amber-300/25',
    haloColor: 'rgba(244, 114, 182, 0.36)',
  },
  rex: {
    name: 'Gummi Rex',
    src: UI_ICON_PATHS.trophy,
    ringClass: 'border-amber-300 bg-gradient-to-br from-amber-400/25 via-orange-400/20 to-rose-300/25',
    haloColor: 'rgba(251, 191, 36, 0.36)',
  },
  mochi: {
    name: 'Mochi Cat',
    src: UI_ICON_PATHS.mascotMochi,
    ringClass: 'border-pink-300 bg-gradient-to-br from-pink-400/25 via-purple-400/20 to-sky-300/25',
    haloColor: 'rgba(232, 121, 249, 0.36)',
  },
  astro: {
    name: 'Astro Bear',
    src: UI_ICON_PATHS.mascotAstro,
    ringClass: 'border-cyan-300 bg-gradient-to-br from-cyan-400/25 via-sky-400/20 to-indigo-400/25',
    haloColor: 'rgba(56, 189, 248, 0.36)',
  },
};

function renderStepVisual(step: TutorialStep) {
  const v = step.visual;
  if (v.type === 'special') {
    const guideKind =
      v.special === 'striped-h' || v.special === 'striped-v'
        ? 'striped'
        : v.special === 'wrapped'
          ? 'wrapped'
          : v.special === 'fish'
            ? 'fish'
            : v.special === 'mystery'
              ? 'mystery'
              : 'color-bomb';
    return <SpecialCandyGuideIcon kind={guideKind} className="h-7 w-7" />;
  }
  if (v.type === 'combo') {
    return (
      <div className="flex items-center -space-x-1.5">
        <SpecialCandyGuideIcon kind="striped" className="h-6 w-6" />
        <SpecialCandyGuideIcon kind="wrapped" className="h-6 w-6" />
      </div>
    );
  }
  if (v.type === 'obstacle') {
    return <ObstacleIcon obstacle={v.obstacle} className="h-7 w-7" />;
  }
  if (v.type === 'booster') {
    return <BoosterIcon id={v.booster} className="h-7 w-7" />;
  }
  if (v.type === 'drop') {
    return <DropTargetIcon className="h-7 w-7" />;
  }
  if (v.type === 'fever') {
    return <FeverFlameIcon variant="gold" className="h-6 w-6" />;
  }
  if (v.type === 'graduation') {
    return <CrownBadgeIcon className="h-6 w-6" />;
  }
  return <HintSparkIcon className="h-6 w-6" />;
}

/** The candy color each lesson asks the player to match. */
const LESSON_COLORS: Partial<Record<number, CandyColor>> = {
  1: 'red',
  2: 'yellow',
  3: 'green',
  4: 'blue',
  5: 'yellow',
};

interface PracticeMiniDiagramProps {
  step: TutorialStep;
  isDark: boolean;
  color: CandyColor;
}

const PracticeMiniDiagram: React.FC<PracticeMiniDiagramProps> = ({ step, isDark, color }) => {
  if (
    step.action !== 'swap' &&
    step.action !== 'apply-booster' &&
    step.action !== 'select-booster'
  ) {
    return null;
  }

  const boxClass = isDark
    ? 'border-rose-300/35 bg-[#240d21]/85 text-rose-50'
    : 'border-rose-200/90 bg-white/90 text-rose-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]';
  const dimCellClass = isDark ? 'bg-white/10' : 'bg-rose-200/55';

  if (step.action === 'select-booster' || step.action === 'apply-booster') {
    const isSelect = step.action === 'select-booster';
    return (
      <div
        data-testid="practice-mini-diagram"
        aria-hidden="true"
        className={`hidden items-center justify-between gap-2.5 rounded-2xl border px-3 py-2 lg:flex ${boxClass}`}
      >
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-400/18">
          <span className="animate-practice-tap-ring absolute inset-1 rounded-full border-2 border-rose-300" />
          <span className="h-3.5 w-3.5 rounded-md bg-gradient-to-br from-[#ffe4e6] via-[#fb7185] to-[#e11d48] shadow-[0_0_10px_rgba(251,113,133,0.85)]" />
        </div>
        <div className="min-w-0 flex-1 text-[11px] leading-tight">
          <p className="font-extrabold tracking-wide uppercase">
            {isSelect ? 'Arm Booster' : 'Tap Target Tile'}
          </p>
          <p className={isDark ? 'text-slate-300' : 'text-purple-700/80'}>
            {isSelect
              ? 'Select the glowing tool in your dock'
              : 'Smashes 1 layer without using a move'}
          </p>
        </div>
      </div>
    );
  }

  const v = step.visual;

  if (v.type === 'combo') {
    return (
      <div
        data-testid="practice-mini-diagram"
        aria-hidden="true"
        className={`hidden items-center gap-3 rounded-2xl border px-3 py-2 lg:flex ${boxClass}`}
      >
        <div className="relative flex h-9 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500/20 via-amber-400/20 to-sky-400/20">
          <span className="animate-practice-tap-ring absolute inset-1 rounded-xl border border-amber-300/80" />
          <span className="h-3.5 w-3.5 -translate-x-0.5 rounded-full bg-gradient-to-br from-amber-300 to-rose-500 ring-1 ring-white/80 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
          <span className="h-3.5 w-3.5 translate-x-0.5 rounded-md bg-gradient-to-br from-sky-300 to-indigo-500 ring-1 ring-white/80 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
        </div>
        <div className="min-w-0 flex-1 text-[11px] leading-tight">
          <p className="font-extrabold tracking-wide uppercase">Special + Special</p>
          <p className={isDark ? 'text-slate-300' : 'text-purple-700/80'}>
            Swap adjacent specials for a mega blast
          </p>
        </div>
      </div>
    );
  }

  if (v.type === 'obstacle') {
    const obsMeta = OBSTACLE_META[v.obstacle];
    const obsGuide = OBSTACLE_CLEAR_GUIDE[v.obstacle];
    return (
      <div
        data-testid="practice-mini-diagram"
        aria-hidden="true"
        className={`hidden items-center gap-3 rounded-2xl border px-3 py-2 lg:flex ${boxClass}`}
      >
        <div className="flex shrink-0 items-center gap-1 rounded-xl bg-sky-400/14 p-1.5">
          <span className="h-3 w-3 rounded-full bg-gradient-to-br from-rose-400 to-red-500 ring-1 ring-white/75" />
          <span className="h-3 w-3 rounded-full bg-gradient-to-br from-rose-400 to-red-500 ring-1 ring-white/75" />
          <span className="animate-practice-pattern-lock flex h-6 w-6 items-center justify-center rounded-lg bg-white/15 p-0.5 shadow-[0_0_10px_rgba(56,189,248,0.65)]">
            <ObstacleIcon obstacle={v.obstacle} className="h-5 w-5" />
          </span>
        </div>
        <div className="min-w-0 flex-1 text-[11px] leading-tight">
          <p className="font-extrabold tracking-wide uppercase">
            {obsMeta.label} · {obsGuide.ruleShort}
          </p>
          <p className={isDark ? 'text-slate-300' : 'text-purple-700/80'}>
            {obsGuide.ruleDetail}
          </p>
        </div>
      </div>
    );
  }

  if (v.type === 'drop') {
    return (
      <div
        data-testid="practice-mini-diagram"
        aria-hidden="true"
        className={`hidden items-center gap-3 rounded-2xl border px-3 py-2 lg:flex ${boxClass}`}
      >
        <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-400/15">
          <DropTargetIcon className="h-5 w-5" />
          <span className="text-[10px] leading-none font-black text-emerald-400">▼</span>
        </div>
        <div className="min-w-0 flex-1 text-[11px] leading-tight">
          <p className="font-extrabold tracking-wide uppercase">Drop to Exit Arrow</p>
          <p className={isDark ? 'text-slate-300' : 'text-purple-700/80'}>
            Clear candies beneath the dragon to guide it down
          </p>
        </div>
      </div>
    );
  }

  if (v.type === 'fever') {
    return (
      <div
        data-testid="practice-mini-diagram"
        aria-hidden="true"
        className={`hidden items-center gap-3 rounded-2xl border px-3 py-2 lg:flex ${boxClass}`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20">
          <FeverFlameIcon variant="gold" className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1 text-[11px] leading-tight">
          <p className="font-extrabold tracking-wide uppercase">Fever Surge ×2.0</p>
          <p className={isDark ? 'text-slate-300' : 'text-purple-700/80'}>
            Chain matches to charge Fever and blast the board
          </p>
        </div>
      </div>
    );
  }
  const patternMeta: {
    label: string;
    result: string;
    cols: number;
    rows: number;
    staticCells: Array<[number, number]>;
    mover: [number, number];
    slideClass: string;
  } =
    v.type === 'special' && (v.special === 'striped-h' || v.special === 'striped-v')
      ? {
          label: '4 in a Line',
          result: 'Forges Striped Candy',
          cols: 4,
          rows: 2,
          staticCells: [
            [0, 0],
            [0, 2],
            [0, 3],
          ],
          mover: [1, 1],
          slideClass: 'animate-practice-slide-up',
        }
      : v.type === 'special' && v.special === 'wrapped'
        ? {
            label: 'T / L Shape',
            result: 'Forges Wrapped Blast',
            cols: 3,
            rows: 4,
            staticCells: [
              [1, 0],
              [1, 2],
              [2, 1],
              [3, 1],
            ],
            mover: [0, 1],
            slideClass: 'animate-practice-slide-down',
          }
        : v.type === 'special' && v.special === 'fish'
          ? {
              label: '2×2 Square',
              result: 'Spawns Homing Fish',
              cols: 3,
              rows: 2,
              staticCells: [
                [0, 0],
                [0, 1],
                [1, 0],
              ],
              mover: [1, 2],
              slideClass: 'animate-practice-slide-left',
            }
          : v.type === 'special' && v.special === 'color-bomb'
            ? {
                label: '5 in a Row',
                result: 'Forges Color Bomb',
                cols: 5,
                rows: 2,
                staticCells: [
                  [0, 0],
                  [0, 1],
                  [0, 3],
                  [0, 4],
                ],
                mover: [1, 2],
                slideClass: 'animate-practice-slide-up',
              }
            : {
                label: 'Match 3',
                result: 'Clears Row & Scores',
                cols: 3,
                rows: 2,
                staticCells: [
                  [0, 0],
                  [0, 2],
                ],
                mover: [1, 1],
                slideClass: 'animate-practice-slide-up',
              };

  const staticSet = new Set(patternMeta.staticCells.map(([r, c]) => `${r},${c}`));
  const moverKey = `${patternMeta.mover[0]},${patternMeta.mover[1]}`;
  const landingRow =
    patternMeta.slideClass === 'animate-practice-slide-up'
      ? patternMeta.mover[0] - 1
      : patternMeta.slideClass === 'animate-practice-slide-down'
        ? patternMeta.mover[0] + 1
        : patternMeta.mover[0];
  const landingCol =
    patternMeta.slideClass === 'animate-practice-slide-left'
      ? patternMeta.mover[1] - 1
      : patternMeta.mover[1];
  const landingKey = `${landingRow},${landingCol}`;
  const candy = getCandyIconPath(color);

  return (
    <div
      data-testid="practice-mini-diagram"
      aria-hidden="true"
      className={`relative hidden items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2 lg:flex ${boxClass}`}
    >
      <div
        className="relative grid shrink-0 gap-1"
        style={{
          gridTemplateColumns: `repeat(${patternMeta.cols}, 20px)`,
          gridTemplateRows: `repeat(${patternMeta.rows}, 20px)`,
        }}
      >
        {Array.from({ length: patternMeta.rows * patternMeta.cols }).map((_, idx) => {
          const r = Math.floor(idx / patternMeta.cols);
          const c = idx % patternMeta.cols;
          const key = `${r},${c}`;
          const isStatic = staticSet.has(key);
          const isMover = key === moverKey;
          const isLanding = key === landingKey;
          return (
            <span
              key={key}
              className={`relative flex h-5 w-5 items-center justify-center rounded-md ${dimCellClass} ${
                isLanding
                  ? 'ring-1 ring-amber-300/80 shadow-[0_0_8px_rgba(253,224,71,0.55)]'
                  : ''
              }`}
            >
              {isLanding && (
                <span className="animate-practice-tap-ring pointer-events-none absolute -inset-0.5 rounded-[4px] border border-amber-300/90" />
              )}
              {isStatic && (
                <img src={candy} alt="" className="animate-practice-pattern-lock h-[18px] w-[18px] object-contain" />
              )}
              {isMover && (
                <img src={candy} alt="" className={`${patternMeta.slideClass} z-10 h-[18px] w-[18px] object-contain`} />
              )}
            </span>
          );
        })}
      </div>
      <div className="min-w-0 flex-1 text-[11px] leading-tight">
        <p className="font-extrabold tracking-wide uppercase">{patternMeta.label}</p>
        <p className={isDark ? 'text-slate-300' : 'text-purple-700/80'}>{patternMeta.result}</p>
      </div>
    </div>
  );
};

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  lesson,
  step,
  stepIndex,
  totalSteps,
  visualTheme,
  nudgePulse = false,
  landed = false,
  shot = null,
  onNext,
  onSkip,
}) => {
  const vTheme = getVisualTheme(visualTheme);
  const isDark = vTheme.isDark;
  const mascot = MASCOT_META[step.mascot];
  const firing = step.action === 'use-special';
  const move = firing
    ? shot
    : step.action === 'swap' && step.swapFrom && step.swapTo
      ? { from: step.swapFrom, to: step.swapTo }
      : null;
  const direction = move && !landed ? swipeDirection(move.from, move.to) : null;
  const retry = nudgePulse && direction;
  const showSuccess = landed || (stepIndex > 0 && lesson.steps[stepIndex - 1]?.action === 'swap');
  const reward =
    step.action === 'swap' && step.visual.type === 'special'
      ? getCandyIconPath(LESSON_COLORS[lesson.levelId] ?? 'red', step.visual.special)
      : null;
  const title = landed
    ? step.doneTitle ?? 'Great swipe!'
    : retry ? `Try swiping ${direction}` : step.title;
  const message = landed
    ? step.doneMessage ?? 'Watch the board.'
    : retry
      ? 'Follow the arrow or tap the two candies it connects.'
      : firing && step.focusSpecial
        ? describeSpecialShot(shot, step.focusSpecial)
        : step.message;
  const stepsDone = stepIndex + (landed ? 1 : 0);
  const isInteractiveAction =
    move !== null ||
    step.action === 'swap' ||
    step.action === 'select-booster' ||
    step.action === 'apply-booster';
  const showPrimaryCta =
    step.action === 'acknowledge' || (firing && !shot && !landed);

  const containerPositionClass =
    step.bannerPlacement === 'top'
      ? 'justify-start pt-[140px] sm:pt-[148px] lg:items-end lg:justify-center lg:pt-0 lg:pr-5 xl:pr-9'
      : 'justify-end pb-[calc(var(--hud-dock-top,80px)+4px)] lg:items-end lg:justify-center lg:pb-0 lg:pr-5 xl:pr-9';

  const cardSurfaceClass = isDark
    ? 'border-rose-300/80 bg-gradient-to-br from-[#35102b]/98 via-[#221030]/98 to-[#170e2b]/98 text-white shadow-[0_20px_44px_rgba(18,4,16,0.86),0_0_28px_rgba(251,113,133,0.34),inset_0_1.5px_0_rgba(255,228,230,0.38)]'
    : 'border-[#fda4af] bg-gradient-to-br from-[#fff9fa]/99 via-[#fff3f6]/98 to-[#fff8f0]/98 text-slate-900 shadow-[0_20px_40px_rgba(159,18,57,0.22),0_4px_0_rgba(251,113,133,0.28),inset_0_2px_0_rgba(255,255,255,0.98)]';

  const eyebrowClass = isDark ? 'text-rose-300' : 'text-rose-700';
  const bodyClass = isDark ? 'text-slate-100' : 'text-slate-700';
  const tipClass = isDark ? 'text-amber-300' : 'text-rose-800';
  const actionCueClass = isDark ? 'text-rose-200' : 'text-rose-800';
  const skipBtnClass = isDark
    ? 'border-rose-200/35 bg-white/10 text-slate-100 hover:bg-white/20 hover:text-white'
    : 'border-rose-200 bg-gradient-to-b from-white to-rose-50 text-rose-950 shadow-[0_2px_0_rgba(225,29,72,0.16)] hover:brightness-103';

  return (
    <div
      data-testid="tutorial-overlay"
      data-tutorial-step={step.id}
      data-tutorial-level={lesson.levelId}
      role="region"
      aria-label={`Level ${lesson.levelId} Beginner Tutorial`}
      className={`practice-coach pointer-events-none fixed inset-0 z-25 flex flex-col items-center px-2.5 sm:px-4 ${containerPositionClass}`}
    >
      <div
        key={step.id}
        className={`pointer-events-auto relative flex w-full max-w-[496px] items-center gap-2.5 overflow-hidden rounded-2xl border-2 px-3 pt-3.5 pb-2.5 transition-transform duration-150 sm:gap-3.5 sm:rounded-3xl sm:px-4 sm:pt-3.5 sm:pb-3 lg:w-[278px] lg:max-w-[310px] lg:flex-col lg:items-stretch lg:gap-3 lg:p-4 xl:w-[306px] animate-practice-step-in ${cardSurfaceClass} ${nudgePulse ? 'ring-4 ring-amber-400/90' : ''}`}
      >
        {/* Starburst Nova rose-crimson top ribbon bar + gloss bevel */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-1.5"
          style={{
            background: showSuccess
              ? 'linear-gradient(90deg, #059669, #34d399 50%, #fef08a)'
              : 'linear-gradient(90deg, #e11d48 0%, #fb7185 45%, #ffe4e6 76%, #fde047 100%)',
          }}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-6 top-1.5 z-0 h-1.5 rounded-full ${
            isDark ? 'bg-white/14' : 'bg-white/72'
          }`}
        />

        {/* Header Row: Mascot Medallion + Lesson Progress (stacks neatly on desktop rail) */}
        <div className="practice-coach-mascot relative z-10 flex shrink-0 items-center gap-2.5 max-[360px]:hidden lg:gap-3">
          <div className={`relative shrink-0 ${nudgePulse ? 'animate-practice-nudge' : ''}`}>
            {isInteractiveAction && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-[18px] opacity-75 animate-pulse"
                style={{
                  boxShadow: `0 0 18px ${mascot.haloColor}, inset 0 0 8px rgba(255,255,255,0.45)`,
                }}
              />
            )}
            <div
              className={`relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border-2 sm:h-14 sm:w-14 ${mascot.ringClass}`}
              style={{
                boxShadow: `0 4px 14px ${mascot.haloColor}, inset 0 1.5px 0 rgba(255,255,255,0.85)`,
              }}
            >
              <img
                src={mascot.src}
                alt={mascot.name}
                className={`${landed ? 'animate-practice-cheer' : 'animate-mascot-bob'} h-11 w-11 object-contain sm:h-13 sm:w-13`}
                draggable={false}
              />
            </div>
            <div
              aria-hidden="true"
              className={`animate-badge-pop absolute -right-1.5 -bottom-1.5 flex h-7 w-7 items-center justify-center rounded-xl border-2 shadow-md ${
                isDark
                  ? 'border-rose-300/65 bg-[#38142b]'
                  : 'border-rose-200 bg-gradient-to-br from-white to-rose-50'
              }`}
            >
              {landed ? (
                <CheckGemIcon key="done" className="animate-badge-pop h-6 w-6" />
              ) : direction ? (
                <span
                  className="flex h-full w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-rose-500 to-rose-700 text-white"
                  style={{ transform: `rotate(${{ up: -90, right: 0, down: 90, left: 180 }[direction]}deg)` }}
                >
                  <svg viewBox="0 0 24 24" className="animate-practice-arrow h-5 w-5" fill="none"
                    stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12h16m-7-7 7 7-7 7" />
                  </svg>
                </span>
              ) : renderStepVisual(step)}
            </div>
          </div>
          <div className="hidden min-w-0 flex-1 lg:block">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide tabular-nums">
              {stepsDone > 0 ? (
                <CheckGemIcon className="animate-badge-pop h-3.5 w-3.5 shrink-0" />
              ) : (
                <HintSparkIcon className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className={eyebrowClass}>Lesson {lesson.levelId}/{MAX_TUTORIAL_LEVEL}</span>
              {totalSteps > 1 && (
                <>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className={isDark ? 'text-rose-200/90' : 'text-rose-700/85'}>
                    Step {stepIndex + 1}/{totalSteps}
                  </span>
                </>
              )}
            </div>
            {totalSteps > 1 && (
              <div className="mt-1.5 flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <span
                    key={i}
                    className={`relative h-2 flex-1 overflow-hidden rounded-full transition-all duration-300 ${
                      i < stepsDone
                        ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 shadow-[0_0_10px_rgba(52,211,153,0.55)]'
                        : i === stepIndex
                          ? 'bg-gradient-to-r from-[#e11d48] via-[#fb7185] to-[#ffe4e6] shadow-[0_0_10px_rgba(251,113,133,0.65)]'
                          : isDark
                            ? 'bg-white/15'
                            : 'bg-rose-200/80'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Animated Mini-Pattern Diagram (Desktop Side Rail) */}
        <PracticeMiniDiagram step={step} isDark={isDark} color={LESSON_COLORS[lesson.levelId] ?? 'red'} />

        {/* Lesson Copy */}
        <div className="relative z-10 min-w-0 flex-1" aria-live="polite">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wide tabular-nums sm:text-[11px] lg:hidden">
            {stepsDone > 0 ? (
              <CheckGemIcon className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <HintSparkIcon className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className={eyebrowClass}>
              Lesson {lesson.levelId}/{MAX_TUTORIAL_LEVEL}
            </span>
            {totalSteps > 1 && (
              <>
                <span aria-hidden="true" className="opacity-45">·</span>
                <span className={isDark ? 'text-slate-300' : 'text-rose-700/85'}>
                  Step {stepIndex + 1}/{totalSteps}
                </span>
              </>
            )}
          </div>
          {totalSteps > 1 && (
            <div className="mt-1 flex items-center gap-1 lg:hidden" aria-hidden="true">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <span
                  key={i}
                  className={`relative h-1.5 flex-1 overflow-hidden rounded-full transition-all duration-300 ${
                    i < stepsDone
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                      : i === stepIndex
                        ? 'bg-gradient-to-r from-[#e11d48] to-[#fb7185]'
                        : isDark
                          ? 'bg-white/15'
                          : 'bg-rose-200/85'
                  }`}
                />
              ))}
            </div>
          )}
          <h2 className="mt-0.5 text-balance font-display text-sm font-bold leading-snug sm:text-base lg:mt-0 lg:text-[17px]">
            {title}
          </h2>
          <p className={`mt-0.5 text-xs leading-snug font-medium sm:text-[13px] lg:mt-1.5 lg:leading-relaxed ${bodyClass}`}>
            {message}
          </p>
          {step.tip && !landed ? (
            <p className={`practice-coach-tip mt-1 hidden text-[11px] font-semibold sm:block lg:mt-2 ${tipClass}`}>
              Tip: {step.tip}
            </p>
          ) : null}
        </div>

        {/* Controls */}
        <div className="relative z-10 flex shrink-0 flex-col items-center gap-1.5 lg:flex-row lg:items-center lg:justify-between lg:pt-1">
          {reward && (
            <div
              data-testid="practice-reward"
              aria-hidden="true"
              className={`practice-reward ${landed ? 'practice-reward-won' : ''}`}
            >
              <span className="practice-reward-rays" />
              <img key={landed ? 'won' : 'goal'} src={reward} alt="" draggable={false} />
            </div>
          )}
          {showPrimaryCta && (
            <button
              type="button"
              data-testid="tutorial-next-btn"
              onClick={onNext}
              className="candy-btn-green inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[42px] sm:px-4 sm:text-sm lg:flex-1"
            >
              <span>{step.ctaLabel ?? (stepIndex + 1 < totalSteps ? 'Next' : 'Got It')}</span>
              {stepIndex + 1 < totalSteps ? (
                <NextArrowGemIcon className="h-4 w-4" />
              ) : (
                <CheckGemIcon className="h-4 w-4" />
              )}
            </button>
          )}
          {isInteractiveAction && (
            <span
              className={`hidden items-center gap-1.5 text-[11px] font-extrabold tracking-wide whitespace-nowrap sm:inline-flex ${actionCueClass} ${
                nudgePulse ? 'scale-105' : ''
              }`}
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
              </span>
              {move ? (
                <PracticeSwipeIcon className="animate-hand-nudge h-4 w-4 shrink-0" />
              ) : (
                <PracticeTapIcon className="h-4 w-4 shrink-0" />
              )}
              <span>
                {move
                  ? direction ? `Swipe ${direction}` : 'Nice!'
                  : step.action === 'select-booster'
                    ? 'Tap glowing booster'
                    : 'Tap glowing tile'}
              </span>
            </span>
          )}
          <button
            type="button"
            data-testid="tutorial-skip-btn"
            aria-label="Skip tutorial for this level"
            onClick={onSkip}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[38px] sm:px-3 ${skipBtnClass}`}
          >
            <SkipNextGemIcon className="h-3.5 w-3.5" />
            <span>Skip</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const CONFETTI = Array.from({ length: 14 }, (_, i) => ({
  left: `${8 + ((i * 37) % 84)}%`,
  '--drift': `${((i * 29) % 60) - 30}px`,
  '--rise': `${64 + ((i * 23) % 56)}px`,
  '--spin': `${180 + ((i * 97) % 360)}deg`,
  animationDelay: `${(i % 5) * 0.05}s`,
  background: ['#f43f5e', '#fbbf24', '#22c55e', '#38bdf8', '#a855f7'][i % 5],
})) as React.CSSProperties[];

/** Takes the coach's place for a moment after a lesson, so finishing one feels like finishing. */
export const LessonCompleteBanner: React.FC<{ lessonId: number; visualTheme: VisualThemeId }> = ({
  lessonId,
  visualTheme,
}) => {
  const isDark = getVisualTheme(visualTheme).isDark;
  const last = lessonId >= MAX_TUTORIAL_LEVEL;
  return (
    <div
      role="status"
      data-testid="lesson-complete"
      className="practice-coach pointer-events-none fixed inset-0 z-25 flex flex-col items-center justify-end px-2.5 pb-[92px] sm:pb-[110px]"
    >
      <div className="lesson-complete relative">
        {CONFETTI.map((style, i) => (
          <i key={i} aria-hidden="true" className="lesson-confetti" style={style} />
        ))}
        <div
          className={`relative flex items-center gap-3 rounded-3xl border-2 border-emerald-300 px-4 py-3 shadow-[0_16px_34px_rgba(6,78,59,0.34)] ${
            isDark ? 'bg-[#0d2f2b] text-white' : 'bg-gradient-to-b from-white to-emerald-50 text-emerald-950'
          }`}
        >
          {last ? <CrownBadgeIcon className="h-11 w-11 shrink-0" /> : <CheckGemIcon className="h-11 w-11 shrink-0" />}
          <div>
            <p className="font-display text-base leading-tight font-bold sm:text-lg">
              {last ? 'All lessons complete!' : `Lesson ${lessonId} complete!`}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: MAX_TUTORIAL_LEVEL }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 w-7 rounded-full ${
                    i + 1 < lessonId
                      ? 'bg-emerald-500'
                      : i + 1 === lessonId
                        ? 'lesson-pip-new bg-emerald-500'
                        : isDark ? 'bg-white/20' : 'bg-emerald-900/15'
                  }`}
                />
              ))}
            </div>
            <p className={`mt-1.5 text-xs font-semibold ${isDark ? 'text-emerald-100' : 'text-emerald-800'}`}>
              {last ? 'You know every move. Have fun!' : 'Now finish the goals.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
