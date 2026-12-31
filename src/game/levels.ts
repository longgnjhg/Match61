import {
  ALL_OBSTACLE_TYPES,
  SOLID_FROST_OBSTACLES,
  type CandyColor,
  type GridPos,
  type LevelConfig,
  type LevelDifficulty,
  type LevelDraft,
  type LevelObjective,
  type LevelPortal,
  type ObstacleType,
  type WorldTheme,
} from './types';

import { parseInitialSpecialChar, parseObstacleChar } from './engine';
import { CAMPAIGN_LEVELS_21_TO_100 } from './campaignLevels';
import { DROP_HP_EST, getLevelStarThresholds, OBSTACLE_HP_EST } from './starTargets';

import { LEVEL_EXTRA_MOVES, tightenMoves } from './moveBudgets';

export const BASE_LEVEL_COUNT = 100;
export const MIN_LEVEL_ROWS = 9;
export const MIN_LEVEL_COLS = 7;
export const MAX_LEVEL_ROWS = 10;
export const MAX_LEVEL_COLS = 8;
export const MAX_LEVEL_OBJECTIVE_TARGET = 30;

export function clampObjectiveTarget(target: number, kind: LevelObjective['kind']): number {
  const rounded = Math.max(1, Math.round(target));
  return kind.type === 'score' ? rounded : Math.min(MAX_LEVEL_OBJECTIVE_TARGET, rounded);
}

export const OBSTACLE_META: Record<
  ObstacleType,
  { symbol: string; label: string; color: string; lightColor: string }
> = {
  icing: { symbol: '1', label: 'Swirl Frosting', color: '#f472b6', lightColor: '#fdf2f8' },
  nougat: { symbol: 'N', label: 'Berry Nougat', color: '#9333ea', lightColor: '#f3e8ff' },
  meringue: { symbol: 'E', label: 'Mint Meringue', color: '#10b981', lightColor: '#d1fae5' },
  truffle: { symbol: 'T', label: 'Gold Truffle', color: '#713f12', lightColor: '#fef08a' },
  peppermint: { symbol: 'Y', label: 'Peppermint', color: '#dc2626', lightColor: '#fee2e2' },
  cupcake: { symbol: 'k', label: 'Royal Cupcake', color: '#0d9488', lightColor: '#ccfbf1' },
  crystal: { symbol: 'c', label: 'Rock Candy', color: '#7c3aed', lightColor: '#ede9fe' },
  cage: { symbol: 'K', label: 'Licorice Lock', color: '#475569', lightColor: '#e2e8f0' },
  ice: { symbol: 'I', label: 'Crystal Ice', color: '#38bdf8', lightColor: '#e0f2fe' },
  chocolate: { symbol: 'C', label: 'Chocolate', color: '#78350f', lightColor: '#d97706' },
  jam: { symbol: 'J', label: 'Berry Jam', color: '#e11d48', lightColor: '#fda4af' },
  bubblegum: { symbol: 'G', label: 'Bubblegum', color: '#ec4899', lightColor: '#fbcfe8' },
  soda: { symbol: 'S', label: 'Fizzy Soda', color: '#06b6d4', lightColor: '#a5f3fc' },
  glaze: { symbol: 'g', label: 'Galaxy Glaze', color: '#4338ca', lightColor: '#e0e7ff' },
};

export type ObstacleClearMode = 'adjacent' | 'on-top' | 'falling' | 'trap';

export interface ObstacleClearGuide {
  mode: ObstacleClearMode;
  maxLayers: number;
  ruleShort: string;
  ruleDetail: string;
}

export const OBSTACLE_CLEAR_GUIDE: Record<ObstacleType, ObstacleClearGuide> = {
  icing: { mode: 'adjacent', maxLayers: 3, ruleShort: 'Match beside', ruleDetail: 'Match beside or blast to peel layers' },
  nougat: { mode: 'adjacent', maxLayers: 2, ruleShort: 'Match beside', ruleDetail: '2-hit berry nougat; match beside' },
  meringue: { mode: 'adjacent', maxLayers: 3, ruleShort: 'Match beside', ruleDetail: '3 hits; the last one leaves a Swedish Fish' },
  truffle: { mode: 'adjacent', maxLayers: 2, ruleShort: 'Match beside', ruleDetail: '2 hits; breaking it charges Fever' },
  peppermint: { mode: 'adjacent', maxLayers: 3, ruleShort: 'Match beside', ruleDetail: '3 hits; the last one leaves a Striped candy' },
  cupcake: { mode: 'adjacent', maxLayers: 3, ruleShort: 'Match beside', ruleDetail: '3 hits; the last one leaves a Wrapped candy' },
  crystal: { mode: 'adjacent', maxLayers: 3, ruleShort: 'Match beside', ruleDetail: '3 hits; shatters and hits the 4 squares around it' },
  cage: { mode: 'trap', maxLayers: 1, ruleShort: 'Free the lock', ruleDetail: 'Match a locked candy or match beside a trapped dragon' },
  ice: { mode: 'on-top', maxLayers: 2, ruleShort: 'Match inside', ruleDetail: 'Crystal ice encasing candies (up to 2 layers)' },
  chocolate: { mode: 'trap', maxLayers: 1, ruleShort: 'Match on top', ruleDetail: 'Match on chocolate to stop it spreading this turn' },
  jam: { mode: 'on-top', maxLayers: 1, ruleShort: 'Match on top', ruleDetail: 'Sweet berry jam under candies' },
  bubblegum: { mode: 'trap', maxLayers: 1, ruleShort: 'On or beside', ruleDetail: 'Match on or beside a bubble to free the candy' },
  soda: { mode: 'on-top', maxLayers: 1, ruleShort: 'Match on top', ruleDetail: 'Match on soda to splash a neighboring obstacle for an extra hit' },
  glaze: { mode: 'on-top', maxLayers: 1, ruleShort: 'Match on top', ruleDetail: 'Galaxy glaze tile under candies' },
};

export interface LevelObstacleSummaryItem {
  obstacle: ObstacleType;
  label: string;
  count: number;
  maxLayers: number;
  mode: ObstacleClearMode;
  ruleShort: string;
  ruleDetail: string;
}

/**
 * Extracts a concise, ordered guide of all unique obstacles appearing on a level's board
 * so the Level Map Stage Spotlight can preview board mechanics before players dive in.
 */
export function getLevelObstaclesSummary(level: LevelConfig): LevelObstacleSummaryItem[] {
  const counts = new Map<ObstacleType, { count: number; maxLayers: number }>();
  for (let r = 0; r < level.layout.length; r++) {
    const row = level.layout[r] ?? '';
    const uRow = level.underlayLayout?.[r] ?? '';
    const gRow = level.glassLayout?.[r] ?? '';
    for (let c = 0; c < row.length; c++) {
      const ch = row[c] ?? ' ';
      if (ch === ' ') continue;
      const base = parseObstacleChar(ch);
      const isSolid = SOLID_FROST_OBSTACLES.some((o) => base[o] > 0);
      const underlay = !isSolid && uRow[c] && uRow[c] !== '.' && uRow[c] !== ' '
        ? parseObstacleChar(uRow[c])
        : null;
      const glass = !isSolid && gRow[c] && gRow[c] !== '.' && gRow[c] !== ' '
        ? parseObstacleChar(gRow[c])
        : null;
      for (const obstacle of ALL_OBSTACLE_TYPES) {
        const layers = Math.max(
          base[obstacle] || 0,
          underlay ? underlay[obstacle] || 0 : 0,
          glass ? glass[obstacle] || 0 : 0,
        );
        if (!layers) continue;
        const prev = counts.get(obstacle) ?? { count: 0, maxLayers: 0 };
        prev.count++;
        prev.maxLayers = Math.max(prev.maxLayers, layers);
        counts.set(obstacle, prev);
      }
    }
  }
  for (const obj of level.objectives) {
    let obs: ObstacleType | null = null;
    if (obj.kind.type === 'ice') obs = 'ice';
    else if (obj.kind.type === 'obstacle') obs = obj.kind.obstacle;
    if (obs && !counts.has(obs)) {
      counts.set(obs, { count: obj.target, maxLayers: OBSTACLE_CLEAR_GUIDE[obs].maxLayers });
    }
  }
  const items: LevelObstacleSummaryItem[] = [];
  for (const [obstacle, stats] of counts.entries()) {
    const meta = OBSTACLE_META[obstacle];
    const guide = OBSTACLE_CLEAR_GUIDE[obstacle];
    items.push({
      obstacle,
      label: meta.label,
      count: stats.count,
      maxLayers: stats.maxLayers,
      mode: guide.mode,
      ruleShort: guide.ruleShort,
      ruleDetail: guide.ruleDetail,
    });
  }
  // Sort traps & multi-layer blockers first, then highest tile count
  items.sort((a, b) => {
    const trapDiff = (b.mode === 'trap' ? 1 : 0) - (a.mode === 'trap' ? 1 : 0);
    if (trapDiff !== 0) return trapDiff;
    if (b.maxLayers !== a.maxLayers) return b.maxLayers - a.maxLayers;
    return b.count - a.count;
  });
  return items;
}

const BEGINNER_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue'];
const ALL_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue', 'purple'];

const COLOR_LABELS: Record<CandyColor, string> = {
  red: 'Jelly Beans',
  orange: 'Orange Lozenges',
  yellow: 'Lemon Drops',
  green: 'Emerald Rings',
  blue: 'Berry Rings',
  purple: 'Grape Clusters',
};

function normalizeTallLevel(level: LevelDraft): LevelDraft {
  const targetRows = level.cols + 2;
  const delta = targetRows - level.rows;
  if (delta <= 0) return level;

  const padTop = Math.floor(delta / 2);
  const padBottom = delta - padTop;
  const topPadRow = level.layout[0].replace(/[^ ]/g, '.');
  const bottomPadRow = level.layout[level.layout.length - 1].replace(/[^ ]/g, '.');

  const layout = [
    ...Array.from({ length: padTop }, () => topPadRow),
    ...level.layout,
    ...Array.from({ length: padBottom }, () => bottomPadRow),
  ];

  const blankLayerRow = '.'.repeat(level.cols);
  const underlayLayout = level.underlayLayout
    ? [
        ...Array.from({ length: padTop }, () => blankLayerRow),
        ...level.underlayLayout,
        ...Array.from({ length: padBottom }, () => blankLayerRow),
      ]
    : undefined;

  const glassLayout = level.glassLayout
    ? [
        ...Array.from({ length: padTop }, () => blankLayerRow),
        ...level.glassLayout,
        ...Array.from({ length: padBottom }, () => blankLayerRow),
      ]
    : undefined;

  const portals = level.portals
    ? level.portals.map((p) => ({
        ...p,
        from: { row: p.from.row + padTop, col: p.from.col },
        to: { row: p.to.row + padTop, col: p.to.col },
      }))
    : undefined;

  const blankColorRow = '.'.repeat(level.cols);
  const presetColors = level.presetColors
    ? [
        ...Array.from({ length: padTop }, () => blankColorRow),
        ...level.presetColors,
        ...Array.from({ length: padBottom }, () => blankColorRow),
      ]
    : undefined;

  const openingMove = level.openingMove
    ? {
        ...level.openingMove,
        from: { row: level.openingMove.from.row + padTop, col: level.openingMove.from.col },
        to: { row: level.openingMove.to.row + padTop, col: level.openingMove.to.col },
      }
    : undefined;

  return {
    ...level,
    rows: targetRows,
    layout,
    ...(underlayLayout ? { underlayLayout } : {}),
    ...(glassLayout ? { glassLayout } : {}),
    ...(portals ? { portals } : {}),
    ...(presetColors ? { presetColors } : {}),
    ...(openingMove ? { openingMove } : {}),
  };
}

