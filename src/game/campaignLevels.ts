import {
  SOLID_FROST_OBSTACLES,
  type CandyColor,
  type LevelDifficulty,
  type LevelDraft,
  type LevelObjective,
  type LevelPortal,
  type ObstacleType,
  type WorldTheme,
} from './types';
import { parseObstacleChar } from './engine';

const FOUR_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue'];
const FIVE_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue', 'purple'];
const MAX_OBJ_TARGET = 30;
/** Boards that four colors would clear with moves to spare even on the shortest budget. */
const FIVE_COLOR_LEVELS: ReadonlySet<number> = new Set([31, 42, 49, 61, 67, 72]);

const OBSTACLE_LABELS: Record<ObstacleType, string> = {
  icing: 'Swirl Frosting',
  nougat: 'Berry Nougat',
  meringue: 'Mint Meringue',
  truffle: 'Gold Truffle',
  peppermint: 'Peppermint',
  cupcake: 'Royal Cupcake',
  crystal: 'Rock Candy',
  cage: 'Licorice Lock',
  ice: 'Crystal Ice',
  chocolate: 'Chocolate',
  jam: 'Berry Jam',
  bubblegum: 'Bubblegum',
  soda: 'Fizzy Soda',
  glaze: 'Galaxy Glaze',
};

const COLOR_LABELS: Record<CandyColor, string> = {
  red: 'Jelly Beans',
  orange: 'Orange Lozenges',
  yellow: 'Lemon Drops',
  green: 'Emerald Rings',
  blue: 'Berry Rings',
  purple: 'Grape Clusters',
};

type ObjectiveSpec =
  | { type: 'drop'; target?: number }
  | { type: 'obstacle'; obstacle: ObstacleType; target?: number }
  | { type: 'candy'; color: CandyColor; target: number }
  | { type: 'combo'; target: number }
  | { type: 'special'; target: number };

interface HandcraftedLevelSpec {
  id: number;
  name: string;
  world: WorldTheme;
  worldTitle: string;
  moves: number;
  difficulty?: LevelDifficulty;
  bonusCoins?: number;
  colors?: CandyColor[];
  layout: string[];
  underlayLayout?: string[];
  glassLayout?: string[];
  portals?: LevelPortal[];
  objectives: ObjectiveSpec[];
}

function countLayoutElements(
  layout: string[],
  underlayLayout?: string[],
  glassLayout?: string[],
): {
  drops: number;
  obstacles: Record<ObstacleType, number>;
} {
  const obstacles: Record<ObstacleType, number> = {
    icing: 0,
    nougat: 0,
    meringue: 0,
    truffle: 0,
    peppermint: 0,
    cupcake: 0,
    crystal: 0,
    cage: 0,
    ice: 0,
    chocolate: 0,
    jam: 0,
    bubblegum: 0,
    soda: 0,
    glaze: 0,
  };
  let drops = 0;
  for (let r = 0; r < layout.length; r++) {
    const row = layout[r] ?? '';
    const uRow = underlayLayout?.[r] ?? '';
    const gRow = glassLayout?.[r] ?? '';
    for (let c = 0; c < row.length; c++) {
      const ch = row[c] ?? ' ';
      if (ch === ' ') continue;
      if (ch === 'D' || ch === 'L') drops++;
      const base = parseObstacleChar(ch);
      const isSolid = SOLID_FROST_OBSTACLES.some((o) => base[o] > 0);
      const uChar = !isSolid ? uRow[c] : '.';
      const gChar = !isSolid ? gRow[c] : '.';
      const uObs = uChar && uChar !== '.' && uChar !== ' ' ? parseObstacleChar(uChar) : null;
      const gObs = gChar && gChar !== '.' && gChar !== ' ' ? parseObstacleChar(gChar) : null;
      for (const key of Object.keys(obstacles) as ObstacleType[]) {
        const layers = Math.max(
          base[key] || 0,
          uObs ? uObs[key] || 0 : 0,
          gObs ? gObs[key] || 0 : 0,
        );
        if (layers > 0) obstacles[key]++;
      }
    }
  }
  return { drops, obstacles };
}

const CHAPTER_PORTAL_PALETTES: Array<[string, string]> = [
  ['#38f2ff', '#ff66cc'],
  ['#7cf2ff', '#a67cff'],
  ['#48f7ff', '#ffe03b'],
  ['#34d399', '#ff70d9'],
  ['#5ceeff', '#c46bff'],
];

function isCellPortalEligible(layout: string[], r: number, c: number): boolean {
  const ch = layout[r]?.[c] ?? ' ';
  if (ch === ' ') return false;
  const parsed = parseObstacleChar(ch);
  return !SOLID_FROST_OBSTACLES.some((o) => parsed[o] > 0);
}

/**
 * Enriches Levels 31–100 with Sugar5-style architectural touches while preserving every
 * level's unique silhouette, exact objective counts, and dragon drop columns:
 *  - Symmetrical cross-board Warp Portals on 2 showcase stages per chapter (id % 10 === 3 or 8)
 *  - Tactical pre-placed specials (*, P, |, F) on open '.' tiles for explosive Sugar5 openings
 *  - Translucent Crystal Ice glass accents or Galaxy Glaze underlays on select showpieces
 */
