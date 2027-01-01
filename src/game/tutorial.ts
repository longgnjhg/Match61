import {
  createBoard,
  detectCombo,
  findMatches,
  findValidMoves,
  isValidSwap,
  previewSwapOutcome,
  resolveCombo,
  resolveMatches,
  swapCandiesInPlace,
} from './engine';
import type {
  BoosterId,
  ComboKind,
  GridCell,
  GridPos,
  LevelConfig,
  ObstacleType,
  PracticeBlast,
  SpecialType,
  TutorialBoardHighlight,
} from './types';

export type TutorialMascotId = 'tiffi' | 'rex' | 'mochi' | 'astro';

export type TutorialVisualKind =
  | { type: 'match3' }
  | { type: 'special'; special: SpecialType }
  | { type: 'combo'; first: SpecialType; second: SpecialType }
  | { type: 'obstacle'; obstacle: ObstacleType }
  | { type: 'booster'; booster: BoosterId }
  | { type: 'drop' }
  | { type: 'fever' }
  | { type: 'graduation' };

export type TutorialStepAction =
  | 'swap'
  | 'use-special'
  | 'select-booster'
  | 'apply-booster'
  | 'acknowledge';

export interface TutorialStep {
  id: string;
  title: string;
  message: string;
  tip?: string;
  mascot: TutorialMascotId;
  visual: TutorialVisualKind;
  action: TutorialStepAction;
  bannerPlacement: 'top' | 'bottom';
  swapFrom?: GridPos;
  swapTo?: GridPos;
  focusCells?: GridPos[];
  focusObstacle?: ObstacleType;
  focusSpecial?: SpecialType;
  focusDropTargets?: boolean;
  highlightBooster?: BoosterId;
  lockOtherMoves?: boolean;
  dimNonFocus?: boolean;
  pulseStyle?: 'gold' | 'cyan' | 'rose';
  ctaLabel?: string;
  /** Praise shown the moment the move lands, while the board is still settling. */
  doneTitle?: string;
  doneMessage?: string;
  /** Point at the goals in the top bar. */
  highlightGoals?: boolean;
}

export interface TutorialLesson {
  levelId: number;
  chapter: 1 | 2 | 3 | 4;
  chapterTitle: string;
  lessonTitle: string;
  summary: string;
  steps: TutorialStep[];
}

export interface TutorialProgressState {
  enabled: boolean;
  completedLevels: number[];
}

export const TUTORIAL_STORAGE_KEY = 'sugar_crest_tutorial_v1';
export const MAX_TUTORIAL_LEVEL = 5;
/** How long the coach's praise for a move stays up, even if the board settles sooner. */
export const PRAISE_SECONDS = 1.3;

export function createDefaultTutorialState(): TutorialProgressState {
  return {
    enabled: true,
    completedLevels: [],
  };
}

export function loadTutorialProgress(): TutorialProgressState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultTutorialState();
    }
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return createDefaultTutorialState();
    const parsed = JSON.parse(raw) as Partial<TutorialProgressState>;
    const completed = Array.isArray(parsed.completedLevels)
      ? Array.from(
          new Set(
            parsed.completedLevels
              .map((n) => Math.floor(Number(n)))
              .filter((n) => Number.isFinite(n) && n >= 1 && n <= MAX_TUTORIAL_LEVEL),
          ),
        ).sort((a, b) => a - b)
      : [];
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      completedLevels: completed,
    };
  } catch {
    return createDefaultTutorialState();
  }
}