function stripInitialSpecialsFromLayout(layout: string[]): string[] {
  return layout.map((row) => {
    let out = '';
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      out += parseInitialSpecialChar(ch) !== 'none' ? '.' : ch;
    }
    return out;
  });
}

function finalizeLevel(draft: LevelDraft): LevelConfig {
  const sized = normalizeTallLevel(draft);
  const cleanLayout = stripInitialSpecialsFromLayout(sized.layout);
  const tightened = { ...sized, layout: cleanLayout, moves: tightenMoves(sized.id, sized.moves) };
  return { ...tightened, starThresholds: getLevelStarThresholds(tightened) };
}

const RAW_LEVELS: LevelDraft[] = [
  // =========================================================================
  // CHAPTER 1 · Sunburst Meadows (Levels 1–5) — Sugar5 Flagship Sculpted Silhouettes
  // =========================================================================
  {
    id: 1,
    name: 'Sunburst Meadow',
    world: 'sky-caramel',
    worldTitle: 'Sunburst Meadows',
    tutorialLessonTitle: 'Match 3 in a Row',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 18,
    colors: BEGINNER_COLORS,
    layout: [
      '  ...  ',
      ' ..... ',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      ' ..... ',
      '  ...  ',
    ],
    // Guided swap: (4,2) <-> (3,2) forms a horizontal Match-3 of Red at (3,1)-(3,3)
    presetColors: [
      '.......',
      ' BGYGB ',
      'YGBYBGR',
      'GRYRBYG',
      'YBRGYBR',
      'BGYRBYG',
      ' YBGRY ',
      '  BYG  ',
      '.......',
    ],
    objectives: [
      { id: 'red', kind: { type: 'candy', color: 'red' }, target: 12, label: 'Jelly Beans' },
    ],
  },
  {
    id: 2,
    name: 'Berry Heart Drop',
    world: 'sky-caramel',
    worldTitle: 'Sunburst Meadows',
    tutorialLessonTitle: 'Match 4 -> Striped Candy',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 18,
    colors: BEGINNER_COLORS,
    layout: [
      ' .. .. ',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      ' ..... ',
      ' ..... ',
      '  ...  ',
    ],
    // Guided swap: (4,2) <-> (3,2) forms a 4-in-a-row of Yellow at (3,1)-(3,4) -> Striped Candy.
    // Yellow then drops from (2,3) beside it, so swiping (4,1) up fires it in the next step.
    presetColors: [
      '.......',
      '  RGB  ',
      'RGBYGBY',
      'BYGYYRG',
      'RYYBRGY',
      'RBGRBYR',
      ' GBYRG ',
      '.......',
      '.......',
    ],
    objectives: [
      { id: 'yellow', kind: { type: 'candy', color: 'yellow' }, target: 16, label: 'Lemon Drops' },
      { id: 'blue', kind: { type: 'candy', color: 'blue' }, target: 14, label: 'Berry Rings' },
    ],
  },
  {
    id: 3,
    name: 'Caramel Twin Bridges',
    world: 'sky-caramel',
    worldTitle: 'Sunburst Meadows',
    tutorialLessonTitle: 'L or T Shape -> Wrapped Candy',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 19,
    colors: BEGINNER_COLORS,
    layout: [
      '..   ..',
      '..   ..',
      '.......',
      '.......',
      '.......',
      '.......',
      '..   ..',
      '.......',
      ' ..... ',
    ],
    // Guided swap: (2,2) <-> (3,2) forms a T-shape of Green intersecting at (3,2) -> Wrapped Candy.
    // It lands at (5,2) beside another Green, so swiping (5,5) left fires it in the next step.
    presetColors: [
      '.......',
      '.......',
      'YRGBYRY',
      'BGRGBYR',
      'RYGBRGB',
      'YBGGYGR',
      '.......',
      '.......',
      '.......',
    ],
    objectives: [
      { id: 'green', kind: { type: 'candy', color: 'green' }, target: 16, label: 'Emerald Rings' },
      { id: 'red', kind: { type: 'candy', color: 'red' }, target: 14, label: 'Jelly Beans' },
    ],
  },
  {
    id: 4,
    name: 'Dragon Crown',
    world: 'sky-caramel',
    worldTitle: 'Sunburst Meadows',
    tutorialLessonTitle: '2x2 Square -> Swedish Fish & Berry Jam',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 20,
    colors: BEGINNER_COLORS,
    layout: [
      '.. . ..',
      '.......',
      '.JJ.JJ.',
      '.......',
      '.......',
      '.......',
      '.JJ.JJ.',
      '.......',
      ' .. .. ',
    ],
    // Guided swap: (4,4) <-> (4,3) forms a 2x2 Square of Blue at (3,2)-(4,3) -> Swedish Fish
    presetColors: [
      '.......',
      'RYGBRYB',
      'GRYGRYB',
      'RGBBYGR',
      'YRBRBYG',
      'GYRGYRB',
      'BYGBGRY',
      ' RGYBY ',
      '.......',
    ],
    objectives: [
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 8, label: 'Berry Jam' },
      { id: 'blue', kind: { type: 'candy', color: 'blue' }, target: 14, label: 'Berry Rings' },
    ],
  },
  {
    id: 5,
    name: 'Snowflake Plaza',
    world: 'sky-caramel',
    worldTitle: 'Sunburst Meadows',
    tutorialLessonTitle: 'Match 5 -> Color Bomb',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 22,
    colors: BEGINNER_COLORS,
    layout: [
      '  ....  ',
      ' ...... ',
      ' .JJJJ. ',
      '........',
      '........',
      '........',
      '..J..J..',
      ' .JJJJ. ',
      ' ...... ',
      '  ....  ',
    ],
    // Guided swap: (5,3) <-> (4,3) forms a 5-in-a-row of Yellow at (4,1)-(4,5) -> Color Bomb
    presetColors: [
      '........',
      ' RBYGBY ',
      ' GRYGGY ',
      'RYGBRYGB',
      'RYYBYYGR',
      'BGRYGBRY',
      'YBRGYBRG',
      ' YBRBGY ',
      ' RGYBGR ',
      '........',
    ],
    objectives: [
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 10, label: 'Berry Jam' },
      { id: 'yellow', kind: { type: 'candy', color: 'yellow' }, target: 20, label: 'Lemon Drops' },
    ],
  },

  // =========================================================================
  // CHAPTER 2 · Amber Hive & Starlight Portals (Levels 6–10)
  // =========================================================================
  {
    id: 6,
    name: 'Amber Hive',
    world: 'lotus-honey',
    worldTitle: 'Crystal Portals',
    tutorialLessonTitle: 'Swap Specials + Crystal Ice',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 22,
    colors: BEGINNER_COLORS,
    layout: [
      ' I. .I ',
      ' ..... ',
      '.X...X.',
      '..I.I..',
      '..-P...',
      '..I.I..',
      '.X...X.',
      ' ..... ',
      ' I. .I ',
    ],
    // Guided swap: (4,2) Striped-H <-> (4,3) Wrapped triggers Mega 3x3 Cross Blast through Ice!
    presetColors: [
      '.......',
      ' RBYGR ',
      'YRGBYRG',
      'GYRGBYR',
      'BGRBYGY',
      'RBYGRBG',
      'YRGBYRB',
      ' GBRYG ',
      '.......',
    ],
    objectives: [
      { id: 'ice', kind: { type: 'ice' }, target: 12, label: 'Crystal Ice' },
      { id: 'combo', kind: { type: 'combo' }, target: 1, label: 'Special Combo' },
    ],
  },
  {
    id: 7,
    name: 'Rose Glass Fountain',
    world: 'lotus-honey',
    worldTitle: 'Crystal Portals',
    tutorialLessonTitle: 'Tiered Fountain, Galaxy Glaze & Rose Glass',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 23,
    colors: BEGINNER_COLORS,
    layout: [
      '. ... .',
      ' ..... ',
      '.gg.gg.',
      '.2...2.',
      ' .2.2. ',
      '.2...2.',
      '.gg.gg.',
      'g.....g',
      ' .g.g. ',
    ],
    glassLayout: [
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.II.II.',
      '.......',
      '.......',
    ],
    presetColors: [
      '.......',
      '..YGR..',
      'BGGRGB.',
      '...B...',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
    ],
    openingMove: {
      from: { row: 1, col: 3 }, to: { row: 2, col: 3 },
      tip: 'Line up four greens across the galaxy glaze.',
    },
    objectives: [
      { id: 'glaze', kind: { type: 'obstacle', obstacle: 'glaze' }, target: 12, label: 'Galaxy Glaze' },
      { id: 'icing', kind: { type: 'obstacle', obstacle: 'icing' }, target: 6, label: 'Swirl Frosting' },
    ],
  },
  {
    id: 8,
    name: 'Licorice Hourglass',
    world: 'lotus-honey',
    worldTitle: 'Crystal Portals',
    tutorialLessonTitle: 'Pinched Hourglass, Jam & Berry Nougat',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 23,
    colors: BEGINNER_COLORS,
    layout: [
      '.......',
      ' ..... ',
      '.J...J.',
      '.J.N.J.',
      ' .2J2. ',
      '.J.N.J.',
      ' .J.J. ',
      ' J.2.J ',
      '.J.N.J.',
    ],
    presetColors: [
      '.......',
      '.GB.RY.',
      'YBRG...',
      'RBB....',
      '.G.....',
      '.......',
      '.......',
      '.......',
      '.......',
    ],
    openingMove: {
      from: { row: 1, col: 2 }, to: { row: 2, col: 2 },
      tip: 'Make a blue square on the jam to create a fish.',
    },
    objectives: [
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 13, label: 'Berry Jam' },
      { id: 'nougat', kind: { type: 'obstacle', obstacle: 'nougat' }, target: 3, label: 'Berry Nougat' },
      { id: 'icing', kind: { type: 'obstacle', obstacle: 'icing' }, target: 3, label: 'Swirl Frosting' },
    ],
  },
  {
    id: 9,
    name: 'Starlight Portals',
    world: 'lotus-honey',
    worldTitle: 'Crystal Portals',
    tutorialLessonTitle: 'Warp Portals, Fizzy Soda & Mint Meringue',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 30,
    colors: ALL_COLORS,
    layout: [
      '.......',
      '.G...G.',
      '.S. .S.',
      '       ',
      '.S.E.S.',
      '.G.E.G.',
      '.SS.SS.',
      ' ..... ',
      '  ...  ',
    ],
    portals: [
      { from: { row: 2, col: 1 }, to: { row: 4, col: 5 }, hue: '#38f2ff' },
      { from: { row: 2, col: 5 }, to: { row: 4, col: 1 }, hue: '#ff66cc' },
    ],
    presetColors: [
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '..G.Y..',
      'GPPRPPB',
      '..BPG..',
      '.......',
    ],
    openingMove: {
      from: { row: 7, col: 3 }, to: { row: 6, col: 3 },
      tip: 'Line up five purples to make a color bomb and pull candies through the warp portals.',
    },
    objectives: [
      { id: 'soda', kind: { type: 'obstacle', obstacle: 'soda' }, target: 6, label: 'Fizzy Soda' },
      { id: 'meringue', kind: { type: 'obstacle', obstacle: 'meringue' }, target: 2, label: 'Mint Meringue' },
      { id: 'bubblegum', kind: { type: 'obstacle', obstacle: 'bubblegum' }, target: 4, label: 'Bubblegum' },
    ],
  },
  {
    id: 10,
    name: 'Waffle Castle',
    world: 'lotus-honey',
    worldTitle: 'Crystal Portals',
    tutorialLessonTitle: 'Drop Gummi Dragons through Castle Battlements',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 26,
    colors: ALL_COLORS,
    layout: [
      '.  ..  .',
      '.. .. ..',
      '.D.DD.D.',
      '........',
      '.1....1.',
      '.1.II.1.',
      '..1..1..',
      '.1.II.1.',
      '.2....2.',
      ' ...... ',
    ],
    underlayLayout: [
      '........',
      '........',
      '........',
      '........',
      '..gggg..',
      '........',
      '........',
      '..g..g..',
      '........',
      '........',
    ],
    exitCols: [0, 1, 2, 3, 4, 5, 6, 7],
    presetColors: [
      '........',
      '........',
      '........',
      '..BRG...',
      '..GRB...',
      '..RYRG..',
      '...RB...',
      '...B....',
      '........',
      '........',
    ],
    openingMove: {
      from: { row: 6, col: 3 }, to: { row: 5, col: 3 },
      tip: 'Make a red T under the dragons to crack the crystal ice.',
    },
    objectives: [
      { id: 'drop', kind: { type: 'drop' }, target: 4, label: 'Gummi Dragons' },
      { id: 'icing', kind: { type: 'obstacle', obstacle: 'icing' }, target: 10, label: 'Swirl Frosting' },
      { id: 'ice', kind: { type: 'ice' }, target: 4, label: 'Crystal Ice' },
    ],
  },

  // =========================================================================
  // CHAPTER 3 · Prism Vaults & Glacier Spires (Levels 11–15)
  // =========================================================================
  {
    id: 11,
    name: 'Emerald Glass Vault',
    world: 'frost-berry',
    worldTitle: 'Prism Vaults',
    tutorialLessonTitle: 'Keyhole Vault, Locks & Layered Glass',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 25,
    colors: ALL_COLORS,
    layout: [
      '  ....  ',
      ' ...... ',
      '.g....g.',
      '.K.  .K.',
      '.N.gg.N.',
      '.N.gg.N.',
      '.K.  .K.',
      '.g....g.',
      ' ...... ',
      '  ....  ',
    ],
    glassLayout: [
      '........',
      '........',
      '..I..I..',
      '........',
      '........',
      '........',
      '........',
      '..I..I..',
      '........',
      '........',
    ],
    presetColors: [
      '........',
      '........',
      'RYYG....',
      'YRR.....',
      'B.G.....',
      '........',
      '.....BB.',
      '....GBR.',
      '....B...',
      '........',
    ],
    openingMove: {
      from: { row: 2, col: 0 }, to: { row: 3, col: 0 },
      tip: 'Slide red down to open a lock and clear glaze together.',
    },
    objectives: [
      { id: 'glaze', kind: { type: 'obstacle', obstacle: 'glaze' }, target: 8, label: 'Galaxy Glaze' },
      { id: 'cage', kind: { type: 'obstacle', obstacle: 'cage' }, target: 4, label: 'Licorice Lock' },
      { id: 'nougat', kind: { type: 'obstacle', obstacle: 'nougat' }, target: 4, label: 'Berry Nougat' },
    ],
  },
  {
    id: 12,
    name: 'Cocoa Cherry Canyon',
    world: 'frost-berry',
    worldTitle: 'Prism Vaults',
    tutorialLessonTitle: 'Canyon Pillars, Berry Nougat & Crystal Ice',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 25,
    colors: ALL_COLORS,
    layout: [
      '........',
      ' ...... ',
      '.N....N.',
      '.gN..Ng.',
      '.Xg..gX.',
      ' .g..g. ',
      ' .IXXI. ',
      '..I  I..',
      ' .g..g. ',
      '  ....  ',
    ],
    presetColors: [
      '........',
      '........',
      '........',
      '.Y.P....',
      'PBBR....',
      '.BGBY...',
      '.YRB....',
      '........',
      '........',
      '........',
    ],
    openingMove: {
      from: { row: 5, col: 3 }, to: { row: 5, col: 2 },
      tip: 'Make a blue square to crack ice and earn a fish.',
    },
    objectives: [
      { id: 'ice', kind: { type: 'ice' }, target: 8, label: 'Crystal Ice' },
      { id: 'nougat', kind: { type: 'obstacle', obstacle: 'nougat' }, target: 4, label: 'Berry Nougat' },
      { id: 'glaze', kind: { type: 'obstacle', obstacle: 'glaze' }, target: 8, label: 'Galaxy Glaze' },
    ],
  },
  {
    id: 13,
    name: 'Crystal Cloudbank',
    world: 'frost-berry',
    worldTitle: 'Prism Vaults',
    tutorialLessonTitle: 'Cloudbank Dome, Chocolate & Gold Truffles',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 25,
    colors: ALL_COLORS,
    layout: [
      '  ....  ',
      ' ...... ',
      '..gg.gg.',
      '.T.CC.T.',
      '.g.CC.g.',
      '.g.CC.g.',
      '.T.CC.T.',
      '..gg.gg.',
      ' ...... ',
      '..    ..',
    ],
    presetColors: [
      '........',
      '........',
      '...B....',
      '..RGP...',
      '..YGB...',
      '..BRGY..',
      '..PGY...',
      '..RGP...',
      '...Y....',
      '........',
    ],
    openingMove: {
      from: { row: 5, col: 4 }, to: { row: 5, col: 3 },
      tip: 'Line up five greens through the chocolate for a color bomb.',
    },
    objectives: [
      { id: 'chocolate', kind: { type: 'obstacle', obstacle: 'chocolate' }, target: 8, label: 'Chocolate' },
      { id: 'glaze', kind: { type: 'obstacle', obstacle: 'glaze' }, target: 12, label: 'Galaxy Glaze' },
      { id: 'truffle', kind: { type: 'obstacle', obstacle: 'truffle' }, target: 4, label: 'Gold Truffle' },
    ],
  },
  {
    id: 14,
    name: 'Prism Starlight Mill',
    world: 'frost-berry',
    worldTitle: 'Prism Vaults',
    tutorialLessonTitle: 'Starlight Mill, 2-Layer Glass & Color Bomb Core',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 25,
    colors: ALL_COLORS,
    layout: [
      ' .    . ',
      ' ...... ',
      '..J..J..',
      '.X.TT.X.',
      '.J.XX.J.',
      '.J.XX.J.',
      '.X.TT.X.',
      '..J*.J..',
      ' ...... ',
      '  ....  ',
    ],
    presetColors: [
      '........',
      '..Y.....',
      '.BPG.Y..',
      '.BPG.Y..',
      'BPRPPG..',
      '.YGYB...',
      '........',
      '........',
      '........',
      '........',
    ],
    openingMove: {
      from: { row: 4, col: 1 }, to: { row: 4, col: 2 },
      tip: 'Make a purple L to crack the ice and earn a wrapped candy.',
    },
    objectives: [
      { id: 'ice', kind: { type: 'ice' }, target: 8, label: 'Crystal Ice' },
      { id: 'truffle', kind: { type: 'obstacle', obstacle: 'truffle' }, target: 4, label: 'Gold Truffle' },
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 8, label: 'Berry Jam' },
    ],
  },
  {
    id: 15,
    name: 'Glacier Spire',
    world: 'frost-berry',
    worldTitle: 'Prism Vaults',
    tutorialLessonTitle: 'Cross-Board Warp Portals & Glacier Spire',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 27,
    colors: ALL_COLORS,
    layout: [
      '  ....  ',
      ' ...... ',
      '.SS..SS.',
      '..S..S..',
      '........',
      'NS.SS.SN',
      'N.1..1.N',
      '.12XX21.',
      ' .2112. ',
      '.. .. ..',
    ],
    portals: [
      { from: { row: 2, col: 2 }, to: { row: 6, col: 5 }, hue: '#7cf2ff' },
      { from: { row: 2, col: 5 }, to: { row: 6, col: 2 }, hue: '#a67cff' },
    ],
    presetColors: [
      '........',
      '.Y......',
      'RBP.....',
      'YBR.....',
      'PRBG....',
      '.BY.....',
      '.G......',
      '........',
      '........',
      '........',
    ],
    openingMove: {
      from: { row: 4, col: 2 }, to: { row: 4, col: 1 },
      tip: 'Match four blues. The soda splashes the nougat for a second hit.',
    },
    objectives: [
      { id: 'soda', kind: { type: 'obstacle', obstacle: 'soda' }, target: 10, label: 'Fizzy Soda' },
      { id: 'nougat', kind: { type: 'obstacle', obstacle: 'nougat' }, target: 4, label: 'Berry Nougat' },
      { id: 'icing', kind: { type: 'obstacle', obstacle: 'icing' }, target: 10, label: 'Swirl Frosting' },
    ],
  },

  // =========================================================================
  // CHAPTER 4 · Colosseum, Eclipse & Royal Prism Palace (Levels 16–20)
  // =========================================================================
  {
    id: 16,
    name: 'Amber Acorn Labyrinth',
    world: 'sky-caramel',
    worldTitle: 'Royal Prism Court',
    tutorialLessonTitle: 'Hollow Pillar Labyrinth, Peppermint & Amber Glass',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 27,
    colors: ALL_COLORS,
    layout: [
      '.V....V.',
      '.Y.TT.Y.',
      '. .II. .',
      '..1..1..',
      '.J.II.J.',
      '. .11. .',
      '.J.Y..J.',
      '.1.II.1.',
      '..J..J..',
      ' ...... ',
    ],
    underlayLayout: [
      '........',
      '........',
      '........',
      '........',
      '..JJJJ..',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { id: 'peppermint', kind: { type: 'obstacle', obstacle: 'peppermint' }, target: 3, label: 'Peppermint' },
      { id: 'ice', kind: { type: 'ice' }, target: 6, label: 'Crystal Ice' },
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 8, label: 'Berry Jam' },
    ],
  },
  {
    id: 17,
    name: 'Swirl Colosseum',
    world: 'lotus-honey',
    worldTitle: 'Royal Prism Court',
    tutorialLessonTitle: 'Oval Colosseum, Color Bomb Core & Cupcakes',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 27,
    colors: ALL_COLORS,
    layout: [
      ' .V..V. ',
      '..k..k..',
      '.K.II.K.',
      '1..*P..1',
      '1..JJ..1',
      '.K.II.K.',
      '..k..k..',
      ' .1..1. ',
      ' ...... ',
      '  ....  ',
    ],
    underlayLayout: [
      '........',
      '........',
      '..JJJJ..',
      '.JJ..JJ.',
      '.JJ..JJ.',
      '..JJJJ..',
      '........',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { id: 'cupcake', kind: { type: 'obstacle', obstacle: 'cupcake' }, target: 4, label: 'Royal Cupcake' },
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 12, label: 'Berry Jam' },
      { id: 'icing', kind: { type: 'obstacle', obstacle: 'icing' }, target: 6, label: 'Swirl Frosting' },
    ],
  },
  {
    id: 18,
    name: 'Rose Glass Pinwheel',
    world: 'lotus-honey',
    worldTitle: 'Royal Prism Court',
    tutorialLessonTitle: 'Pinwheel Wings, 4 Dragons & Rose Glass',
    isBeginnerLevel: true,
    rows: 9,
    cols: 7,
    moves: 27,
    colors: ALL_COLORS,
    layout: [
      '.F. .F.',
      '.D...D.',
      '.GD.DG.',
      ' .IkI. ',
      '.I.P.I.',
      '.G.k.G.',
      ' .I.I. ',
      '.......',
      '... ...',
    ],
    underlayLayout: [
      '.......',
      '.......',
      '..JJJ..',
      ' .JJJ. ',
      '..JJJ..',
      '..JJJ..',
      '.......',
      '.......',
      '.......',
    ],
    exitCols: [0, 1, 2, 3, 4, 5, 6],
    objectives: [
      { id: 'drop', kind: { type: 'drop' }, target: 4, label: 'Gummi Dragons' },
      { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 10, label: 'Berry Jam' },
      { id: 'cupcake', kind: { type: 'obstacle', obstacle: 'cupcake' }, target: 2, label: 'Royal Cupcake' },
    ],
  },
  {
    id: 19,
    name: 'Twin Eclipse',
    world: 'frost-berry',
    worldTitle: 'Royal Prism Court',
    tutorialLessonTitle: 'Crescent Eclipse, Warp Portals & Starlight Glaze',
    isBeginnerLevel: true,
    rows: 10,
    cols: 8,
    moves: 28,
    colors: ALL_COLORS,
    layout: [
      '..D  D..',
      '..VD.V..',
      '.g.NN.g.',
      '..g*gg..',
      '.K.EE.K.',
      '.g.PP.g.',
      '..K..K..',
      '.g....g.',
      ' ...... ',
      '  ....  ',
    ],
    portals: [
      { from: { row: 2, col: 1 }, to: { row: 5, col: 6 }, hue: '#ff70d9' },
      { from: { row: 2, col: 6 }, to: { row: 5, col: 1 }, hue: '#5ceeff' },
    ],
    exitCols: [0, 1, 2, 3, 4, 5, 6, 7],
    objectives: [
      { id: 'drop', kind: { type: 'drop' }, target: 3, label: 'Gummi Dragons' },
      { id: 'glaze', kind: { type: 'obstacle', obstacle: 'glaze' }, target: 8, label: 'Galaxy Glaze' },
      { id: 'cage', kind: { type: 'obstacle', obstacle: 'cage' }, target: 4, label: 'Licorice Lock' },
    ],
  },
  {
    id: 20,
    name: 'Royal Prism Palace',
    world: 'frost-berry',
    worldTitle: 'Royal Prism Court',
    tutorialLessonTitle: 'Boss · Grand Prism Palace & Twin Throne Specials',
    isBeginnerLevel: true,
    difficulty: 'boss',
    bonusCoins: 120,
    rows: 10,
    cols: 8,
    moves: 30,
    colors: ALL_COLORS,
    layout: [
      ' . .. . ',
      '..DDDD..',
      '.c.22.c.',
      '.1.*P.1.',
      '.E.XX.E.',
      '.1.XX.1.',
      '.c.EE.c.',
      '..1221..',
      ' ...... ',
      ' ...... ',
    ],
    underlayLayout: [
      '........',
      '........',
      '........',
      '..gggg..',
      '..gggg..',
      '..gggg..',
      '........',
      '........',
      '........',
      '........',
    ],
    exitCols: [0, 1, 2, 3, 4, 5, 6, 7],
    objectives: [
      { id: 'drop', kind: { type: 'drop' }, target: 4, label: 'Gummi Dragons' },
      { id: 'meringue', kind: { type: 'obstacle', obstacle: 'meringue' }, target: 4, label: 'Mint Meringue' },
      { id: 'ice', kind: { type: 'ice' }, target: 4, label: 'Crystal Ice' },
    ],
  },
  ...CAMPAIGN_LEVELS_21_TO_100,
];