function applySugar5CampaignPolish(
  spec: HandcraftedLevelSpec,
  isBoss: boolean,
  isHard: boolean,
): {
  layout: string[];
  underlayLayout?: string[];
  glassLayout?: string[];
  portals?: LevelPortal[];
} {
  if (spec.id <= 30 || spec.portals || spec.underlayLayout || spec.glassLayout) {
    return {
      layout: spec.layout,
      underlayLayout: spec.underlayLayout,
      glassLayout: spec.glassLayout,
      portals: spec.portals,
    };
  }

  const rows = spec.layout.length;
  const cols = spec.layout[0]?.length ?? 8;
  const grid = spec.layout.map((row) => row.split(''));

  // 1. Strategic symmetrical Sugar5 pre-placed specials on open '.' cells
  const stampSpecialPair = (r: number, c: number, ch: string): boolean => {
    const mirrorC = cols - 1 - c;
    if (grid[r]?.[c] === '.' && grid[r]?.[mirrorC] === '.') {
      grid[r][c] = ch;
      grid[r][mirrorC] = ch;
      return true;
    }
    return false;
  };

  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);
  if (isBoss) {
    // Boss finale: iconic twin center throne specials (* + P) or twin Striped-V pillars
    if (cols % 2 === 0 && grid[midR - 1]?.[midC - 1] === '.' && grid[midR - 1]?.[midC] === '.') {
      grid[midR - 1][midC - 1] = '*';
      grid[midR - 1][midC] = 'P';
    } else if (!stampSpecialPair(0, 1, 'V')) {
      stampSpecialPair(1, 1, 'V');
    }
  } else if (isHard) {
    if (!stampSpecialPair(1, 2, 'P')) {
      stampSpecialPair(0, 1, 'V');
    }
  } else if (spec.id % 4 === 1) {
    // Striped-V opening lanes
    if (!stampSpecialPair(0, 1, 'V')) stampSpecialPair(1, 2, 'V');
  } else if (spec.id % 4 === 2) {
    // Swedish Fish duo
    if (!stampSpecialPair(0, 2, 'F')) stampSpecialPair(1, 1, 'F');
  } else if (spec.id % 4 === 3) {
    // Center Color Bomb or Wrapped pair
    if (cols % 2 === 1 && grid[midR]?.[midC] === '.') {
      grid[midR][midC] = '*';
    } else if (!stampSpecialPair(midR - 1, midC - 1, 'P')) {
      stampSpecialPair(1, 1, 'F');
    }
  }

  const nextLayout = grid.map((r) => r.join(''));

  // 2. Symmetrical cross-board Warp Portals on 2 showcase stages per chapter (Lv 33, 38, 43, 48, ..., 98)
  let portals: LevelPortal[] | undefined;
  const mod10 = spec.id % 10;
  if (mod10 === 3 || mod10 === 8) {
    const palette = CHAPTER_PORTAL_PALETTES[Math.floor(spec.id / 10) % CHAPTER_PORTAL_PALETTES.length];
    const candidatePairs: Array<[number, number, number, number]> = [
      [2, 1, rows - 4, cols - 2],
      [2, 2, rows - 4, cols - 3],
      [1, 1, rows - 3, cols - 2],
      [3, 1, rows - 3, cols - 2],
    ];
    for (const [rA, cA, rB, cB] of candidatePairs) {
      if (
        rA < rB &&
        cA !== cB &&
        isCellPortalEligible(nextLayout, rA, cA) &&
        isCellPortalEligible(nextLayout, rA, cB) &&
        isCellPortalEligible(nextLayout, rB, cA) &&
        isCellPortalEligible(nextLayout, rB, cB)
      ) {
        portals = [
          { from: { row: rA, col: cA }, to: { row: rB, col: cB }, hue: palette[0] },
          { from: { row: rA, col: cB }, to: { row: rB, col: cA }, hue: palette[1] },
        ];
        break;
      }
    }
  }

  // 3. Subtle 3-layer Sugar5 translucent Crystal Ice glass accents on select stages
  let glassLayout: string[] | undefined;
  if (mod10 === 4 || mod10 === 7 || mod10 === 9) {
    const gGrid = Array.from({ length: rows }, () => Array(cols).fill('.'));
    let placed = 0;
    for (const r of [midR - 1, midR]) {
      for (const c of [1, cols - 2]) {
        if (nextLayout[r]?.[c] === '.') {
          gGrid[r][c] = 'I';
          placed++;
        }
      }
    }
    if (placed >= 2) {
      glassLayout = gGrid.map((r) => r.join(''));
    }
  }

  return { layout: nextLayout, glassLayout, portals };
}

function buildCampaignLevel(spec: HandcraftedLevelSpec): LevelDraft {
  const rows = spec.layout.length;
  const cols = spec.layout[0]?.length ?? 8;

  const isBoss = spec.difficulty === 'boss' || spec.id % 10 === 0;
  const isHard = !isBoss && (spec.difficulty === 'hard' || spec.id % 5 === 0);
  const difficulty: LevelDifficulty = spec.difficulty ?? (isBoss ? 'boss' : isHard ? 'hard' : 'normal');
  const bonusCoins = spec.bonusCoins ?? (isBoss ? 120 : isHard ? 50 : 0);

  const polished = applySugar5CampaignPolish(spec, isBoss, isHard);
  const { drops, obstacles } = countLayoutElements(
    polished.layout,
    polished.underlayLayout,
    polished.glassLayout,
  );

  const objectives: LevelObjective[] = spec.objectives.map((o) => {
    if (o.type === 'drop') {
      const t = Math.min(MAX_OBJ_TARGET, Math.max(1, o.target ?? drops));
      return { id: 'drop', kind: { type: 'drop' }, target: t, label: 'Gummi Dragons' };
    }
    if (o.type === 'obstacle') {
      const avail = obstacles[o.obstacle];
      const t = Math.min(MAX_OBJ_TARGET, Math.max(1, Math.min(avail, o.target ?? avail)));
      const kind: LevelObjective['kind'] =
        o.obstacle === 'ice'
          ? { type: 'ice' }
          : { type: 'obstacle', obstacle: o.obstacle };
      return { id: o.obstacle, kind, target: t, label: OBSTACLE_LABELS[o.obstacle] };
    }
    if (o.type === 'combo') {
      return {
        id: 'combo',
        kind: { type: 'combo' },
        target: Math.min(MAX_OBJ_TARGET, Math.max(1, o.target)),
        label: 'Special Combos',
      };
    }
    if (o.type === 'special') {
      return {
        id: 'special-any',
        kind: { type: 'special', special: 'any' },
        target: Math.min(MAX_OBJ_TARGET, Math.max(1, o.target)),
        label: 'Forge Specials',
      };
    }
    return {
      id: o.color,
      kind: { type: 'candy', color: o.color },
      target: Math.min(MAX_OBJ_TARGET, Math.max(1, o.target)),
      label: COLOR_LABELS[o.color],
    };
  });

  const hasDropObjective = objectives.some((o) => o.kind.type === 'drop');

  const requiresPurple = spec.objectives.some(
    (o) => o.type === 'candy' && o.color === 'purple',
  );
  const useFourColors = !FIVE_COLOR_LEVELS.has(spec.id) && !isBoss && !requiresPurple && (spec.id % 3 === 1 || spec.id % 10 === 2);

  return {
    id: spec.id,
    name: spec.name,
    world: spec.world,
    worldTitle: spec.worldTitle,
    difficulty,
    bonusCoins,
    rows,
    cols,
    moves: spec.moves,
    colors: spec.colors ?? (useFourColors ? FOUR_COLORS : FIVE_COLORS),
    layout: polished.layout,
    ...(polished.underlayLayout ? { underlayLayout: polished.underlayLayout } : {}),
    ...(polished.glassLayout ? { glassLayout: polished.glassLayout } : {}),
    ...(polished.portals ? { portals: polished.portals } : {}),
    exitCols: hasDropObjective ? Array.from({ length: cols }, (_, c) => c) : undefined,
    objectives,
  };
}