export function saveTutorialProgress(state: TutorialProgressState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function markLevelTutorialCompleted(
  state: TutorialProgressState,
  levelId: number,
): TutorialProgressState {
  if (levelId < 1 || levelId > MAX_TUTORIAL_LEVEL) return state;
  if (state.completedLevels.includes(levelId)) return state;
  return {
    ...state,
    completedLevels: [...state.completedLevels, levelId].sort((a, b) => a - b),
  };
}

export function resetTutorialProgress(
  state: TutorialProgressState,
): TutorialProgressState {
  return {
    ...state,
    enabled: true,
    completedLevels: [],
  };
}

export function shouldShowLevelTutorial(
  levelId: number,
  state: TutorialProgressState,
  forceReplay = false,
): boolean {
  const lesson = getTutorialForLevel(levelId);
  if (!lesson) return false;
  if (forceReplay) return true;
  if (!state.enabled) return false;
  return !state.completedLevels.includes(levelId);
}

/** The coach, Hint and Auto must all agree on the locked move. */
export function guidedSwap(step?: TutorialStep | null) {
  return step?.action === 'swap' && step.lockOtherMoves && step.swapFrom && step.swapTo
    ? { from: step.swapFrom, to: step.swapTo }
    : null;
}

export function isStepAllowedSwap(
  step: TutorialStep | null,
  a: GridPos,
  b: GridPos,
): boolean {
  const move = guidedSwap(step);
  if (!move) return true;
  const { from, to } = move;
  const forward = a.row === from.row && a.col === from.col && b.row === to.row && b.col === to.col;
  const reverse = a.row === to.row && a.col === to.col && b.row === from.row && b.col === from.col;
  return forward || reverse;
}

export const TUTORIAL_LESSONS: TutorialLesson[] = [
  // =========================================================================
  // CHAPTER 1 · Sweet Basics (Levels 1–5)
  // =========================================================================
  {
    levelId: 1,
    chapter: 1,
    chapterTitle: 'Sweet Basics',
    lessonTitle: 'Match 3 in a Row',
    summary: 'Swap two neighboring candies to line up 3 of the same color.',
    steps: [
      {
        id: 'lv1-match3-swap',
        title: 'Swipe to Match 3!',
        message: 'Swipe the glowing red bean up to match 3 in a row.',
        doneTitle: 'Nice match!',
        doneMessage: 'Matched candies pop and new ones drop in.',
        tip: 'You can swipe or tap one candy, then tap its neighbor.',
        mascot: 'tiffi',
        visual: { type: 'match3' },
        action: 'swap',
        bannerPlacement: 'bottom',
        swapFrom: { row: 4, col: 2 },
        swapTo: { row: 3, col: 2 },
        focusCells: [
          { row: 3, col: 1 },
          { row: 3, col: 2 },
          { row: 3, col: 3 },
          { row: 4, col: 2 },
        ],
        lockOtherMoves: true,
        dimNonFocus: true,
        pulseStyle: 'gold',
      },
      {
        id: 'lv1-goal-brief',
        title: 'Sweet! Watch Your Goals',
        message: 'Collect 12 red jelly beans before you run out of moves.',
        tip: 'Extra moves left at the end turn into bonus points.',
        mascot: 'tiffi',
        visual: { type: 'match3' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        dimNonFocus: false,
        highlightGoals: true,
        pulseStyle: 'gold',
        ctaLabel: "Let's Play!",
      },
    ],
  },
  {
    levelId: 2,
    chapter: 1,
    chapterTitle: 'Sweet Basics',
    lessonTitle: 'Match 4 -> Striped Candy',
    summary: 'Match 4 in a line to forge a Striped Candy that blasts an entire row or column.',
    steps: [
      {
        id: 'lv2-make-striped',
        title: 'Make a Striped Candy!',
        message: 'Swipe the glowing yellow drop up to match 4 in a row.',
        doneTitle: 'Striped Candy made!',
        doneMessage: 'It clears a whole row or column. Fire it next.',
        tip: '4 in a line always creates a powerful line-clearing laser!',
        mascot: 'tiffi',
        visual: { type: 'special', special: 'striped-v' },
        action: 'swap',
        bannerPlacement: 'bottom',
        swapFrom: { row: 4, col: 2 },
        swapTo: { row: 3, col: 2 },
        focusCells: [
          { row: 3, col: 1 },
          { row: 3, col: 2 },
          { row: 3, col: 3 },
          { row: 3, col: 4 },
          { row: 4, col: 2 },
        ],
        lockOtherMoves: true,
        dimNonFocus: true,
        pulseStyle: 'cyan',
      },
      {
        id: 'lv2-use-striped',
        title: 'Fire the Striped Beam!',
        message: 'Match the striped candy with its color to clear a row or column.',
        doneTitle: 'Zap! Line cleared',
        doneMessage: 'The stripes show which way it fires.',
        mascot: 'tiffi',
        visual: { type: 'special', special: 'striped-v' },
        action: 'use-special',
        bannerPlacement: 'bottom',
        focusSpecial: 'striped-v',
        dimNonFocus: false,
        pulseStyle: 'cyan',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 3,
    chapter: 1,
    chapterTitle: 'Sweet Basics',
    lessonTitle: 'L or T Shape -> Wrapped Candy',
    summary: 'Match 5 in an L or T shape to forge a Wrapped Candy that explodes twice in a 3x3 blast.',
    steps: [
      {
        id: 'lv3-make-wrapped',
        title: 'Forge a Wrapped Candy!',
        message: 'Swipe the glowing green candy down to make a T with 5.',
        doneTitle: 'Wrapped Candy made!',
        doneMessage: 'It explodes twice. Set it off next.',
        tip: 'Any L-shape or T-shape of 5 candies creates a Wrapped Candy.',
        mascot: 'mochi',
        visual: { type: 'special', special: 'wrapped' },
        action: 'swap',
        bannerPlacement: 'bottom',
        swapFrom: { row: 2, col: 2 },
        swapTo: { row: 3, col: 2 },
        focusCells: [
          { row: 2, col: 2 },
          { row: 3, col: 1 },
          { row: 3, col: 2 },
          { row: 3, col: 3 },
          { row: 4, col: 2 },
          { row: 5, col: 2 },
        ],
        lockOtherMoves: true,
        dimNonFocus: true,
        pulseStyle: 'rose',
      },
      {
        id: 'lv3-use-wrapped',
        title: 'Double 3x3 Explosion!',
        message: 'Match the wrapped candy to blast a 3×3 area twice.',
        doneTitle: 'Boom! Boom!',
        doneMessage: 'Everything around it clears, twice.',
        mascot: 'mochi',
        visual: { type: 'special', special: 'wrapped' },
        action: 'use-special',
        bannerPlacement: 'bottom',
        focusSpecial: 'wrapped',
        dimNonFocus: false,
        pulseStyle: 'rose',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 4,
    chapter: 1,
    chapterTitle: 'Sweet Basics',
    lessonTitle: '2x2 Square -> Swedish Fish & Honey',
    summary: 'Match 4 candies in a 2x2 square to create a Swedish Fish that homes in on Honey targets.',
    steps: [
      {
        id: 'lv4-make-fish',
        title: 'Spawn a Swedish Fish!',
        message: 'Swipe the glowing blue candy left to make a 2×2 square.',
        doneTitle: 'Swedish Fish made!',
        doneMessage: 'Watch it swim off to a goal.',
        tip: 'Swedish Fish leap straight to your remaining level objectives!',
        mascot: 'mochi',
        visual: { type: 'special', special: 'fish' },
        action: 'swap',
        bannerPlacement: 'bottom',
        swapFrom: { row: 4, col: 4 },
        swapTo: { row: 4, col: 3 },
        focusCells: [
          { row: 3, col: 2 },
          { row: 3, col: 3 },
          { row: 4, col: 2 },
          { row: 4, col: 3 },
          { row: 4, col: 4 },
        ],
        lockOtherMoves: true,
        dimNonFocus: true,
        pulseStyle: 'cyan',
      },
      {
        id: 'lv4-jam-spotlight',
        title: 'Clear Berry Jam!',
        message: 'Make matches on berry jam tiles or send a fish to clear them.',
        mascot: 'mochi',
        visual: { type: 'obstacle', obstacle: 'jam' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'jam',
        dimNonFocus: false,
        pulseStyle: 'gold',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 5,
    chapter: 1,
    chapterTitle: 'Sweet Basics',
    lessonTitle: 'Match 5 -> Color Bomb',
    summary: 'Line up 5 candies in a straight row or column to forge a Color Bomb.',
    steps: [
      {
        id: 'lv5-make-colorbomb',
        title: 'Create a Color Bomb!',
        message: 'Swipe the glowing yellow drop up to line up 5 candies.',
        doneTitle: 'Color Bomb made!',
        doneMessage: 'The strongest candy there is. Try it next.',
        tip: 'The Color Bomb is the most powerful candy on the board.',
        mascot: 'astro',
        visual: { type: 'special', special: 'color-bomb' },
        action: 'swap',
        bannerPlacement: 'bottom',
        swapFrom: { row: 5, col: 3 },
        swapTo: { row: 4, col: 3 },
        focusCells: [
          { row: 4, col: 1 },
          { row: 4, col: 2 },
          { row: 4, col: 3 },
          { row: 4, col: 4 },
          { row: 4, col: 5 },
          { row: 5, col: 3 },
        ],
        lockOtherMoves: true,
        dimNonFocus: true,
        pulseStyle: 'gold',
      },
      {
        id: 'lv5-use-colorbomb',
        title: 'Zap an Entire Color!',
        message: 'Swap the color bomb with a candy to clear every candy of that color.',
        doneTitle: 'A whole color, gone!',
        doneMessage: 'Pick the color your goals need most.',
        mascot: 'astro',
        visual: { type: 'special', special: 'color-bomb' },
        action: 'use-special',
        bannerPlacement: 'bottom',
        focusSpecial: 'color-bomb',
        dimNonFocus: false,
        pulseStyle: 'gold',
        ctaLabel: 'Got It',
      },
    ],
  },

  // =========================================================================
  // CHAPTER 2 · Combos & First Blockers (Levels 6–10)
  // =========================================================================
  {
    levelId: 6,
    chapter: 2,
    chapterTitle: 'Combos & Blockers',
    lessonTitle: 'Swap Specials + Crystal Ice',
    summary: 'Swap two neighboring Special Candies directly together to trigger a Mega Combo!',
    steps: [
      {
        id: 'lv6-special-combo',
        title: 'Swap Two Specials Together!',
        message: 'Drag the Striped Candy onto the Wrapped Candy next to it for a giant 3-row & 3-column Mega Blast!',
        tip: 'Any two Special Candies can be swapped together — no color match needed!',
        mascot: 'astro',
        visual: { type: 'combo', first: 'striped-h', second: 'wrapped' },
        action: 'swap',
        bannerPlacement: 'top',
        swapFrom: { row: 4, col: 2 },
        swapTo: { row: 4, col: 3 },
        focusCells: [
          { row: 4, col: 2 },
          { row: 4, col: 3 },
        ],
        lockOtherMoves: true,
        dimNonFocus: true,
        pulseStyle: 'gold',
      },
      {
        id: 'lv6-ice-tip',
        title: 'Shatter Crystal Ice!',
        message: 'Awesome blast! Match candies on top of glowing Crystal Ice tiles to clear the remaining ice.',
        mascot: 'astro',
        visual: { type: 'obstacle', obstacle: 'ice' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'ice',
        dimNonFocus: false,
        pulseStyle: 'cyan',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 7,
    chapter: 2,
    chapterTitle: 'Combos & Blockers',
    lessonTitle: 'Clear Swirl Frosting',
    summary: 'Swirl Frosting blocks tiles solidly — match candies right next to it to crumble it away.',
    steps: [
      {
        id: 'lv7-icing-intro',
        title: 'Meet Swirl Frosting',
        message: 'Swirl Frosting blocks tiles solidly. Make matches directly next to it — or hit it with a Special Candy — to clear it!',
        mascot: 'tiffi',
        visual: { type: 'obstacle', obstacle: 'icing' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'icing',
        dimNonFocus: true,
        pulseStyle: 'rose',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 8,
    chapter: 2,
    chapterTitle: 'Combos & Blockers',
    lessonTitle: 'Clear Berry Jam',
    summary: 'Match candies directly over glossy Berry Jam tiles to wipe the jam away.',
    steps: [
      {
        id: 'lv8-jam-intro',
        title: 'Meet Berry Jam',
        message: 'Berry Jam coats the board beneath your candies. Match on top of each highlighted jam tile until the whole hourglass is clean!',
        mascot: 'mochi',
        visual: { type: 'obstacle', obstacle: 'jam' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'jam',
        dimNonFocus: true,
        pulseStyle: 'rose',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 9,
    chapter: 2,
    chapterTitle: 'Combos & Blockers',
    lessonTitle: 'Pop Bubblegum (5 Colors)',
    summary: 'Match on or beside Bubblegum bubbles to pop them — and welcome Purple Grape Clusters as the 5th candy color!',
    steps: [
      {
        id: 'lv9-bubblegum-intro',
        title: 'Bubblegum & 5th Color!',
        message: 'Pop pink Bubblegum by matching the candy inside a bubble, or right beside it. Purple Grape Clusters also join the board starting here!',
        mascot: 'mochi',
        visual: { type: 'obstacle', obstacle: 'bubblegum' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'bubblegum',
        dimNonFocus: true,
        pulseStyle: 'rose',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 10,
    chapter: 2,
    chapterTitle: 'Combos & Blockers',
    lessonTitle: 'Drop Gummi Dragons to Exits',
    summary: 'Clear candies beneath Gummi Dragons so they fall all the way down to the bottom exit arrows.',
    steps: [
      {
        id: 'lv10-dragon-intro',
        title: 'Rescue the Gummi Dragons!',
        message: 'Clear candies beneath the golden Gummi Dragons so they drop straight into the glowing exit arrows at the bottom.',
        tip: 'Vertical Striped Candies can clear a whole column under a Dragon in one move!',
        mascot: 'rex',
        visual: { type: 'drop' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusDropTargets: true,
        dimNonFocus: true,
        pulseStyle: 'gold',
        ctaLabel: 'Rescue Them!',
      },
    ],
  },

  // =========================================================================
  // CHAPTER 3 · Locks, Boosters & Treats (Levels 11–15)
  // =========================================================================
  {
    levelId: 11,
    chapter: 3,
    chapterTitle: 'Locks & Boosters',
    lessonTitle: 'Unlock Licorice Cages',
    summary: 'Locked candies cannot be swapped — match their color beside them to snap the cage open.',
    steps: [
      {
        id: 'lv11-cage-intro',
        title: 'Snap Licorice Locks!',
        message: 'Caged candies stay frozen in place. Match 2 candies of the same color right beside a locked candy to break its cage!',
        mascot: 'rex',
        visual: { type: 'obstacle', obstacle: 'cage' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'cage',
        dimNonFocus: true,
        pulseStyle: 'cyan',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 12,
    chapter: 3,
    chapterTitle: 'Locks & Boosters',
    lessonTitle: 'Use Lollipop Hammer Booster',
    summary: 'Tap a Booster in the bottom dock, then tap any tile on the board to smash it without using a move!',
    steps: [
      {
        id: 'lv12-select-hammer',
        title: 'Try the Lollipop Hammer!',
        message: 'Tap the glowing Lollipop Hammer button in the bottom dock to arm it. Boosters do NOT cost a move!',
        tip: 'We keep a practice Hammer ready if your bag is empty.',
        mascot: 'tiffi',
        visual: { type: 'booster', booster: 'hammer' },
        action: 'select-booster',
        bannerPlacement: 'top',
        highlightBooster: 'hammer',
        dimNonFocus: false,
        pulseStyle: 'gold',
      },
      {
        id: 'lv12-apply-hammer',
        title: 'Smash the Berry Nougat!',
        message: 'Now tap the glowing nougat to whack it. Nougat takes 2 hits, and each piece that breaks cracks the nougat touching it!',
        mascot: 'tiffi',
        visual: { type: 'booster', booster: 'hammer' },
        action: 'apply-booster',
        bannerPlacement: 'bottom',
        highlightBooster: 'hammer',
        focusCells: [{ row: 3, col: 3 }],
        dimNonFocus: true,
        pulseStyle: 'gold',
      },
    ],
  },
  {
    levelId: 13,
    chapter: 3,
    chapterTitle: 'Locks & Boosters',
    lessonTitle: 'Melt Chocolate Blocks',
    summary: 'Match on top of Chocolate to melt it. A turn that melts none lets it spread!',
    steps: [
      {
        id: 'lv13-chocolate-intro',
        title: 'Melt Dark Chocolate!',
        message: 'Match the candies on top of Chocolate, or blast it with Specials. Melt at least one square each turn, or it spreads!',
        mascot: 'mochi',
        visual: { type: 'obstacle', obstacle: 'chocolate' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'chocolate',
        dimNonFocus: true,
        pulseStyle: 'gold',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 14,
    chapter: 3,
    chapterTitle: 'Locks & Boosters',
    lessonTitle: 'Crack 2-Layer Crystal Ice',
    summary: 'Thick Crystal Ice takes 2 hits to clear — crack it once, then shatter it on the second match!',
    steps: [
      {
        id: 'lv14-ice-intro',
        title: 'Double-Layer Crystal Ice!',
        message: 'Thick Crystal Ice has 2 sturdy layers. Hit each highlighted tile twice — Wrapped Candies crack both layers fast!',
        mascot: 'rex',
        visual: { type: 'obstacle', obstacle: 'ice' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'ice',
        dimNonFocus: true,
        pulseStyle: 'gold',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 15,
    chapter: 3,
    chapterTitle: 'Locks & Boosters',
    lessonTitle: 'Splash with Fizzy Soda',
    summary: 'Match candies on Fizzy Soda: the fizz splashes a neighboring blocker for an extra hit.',
    steps: [
      {
        id: 'lv15-soda-intro',
        title: 'Burst Fizzy Soda!',
        message: 'Match candies on the glowing Fizzy Soda. Each square that pops splashes a blocker beside it, so the nougat cracks twice as fast!',
        mascot: 'astro',
        visual: { type: 'obstacle', obstacle: 'soda' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'soda',
        dimNonFocus: true,
        pulseStyle: 'cyan',
        ctaLabel: 'Got It',
      },
    ],
  },

  // =========================================================================
  // CHAPTER 4 · Beginner Graduation (Levels 16–20)
  // =========================================================================
  {
    levelId: 16,
    chapter: 4,
    chapterTitle: 'Beginner Graduation',
    lessonTitle: 'Crack the Peppermints',
    summary: 'Peppermint discs take 3 adjacent hits to shatter — clear them with side matches or Wrapped blasts.',
    steps: [
      {
        id: 'lv16-peppermint-intro',
        title: 'Crack Royal Peppermints!',
        message: 'Peppermints take 3 hits: the wrapper, a bite, and then they leave a Striped candy. Match right beside them!',
        mascot: 'rex',
        visual: { type: 'obstacle', obstacle: 'peppermint' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'peppermint',
        dimNonFocus: true,
        pulseStyle: 'rose',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 17,
    chapter: 4,
    chapterTitle: 'Beginner Graduation',
    lessonTitle: 'Open the Royal Cupcakes',
    summary: 'Royal Cupcakes take 3 hits: the cherry, the cream, the cake. The last hit leaves a Wrapped candy.',
    steps: [
      {
        id: 'lv17-cupcake-intro',
        title: 'Meet the Royal Cupcake!',
        message: 'Match beside a cupcake: first goes the cherry, then the cream, then the cake. The last hit leaves a Wrapped candy, ready to blow up the frosting around it!',
        mascot: 'astro',
        visual: { type: 'obstacle', obstacle: 'cupcake' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'cupcake',
        dimNonFocus: true,
        pulseStyle: 'cyan',
        ctaLabel: 'Got It',
      },
    ],
  },
  {
    levelId: 18,
    chapter: 4,
    chapterTitle: 'Beginner Graduation',
    lessonTitle: 'Free Caged Gummi Dragons',
    summary: 'Break the Licorice Lock around each caged Dragon first, then clear the path below to rescue it.',
    steps: [
      {
        id: 'lv18-caged-dragon-intro',
        title: 'Free the Caged Dragons!',
        message: 'These Gummi Dragons are locked inside cages! Match right beside a cage or blast it to open it, then bring the dragon down to the exits.',
        mascot: 'rex',
        visual: { type: 'drop' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusDropTargets: true,
        dimNonFocus: true,
        pulseStyle: 'gold',
        ctaLabel: 'Free Them!',
      },
    ],
  },
  {
    levelId: 19,
    chapter: 4,
    chapterTitle: 'Beginner Graduation',
    lessonTitle: 'Chain Cascades & Fever! x2',
    summary: 'Galaxy Glaze charges the Fever! meter each time you clear a tile, up to x2.0 score.',
    steps: [
      {
        id: 'lv19-fever-intro',
        title: 'Power Up Fever! Mode',
        message: 'Match on top of Galaxy Glaze: every tile you clear charges your Fever! meter, up to x2.0 score. Portals feed the lower moon!',
        mascot: 'astro',
        visual: { type: 'fever' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusObstacle: 'glaze',
        dimNonFocus: false,
        pulseStyle: 'gold',
        ctaLabel: 'Charge It!',
      },
    ],
  },
  {
    levelId: 20,
    chapter: 4,
    chapterTitle: 'Beginner Graduation',
    lessonTitle: 'Academy Graduation Finale',
    summary: 'Put every skill together: clear the Frosting, bring the Dragons home and graduate into Chapters 5–12!',
    steps: [
      {
        id: 'lv20-graduation',
        title: 'Beginner Graduation Finale!',
        message: 'Use Specials, Combos, and Boosters to clear the palace and bring all 4 Dragons home. Beat Level 20 to graduate into Chapters 5–12 (Lv 21–100) and Auto-Generated Mode (Lv 101+)!',
        mascot: 'tiffi',
        visual: { type: 'graduation' },
        action: 'acknowledge',
        bannerPlacement: 'bottom',
        focusDropTargets: true,
        dimNonFocus: false,
        pulseStyle: 'gold',
        ctaLabel: 'Graduate!',
      },
    ],
  },
];

const ACTIVE_TUTORIAL_LESSONS = TUTORIAL_LESSONS.filter(
  (lesson) => lesson.levelId >= 1 && lesson.levelId <= MAX_TUTORIAL_LEVEL,
);

const LESSON_BY_LEVEL = new Map<number, TutorialLesson>(
  ACTIVE_TUTORIAL_LESSONS.map((lesson) => [lesson.levelId, lesson]),
);

export function getTutorialForLevel(levelId: number): TutorialLesson | null {
  const id = Math.floor(levelId);
  if (id < 1 || id > MAX_TUTORIAL_LEVEL) return null;
  return LESSON_BY_LEVEL.get(id) ?? null;
}

export function getAllTutorialLessons(): TutorialLesson[] {
  return ACTIVE_TUTORIAL_LESSONS;
}

export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

export function swipeDirection(from: GridPos, to: GridPos): SwipeDirection {
  if (from.row !== to.row) return from.row > to.row ? 'up' : 'down';
  return from.col > to.col ? 'left' : 'right';
}

const isStriped = (special: SpecialType) => special === 'striped-h' || special === 'striped-v';
const isWantedSpecial = (special: SpecialType, wanted: SpecialType) =>
  special === wanted || (isStriped(special) && isStriped(wanted));
const samePos = (a: GridPos, b: GridPos) => a.row === b.row && a.col === b.col;

export interface SpecialShot {
  from: GridPos;
  to: GridPos;
  /** The candies that match with the special (empty for a color bomb, which needs no match). */
  match: GridPos[];
  /** True when the special itself is the candy to swipe. */
  movesSpecial: boolean;
  blast: PracticeBlast;
}

/** What swapping `a` and `b` does to a special of the wanted kind, or null if it stays put. */
export function previewSpecialShot(
  grid: GridCell[][],
  a: GridPos,
  b: GridPos,
  wanted: SpecialType,
): SpecialShot | null {
  const outcome = previewSwapOutcome(grid, a, b);
  if (!outcome.valid) return null;
  for (const row of grid) {
    for (const cell of row) {
      const candy = cell.candy;
      if (!cell.active || !candy || !isWantedSpecial(candy.special, wanted)) continue;
      const start = { row: cell.row, col: cell.col };
      const isA = samePos(start, a);
      const isB = samePos(start, b);
      const origin = isA ? b : isB ? a : start;
      const { special } = candy;
      if (outcome.isCombo) {
        if (!isA && !isB) continue;
        const partner = grid[origin.row][origin.col].candy;
        return {
          from: start,
          to: origin,
          match: [],
          movesSpecial: true,
          blast: {
            special,
            origin,
            color: partner?.color ?? candy.color,
            cells: outcome.blast?.cells ?? [],
          },
        };
      }
      if (!outcome.matchedCells.some((p) => samePos(p, origin))) continue;
      const cells: GridPos[] = [];
      for (const line of grid) {
        for (const { active, row: r, col: c } of line) {
          const hit =
            special === 'striped-h' ? r === origin.row
            : special === 'striped-v' ? c === origin.col
            : Math.abs(r - origin.row) <= 1 && Math.abs(c - origin.col) <= 1;
          if (active && hit) cells.push({ row: r, col: c });
        }
      }
      // Swipe the candy that joins the special's own match. The other one only makes room,
      // even when it happens to complete a second match where it lands.
      const colorAfter = (p: GridPos) =>
        grid[samePos(p, a) ? b.row : samePos(p, b) ? a.row : p.row][
          samePos(p, a) ? b.col : samePos(p, b) ? a.col : p.col
        ].candy?.color;
      const match = outcome.matchedCells.filter((p) => colorAfter(p) === candy.color);
      const swipesB = !match.some((p) => samePos(p, b));
      return {
        from: swipesB ? b : a,
        to: swipesB ? a : b,
        match,
        movesSpecial: isA || isB,
        blast: { special, origin, color: candy.color, cells },
      };
    }
  }
  return null;
}

/** The clearest single swap that fires the special a lesson is about, if the board has one. */
export function findSpecialShot(grid: GridCell[][], wanted: SpecialType): SpecialShot | null {
  let best: SpecialShot | null = null;
  let bestScore = -1;
  for (const move of findValidMoves(grid)) {
    const shot = previewSpecialShot(grid, move.from, move.to, wanted);
    if (!shot) continue;
    const partner = grid[shot.to.row][shot.to.col].candy;
    const score =
      shot.blast.cells.length +
      (wanted !== 'color-bomb' && !shot.movesSpecial ? 20 : 0) +
      (partner?.special === 'none' ? 100 : 0);
    if (score > bestScore) {
      best = shot;
      bestScore = score;
    }
  }
  return best;
}

/** One line telling the player how to fire the special that is on the board right now. */
export function describeSpecialShot(shot: SpecialShot | null, wanted: SpecialType): string {
  const name = isStriped(wanted) ? 'striped candy' : wanted === 'wrapped' ? 'wrapped candy' : 'color bomb';
  if (!shot) return `Line up two more of its color beside the ${name} to set it off.`;
  const direction = swipeDirection(shot.from, shot.to);
  const { color } = shot.blast;
  if (wanted === 'color-bomb') return `Swipe the color bomb ${direction} to clear every ${color} candy.`;
  return shot.movesSpecial
    ? `Swipe the ${name} ${direction} into its color to set it off.`
    : `Swipe the glowing ${color} candy ${direction} to set off the ${name}.`;
}

export function hasSpecialOnBoard(grid: GridCell[][], wanted: SpecialType): boolean {
  return grid.some((row) =>
    row.some((cell) => cell.active && cell.candy && isWantedSpecial(cell.candy.special, wanted)),
  );
}

export function findHighlightCellsForStep(
  step: TutorialStep | null,
  grid: GridCell[][] | null,
): TutorialBoardHighlight | null {
  if (!step) return null;

  const shot =
    grid && step.action === 'use-special' && step.focusSpecial
      ? findSpecialShot(grid, step.focusSpecial)
      : null;
  if (shot) {
    return {
      focusCells: [shot.from, ...(shot.match.length > 0 ? shot.match : [shot.to])],
      swapFrom: shot.from,
      swapTo: shot.to,
      dimNonFocus: Boolean(step.dimNonFocus),
      pulseStyle: step.pulseStyle ?? 'gold',
      actionKind: 'swap',
      blast: shot.blast,
    };
  }

  const focusMap = new Map<string, GridPos>();
  const addPos = (p: GridPos) => {
    focusMap.set(`${p.row},${p.col}`, p);
  };

  if (step.focusCells) {
    for (const p of step.focusCells) addPos(p);
  }
  if (step.swapFrom) addPos(step.swapFrom);
  if (step.swapTo) addPos(step.swapTo);

  if (grid && step.focusObstacle) {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.active && cell.obstacle[step.focusObstacle] > 0) {
          addPos({ row: r, col: c });
        }
      }
    }
  }

  if (grid && step.focusSpecial) {
    const wantStriped =
      step.focusSpecial === 'striped-h' || step.focusSpecial === 'striped-v';
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const candy = grid[r][c]?.candy;
        if (!candy) continue;
        if (
          candy.special === step.focusSpecial ||
          (wantStriped && (candy.special === 'striped-h' || candy.special === 'striped-v'))
        ) {
          addPos({ row: r, col: c });
        }
      }
    }
  }

  if (grid && step.focusDropTargets) {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c]?.candy?.special === 'drop-target') {
          addPos({ row: r, col: c });
        }
      }
    }
  }

  const focusCells = Array.from(focusMap.values());
  if (focusCells.length === 0 && !step.swapFrom && !step.swapTo) {
    return null;
  }

  const actionKind: TutorialBoardHighlight['actionKind'] =
    step.action === 'swap'
      ? 'swap'
      : step.action === 'apply-booster'
        ? 'tap'
        : 'inspect';

  return {
    focusCells,
    swapFrom: step.swapFrom ?? null,
    swapTo: step.swapTo ?? null,
    dimNonFocus: Boolean(step.dimNonFocus),
    pulseStyle: step.pulseStyle ?? 'gold',
    actionKind,
    ...(step.action === 'swap' && step.visual.type === 'special'
      ? { resultSpecial: step.visual.special }
      : {}),
  };
}

export interface PresetBoardValidationResult {
  ok: boolean;
  reason?: string;
  createdSpecials: SpecialType[];
  comboKind: ComboKind | null;
  matchCount: number;
}

/**
 * Deterministically validates that a scripted tutorial level starts with 0 matches
 * and that executing step 0's guided swap produces a valid match or combo.
 */
export function validateTutorialPresetBoard(
  level: LevelConfig,
  lesson: TutorialLesson,
): PresetBoardValidationResult {
  const step0 = lesson.steps[0];
  if (!step0 || step0.action !== 'swap' || !step0.swapFrom || !step0.swapTo) {
    return {
      ok: false,
      reason: `Lesson ${lesson.levelId} does not start with a guided swap step`,
      createdSpecials: [],
      comboKind: null,
      matchCount: 0,
    };
  }

  const grid = createBoard(level, () => 0.25);
  const initialMatches = findMatches(grid);
  if (initialMatches.length > 0) {
    return {
      ok: false,
      reason: `Level ${level.id} preset board has ${initialMatches.length} initial match(es)`,
      createdSpecials: [],
      comboKind: null,
      matchCount: 0,
    };
  }

  const fromCell = grid[step0.swapFrom.row]?.[step0.swapFrom.col];
  const toCell = grid[step0.swapTo.row]?.[step0.swapTo.col];
  if (!fromCell?.candy || !toCell?.candy) {
    return {
      ok: false,
      reason: `Level ${level.id} guided swap endpoints lack candies`,
      createdSpecials: [],
      comboKind: null,
      matchCount: 0,
    };
  }

  const comboKind = detectCombo(fromCell.candy, toCell.candy);
  const valid = isValidSwap(grid, step0.swapFrom, step0.swapTo);
  if (!valid) {
    return {
      ok: false,
      reason: `Level ${level.id} guided swap (${step0.swapFrom.row},${step0.swapFrom.col}) -> (${step0.swapTo.row},${step0.swapTo.col}) is invalid`,
      createdSpecials: [],
      comboKind,
      matchCount: 0,
    };
  }

  swapCandiesInPlace(grid, step0.swapFrom, step0.swapTo);
  const progress: Record<string, number> = {};
  let matchCount = 0;
  if (comboKind) {
    const comboRes = resolveCombo(
      grid,
      step0.swapFrom,
      step0.swapTo,
      level.objectives,
      progress,
      1,
      1,
      () => 0.25,
    );
    matchCount = comboRes.clearedCount;
  } else {
    const matches = findMatches(grid, [step0.swapTo, step0.swapFrom]);
    const matchRes = resolveMatches(
      grid,
      matches,
      level.objectives,
      progress,
      1,
      1,
      () => 0.25,
    );
    matchCount = matchRes.clearedCount;
  }

  const createdSpecials: SpecialType[] = [];
  for (const row of grid) {
    for (const cell of row) {
      if (
        cell.candy &&
        cell.candy.special !== 'none' &&
        cell.candy.special !== 'drop-target'
      ) {
        createdSpecials.push(cell.candy.special);
      }
    }
  }

  return {
    ok: true,
    createdSpecials,
    comboKind,
    matchCount,
  };
}