export const LEVELS: LevelConfig[] = RAW_LEVELS.map(finalizeLevel);

export interface LevelChapterMeta {
  id: number;
  title: string;
  subtitle: string;
  startId: number;
  endId: number;
  accent: string;
  darkAccent: string;
  barClass: string;
}

export const LEVEL_CHAPTERS: LevelChapterMeta[] = [
  {
    id: 1,
    title: 'Chapter 1 · Sunburst Meadows (Lv 1–5)',
    subtitle: '4 colors · Heart Drop, Twin Bridges, Dragon Crown & Snowflake Plaza',
    startId: 1,
    endId: 5,
    accent: 'bg-sky-50 border-sky-200 text-sky-900',
    darkAccent: 'bg-sky-950/45 border-sky-400/25 text-sky-100',
    barClass: 'from-sky-400 via-cyan-300 to-teal-300',
  },
  {
    id: 2,
    title: 'Chapter 2 · Crystal Portals (Lv 6–10)',
    subtitle: 'Amber Hive, Rose Fountain, Licorice Hourglass, Starlight Portals & Waffle Castle',
    startId: 6,
    endId: 10,
    accent: 'bg-amber-50 border-amber-200 text-amber-950',
    darkAccent: 'bg-amber-950/35 border-amber-400/25 text-amber-100',
    barClass: 'from-amber-400 via-yellow-300 to-orange-400',
  },
  {
    id: 3,
    title: 'Chapter 3 · Prism Vaults & Spires (Lv 11–15)',
    subtitle: 'Emerald Keyhole Vault, Cherry Canyon, Cloudbank, Starlight Mill & Glacier Spire',
    startId: 11,
    endId: 15,
    accent: 'bg-rose-50 border-rose-200 text-rose-950',
    darkAccent: 'bg-rose-950/40 border-rose-400/25 text-rose-100',
    barClass: 'from-rose-400 via-pink-400 to-fuchsia-400',
  },
  {
    id: 4,
    title: 'Chapter 4 · Royal Prism Court (Lv 16–20)',
    subtitle: 'Acorn Labyrinth, Swirl Colosseum, Rose Pinwheel, Twin Eclipse & Prism Palace Boss',
    startId: 16,
    endId: 20,
    accent: 'bg-cyan-50 border-cyan-200 text-cyan-950',
    darkAccent: 'bg-cyan-950/40 border-cyan-400/25 text-cyan-100',
    barClass: 'from-cyan-400 via-indigo-400 to-violet-400',
  },
  {
    id: 5,
    title: 'Chapter 5 · Starlight Sanctum (Lv 21–30)',
    subtitle: 'Emerald Butterfly, Glass Cathedral, Sky Citadel, Portal Nexus & Prism Finale Boss',
    startId: 21,
    endId: 30,
    accent: 'bg-orange-50 border-orange-200 text-orange-950',
    darkAccent: 'bg-orange-950/40 border-orange-400/25 text-orange-100',
    barClass: 'from-orange-400 via-amber-400 to-yellow-300',
  },
  {
    id: 6,
    title: 'Chapter 6 · Lotus Glaze Gardens (Lv 31–40)',
    subtitle: 'Galaxy Glaze Pools, Peppermint, Berry Jam, Bubblegum & Lotus Boss',
    startId: 31,
    endId: 40,
    accent: 'bg-yellow-50 border-yellow-200 text-yellow-950',
    darkAccent: 'bg-yellow-950/35 border-yellow-400/25 text-yellow-100',
    barClass: 'from-yellow-400 via-amber-300 to-lime-400',
  },
  {
    id: 7,
    title: 'Chapter 7 · Rock Candy & Frost Peaks (Lv 41–50)',
    subtitle: 'Rock Candy Spires, Crystal Ice, Bubblegum, Peppermint & Frost Boss',
    startId: 41,
    endId: 50,
    accent: 'bg-sky-50 border-sky-200 text-sky-950',
    darkAccent: 'bg-sky-950/45 border-sky-400/25 text-sky-100',
    barClass: 'from-sky-400 via-blue-400 to-indigo-400',
  },
  {
    id: 8,
    title: 'Chapter 8 · Truffle & Nougat Foundry (Lv 51–60)',
    subtitle: 'Gold Truffles, Royal Cupcakes, Berry Nougat, Chocolate & Forge Boss',
    startId: 51,
    endId: 60,
    accent: 'bg-purple-50 border-purple-200 text-purple-950',
    darkAccent: 'bg-purple-950/45 border-purple-400/25 text-purple-100',
    barClass: 'from-purple-400 via-fuchsia-400 to-pink-400',
  },
  {
    id: 9,
    title: 'Chapter 9 · Velvet Cupcake Sanctum (Lv 61–70)',
    subtitle: 'Royal Cupcakes, Mint Meringue, Fizzy Soda, Berry Nougat & Sanctum Boss',
    startId: 61,
    endId: 70,
    accent: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    darkAccent: 'bg-emerald-950/40 border-emerald-400/25 text-emerald-100',
    barClass: 'from-emerald-400 via-teal-400 to-cyan-400',
  },
  {
    id: 10,
    title: 'Chapter 10 · Starlight Bakery Labyrinth (Lv 71–80)',
    subtitle: 'Licorice Locks, Gold Truffles, Peppermint Vaults, Galaxy Glaze & Boss',
    startId: 71,
    endId: 80,
    accent: 'bg-slate-100 border-slate-300 text-slate-900',
    darkAccent: 'bg-slate-900/65 border-slate-400/30 text-slate-100',
    barClass: 'from-slate-400 via-indigo-400 to-rose-400',
  },
  {
    id: 11,
    title: 'Chapter 11 · Prismatic Confectionery Spire (Lv 81–90)',
    subtitle: 'Combo Crucibles, Rock Candy, Galaxy Glaze, Cupcakes & Prism Spire Boss',
    startId: 81,
    endId: 90,
    accent: 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-950',
    darkAccent: 'bg-fuchsia-950/40 border-fuchsia-400/25 text-fuchsia-100',
    barClass: 'from-fuchsia-400 via-rose-400 to-amber-400',
  },
  {
    id: 12,
    title: 'Chapter 12 · Grand Royal Sugar Crest (Lv 91–100)',
    subtitle: 'All 14 Obstacles, Grand Dragon Escorts & Level 100 Sugar Sovereign Finale',
    startId: 91,
    endId: 100,
    accent: 'bg-rose-50 border-rose-200 text-rose-950',
    darkAccent: 'bg-rose-950/45 border-amber-400/35 text-amber-100',
    barClass: 'from-amber-400 via-rose-400 to-fuchsia-500',
  },
];