const HANDCRAFTED_SPECS_21_TO_100: HandcraftedLevelSpec[] = [
  // =========================================================================
  // CHAPTER 5 · Starlight Sanctum (Levels 21–30) — Sugar5 Flagship Masterpieces
  // =========================================================================
  {
    // Sugar5 Emerald Butterfly (9×7)
    id: 21,
    name: 'Emerald Butterfly',
    world: 'sky-caramel',
    worldTitle: 'Starlight Sanctum',
    moves: 26,
    colors: FIVE_COLORS,
    layout: [
      'VF   FV',
      '.G. .G.',
      'I2.P.2I',
      ' II*II ',
      '.2.P.2.',
      '.G.I.G.',
      '... ...',
      '..   ..',
      '..   ..',
    ],
    underlayLayout: [
      '.......',
      '..J.J..',
      '..J.J..',
      '.......',
      '..J.J..',
      '..J.J..',
      '.......',
      '.......',
      '.......',
    ],
    glassLayout: [
      '.......',
      '.......',
      '.......',
      ' .I.I. ',
      '.......',
      '..I.I..',
      '.......',
      '.......',
      '.......',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam', target: 8 },
      { type: 'obstacle', obstacle: 'ice', target: 9 },
      { type: 'candy', color: 'yellow', target: 28 },
    ],
  },
  {
    // Sugar5 Toffee Acorn Terraces (10×8)
    id: 22,
    name: 'Toffee Acorn Terraces',
    world: 'sky-caramel',
    worldTitle: 'Starlight Sanctum',
    moves: 27,
    colors: FIVE_COLORS,
    layout: [
      ' .F..F. ',
      ' .T..T. ',
      '.V2..2V.',
      '.T.gg.T.',
      ' .gTTg. ',
      '..2TT2..',
      '.g.PP.g.',
      '........',
      ' ...... ',
      ' ...... ',
    ],
    underlayLayout: [
      '........',
      '........',
      '..gggg..',
      '..gggg..',
      '........',
      '..gggg..',
      '........',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'truffle', target: 8 },
      { type: 'obstacle', obstacle: 'glaze', target: 10 },
      { type: 'candy', color: 'yellow', target: 28 },
    ],
  },
  {
    // Sugar5 Frostbite Glass Cathedral (10×8) — Warp Portals + 3 Gummi Dragons!
    id: 23,
    name: 'Frostbite Glass Cathedral',
    world: 'frost-berry',
    worldTitle: 'Starlight Sanctum',
    moves: 28,
    colors: FOUR_COLORS,
    layout: [
      '  .VV.  ',
      ' .DXXD. ',
      '.D.XX.K.',
      '.K.P*.K.',
      ' ggXXgg ',
      '.2.gg.2.',
      '.KgXXgK.',
      ' gggggg ',
      '........',
      ' ..  .. ',
    ],
    underlayLayout: [
      '........',
      '........',
      '........',
      '..gggg..',
      ' .gggg. ',
      '..gggg..',
      '........',
      '........',
      '........',
      '........',
    ],
    portals: [
      { from: { row: 3, col: 1 }, to: { row: 6, col: 6 }, hue: '#5ceeff' },
      { from: { row: 3, col: 6 }, to: { row: 6, col: 1 }, hue: '#c46bff' },
    ],
    objectives: [
      { type: 'drop', target: 3 },
      { type: 'obstacle', obstacle: 'ice', target: 8 },
      { type: 'obstacle', obstacle: 'glaze', target: 18 },
    ],
  },
  {
    // Sugar5 Ruby Cherry Volcano (10×8)
    id: 24,
    name: 'Ruby Cherry Volcano',
    world: 'sky-caramel',
    worldTitle: 'Starlight Sanctum',
    moves: 28,
    colors: FIVE_COLORS,
    layout: [
      ' .V..V. ',
      '..J..J..',
      '.J .. J.',
      '.G.XX.G.',
      '.c.P..c.',
      '.G.XX.G.',
      '..c..c..',
      '........',
      ' ...... ',
      ' ..  .. ',
    ],
    underlayLayout: [
      '........',
      '........',
      '........',
      '..JJJJ..',
      '..JJJJ..',
      '..JJJJ..',
      '........',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'ice', target: 4 },
      { type: 'obstacle', obstacle: 'crystal', target: 4 },
      { type: 'candy', color: 'red', target: 26 },
    ],
  },
  {
    // Sugar5 Celestial Loom (10×8, Hard Milestone) — 4 Gummi Dragons!
    id: 25,
    name: 'Hard · Celestial Loom',
    world: 'sky-caramel',
    worldTitle: 'Starlight Sanctum',
    difficulty: 'hard',
    moves: 28,
    colors: FOUR_COLORS,
    layout: [
      '.D.DD.D.',
      ' .V..V. ',
      '.K.22.K.',
      '.2 gg 2.',
      '.K.gg.K.',
      '.2 gg 2.',
      '.K.22.K.',
      'gggggggg',
      ' ...... ',
      '........',
    ],
    underlayLayout: [
      '........',
      '........',
      '..gggg..',
      '........',
      '..gggg..',
      '........',
      '..gggg..',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { type: 'drop', target: 4 },
      { type: 'obstacle', obstacle: 'glaze', target: 18 },
      { type: 'special', target: 6 },
    ],
  },
  {
    // Sugar5 Emerald Sky Citadel (10×8) — Warp Portals!
    id: 26,
    name: 'Emerald Sky Citadel',
    world: 'sky-caramel',
    worldTitle: 'Starlight Sanctum',
    moves: 28,
    colors: FIVE_COLORS,
    layout: [
      'V..  ..V',
      '.c.JJ.c.',
      '..EXXE..',
      ' G*PIG. ',
      ' cXXXXc ',
      '..E..E..',
      '.G.JJ.G.',
      '........',
      '........',
      '...  ...',
    ],
    underlayLayout: [
      '........',
      '..JJJJ..',
      '..JJJJ..',
      ' .JJJJ. ',
      '........',
      '........',
      '..JJJJ..',
      '........',
      '........',
      '........',
    ],
    portals: [
      { from: { row: 2, col: 1 }, to: { row: 7, col: 6 }, hue: '#38f2ff' },
      { from: { row: 2, col: 6 }, to: { row: 7, col: 1 }, hue: '#ff85d8' },
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'ice', target: 7 },
      { type: 'obstacle', obstacle: 'jam', target: 14 },
      { type: 'special', target: 8 },
    ],
  },
  {
    // Sugar5 Golden Amber Treasury (10×8)
    id: 27,
    name: 'Golden Amber Treasury',
    world: 'sky-caramel',
    worldTitle: 'Starlight Sanctum',
    moves: 29,
    colors: FIVE_COLORS,
    layout: [
      '.V....V.',
      '.K.gg.K.',
      'T  II  T',
      '..g*Pg..',
      '.K.TT.K.',
      '.  II  .',
      '.c.kk.c.',
      '........',
      '........',
      ' ...... ',
    ],
    underlayLayout: [
      '........',
      '..gggg..',
      '........',
      '..gggg..',
      '..gggg..',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'ice', target: 4 },
      { type: 'obstacle', obstacle: 'glaze', target: 8 },
      { type: 'candy', color: 'green', target: 26 },
    ],
  },
  {
    // Sugar5 Glacial Portal Nexus (10×8) — Warp Portals!
    id: 28,
    name: 'Glacial Portal Nexus',
    world: 'frost-berry',
    worldTitle: 'Starlight Sanctum',
    moves: 29,
    colors: FIVE_COLORS,
    layout: [
      'V..  ..V',
      '.X.SS.X.',
      '..YSSY..',
      '. cGPc .',
      '..XXXX..',
      '.Y.SS.Y.',
      '. X..X .',
      '.SXYYXS.',
      '........',
      '...  ...',
    ],
    portals: [
      { from: { row: 2, col: 1 }, to: { row: 7, col: 6 }, hue: '#48f7ff' },
      { from: { row: 2, col: 6 }, to: { row: 7, col: 1 }, hue: '#ffe03b' },
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'soda', target: 10 },
      { type: 'obstacle', obstacle: 'ice', target: 10 },
      { type: 'candy', color: 'yellow', target: 24 },
    ],
  },
  {
    // Sugar5 Shadow Confection (10×8) — 4 Gummi Dragons + Twin Color Bombs!
    id: 29,
    name: 'Shadow Confection',
    world: 'frost-berry',
    worldTitle: 'Starlight Sanctum',
    moves: 30,
    colors: FIVE_COLORS,
    layout: [
      ' .D..D. ',
      'CD.**.DC',
      'CCKGGKCC',
      '.K.cc.K.',
      'KG.P..GK',
      '.C.EE.C.',
      '..K..K..',
      '........',
      ' ...... ',
      ' ..  .. ',
    ],
    objectives: [
      { type: 'drop', target: 4 },
      { type: 'obstacle', obstacle: 'chocolate', target: 8 },
      { type: 'obstacle', obstacle: 'cage', target: 8 },
    ],
  },
  {
    // Sugar5 Boss · Starlight Prism Finale (10×8) — Twin Color Bombs * * + 4 Dragons!
    id: 30,
    name: 'Boss · Starlight Prism Finale',
    world: 'frost-berry',
    worldTitle: 'Starlight Sanctum',
    difficulty: 'boss',
    moves: 34,
    colors: FIVE_COLORS,
    layout: [
      'D  DD  D',
      'cX2..2Xc',
      '.T.KE.T.',
      'K.c**c.K',
      '.g2..2g.',
      '1X.KK.X1',
      '...cc...',
      '........',
      '........',
      '.. .. ..',
    ],
    underlayLayout: [
      '........',
      '..gggg..',
      'gggggggg',
      '..gggg..',
      'gggggggg',
      '..gggg..',
      '........',
      '........',
      '........',
      '........',
    ],
    glassLayout: [
      '........',
      '........',
      '..I..I..',
      '........',
      '.I....I.',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
    objectives: [
      { type: 'drop', target: 4 },
      { type: 'obstacle', obstacle: 'ice', target: 8 },
      { type: 'combo', target: 2 },
    ],
  },
  // =========================================================================
  // CHAPTER 6 · Lotus Tea Gardens (Levels 31–40) — Lotus Honey Terrace
  // =========================================================================
  {
    // Twin-Tower U-Castle (10×8)
    id: 31,
    name: "Galaxy Glaze Lotus Pool",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 26,
    layout: [
      '..    ..',
      'J.    .J',
      'J.    .J',
      'J......J',
      'J.g..g.J',
      'J..YY..J',
      'J.g..g.J',
      'Jg.JJ.gJ',
      'gg.YY.gg',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'peppermint' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 32,
    name: "Grand Confectionery Pagoda",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 32,
    layout: [
      ' c....c ',
      'c......c',
      ' c.gg.c ',
      '  .kk.  ',
      '  k..k  ',
      ' .cccc. ',
      ' g.kk.g ',
      'cc.gg.cc',
      'k.c..c.k',
      ' .kkkk. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'crystal', target: 13 },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 33,
    name: "Lantern Peppermint Courtyard",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 26,
    layout: [
      ' ...... ',
      '.G....G.',
      '. .gg. .',
      'G.Y..Y.G',
      ' .YggY. ',
      'g.YggY.g',
      'G.Y..Y.G',
      '. .GG. .',
      '.G....G.',
      ' .GGGG. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'bubblegum' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Agile 9x7 Twin-Wing Keep (9×7)
    id: 34,
    name: "Koi Pond Soda Bridges",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 26,
    layout: [
      '..   ..',
      ' .DDD. ',
      'S.....S',
      'S.J.J.S',
      ' .S1S. ',
      'S.J.J.S',
      '1.....1',
      '.JJ.JJ.',
      '  ...  ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'jam' },
    ],
  },
  {
    // Octagon Core Arena (10×8)
    id: 35,
    name: "Hard · Golden Jam Gate",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    difficulty: 'hard',
    moves: 27,
    layout: [
      '  ....  ',
      ' .T..T. ',
      'TJJ11JJT',
      '..J..J..',
      '.T.JJ.T.',
      '.1.JJ.1.',
      '..J..J..',
      'T..11..T',
      ' .T..T. ',
      '  ....  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'special', target: 6 },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 36,
    name: "Berry Jam Nougat Steps",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 26,
    layout: [
      '. .... .',
      '.T....T.',
      ' .N..N. ',
      'J.T..T.J',
      'J.N..N.J',
      'J.T..T.J',
      'J.N..N.J',
      'T.J..J.T',
      'TT.NN.TT',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Agile 9x7 Chalice Keep (9×7)
    id: 37,
    name: "Truffle & Ice Crown",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 26,
    layout: [
      ' ..... ',
      'T.....T',
      '.TJXJT.',
      ' .J.J. ',
      'T.JXJ.T',
      ' .J.J. ',
      '.T.X.T.',
      'T.TTT.T',
      ' ..... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'ice' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 38,
    name: "Starlight Galaxy Sanctuary",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 30,
    layout: [
      ' ...... ',
      'KcK..KcK',
      '. .KK. .',
      'cggggggc',
      'c.gKKg.c',
      ' .gKKg. ',
      'c.g..g.c',
      '. .cc. .',
      '.c....c.',
      ' .cccc. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'crystal', target: 12 },
      { type: 'obstacle', obstacle: 'cage' },
    ],
  },
  {
    // Twin-Tower U-Castle (10×8)
    id: 39,
    name: "Bubblegum Waterfalls",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    moves: 33,
    layout: [
      'D.    .D',
      'GG    GG',
      'G      G',
      'GGGD.GGG',
      'GGk..kGG',
      'G..11..G',
      'G.k..k.G',
      'Gk.GG.kG',
      'kk.11.kk',
      '........',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'bubblegum', target: 20 },
      { type: 'obstacle', obstacle: 'cupcake' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 40,
    name: "Boss · Lotus Glaze Sovereign",
    world: 'lotus-honey',
    worldTitle: "Lotus Tea & Glaze Gardens",
    difficulty: 'boss',
    moves: 31,
    layout: [
      '  DDDD  ',
      ' J....J ',
      'Jg.11.gJ',
      'J......J',
      ' .g..g. ',
      ' .g11g. ',
      '1.J..J.1',
      ' .g..g. ',
      'JJ.11.JJ',
      ' .JJJJ. ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'combo', target: 2 },
    ],
  },
  // =========================================================================
  // CHAPTER 7 · Rock Candy & Crystal Peaks (Levels 41–50) — Frostberry Peaks
  // =========================================================================
  {
    // Battlement Pillar Keep (10×8)
    id: 41,
    name: "Amethyst Spire Pass",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 26,
    layout: [
      '. .... .',
      '.I....I.',
      '........',
      'c.I..I.c',
      'c.1..1.c',
      'c.I..I.c',
      'c.1..1.c',
      'I.c..c.I',
      'II.11.II',
      '  ....  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'obstacle', obstacle: 'ice' },
      { type: 'candy', color: 'blue', target: 24 },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 42,
    name: "Peppermint Avalanche",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 26,
    layout: [
      'SS....SS',
      'S.N..N.S',
      ' S.NN.S ',
      '  .YY.  ',
      '  Y..Y  ',
      ' .SSSS. ',
      ' N.YY.N ',
      'SS.NN.SS',
      ' .S..S. ',
      ' .YYYY. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 43,
    name: "Crystal Bubblegum Gorge",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 27,
    layout: [
      'XI....IX',
      'I......I',
      ' I.NN.I ',
      '  .GG.  ',
      '  G..G  ',
      ' .XXXX. ',
      ' N.GG.N ',
      'XI.NN.IX',
      'G.I..I.G',
      '  GGGG  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'bubblegum' },
      { type: 'obstacle', obstacle: 'ice' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Twin-Tower U-Castle (10×8)
    id: 44,
    name: "Frozen Meringue Twin Peaks",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 28,
    layout: [
      '..    ..',
      'E.    .E',
      'E.    .E',
      'E..KK..E',
      'E.I..I.E',
      'E..KK..E',
      'E.I..I.E',
      'EI.EE.IE',
      ' I.KK.I ',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'meringue', target: 12 },
      { type: 'obstacle', obstacle: 'ice' },
      { type: 'obstacle', obstacle: 'cage' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 45,
    name: "Hard · Crystal Rock Vault",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    difficulty: 'hard',
    moves: 32,
    layout: [
      ' ...... ',
      '........',
      '. .11. .',
      ' .c..c. ',
      'N.c11c.N',
      '1.c11c.1',
      ' .c..c. ',
      '. .NN. .',
      '.N....N.',
      ' .N..N. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'obstacle', obstacle: 'nougat', target: 8 },
      { type: 'special', target: 5 },
    ],
  },
  {
    // Twin-Tower U-Castle (10×8)
    id: 46,
    name: "Icicle Dragon Chutes",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 27,
    layout: [
      'D.    .D',
      'I.    .I',
      'I.    .I',
      'I..D...I',
      'I.Y..Y.I',
      'I..11..I',
      'I.Y..Y.I',
      'IY.II.YI',
      'YY.11.YY',
      '. .... .',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'ice' },
      { type: 'obstacle', obstacle: 'peppermint' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 47,
    name: "Aurora Galaxy Terrace",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 28,
    layout: [
      '  ....  ',
      ' c....c ',
      'cg.SS.gc',
      'c......c',
      ' .g..g. ',
      'c.gSSg.c',
      'S.c..c.S',
      ' .g..g. ',
      ' c.SS.c ',
      ' .cccc. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'crystal', target: 13 },
      { type: 'obstacle', obstacle: 'soda' },
    ],
  },
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 48,
    name: "Frosting & Truffle Ridge",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 27,
    layout: [
      ' ...... ',
      '1......1',
      '.1.NN.1.',
      '..T  T..',
      '.1.TT.1.',
      '.N.TT.N.',
      '..1  1..',
      '.1.NN.1.',
      '1......1',
      ' ..11.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'icing' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 49,
    name: "Blizzard Soda Crucible",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    moves: 28,
    layout: [
      ' I....I ',
      'I......I',
      ' I.EE.I ',
      '  .SS.  ',
      '  S..S  ',
      ' .IIII. ',
      ' E.SS.E ',
      'II.EE.II',
      'S.I..I.S',
      '  SSSS  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'ice' },
      { type: 'obstacle', obstacle: 'meringue' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 50,
    name: "Boss · Crystal Peak Sovereign",
    world: 'frost-berry',
    worldTitle: "Rock Candy & Crystal Peaks",
    difficulty: 'boss',
    moves: 31,
    layout: [
      '. .DD. .',
      ' J....J ',
      '........',
      'c.J..J.c',
      'c.1..1.c',
      'c.J..J.c',
      'c.1..1.c',
      'J.c..c.J',
      'JJ.11.JJ',
      ' ...... ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'combo', target: 2 },
    ],
  },
  // =========================================================================
  // CHAPTER 8 · Truffle & Cupcake Foundry (Levels 51–60) — Sky Caramel Kingdom
  // =========================================================================
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 51,
    name: "Molten Glaze Furnace",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 32,
    layout: [
      'kk....kk',
      ' ...... ',
      ' k.TT.k ',
      '  .gg.  ',
      '  g..g  ',
      ' .kkkk. ',
      ' T.gg.T ',
      'kk.TT.kk',
      ' .k..k. ',
      ' .gggg. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'cupcake', target: 12 },
      { type: 'obstacle', obstacle: 'truffle' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 52,
    name: "Cupcake Star Kiln",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 27,
    layout: [
      'CC....CC',
      'C......C',
      ' C.XX.C ',
      '  .kk.  ',
      '  k..k  ',
      ' .CCCC. ',
      ' X.kk.X ',
      ' C.XX.C ',
      'k.C..C.k',
      '  kkkk  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'chocolate' },
      { type: 'obstacle', obstacle: 'ice' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 53,
    name: "Gold Truffle Anvil",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 27,
    layout: [
      '. .... .',
      '.g....g.',
      '........',
      'N.g..g.N',
      'N.T..T.N',
      'N.g..g.N',
      'N.T..T.N',
      'g.N..N.g',
      ' g.TT.g ',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'truffle' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 54,
    name: "Gold Truffle Smelter",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 27,
    layout: [
      '  ....  ',
      ' gCCCCg ',
      ' TCCCCT ',
      'g......g',
      ' .T..T. ',
      'g.TCCT.g',
      'C.g..g.C',
      ' .T..T. ',
      ' g.CC.g ',
      ' .gggg. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'chocolate' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 55,
    name: "Hard · Velvet Nougat Forge",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    difficulty: 'hard',
    moves: 28,
    layout: [
      '. .... .',
      '.T....T.',
      '........',
      'N.T..T.N',
      'N.1..1.N',
      'N.T..T.N',
      'N.1..1.N',
      ' .N..N. ',
      'TT.11.TT',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'special', target: 8 },
    ],
  },
  {
    // Agile 9x7 Twin-Wing Keep (9×7)
    id: 56,
    name: "Jam & Cupcake Bellows",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 29,
    layout: [
      '..   ..',
      'k.....k',
      ' ..... ',
      'J.k.k.J',
      ' .JXJ. ',
      'J.k.k.J',
      'X.....X',
      '.kk.kk.',
      '  ...  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'ice' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 57,
    name: "Truffle Dragon Crucible",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 30,
    layout: [
      'TT.DD.TT',
      'T......T',
      '  .11.  ',
      '  .gg.  ',
      '  g..g  ',
      ' .TTTT. ',
      ' 1.gg.1 ',
      '.T.11.T.',
      'g.T..T.g',
      '  gggg  ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'truffle', target: 10 },
    ],
  },
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 58,
    name: "Cocoa & Nougat Conveyor",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 27,
    layout: [
      ' ...... ',
      ' ..CC.. ',
      '.T.CC.T.',
      '..N  N..',
      '.T.NN.T.',
      '.C.NN.C.',
      '..T  T..',
      '.T.CC.T.',
      'T......T',
      ' ..TT.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'chocolate' },
    ],
  },
  {
    // Agile 9x7 Chalice Keep (9×7)
    id: 59,
    name: "Royal Cupcake Hearth",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    moves: 27,
    layout: [
      '  ...  ',
      'J.....J',
      '.J.N.J.',
      ' .k.k. ',
      'J.kNk.J',
      ' .k.k. ',
      '.J.N.J.',
      'J.JJJ.J',
      ' ..... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 60,
    name: "Boss · Grand Truffle Foundry",
    world: 'sky-caramel',
    worldTitle: "Truffle & Cupcake Foundry",
    difficulty: 'boss',
    moves: 32,
    layout: [
      '  DDDD  ',
      '.J....J.',
      '. .11. .',
      'J.T..T.J',
      'J.T11T.J',
      '1.T11T.1',
      'J.T..T.J',
      '. .JJ. .',
      '.J....J.',
      '  JJJJ  ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'combo', target: 2 },
    ],
  },
  // =========================================================================
  // CHAPTER 9 · Velvet Conservatory (Levels 61–70) — Lotus Honey Terrace
  // =========================================================================
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 61,
    name: "Royal Cupcake Cloister",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 27,
    layout: [
      ' ...... ',
      'S......S',
      '.S.22.S.',
      '..k  k..',
      '.S.kk.S.',
      '.2.kk.2.',
      '..S  S..',
      '.S.22.S.',
      ' ...... ',
      ' ..SS.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'icing' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 62,
    name: "Mint Meringue Rosette",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 27,
    layout: [
      'gg....gg',
      ' ...... ',
      ' g.NN.g ',
      '  .EE.  ',
      '  E..E  ',
      ' .gggg. ',
      ' N.EE.N ',
      ' g.NN.g ',
      'E.g..g.E',
      ' .EEEE. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'meringue' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 63,
    name: "Bubblegum Nougat Fountain",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 27,
    layout: [
      ' ...... ',
      ' G....G ',
      '. .JJ. .',
      'G.N..N.G',
      'G.NJJN.G',
      'J.NJJN.J',
      'G.N..N.G',
      '. .GG. .',
      ' G....G ',
      ' .GGGG. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'bubblegum' },
      { type: 'obstacle', obstacle: 'jam' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 64,
    name: "Fizzy Soda Conservatory",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 27,
    layout: [
      '  ....  ',
      ' kS..Sk ',
      'kSS22SSk',
      ' .2..2. ',
      ' .S..S. ',
      'k.S22S.k',
      ' .k..k. ',
      ' .S..S. ',
      'kk.22.kk',
      ' .kkkk. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'icing' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 65,
    name: "Hard · Emerald Cupcake Keep",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    difficulty: 'hard',
    moves: 37,
    layout: [
      '  ....  ',
      ' E....E ',
      'Ek.11.kE',
      'E......E',
      ' .k..k. ',
      ' .k11k. ',
      '1.E..E.1',
      ' .k..k. ',
      'EE.11.EE',
      '  EEEE  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'meringue', target: 11 },
      { type: 'special', target: 7 },
    ],
  },
  {
    // Agile 9x7 Twin-Wing Keep (9×7)
    id: 66,
    name: "Frosting & Bubblegum Bell",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 26,
    layout: [
      '..   ..',
      '2.....2',
      'g.....g',
      'g.2G2.g',
      ' .gGg. ',
      ' .2.2. ',
      'G.....G',
      '.22.22.',
      '  ...  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'icing' },
      { type: 'obstacle', obstacle: 'bubblegum' },
    ],
  },
  {
    // Agile 9x7 Chalice Keep (9×7)
    id: 67,
    name: "Berry Nougat Greenhouse",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 27,
    layout: [
      ' ..... ',
      'g.....g',
      '.g.E.g.',
      ' .N.N. ',
      'g.NEN.g',
      ' .N.N. ',
      '.g.E.g.',
      'g.ggg.g',
      '  ...  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'meringue' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 68,
    name: "Dragon Blossom Arcade",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 31,
    layout: [
      '  DDD.  ',
      ' S....S ',
      ' k.11.k ',
      'S......S',
      ' .k..k. ',
      'S.k11k.S',
      '1.S..S.1',
      ' .k..k. ',
      'SS.11.SS',
      '  SSSS  ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'soda', target: 12 },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 69,
    name: "Berry Jam Meringue Dome",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    moves: 29,
    layout: [
      '  ....  ',
      '.EJJJJE.',
      '. JNNJ .',
      'E.J..J.E',
      'E.JNNJ.E',
      'N.JNNJ.N',
      'E.J..J.E',
      '. .EE. .',
      '.E....E.',
      ' .EEEE. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'jam' },
      { type: 'obstacle', obstacle: 'meringue', target: 12 },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 70,
    name: "Boss · Velvet Sanctum Crown",
    world: 'lotus-honey',
    worldTitle: "Velvet Cupcake Sanctum",
    difficulty: 'boss',
    moves: 32,
    layout: [
      'JJ.DD.JJ',
      'J......J',
      ' J.11.J ',
      '  .kk.  ',
      '  k..k  ',
      ' .JJJJ. ',
      ' 1.kk.1 ',
      ' J.11.J ',
      'k.J..J.k',
      ' .kkkk. ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'combo', target: 2 },
    ],
  },
  // =========================================================================
  // CHAPTER 10 · Obsidian Starway (Levels 71–80) — Frostberry Peaks
  // =========================================================================
  {
    // Agile 9x7 Chalice Keep (9×7)
    id: 71,
    name: "Frosting & Truffle Maze",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 27,
    layout: [
      ' ..... ',
      ' 11g11 ',
      '.TgggT.',
      ' .1.1. ',
      'T.1g1.T',
      ' .1.1. ',
      '.T.g.T.',
      'T.TTT.T',
      ' ..... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'icing' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 72,
    name: "Peppermint Observatory",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 27,
    layout: [
      ' ...... ',
      '.K....K.',
      '. .gg. .',
      'K.Y..Y.K',
      'K.YggY.K',
      'g.YggY.g',
      'K.Y..Y.K',
      '. .KK. .',
      '.K....K.',
      '  KKKK  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'cage' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 73,
    name: "Caged Dragon Starway",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 30,
    layout: [
      '  DDD.  ',
      ' cK..Kc ',
      ' K.11.K ',
      'c..KK..c',
      ' .K..K. ',
      'c.K11K.c',
      '1.c..c.1',
      ' .K..K. ',
      'cc.11.cc',
      ' .cccc. ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'cage' },
      { type: 'obstacle', obstacle: 'crystal' },
    ],
  },
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 74,
    name: "Obsidian Nougat Corridor",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 27,
    layout: [
      ' ...... ',
      ' ...... ',
      '.1.gg.1.',
      '..N  N..',
      '.1.NN.1.',
      '.g.NN.g.',
      '..1  1..',
      '.1.gg.1.',
      ' ...... ',
      ' ..11.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'icing' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 75,
    name: "Hard · Midnight Lock Spire",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    difficulty: 'hard',
    moves: 31,
    layout: [
      '. .... .',
      '.Y....Y.',
      '........',
      'K.Y..Y.K',
      ' .1..1. ',
      ' .Y..Y. ',
      'K.1..1.K',
      'Y.K..K.Y',
      'YY.11.YY',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cage' },
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'special', target: 8 },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 76,
    name: "Twisted Lock Bakery",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 28,
    layout: [
      '. .... .',
      '.k.11.k.',
      '..1..1..',
      ' .k..k. ',
      'T.1..1.T',
      'T.k..k.T',
      ' .1..1. ',
      'k.T..T.k',
      'kk.11.kk',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'icing' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 77,
    name: "Nebula Truffle Vault",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 28,
    layout: [
      ' ...... ',
      '.g....g.',
      '. .CC. .',
      ' .T..T. ',
      'g.TCCT.g',
      'C.TCCT.C',
      'g.T..T.g',
      '. .gg. .',
      '.g....g.',
      '  gggg  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'chocolate' },
    ],
  },
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 78,
    name: "Peppermint & Soda Cloister",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 28,
    layout: [
      ' ...... ',
      'g..SS..g',
      '.g.SS.g.',
      '..Y  Y..',
      ' g.YY.g ',
      ' S.YY.S ',
      '..g  g..',
      '.g.SS.g.',
      'g......g',
      ' ..gg.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'soda' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 79,
    name: "Starlight Dragon Escort",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    moves: 29,
    layout: [
      '  DDD.  ',
      ' T....T ',
      ' gg11gg ',
      ' ...... ',
      ' .g..g. ',
      'T.g11g.T',
      '1.T..T.1',
      ' .g..g. ',
      'TT.11.TT',
      ' .TTTT. ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'truffle' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 80,
    name: "Boss · Obsidian Star Citadel",
    world: 'frost-berry',
    worldTitle: "Starlight Bakery Labyrinth",
    difficulty: 'boss',
    moves: 32,
    layout: [
      'JJ.DD.JJ',
      'J......J',
      ' J.11.J ',
      '  .cc.  ',
      '  c..c  ',
      ' .JJJJ. ',
      ' 1.cc.1 ',
      ' J.11.J ',
      ' .J..J. ',
      ' .cccc. ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'combo', target: 3 },
    ],
  },
  // =========================================================================
  // CHAPTER 11 · Prismatic Confectionery (Levels 81–90) — Sky Caramel Kingdom
  // =========================================================================
  {
    // Twin-Tower U-Castle (10×8)
    id: 81,
    name: "Glaze & Peppermint Hall",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 29,
    layout: [
      '..    ..',
      'Y.    .Y',
      'Y.    .Y',
      'Y......Y',
      'Y.gSSg.Y',
      ' ..SS.. ',
      'Y.g..g.Y',
      'Yg.YY.gY',
      'gg.SS.gg',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint', target: 11 },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'soda' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 82,
    name: "Galaxy Prism Gallery",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 28,
    layout: [
      '  ....  ',
      'c......c',
      ' c.EE.c ',
      '  .gg.  ',
      '  g..g  ',
      ' .cccc. ',
      ' E.gg.E ',
      'cc.EE.cc',
      'g.c..c.g',
      ' .gggg. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'obstacle', obstacle: 'meringue' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 83,
    name: "Bubblegum & Soda Cascade",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 28,
    layout: [
      ' ...... ',
      ' S....S ',
      '  .kk.  ',
      'SGGGGGGS',
      'SGGkkGGS',
      'k.GkkG.k',
      'S.G..G.S',
      '. .SS. .',
      '.S....S.',
      ' .SSSS. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'bubblegum' },
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'cupcake' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 84,
    name: "Cupcake Truffle Rotunda",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 33,
    layout: [
      '  ....  ',
      ' T....T ',
      ' k.XX.k ',
      'T......T',
      ' .k..k. ',
      ' .kXXk. ',
      'X.T..T.X',
      ' .k..k. ',
      'TT.XX.TT',
      ' .TTTT. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'truffle', target: 11 },
      { type: 'obstacle', obstacle: 'ice' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 85,
    name: "Hard · Prismatic Combo Forge",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    difficulty: 'hard',
    moves: 29,
    layout: [
      '. .... .',
      '.c....c.',
      ' ...... ',
      'Y.c..c.Y',
      'Y.1..1.Y',
      'Y.c..c.Y',
      'Y.1..1.Y',
      'c.Y..Y.c',
      'cc.11.cc',
      '  ....  ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'special', target: 9 },
    ],
  },
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 86,
    name: "Glaze & Peppermint Skybridge",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 31,
    layout: [
      ' ...... ',
      'Y......Y',
      ' Y.NN.Y ',
      '..g  g..',
      '.Y.gg.Y.',
      '.N.gg.N.',
      '..Y  Y..',
      ' Y.NN.Y ',
      'Y......Y',
      ' ..YY.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'peppermint', target: 10 },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 87,
    name: "Crystal Cupcake Escalade",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 34,
    layout: [
      'II.DD.II',
      ' ...... ',
      ' I.11.I ',
      '  .kk.  ',
      '  k..k  ',
      ' .IIII. ',
      ' 1.kk.1 ',
      'II.11.II',
      'k.I..I.k',
      '  kkkk  ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'ice', target: 14 },
    ],
  },
  {
    // Twin-Bridge Sanctuary (10×8)
    id: 88,
    name: "Truffle Ice Kaleidoscope",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 28,
    layout: [
      '  ....  ',
      'T......T',
      '.T.XX.T.',
      '..g  g..',
      '.T.gg.T.',
      '.X.gg.X.',
      '..T  T..',
      '.T.XX.T.',
      'T......T',
      ' ..TT.. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'truffle' },
      { type: 'obstacle', obstacle: 'ice' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 89,
    name: "Cosmic Soda Crucible",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    moves: 29,
    layout: [
      'S .... S',
      ' ...... ',
      ' S.YY.S ',
      '  .gg.  ',
      '  g..g  ',
      ' .SSSS. ',
      ' Y.gg.Y ',
      'SS.YY.SS',
      'g.S..S.g',
      ' .gggg. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'peppermint' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 90,
    name: "Boss · Prism Confection Spire",
    world: 'sky-caramel',
    worldTitle: "Prismatic Confectionery Spire",
    difficulty: 'boss',
    moves: 33,
    layout: [
      '. .DD. .',
      ' J....J ',
      '........',
      'Y.J..J.Y',
      'Y.1..1.Y',
      'Y.J..J.Y',
      'Y.1..1.Y',
      'J.Y..Y.J',
      ' J.11.J ',
      ' ...... ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'combo', target: 3 },
    ],
  },
  // =========================================================================
  // CHAPTER 12 · Royal Sugar Crest Finale (Levels 91–100) — Grand Ascension
  // =========================================================================
  {
    // Stepped Dragon Bastion (10×8)
    id: 91,
    name: "Meringue & Glaze Bastion",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 28,
    layout: [
      '  ....  ',
      ' kggggk ',
      ' E.gg.E ',
      'k......k',
      ' .E..E. ',
      'k.EggE.k',
      ' .k..k. ',
      ' .E..E. ',
      'kk.gg.kk',
      ' .kkkk. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'meringue' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 92,
    name: "Glaze & Truffle Ramparts",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 29,
    layout: [
      '  ....  ',
      ' N....N ',
      'NggTTggN',
      ' ...... ',
      ' .g..g. ',
      ' .gTTg. ',
      'T.N..N.T',
      ' .g..g. ',
      'NN.TT.NN',
      ' .NNNN. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'truffle' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 93,
    name: "Peppermint Bubblegum Keep",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 29,
    layout: [
      '  ....  ',
      ' G....G ',
      'GY.NN.YG',
      ' ...... ',
      ' .Y..Y. ',
      'G.YNNY.G',
      'N.G..G.N',
      ' .Y..Y. ',
      ' G.NN.G ',
      ' .GGGG. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'bubblegum' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Stepped Alcove Fortress (10×8)
    id: 94,
    name: "Galaxy Peppermint Observatory",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 29,
    layout: [
      ' ...... ',
      ' YggggY ',
      '. gNNg .',
      ' .g..g. ',
      'Y.gNNg.Y',
      'N.gNNg.N',
      'Y.g..g.Y',
      '. .YY. .',
      '.Y....Y.',
      ' .YYYY. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'peppermint' },
      { type: 'obstacle', obstacle: 'nougat' },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 95,
    name: "Hard · Royal Bakery Gauntlet",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    difficulty: 'hard',
    moves: 32,
    layout: [
      '. .... .',
      ' k....k ',
      ' ...... ',
      'N.k..k.N',
      'N.1..1.N',
      'N.k..k.N',
      'N.1..1.N',
      'k.N..N.k',
      'kk.11.kk',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'nougat' },
      { type: 'obstacle', obstacle: 'cupcake', target: 10 },
      { type: 'special', target: 8 },
    ],
  },
  {
    // Battlement Pillar Keep (10×8)
    id: 96,
    name: "Soda & Glaze Treasury",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 29,
    layout: [
      '. .... .',
      ' g....g ',
      '........',
      ' .g..g. ',
      'S.X..X.S',
      'S.g..g.S',
      'S.X..X.S',
      'g.S..S.g',
      'gg.XX.gg',
      ' ...... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'soda' },
      { type: 'obstacle', obstacle: 'glaze' },
      { type: 'obstacle', obstacle: 'ice' },
    ],
  },
  {
    // Agile 9x7 Chalice Keep (9×7)
    id: 97,
    name: "Crystal Crown Amphitheater",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 29,
    layout: [
      ' ..... ',
      'XccJccX',
      '.XJJJX.',
      ' .c.c. ',
      'X.cJc.X',
      ' .c.c. ',
      '.X.J.X.',
      ' XXXXX ',
      ' ..... ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'obstacle', obstacle: 'ice' },
      { type: 'obstacle', obstacle: 'jam' },
    ],
  },
  {
    // Agile 9x7 Chalice Keep (9×7)
    id: 98,
    name: "Ascension Dragon Keep",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 30,
    layout: [
      ' .DDD. ',
      'g.....g',
      '.g.1.g.',
      ' .k.k. ',
      ' .k1k. ',
      ' .k.k. ',
      '.g.1.g.',
      'g.ggg.g',
      ' ..... ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'cupcake' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Hourglass Goblet Pyramid (10×8)
    id: 99,
    name: "Grand Confectionery Pyramid",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    moves: 30,
    layout: [
      'G .... G',
      'G......G',
      ' G.gg.G ',
      '  .cc.  ',
      '  c..c  ',
      ' .GGGG. ',
      ' g.cc.g ',
      'GG.gg.GG',
      'c.G..G.c',
      ' .cccc. ',
    ],
    objectives: [
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'obstacle', obstacle: 'bubblegum' },
      { type: 'obstacle', obstacle: 'glaze' },
    ],
  },
  {
    // Stepped Dragon Bastion (10×8)
    id: 100,
    name: "Boss · Supreme Sugar Crest",
    world: 'frost-berry',
    worldTitle: "Grand Royal Sugar Crest",
    difficulty: 'boss',
    moves: 34,
    layout: [
      '  DDDD  ',
      ' J....J ',
      'Jc.11.cJ',
      'J......J',
      ' .c..c. ',
      ' .c11c. ',
      ' .J..J. ',
      ' .c..c. ',
      'JJ.11.JJ',
      ' .JJJJ. ',
    ],
    objectives: [
      { type: 'drop' },
      { type: 'obstacle', obstacle: 'crystal' },
      { type: 'combo', target: 3 },
    ],
  },
];

export const CAMPAIGN_LEVELS_21_TO_100: LevelDraft[] =
  HANDCRAFTED_SPECS_21_TO_100.map(buildCampaignLevel);