export interface ChapterProgress {
  chapterId: number;
  earnedStars: number;
  maxStars: number;
  completedLevels: number;
  totalLevels: number;
  threeStarLevels: number;
  pct: number;
  mastered: boolean;
}

export function getChapterProgress(
  chapter: Pick<LevelChapterMeta, 'id' | 'startId' | 'endId'>,
  highestLevel: number,
  levelStars: Record<string, number>,
): ChapterProgress {
  const totalLevels = Math.max(1, chapter.endId - chapter.startId + 1);
  const maxStars = totalLevels * 3;
  let earnedStars = 0;
  let completedLevels = 0;
  let threeStarLevels = 0;
  for (let id = chapter.startId; id <= chapter.endId; id++) {
    const s = Math.max(0, Math.min(3, levelStars[String(id)] ?? 0));
    earnedStars += s;
    if (s > 0 || id < highestLevel) completedLevels++;
    if (s >= 3) threeStarLevels++;
  }
  const pct = Math.min(100, Math.round((earnedStars / maxStars) * 100));
  return {
    chapterId: chapter.id,
    earnedStars,
    maxStars,
    completedLevels,
    totalLevels,
    threeStarLevels,
    pct,
    mastered: earnedStars >= maxStars,
  };
}

export interface CampaignSummary {
  handcraftedStars: number;
  maxHandcraftedStars: number;
  completedCampaignLevels: number;
  threeStarCampaignLevels: number;
  nextNeedsThreeStarLevelId: number | null;
  endlessUnlocked: boolean;
}

export function getCampaignSummary(
  highestLevel: number,
  levelStars: Record<string, number>,
): CampaignSummary {
  let handcraftedStars = 0;
  let completedCampaignLevels = 0;
  let threeStarCampaignLevels = 0;
  let nextNeedsThreeStarLevelId: number | null = null;

  for (const lvl of LEVELS) {
    const s = Math.max(0, Math.min(3, levelStars[String(lvl.id)] ?? 0));
    handcraftedStars += s;
    const isUnlocked = lvl.id <= highestLevel;
    if (s > 0 || lvl.id < highestLevel) completedCampaignLevels++;
    if (s >= 3) {
      threeStarCampaignLevels++;
    } else if (isUnlocked && nextNeedsThreeStarLevelId === null) {
      nextNeedsThreeStarLevelId = lvl.id;
    }
  }

  return {
    handcraftedStars,
    maxHandcraftedStars: BASE_LEVEL_COUNT * 3,
    completedCampaignLevels,
    threeStarCampaignLevels,
    nextNeedsThreeStarLevelId,
    endlessUnlocked: highestLevel > BASE_LEVEL_COUNT,
  };
}

export type PreviewCellKind = 'empty' | 'tile' | 'obstacle' | 'dragon' | 'special';
export type PreviewCellTone =
  | 'empty'
  | 'tile'
  | 'dragon'
  | 'special'
  | 'portal'
  | 'ice'
  | 'chocolate'
  | 'licorice'
  | 'honey'
  | 'meringue'
  | 'berry'
  | 'frosting';

export interface LevelLayoutPreview {
  rows: number;
  cols: number;
  cells: PreviewCellKind[];
  cellTones: PreviewCellTone[];
  activeTileCount: number;
  obstacleTileCount: number;
}

const layoutPreviewCache = new Map<string, LevelLayoutPreview>();

function classifyPreviewTone(ch: string): PreviewCellTone {
  if (ch === ' ') return 'empty';
  if (ch === '.') return 'tile';
  if (ch === 'D' || ch === 'L') return 'dragon';
  if (parseInitialSpecialChar(ch) !== 'none') return 'special';
  if (ch === 'I' || ch === 'X' || ch === 'S' || ch === 'g') return 'ice';
  if (ch === 'C' || ch === 'T') return 'chocolate';
  if (ch === 'K') return 'licorice';
  if (ch === 'E' || ch === 'k') return 'meringue';
  if (ch === 'J' || ch === 'G' || ch === 'N' || ch === 'Y' || ch === 'c') return 'berry';
  return 'frosting';
}

/**
 * Produces a compact cached silhouette matrix for Level Map mini board previews.
 */
export function getLevelLayoutPreview(level: LevelConfig): LevelLayoutPreview {
  const portalSig = level.portals?.map((p) => `${p.from.row},${p.from.col}>${p.to.row},${p.to.col}`).join(';') ?? '';
  const uSig = level.underlayLayout?.join('|') ?? '';
  const gSig = level.glassLayout?.join('|') ?? '';
  const key = `${level.id}:${level.rows}x${level.cols}:${level.layout.join('|')}:${uSig}:${gSig}:${portalSig}`;
  const cached = layoutPreviewCache.get(key);
  if (cached) return cached;

  const portalCells = new Set<string>();
  if (level.portals) {
    for (const p of level.portals) {
      portalCells.add(`${p.from.row},${p.from.col}`);
      portalCells.add(`${p.to.row},${p.to.col}`);
    }
  }

  const cells: PreviewCellKind[] = [];
  const cellTones: PreviewCellTone[] = [];
  let activeTileCount = 0;
  let obstacleTileCount = 0;
  for (let r = 0; r < level.rows; r++) {
    const rowStr = level.layout[r] ?? '';
    const uStr = level.underlayLayout?.[r] ?? '';
    const gStr = level.glassLayout?.[r] ?? '';
    for (let c = 0; c < level.cols; c++) {
      const ch = rowStr[c] ?? ' ';
      const uCh = uStr[c] ?? '.';
      const gCh = gStr[c] ?? '.';
      const isPortal = portalCells.has(`${r},${c}`);
      const effectiveCh =
        ch !== '.' && ch !== ' '
          ? ch
          : gCh !== '.' && gCh !== ' '
            ? gCh
            : uCh !== '.' && uCh !== ' '
              ? uCh
              : ch;
      const tone: PreviewCellTone = ch === ' ' ? 'empty' : isPortal ? 'portal' : classifyPreviewTone(effectiveCh);
      cellTones.push(tone);
      if (ch === ' ') {
        cells.push('empty');
      } else if (effectiveCh === '.' && !isPortal) {
        cells.push('tile');
        activeTileCount++;
      } else if (ch === 'D' || ch === 'L') {
        cells.push('dragon');
        activeTileCount++;
        if (ch === 'L') obstacleTileCount++;
      } else if (tone === 'special' || tone === 'portal') {
        cells.push('special');
        activeTileCount++;
      } else {
        cells.push('obstacle');
        activeTileCount++;
        obstacleTileCount++;
      }
    }
  }
  const preview: LevelLayoutPreview = {
    rows: level.rows,
    cols: level.cols,
    cells,
    cellTones,
    activeTileCount,
    obstacleTileCount,
  };
  if (layoutPreviewCache.size >= 128) {
    const oldest = layoutPreviewCache.keys().next().value;
    if (oldest) layoutPreviewCache.delete(oldest);
  }
  layoutPreviewCache.set(key, preview);
  return preview;
}

export function getLevelDifficulty(level: LevelConfig): LevelDifficulty {
  if (level.difficulty) return level.difficulty;
  if (level.isRushMode || level.isCustomLevel) return 'normal';
  if (level.isDailyChallenge) return 'hard';
  if (level.id <= 5) return 'easy';
  if (level.id <= 15) return 'normal';
  if (level.id <= 19) return 'hard';
  if (level.id === 20) return 'boss';
  if (level.id % 10 === 0) return 'boss';
  if (level.id % 5 === 0) return 'hard';
  return 'normal';
}

export function getLevelBonusCoins(level: LevelConfig): number {
  if (typeof level.bonusCoins === 'number') return level.bonusCoins;
  const diff = getLevelDifficulty(level);
  if (diff === 'boss') return 120;
  if (diff === 'hard') return 50;
  return 0;
}

const mechanicTagsCache = new Map<string, string[]>();

/**
 * Derives concise, accurate gameplay tags from a level's actual board geometry and objectives.
 */
export function getLevelMechanicTags(level: LevelConfig): string[] {
  const portalFlag = level.portals?.length ? 'P' : '';
  const key = `${level.id}:${level.colors.length}:${portalFlag}:${level.objectives.map((o) => o.kind.type).join(',')}:${level.layout.join('|')}`;
  const cached = mechanicTagsCache.get(key);
  if (cached) return cached;

  const tags: string[] = [];
  const add = (label: string) => {
    if (!tags.includes(label) && tags.length < 3) tags.push(label);
  };

  const addObstacleTag = (obs: string) => {
    if (obs === 'ice') add('Crystal Ice');
    else if (obs === 'icing') add('Frosting');
    else if (obs === 'nougat') add('Nougat');
    else if (obs === 'meringue') add('Meringue');
    else if (obs === 'truffle') add('Truffle');
    else if (obs === 'peppermint') add('Peppermint');
    else if (obs === 'cupcake') add('Cupcake');
    else if (obs === 'crystal') add('Rock Candy');
    else if (obs === 'jam') add('Berry Jam');
    else if (obs === 'chocolate') add('Chocolate');
    else if (obs === 'bubblegum') add('Bubblegum');
    else if (obs === 'cage') add('Cages');
    else if (obs === 'soda') add('Soda');
    else if (obs === 'glaze') add('Galaxy Glaze');
  };

  if (level.id >= 1 && level.id <= 5 && !level.isGenerated && !level.isRushMode) {
    add('Tutorial');
  }
  if (level.portals && level.portals.length > 0) {
    add('Portals');
  }

  for (const obj of level.objectives) {
    const kind = obj.kind;
    if (kind.type === 'ice') add('Crystal Ice');
    else if (kind.type === 'obstacle') addObstacleTag(kind.obstacle);
    else if (kind.type === 'drop') add('Dragons');
    else if (kind.type === 'combo') add('Combos');
    else if (kind.type === 'special') add('Specials');
  }

  if (tags.length < 2) {
    const joined =
      level.layout.join('') +
      (level.underlayLayout?.join('') ?? '') +
      (level.glassLayout?.join('') ?? '');
    if (joined.includes('C')) add('Chocolate');
    if (joined.includes('I') || joined.includes('X')) add('Crystal Ice');
    if (joined.includes('1') || joined.includes('2') || joined.includes('3')) add('Frosting');
    if (joined.includes('N')) add('Nougat');
    if (joined.includes('E')) add('Meringue');
    if (joined.includes('T')) add('Truffle');
    if (joined.includes('Y')) add('Peppermint');
    if (joined.includes('k')) add('Cupcake');
    if (joined.includes('c')) add('Rock Candy');
    if (joined.includes('g')) add('Galaxy Glaze');
    if (joined.includes('J')) add('Berry Jam');
    if (joined.includes('G')) add('Bubblegum');
    if (joined.includes('S')) add('Soda');
    if (joined.includes('K') || joined.includes('L')) add('Cages');
    if (joined.includes('D')) add('Dragons');
  }

  if (tags.length < 2) {
    add(`${level.colors.length}-Color`);
  }
  if (tags.length === 0) {
    add('Classic');
  }

  if (mechanicTagsCache.size >= 128) {
    const oldest = mechanicTagsCache.keys().next().value;
    if (oldest) mechanicTagsCache.delete(oldest);
  }
  mechanicTagsCache.set(key, tags);
  return tags;
}

export interface RecommendedLevelTarget {
  levelId: number;
  reason: 'next-unlocked' | 'improve-stars' | 'endless' | 'continue';
  label: string;
}

/**
 * Picks the highest-value next level for the Level Map quick-play action.
 */
export function getNextRecommendedLevel(
  highestLevel: number,
  currentLevelId: number,
  levelStars: Record<string, number>,
): RecommendedLevelTarget {
  const safeHighest = Math.max(1, Math.floor(highestLevel));
  if (safeHighest > BASE_LEVEL_COUNT) {
    return {
      levelId: safeHighest,
      reason: 'endless',
      label: `Endless Lv ${safeHighest}`,
    };
  }
  const highestStars = levelStars[String(safeHighest)] ?? 0;
  if (highestStars === 0) {
    return {
      levelId: safeHighest,
      reason: 'next-unlocked',
      label: `Play Lv ${safeHighest}`,
    };
  }
  const summary = getCampaignSummary(safeHighest, levelStars);
  if (summary.nextNeedsThreeStarLevelId !== null) {
    return {
      levelId: summary.nextNeedsThreeStarLevelId,
      reason: 'improve-stars',
      label: `3★ Lv ${summary.nextNeedsThreeStarLevelId}`,
    };
  }
  return {
    levelId: Math.max(1, Math.floor(currentLevelId)),
    reason: 'continue',
    label: `Lv ${Math.max(1, Math.floor(currentLevelId))}`,
  };
}

// Deterministic PRNG for endless auto-generated levels (Level 21+)
function createSeededRng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const GENERATED_SHAPES: string[][] = [
  // 10×8 Rounded Octagon Arena
  [
    ' ...... ',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Castle Turrets Funnel
  [
    '. .  . .',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
    '  ....  ',
  ],
  // 10×8 Stepped Frost Pyramid
  [
    '  ....  ',
    '  ....  ',
    ' ...... ',
    ' ...... ',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
  ],
  // 9×7 Diamond Oasis
  [
    '  ...  ',
    ' ..... ',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    ' ..... ',
    '  ...  ',
  ],
  // 10×8 Twin Courtyard Window
  [
    ' ...... ',
    '........',
    '........',
    '...  ...',
    '...  ...',
    '...  ...',
    '...  ...',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Grand Octagon Cloister
  [
    '  ....  ',
    ' ...... ',
    '........',
    '...  ...',
    '..    ..',
    '..    ..',
    '...  ...',
    '........',
    ' ...... ',
    '  ....  ',
  ],
  // 10×8 Butterfly Atrium
  [
    '...  ...',
    '........',
    '........',
    ' ...... ',
    ' ...... ',
    ' ...... ',
    ' ...... ',
    '........',
    '........',
    '...  ...',
  ],
  // 10×8 Hourglass Goblet Pyramid (IMG_5325)
  [
    '........',
    '........',
    ' ...... ',
    '  ....  ',
    '  ....  ',
    ' ...... ',
    ' ...... ',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Twin-Tower U-Castle (IMG_5319)
  [
    '..    ..',
    '..    ..',
    '..    ..',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
  ],
  // 10×8 Stepped Alcove Diamond Fortress (IMG_5332)
  [
    ' ...... ',
    '........',
    '. .... .',
    '........',
    '........',
    '........',
    '........',
    '. .... .',
    '........',
    ' ...... ',
  ],
  // 10×8 Stepped Dragon Bastion (IMG_5321)
  [
    '  ....  ',
    ' ...... ',
    '........',
    '........',
    ' ...... ',
    '........',
    '........',
    ' ...... ',
    '........',
    '........',
  ],
  // 10×8 Octagon Frosting Arena (IMG_5230)
  [
    '  ....  ',
    ' ...... ',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
    '  ....  ',
  ],
  // 10×8 Battlement Pillar Keep (IMG_5315)
  [
    '. .. .. ',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Split L-Chamber Vault
  [
    '...  ...',
    '...  ...',
    '...  ...',
    '...  ...',
    '...  ...',
    '    ....',
    '........',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Twin Bridges Sanctuary
  [
    '........',
    '........',
    '.. .. ..',
    '........',
    '........',
    '........',
    '........',
    '.. .. ..',
    '........',
    '........',
  ],
  // 9×7 Tall Battlement Chevron Keep
  [
    '. ... .',
    '.. . ..',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    ' ..... ',
  ],
  // 10×8 Scalloped Comb-Tooth Citadel
  [
    '....... ',
    ' .......',
    '....... ',
    ' .......',
    '....... ',
    ' .......',
    '....... ',
    ' .......',
    '....... ',
    '........',
  ],
  // 10×8 Crown Archway Pavilion
  [
    '. .  . .',
    '........',
    '........',
    '.. .. ..',
    '........',
    '........',
    ' ...... ',
    ' ...... ',
    '  ....  ',
    ' ...... ',
  ],
  // 9×7 Starflower Terrace
  [
    '  ...  ',
    ' ..... ',
    '.......',
    '.......',
    ' ..... ',
    '.......',
    '.......',
    ' ..... ',
    '  ...  ',
  ],
  // 10×8 Twin Cloister Bridges
  [
    ' ..  .. ',
    '........',
    '........',
    '...  ...',
    '........',
    '...  ...',
    '........',
    '........',
    ' ..  .. ',
    ' ...... ',
  ],
  // 10×8 Lantern Courtyard
  [
    '  ....  ',
    ' ...... ',
    '........',
    ' ..  .. ',
    '........',
    ' ..  .. ',
    '........',
    '........',
    ' ...... ',
    '  ....  ',
  ],
  // 10×8 Crescent Viaduct
  [
    ' ...... ',
    '........',
    '...  ...',
    '........',
    ' ...... ',
    '........',
    '...  ...',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Royal Bowtie Atrium
  [
    '...  ...',
    '........',
    '........',
    ' ...... ',
    '  ....  ',
    '  ....  ',
    ' ...... ',
    '........',
    '........',
    '...  ...',
  ],
  // 9×7 Confectionery Pagoda
  [
    '  ...  ',
    ' ..... ',
    '.......',
    ' ..... ',
    '.......',
    ' ..... ',
    '.......',
    ' ..... ',
    '  ...  ',
  ],
  // 10×8 Royal Clover Sanctuary
  [
    ' ..  .. ',
    '........',
    '........',
    '.. .. ..',
    '........',
    '.. .. ..',
    '........',
    '........',
    ' ...... ',
    ' ..  .. ',
  ],
  // 9×7 Lotus Wing Amphitheater
  [
    '.. . ..',
    '.......',
    ' ..... ',
    '.......',
    '.......',
    '.......',
    ' ..... ',
    '.......',
    '  ...  ',
  ],
  // 10×8 Starlight Chalice Hall
  [
    ' ...... ',
    '........',
    ' ...... ',
    '  ....  ',
    ' ...... ',
    '........',
    '........',
    ' ...... ',
    ' ...... ',
    ' ..  .. ',
  ],
];

const GENERATED_PREFIXES = [
  'Cosmic',
  'Neon',
  'Velvet',
  'Gilded',
  'Opal',
  'Prism',
  'Radiant',
  'Starlight',
  'Aurora',
  'Crystal',
];

const GENERATED_NOUNS = [
  'Citadel',
  'Cascade',
  'Labyrinth',
  'Sanctuary',
  'Spire',
  'Terrace',
  'Vault',
  'Pavilion',
  'Bastion',
  'Oasis',
];

const WORLD_THEMES: Array<{ world: WorldTheme; title: string }> = [
  { world: 'sky-caramel', title: 'Endless Neon Frontier' },
  { world: 'lotus-honey', title: 'Endless Sugar Horizon' },
  { world: 'frost-berry', title: 'Endless Crystal Galaxy' },
];

const MILESTONE_CASTLE_SHAPES: string[][] = [
  // 10×8 Stepped Castle Battlements (IMG_5315)
  [
    '..    ..',
    '...  ...',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
  ],
  // 10×8 Twin-Tower U-Keep (IMG_5319)
  [
    '. .  . .',
    '. .... .',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
    '  ....  ',
  ],
  // 10×8 Royal Trident Bastion (IMG_5321)
  [
    '.  ..  .',
    '.. .. ..',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
  ],
  // 10×8 Crowned Diamond Citadel (IMG_5332)
  [
    ' ..  .. ',
    ' ...... ',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
    '  ....  ',
  ],
  // 10×8 Grand Archway Fortress (IMG_5230)
  [
    '...  ...',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    ' ...... ',
    '.. .. ..',
  ],
];

const generatedLevelCache = new Map<number, LevelConfig>();

/** Longest move budget of a generated stage. A board that needs more asks for fewer pieces instead. */
const MAX_STAGE_MOVES = 46;
const MIN_STAGE_MOVES = 10;

/** How much harder each board shape plays than its size suggests, mostly from holes and narrow necks. */
const SHAPE_FACTORS: readonly number[] = [
  0.8, 0.83, 0.83, 0.71, 1.07, 1.23, 1.13, 1.14, 1.33,
  1.04, 0.81, 0.82, 0.78, 1.34, 1.02, 1.03, 1.12, 1.22,
  0.86, 1.22, 1.14, 0.94, 1.02, 0.7, 1.66, 1.1, 1.16,
];
const MILESTONE_SHAPE_FACTORS: readonly number[] = [0.97, 0.94, 0.93, 0.9, 1.09];

/**
 * Moves that a stage needs for a fair game: a player who makes half their moves at random wins
 * about 40% of the time (30-35% on Hard and Boss stages), and a careful one at least 75%.
 * Fitted to simulated games on 266 levels (R² 0.9). Four-color boards need half as many.
 */
function estimateMovesNeeded(gridChars: string[][], colorCount: number, shapeFactor: number): number {
  let hp = 0;
  let activeCells = 0;
  let solidCells = 0;
  let hasDrops = false;
  for (const row of gridChars) {
    for (const ch of row) {
      if (ch === ' ') continue;
      activeCells += 1;
      if (ch === 'D') hasDrops = true;
      hp += ch === 'D' ? DROP_HP_EST : (OBSTACLE_HP_EST[ch] ?? 0);
      const parsed = parseObstacleChar(ch);
      if (SOLID_FROST_OBSTACLES.some((o) => parsed[o] > 0)) solidCells += 1;
    }
  }
  return (
    shapeFactor *
    Math.exp(
      3.35 +
        hp * 0.0106 +
        solidCells * 0.0134 -
        activeCells * 0.0083 +
        (hasDrops ? 0.135 : 0) -
        (colorCount <= 4 ? 0.626 : 0),
    )
  );
}

/**
 * Moves that the Auto player needs to win about 60% of games, fitted to its games on stages
 * 301-480 (cross-validated R² 0.86). Used past the measured budgets in moveBudgets.ts.
 */
function estimateTightMoves(gridChars: string[][], colorCount: number, shapeFactor: number): number {
  let hp = 0;
  let activeCells = 0;
  let solidCells = 0;
  let cages = 0;
  let hasDrops = false;
  for (const ch of gridChars.flat()) {
    if (ch === ' ') continue;
    activeCells += 1;
    if (ch === 'D') {
      hasDrops = true;
      continue;
    }
    hp += OBSTACLE_HP_EST[ch] ?? 0;
    const parsed = parseObstacleChar(ch);
    if (parsed.cage > 0) cages += 1;
    else if (SOLID_FROST_OBSTACLES.some((o) => parsed[o] > 0)) solidCells += 1;
  }
  return (
    shapeFactor *
    Math.exp(
      3.19 +
        hp * 0.0108 +
        solidCells * 0.0163 +
        cages * 0.0179 -
        activeCells * 0.0105 +
        (hasDrops ? 0.253 : 0) -
        (colorCount <= 4 ? 0.602 : 0),
    )
  );
}

/**
 * Corrects `estimateTightMoves` for blockers that help once broken, and for the difficulty curve in
 * moveBudgets.ts. Fitted to simulated games on stages 481-680 (R² 0.81).
 */
function applyDifficultyCurve(
  estimate: number, gridChars: string[][], dropTarget: number, isBoss: boolean, isHard: boolean,
): number {
  const chars = gridChars.flat();
  const count = (symbol: string) => chars.filter((ch) => ch === symbol).length;
  const total = Math.exp(
    0.516 +
      0.872 * Math.log(estimate) -
      0.0158 * count('k') -
      0.0244 * count('Y') -
      0.0225 * count('E') -
      0.0042 * count('c') -
      0.0077 * count('T') +
      0.0401 * dropTarget -
      (isBoss ? 0.135 : 0) +
      (isHard ? 0.13 : 0),
  );
  return total - LEVEL_EXTRA_MOVES;
}

/** Extra mirrored blocker cells for Endless stages that the Auto player won 78-100% of the time. */
const EXTRA_BLOCKER_STEPS: Readonly<Record<number, number>> = {
  101: 7, 122: 3, 128: 2, 131: 2, 182: 2, 203: 3, 221: 2, 236: 1, 239: 6, 254: 5, 263: 2, 281: 2, 287: 5, 293: 4,
  296: 2,
};

/** Stages where blockers alone change nothing: four colors cascade too well there. */
const FIVE_COLOR_STAGES: ReadonlySet<number> = new Set([
  101, 104, 107, 113, 116, 119, 122, 128, 137, 146, 155, 158, 161, 164, 173, 182, 188, 191, 194, 197, 203, 206, 209, 212, 221, 227, 233, 248, 251, 254, 263, 266, 272, 281, 284, 287, 293, 296, 299, 317, 347, 374, 392, 401, 428, 431, 434, 446, 455, 458, 461, 479,
]);

/** The same need measured directly for stages 101-300. */
const MEASURED_MOVES_NEEDED: readonly number[] = [
  7, 28, 38, 9, 15, 35, 21, 20, 56, 23, 45, 37, 15, 20, 26, 16, 22, 41, 9, 45, // 101-120
  73, 10, 13, 36, 32, 31, 33, 7, 29, 38, 10, 13, 41, 22, 59, 39, 6, 17, 45, 47, // 121-140
  17, 27, 18, 27, 74, 8, 23, 44, 20, 48, 36, 25, 38, 37, 13, 19, 48, 15, 17, 32, // 141-160
  12, 24, 41, 9, 21, 39, 19, 44, 32, 31, 32, 56, 12, 18, 42, 16, 49, 35, 14, 31, // 161-180
  62, 12, 20, 31, 27, 95, 36, 14, 25, 38, 17, 14, 34, 12, 66, 33, 13, 21, 85, 51, // 181-200
  22, 28, 10, 31, 32, 10, 19, 57, 11, 52, 34, 10, 24, 34, 16, 15, 34, 16, 28, 56, // 201-220
  10, 13, 41, 19, 24, 38, 13, 34, 32, 32, 16, 37, 13, 29, 37, 11, 28, 44, 9, 30, // 221-240
  37, 26, 23, 30, 17, 16, 47, 13, 18, 30, 11, 32, 42, 9, 41, 46, 16, 41, 37, 52, // 241-260
  28, 48, 10, 15, 26, 12, 31, 28, 19, 57, 63, 11, 19, 39, 21, 37, 36, 26, 18, 46, // 261-280
  11, 17, 36, 12, 25, 32, 10, 35, 58, 38, 24, 27, 8, 40, 44, 10, 23, 49, 18, 35, // 281-300
];

/**
 * Automatically generates a balanced, symmetrical, guaranteed-solvable level for any levelId > BASE_LEVEL_COUNT.
 * Deterministic per levelId so players can replay and earn stars consistently.
 */
export function generateProceduralLevel(levelId: number): LevelConfig {
  const cached = generatedLevelCache.get(levelId);
  if (cached) return cached;

  const rng = createSeededRng(levelId * 7919 + 1337);
  const tier = Math.max(1, levelId - BASE_LEVEL_COUNT);
  const isMilestoneStage = levelId % 5 === 0;
  // Deterministic non-repeating shape & primary obstacle rotation across consecutive Endless levels
  // Picking from two of every three left nine shapes unused. Stages up to 300 keep that, because
  // their moves and star targets were measured on it.
  const shapeChoices = levelId > BASE_LEVEL_COUNT + MEASURED_MOVES_NEEDED.length ? 3 : 2;
  const shapeIdx = ((tier - 1) * 3 + Math.floor(rng() * shapeChoices)) % GENERATED_SHAPES.length;
  const milestoneIdx = Math.floor(tier / 5) % MILESTONE_CASTLE_SHAPES.length;
  const rawShape = isMilestoneStage
    ? MILESTONE_CASTLE_SHAPES[milestoneIdx]
    : GENERATED_SHAPES[shapeIdx];
  const gridChars = rawShape.map((row) => row.split(''));
  const rows = gridChars.length;
  const cols = gridChars[0].length;

  const isBossMilestone = levelId % 10 === 0;
  const isHardMilestone = !isBossMilestone && levelId % 5 === 0;

  // Pick 2 distinct obstacles from all 29 obstacle types with deterministic consecutive variety!
  const pool = [...ALL_OBSTACLE_TYPES];
  const primaryIdx = ((tier - 1) * 3 + Math.floor(rng() * 2)) % pool.length;
  const obsA = pool.splice(primaryIdx, 1)[0];
  const secondaryIdx = Math.floor(rng() * pool.length);
  const obsB = pool.splice(secondaryIdx, 1)[0];
  const pickSymbol = (obs: ObstacleType, parity: number): string => {
    if (obs === 'ice') return 'X';
    if (obs === 'icing') return parity === 0 ? '3' : '2';
    return OBSTACLE_META[obs].symbol;
  };
  const symA = pickSymbol(obsA, tier % 2);
  // Boss milestones (110, 120...) pair 4 Dragons + obsA + Special Combos, using Crystal Ice / Frosting for the center channel
  const symB = isBossMilestone
    ? obsA === 'ice'
      ? '2'
      : 'X'
    : pickSymbol(obsB, (tier + 1) % 2);

  const includeDropTarget = isMilestoneStage ? isBossMilestone : tier % 3 === 0;
  let initialDropsPlaced = 0;

  if (includeDropTarget) {
    // Place 2–4 Gummi Dragons cleanly in open columns with unobstructed drop paths to the bottom row
    const candidateCols = isMilestoneStage
      ? [2, 5, 3, 4, 1, 6]
      : [2, cols - 3, Math.floor(cols / 2), 1, cols - 2, 3, cols - 4];
    const desiredDrops = isMilestoneStage ? 4 : cols >= 7 ? 3 : 2;
    const isCleanDropCol = (startRow: number, col: number): boolean => {
      for (let rr = startRow; rr < rows; rr++) {
        if (gridChars[rr][col] === ' ') return false;
      }
      return true;
    };
    for (const c of candidateCols) {
      if (initialDropsPlaced >= desiredDrops) break;
      if (c < 0 || c >= cols) continue;
      for (let r = isMilestoneStage ? 2 : 0; r < Math.min(rows, 3); r++) {
        if (gridChars[r][c] === '.' && isCleanDropCol(r, c)) {
          gridChars[r][c] = 'D';
          initialDropsPlaced++;
          break;
        }
      }
    }
  }

  let countA = 0;
  let countB = 0;

  if (isMilestoneStage) {
    // Milestone levels (105, 110, 115...): structured vertical pillars + bottom checkerboard vault & center channel
    const pillarCols = [0, 2, 5, 7];
    for (const r of [5, 6]) {
      for (const c of pillarCols) {
        if (gridChars[r]?.[c] === '.') {
          gridChars[r][c] = symA;
          countA++;
        }
      }
    }
    for (let r = 7; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (gridChars[r][c] !== '.') continue;
        if (c === 3 || c === 4) {
          gridChars[r][c] = symB;
          countB++;
        } else if ((r + c) % 2 === 0) {
          gridChars[r][c] = symA;
          countA++;
        } else {
          gridChars[r][c] = symB;
          countB++;
        }
      }
    }
  } else {
    // Architectural symmetrical obstacle formations (8 distinct curated patterns) so auto-generated
    // levels (Lv 101+) feel handcrafted, keep row 0 open for spawns, and maintain generous match lanes!
    const stampCell = (r: number, c: number, ch: string): number => {
      if (r >= 1 && r < rows && c >= 0 && c < cols && gridChars[r][c] === '.') {
        gridChars[r][c] = ch;
        return 1;
      }
      return 0;
    };
    const stampMirror = (r: number, c: number, ch: string): number => {
      const seen = new Set<string>();
      const coords = [
        [r, c],
        [r, cols - 1 - c],
        [rows - 1 - r, c],
        [rows - 1 - r, cols - 1 - c],
      ];
      let placed = 0;
      for (const [rr, cc] of coords) {
        const key = `${rr},${cc}`;
        if (seen.has(key)) continue;
        seen.add(key);
        placed += stampCell(rr, cc, ch);
      }
      return placed;
    };

    const midR = Math.floor(rows / 2);
    const midC = Math.floor(cols / 2);
    const patternIdx = (tier - 1 + Math.floor(tier / 8)) % 8;

    const patternCoordsA: Array<[number, number]> = [];
    const patternCoordsB: Array<[number, number]> = [];

    if (patternIdx === 0) {
      // Royal Diamond Core
      patternCoordsA.push([midR - 1, midC], [midR, midC - 1], [midR, midC]);
      patternCoordsB.push([1, 1], [2, 2]);
    } else if (patternIdx === 1) {
      // Twin Pillar Lanes
      patternCoordsA.push([2, 1], [3, 1], [midR, 1]);
      patternCoordsB.push([2, midC - 1], [midR, midC]);
    } else if (patternIdx === 2) {
      // Fortress Perimeter Ring
      patternCoordsA.push([1, 1], [2, 0], [3, 1]);
      patternCoordsB.push([midR - 1, midC], [midR, midC - 1]);
    } else if (patternIdx === 3) {
      // Crossroads Emblem
      patternCoordsA.push([2, midC], [midR, 1], [midR, 2]);
      patternCoordsB.push([1, 2], [2, 1]);
    } else if (patternIdx === 4) {
      // Chevron Wings
      patternCoordsA.push([1, 1], [2, 2], [3, 3]);
      patternCoordsB.push([midR, 1], [midR, midC]);
    } else if (patternIdx === 5) {
      // Twin Side Chambers
      patternCoordsA.push([2, 0], [2, 1], [3, 1]);
      patternCoordsB.push([1, midC - 1], [midR, midC - 1]);
    } else if (patternIdx === 6) {
      // Horizontal Bridge Band
      patternCoordsA.push([midR - 1, 1], [midR - 1, 2], [midR - 1, midC]);
      patternCoordsB.push([1, 1], [2, midC - 1]);
    } else {
      // Four-Corner Medallions
      patternCoordsA.push([1, 1], [1, 2], [2, 1]);
      patternCoordsB.push([midR - 1, midC - 1], [midR, midC]);
    }

    const isHeavyBlocker = (o: ObstacleType) =>
      SOLID_FROST_OBSTACLES.includes(o) || o === 'cage';
    const targetMaxA = isHeavyBlocker(obsA) ? 10 : 14;
    const targetMaxB = isHeavyBlocker(obsB) ? 8 : 12;

    for (const [r, c] of patternCoordsA) {
      if (countA >= targetMaxA) break;
      countA += stampMirror(r, c, symA);
    }
    for (const [r, c] of patternCoordsB) {
      if (countB >= targetMaxB) break;
      countB += stampMirror(r, c, symB);
    }

    // Fallback if a sculpted shape cutout trimmed a formation below minimum counts
    if (countA < 4 || countB < 4) {
      const halfR = Math.ceil(rows / 2);
      const halfC = Math.ceil(cols / 2);
      for (let r = 1; r < halfR; r++) {
        for (let c = 0; c < halfC; c++) {
          if (gridChars[r][c] !== '.') continue;
          if (countA < 4) {
            countA += stampMirror(r, c, symA);
          } else if (countB < 4) {
            countB += stampMirror(r, c, symB);
          }
        }
      }
    }
  }

  // Some boards fall to a careful player with moves to spare even on the shortest budget, so they
  // carry more blockers. Each step mirrors one cell, row 0 stays open, and warp-portal cells free.
  const extraSteps = EXTRA_BLOCKER_STEPS[levelId] ?? 0;
  if (extraSteps > 0) {
    const centerRow = (rows - 1) / 2;
    const centerCol = (cols - 1) / 2;
    const open: GridPos[] = [];
    for (let row = 1; row <= centerRow; row++) {
      for (let col = 0; col <= centerCol; col++) {
        const isPortalCell = col === 1 && (row === 2 || row === 3);
        if (gridChars[row][col] === '.' && !isPortalCell) open.push({ row, col });
      }
    }
    // A checkerboard keeps lanes to match in; the middle fills first.
    const rank = (p: GridPos) =>
      ((p.row + p.col) % 2) * 100 + Math.hypot(p.row - centerRow, p.col - centerCol);
    open.sort((a, b) => rank(a) - rank(b));
    open.slice(0, extraSteps).forEach(({ row, col }, step) => {
      const mirrored = new Set(
        [row, rows - 1 - row].flatMap((r) => [col, cols - 1 - col].map((c) => r * cols + c)),
      );
      for (const index of mirrored) {
        const r = Math.floor(index / cols);
        const c = index % cols;
        if (gridChars[r][c] !== '.') continue;
        gridChars[r][c] = step % 2 === 0 ? symA : symB;
        if (step % 2 === 0) countA++;
        else countB++;
      }
    });
  }

  const objectives: LevelObjective[] = [];
  if (includeDropTarget && initialDropsPlaced > 0) {
    const kind: LevelObjective['kind'] = { type: 'drop' };
    objectives.push({
      id: 'drop',
      kind,
      target: clampObjectiveTarget(Math.max(initialDropsPlaced, 4 + (tier % 2)), kind),
      label: 'Gummi Dragons',
    });
  }
  if (countA > 0) {
    const kind: LevelObjective['kind'] =
      obsA === 'ice'
        ? { type: 'ice' }
        : { type: 'obstacle', obstacle: obsA };
    objectives.push({
      id: obsA,
      kind,
      target: clampObjectiveTarget(countA, kind),
      label: OBSTACLE_META[obsA].label,
    });
  }
  if (countB > 0 && !isBossMilestone) {
    const kind: LevelObjective['kind'] =
      obsB === 'ice'
        ? { type: 'ice' }
        : { type: 'obstacle', obstacle: obsB };
    objectives.push({
      id: obsB,
      kind,
      target: clampObjectiveTarget(countB, kind),
      label: OBSTACLE_META[obsB].label,
    });
  }
  const difficulty: LevelDifficulty = isBossMilestone
    ? 'boss'
    : isHardMilestone
      ? 'hard'
      : 'normal';
  const bonusCoins = isBossMilestone ? 120 : isHardMilestone ? 50 : 0;

  const shapeFactor =
    (isMilestoneStage ? MILESTONE_SHAPE_FACTORS[milestoneIdx] : SHAPE_FACTORS[shapeIdx]) ?? 1;
  const isPastMeasuredNeeds = tier > MEASURED_MOVES_NEEDED.length;
  // Four colors cascade so well that a light board would be won within the shortest budget.
  const needsFifthColor =
    FIVE_COLOR_STAGES.has(levelId) ||
    (isPastMeasuredNeeds && estimateTightMoves(gridChars, 4, shapeFactor) < MIN_STAGE_MOVES);
  const levelColors: CandyColor[] =
    !isBossMilestone && tier % 3 === 1 && !needsFifthColor ? BEGINNER_COLORS : ALL_COLORS;

  // Milestone tiers feature tactical Special Forge / Special Combo objectives for fresh variety
  if (isBossMilestone && objectives.length < 3) {
    const kind: LevelObjective['kind'] = { type: 'combo' };
    objectives.push({
      id: 'combo',
      kind,
      target: clampObjectiveTarget(Math.min(3, 1 + Math.floor(tier / 20)), kind),
      label: 'Special Combos',
    });
  } else if (isHardMilestone && objectives.length < 3) {
    const kind: LevelObjective['kind'] = { type: 'special', special: 'any' };
    objectives.push({
      id: 'special-any',
      kind,
      target: clampObjectiveTarget(Math.min(6, 3 + Math.floor(tier / 15)), kind),
      label: 'Forge Specials',
    });
  } else if ((!includeDropTarget && tier % 2 === 1) || objectives.length < 2) {
    const color = levelColors[Math.floor(rng() * levelColors.length)];
    const kind: LevelObjective['kind'] = { type: 'candy', color };
    objectives.push({
      id: color,
      kind,
      target: clampObjectiveTarget(22 + Math.floor(tier * 0.6), kind),
      label: COLOR_LABELS[color],
    });
  }

  const worldPick = WORLD_THEMES[(levelId - 1) % WORLD_THEMES.length];
  const prefix = GENERATED_PREFIXES[(levelId * 3) % GENERATED_PREFIXES.length];
  const noun = GENERATED_NOUNS[(levelId * 5) % GENERATED_NOUNS.length];

  // Obstacle-HP-aware move budget so late generated stages & bosses stay fair, tense, and winnable
  let totalObstacleHp = initialDropsPlaced * DROP_HP_EST;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      totalObstacleHp += OBSTACLE_HP_EST[gridChars[r][c]] ?? 0;
    }
  }
  const finalMoves = isBossMilestone
    ? Math.max(29, Math.min(34, Math.round(21 + totalObstacleHp * 0.24)))
    : isHardMilestone
      ? Math.max(26, Math.min(31, Math.round(19 + totalObstacleHp * 0.24)))
      : Math.max(23, Math.min(28, Math.round(17 + totalObstacleHp * 0.24)));

  const movesNeeded =
    MEASURED_MOVES_NEEDED[levelId - BASE_LEVEL_COUNT - 1] ??
    estimateMovesNeeded(
      gridChars,
      levelColors.length,
      shapeFactor,
    );
  const moves = isPastMeasuredNeeds
    ? Math.min(
        MAX_STAGE_MOVES,
        Math.max(
          MIN_STAGE_MOVES,
          Math.round(
            applyDifficultyCurve(
              Math.min(MAX_STAGE_MOVES, Math.max(MIN_STAGE_MOVES, estimateTightMoves(gridChars, levelColors.length, shapeFactor))),
              gridChars,
              objectives.find((objective) => objective.kind.type === 'drop')?.target ?? 0,
              isBossMilestone,
              isHardMilestone,
            ),
          ),
        ),
      )
    : Math.max(finalMoves, Math.min(MAX_STAGE_MOVES, Math.round(movesNeeded)));
  if (movesNeeded > MAX_STAGE_MOVES) {
    for (const objective of objectives) {
      objective.target = clampObjectiveTarget(
        (objective.target * MAX_STAGE_MOVES) / movesNeeded,
        objective.kind,
      );
    }
  }

  // Add Sugar5-style symmetrical cross-board Warp Portals on every 4th Endless level when safe
  let endlessPortals: LevelPortal[] | undefined;
  if (!isMilestoneStage && tier % 4 === 2 && rows >= 9 && cols >= 7) {
    const fromR = 2;
    const toR = rows - 4;
    const leftC = 1;
    const rightC = cols - 2;
    const isPortalSafe = (r: number, c: number) => {
      const ch = gridChars[r]?.[c] ?? ' ';
      if (ch === ' ') return false;
      const parsed = parseObstacleChar(ch);
      return !SOLID_FROST_OBSTACLES.some((o) => parsed[o] > 0);
    };
    if (
      isPortalSafe(fromR, leftC) &&
      isPortalSafe(fromR, rightC) &&
      isPortalSafe(toR, leftC) &&
      isPortalSafe(toR, rightC)
    ) {
      endlessPortals = [
        { from: { row: fromR, col: leftC }, to: { row: toR, col: rightC }, hue: '#38f2ff' },
        { from: { row: fromR, col: rightC }, to: { row: toR, col: leftC }, hue: '#ff70d9' },
      ];
    }
  }

  const generated = finalizeLevel({
    id: levelId,
    name: isBossMilestone ? `Boss · ${prefix} ${noun}` : `${prefix} ${noun} ${tier}`,
    world: worldPick.world,
    worldTitle: worldPick.title,
    isGenerated: true,
    difficulty,
    bonusCoins,
    rows,
    cols,
    moves,
    colors: levelColors,
    layout: gridChars.map((r) => r.join('')),
    ...(endlessPortals ? { portals: endlessPortals } : {}),
    exitCols:
      includeDropTarget && initialDropsPlaced > 0
        ? Array.from({ length: cols }, (_, c) => c)
        : undefined,
    objectives,
  });

  generatedLevelCache.set(levelId, generated);
  return generated;
}

export function getLevelById(id: number): LevelConfig {
  const safeId = Math.max(1, Math.floor(id));
  if (safeId <= LEVELS.length) {
    return LEVELS[safeId - 1];
  }
  return generateProceduralLevel(safeId);
}

/**
 * The newest endless levels up to `maxId` that match, oldest first. The list grows without
 * end, so only as many as are shown are built. `pinnedId`, the level being played, is always
 * listed, even when it is older than the rest.
 */
export function getEndlessLevels(
  maxId: number,
  limit: number,
  matches: (level: LevelConfig) => boolean = () => true,
  pinnedId = 0,
): { levels: LevelConfig[]; hasEarlier: boolean } {
  const levels: LevelConfig[] = [];
  for (let id = maxId; id > BASE_LEVEL_COUNT; id--) {
    const level = getLevelById(id);
    if (!matches(level)) continue;
    if (levels.length === limit) {
      if (pinnedId > BASE_LEVEL_COUNT && pinnedId <= id) {
        const pinned = getLevelById(pinnedId);
        if (matches(pinned)) levels.push(pinned);
      }
      return { levels: levels.reverse(), hasEarlier: true };
    }
    levels.push(level);
  }
  return { levels: levels.reverse(), hasEarlier: false };
}
