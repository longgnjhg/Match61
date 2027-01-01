import { MAX_LEVEL_OBJECTIVE_TARGET, OBSTACLE_META } from './levels';
import { getCustomLevelStarThresholds } from './starTargets';
export { MAX_LEVEL_OBJECTIVE_TARGET };
import type {
  CandyColor,
  GridPos,
  LevelConfig,
  LevelObjective,
  ObstacleType,
  WorldTheme,
} from './types';

export const STUDIO_ROWS = 9;
export const STUDIO_COLS = 9;
export const CUSTOM_LEVEL_ID = -1;
export const CUSTOM_LEVELS_STORAGE_KEY = 'sugar_crest_custom_levels_v1';
export const MAX_SAVED_CUSTOM_LEVELS = 24;

export type StudioBrushChar =
  | ' '
  | '.'
  | '1'
  | '2'
  | 'N'
  | 'E'
  | 'T'
  | 'Y'
  | 'k'
  | 'c'
  | 'K'
  | 'L'
  | 'V'
  | 'I'
  | 'X'
  | 'C'
  | 'J'
  | 'G'
  | 'S'
  | 'g'
  | 'M'
  | 'D';

export type SymmetryMode = 'none' | 'horizontal' | 'vertical' | 'quad';

export interface CustomLevelDraft {
  id: string;
  name: string;
  world: WorldTheme;
  moves: number;
  colorCount: 4 | 5;
  bonusColor: CandyColor | null;
  bonusColorTarget: number;
  layout: string[];
  updatedAt: number;
}

export interface StudioBrushSpec {
  char: StudioBrushChar;
  label: string;
  shortLabel: string;
  hint: string;
  obstacle?: ObstacleType;
  isDoubleIce?: boolean;
  isDoubleIcing?: boolean;
  layerBadge?: '2×' | '3×';
  isDrop?: boolean;
  isLockedDrop?: boolean;
  isMystery?: boolean;
  isStripedV?: boolean;
}

export interface StudioTemplate {
  id: string;
  name: string;
  tagline: string;
  world: WorldTheme;
  moves: number;
  colorCount: 4 | 5;
  bonusColor: CandyColor | null;
  bonusColorTarget: number;
  layout: string[];
}

export interface StudioValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  activeCount: number;
  dropCount: number;
  obstacleCounts: Record<ObstacleType, number>;
  objectives: LevelObjective[];
}

const VALID_BRUSH_CHARS = new Set<string>([
  ' ',
  '.',
  '1',
  '2',
  'N',
  'E',
  'T',
  'Y',
  'k',
  'c',
  'K',
  'L',
  'V',
  'I',
  'X',
  'C',
  'J',
  'G',
  'S',
  'g',
  'M',
  'D',
]);

const FIVE_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue', 'purple'];
const FOUR_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue'];

function getColorsForCount(colorCount: 4 | 5): CandyColor[] {
  return colorCount === 4 ? FOUR_COLORS : FIVE_COLORS;
}

export const STUDIO_COLOR_LABELS: Record<CandyColor, string> = {
  red: 'Jelly Beans',
  orange: 'Orange Lozenges',
  yellow: 'Lemon Drops',
  green: 'Emerald Rings',
  blue: 'Berry Rings',
  purple: 'Grape Clusters',
};

export const STUDIO_WORLDS: Array<{ id: WorldTheme; title: string; badge: string }> = [
  { id: 'sky-caramel', title: 'Sky Caramel Kingdom', badge: 'Sky Caramel' },
  { id: 'lotus-honey', title: 'Lotus Honey Terrace', badge: 'Lotus Honey' },
  { id: 'frost-berry', title: 'Frostberry Peaks', badge: 'Frostberry' },
];

export const STUDIO_BRUSHES: StudioBrushSpec[] = [
  {
    char: '.',
    label: 'Candy Tile',
    shortLabel: 'Tile',
    hint: 'Active cell that holds candies',
  },
  {
    char: ' ',
    label: 'Void Cutout',
    shortLabel: 'Cutout',
    hint: 'Carves custom silhouettes into the board',
  },
  {
    char: '1',
    label: 'White Frosting',
    shortLabel: 'Frost 1×',
    hint: '1 HP solid swirl blocker — match adjacent to melt',
    obstacle: 'icing',
  },
  {
    char: '2',
    label: 'Pink Frosting',
    shortLabel: 'Frost 2×',
    hint: '2 HP thick swirl frosting barrier',
    obstacle: 'icing',
    isDoubleIcing: true,
    layerBadge: '2×',
  },
  {
    char: 'N',
    label: 'Berry Nougat',
    shortLabel: 'Nougat',
    hint: '2 HP solid lavender berry-nut brick',
    obstacle: 'nougat',
    layerBadge: '2×',
  },
  {
    char: 'E',
    label: 'Mint Meringue',
    shortLabel: 'Meringue',
    hint: '3 HP heavy triple-layer whipped mint rosette',
    obstacle: 'meringue',
    layerBadge: '3×',
  },
  {
    char: 'T',
    label: 'Gold Truffle',
    shortLabel: 'Truffle',
    hint: '2 HP espresso ganache dome wrapped in 24k gold leaf',
    obstacle: 'truffle',
    layerBadge: '2×',
  },
  {
    char: 'Y',
    label: 'Peppermint',
    shortLabel: 'Mint 3×',
    hint: '3 HP spun crimson-ivory pinwheel starlight barrier',
    obstacle: 'peppermint',
    layerBadge: '3×',
  },
  {
    char: 'k',
    label: 'Royal Cupcake',
    shortLabel: 'Cupcake',
    hint: '3 HP pleated cupcake tower with cherry buttercream swirl',
    obstacle: 'cupcake',
    layerBadge: '3×',
  },
  {
    char: 'c',
    label: 'Rock Candy',
    shortLabel: 'Crystal',
    hint: '3 HP faceted amethyst crystal-sugar prism cluster',
    obstacle: 'crystal',
    layerBadge: '3×',
  },
  {
    char: 'K',
    label: 'Licorice Cage',
    shortLabel: 'Lock',
    hint: 'Locks a candy in place until matched or blasted',
    obstacle: 'cage',
  },
  {
    char: 'I',
    label: 'Sugar Ice',
    shortLabel: 'Ice 1×',
    hint: '1 HP crystal frost',
    obstacle: 'ice',
  },
  {
    char: 'X',
    label: 'Double Ice',
    shortLabel: 'Ice 2×',
    hint: '2 HP thick crystal ice',
    obstacle: 'ice',
    isDoubleIce: true,
  },
  {
    char: 'C',
    label: 'Chocolate',
    shortLabel: 'Choco',
    hint: '1 HP truffle square',
    obstacle: 'chocolate',
  },
  {
    char: 'J',
    label: 'Berry Jam',
    shortLabel: 'Jam',
    hint: '1 HP ruby berry jam',
    obstacle: 'jam',
  },
  {
    char: 'G',
    label: 'Bubblegum',
    shortLabel: 'Gum',
    hint: '1 HP pink bubble',
    obstacle: 'bubblegum',
  },
  {
    char: 'S',
    label: 'Fizzy Soda',
    shortLabel: 'Soda',
    hint: '1 HP cyan soda gel',
    obstacle: 'soda',
  },
  {
    char: 'g',
    label: 'Galaxy Glaze',
    shortLabel: 'Galaxy',
    hint: '1 HP stardust mirror-glaze tile (+6% Fever surge)',
    obstacle: 'glaze',
  },
  {
    char: 'V',
    label: 'Striped Rocket',
    shortLabel: 'Stripe V',
    hint: 'Pre-placed vertical striped candy',
    isStripedV: true,
  },
  {
    char: 'M',
    label: 'Mystery Candy',
    shortLabel: 'Mystery',
    hint: 'Bursts into a surprise Special Candy!',
    isMystery: true,
  },
  {
    char: 'D',
    label: 'Gummi Dragon',
    shortLabel: 'Dragon',
    hint: 'Drop to bottom exit indicators',
    isDrop: true,
  },
  {
    char: 'L',
    label: 'Caged Dragon',
    shortLabel: 'Locked',
    hint: 'Gummi Dragon trapped inside a licorice lock',
    isDrop: true,
    isLockedDrop: true,
  },
];

export const FEATURED_STUDIO_TEMPLATE: StudioTemplate = {
  id: 'peppermint-wings',
  name: 'Peppermint Wings',
  tagline: 'Break the peppermints to release striped candies. Use them to clear the jam on both wings.',
  world: 'lotus-honey',
  moves: 18,
  colorCount: 5,
  bonusColor: null,
  bonusColorTarget: 20,
  layout: [
    '..     ..',
    '...   ...',
    '.JJ...JJ.',
    '.JJ1.1JJ.',
    ' ..Y2Y.. ',
    '  .1.1.  ',
    ' .JJ.JJ. ',
    ' .JJ.JJ. ',
    ' ..   .. ',
  ],
};

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  FEATURED_STUDIO_TEMPLATE,
  {
    id: 'castle-fortress',
    name: 'Castle Fortress',
    tagline: 'Stepped 9×9 battlements with Nougat pillar lanes & Ice channel',
    world: 'frost-berry',
    moves: 36,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      '..     ..',
      '...   ...',
      '.D.D.D.D.',
      '.........',
      'N.N...N.N',
      'N.N...N.N',
      '1.1...1.1',
      '121XXX121',
      '212XXX212',
    ],
  },
  {
    id: 'castle-turrets',
    name: 'Castle Turrets',
    tagline: '9×9 turret lanes with Striped lasers, Dragons & Mint Meringue core',
    world: 'frost-berry',
    moves: 38,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      'V V   V V',
      'D DVVVD D',
      '.........',
      '.N..D..N.',
      '1211E1121',
      '2122E2212',
      '1212E2121',
      ' 1211121 ',
      '  21212  ',
    ],
  },
  {
    id: 'frost-pyramid',
    name: 'Meringue Pyramid',
    tagline: '9×9 stepped ziggurat with Mint Meringue spire & Bubblegum',
    world: 'frost-berry',
    moves: 33,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 22,
    layout: [
      '  .....  ',
      '  .....  ',
      ' 1.G.G.1 ',
      ' 111E111 ',
      '1G12E21G1',
      '112EEE211',
      'G1G2E2G1G',
      '1G11211G1',
      '11G111G11',
    ],
  },
  {
    id: 'ziggurat-wings',
    name: 'Nougat Wings',
    tagline: 'Stepped crown with caged Dragon wings, Berry Nougat & Frosting',
    world: 'lotus-honey',
    moves: 38,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      '  .....  ',
      'L1.....1L',
      '1G.....G1',
      'LN.....NL',
      '1G.....G1',
      'K1N111N1K',
      '121222121',
      '1G12.21G1',
      '121...121',
    ],
  },
  {
    id: 'twin-towers',
    name: 'Crystal Canyon',
    tagline: 'Deep 9×9 U-canyon towers with wall Dragons, Rock Candy & Ice basin',
    world: 'frost-berry',
    moves: 35,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      'D..   ..D',
      '1..   ..1',
      '1..   ..1',
      'c.......c',
      '1.......1',
      'c.......c',
      '1...X...1',
      '12.XXX.21',
      '222XXX222',
    ],
  },
  {
    id: 'ice-chalice',
    name: 'Ice Chalice',
    tagline: '9×9 Berry Jam, Nougat & Ice chalice with isolated corner islands',
    world: 'sky-caramel',
    moves: 26,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      '.........',
      '.N.....N.',
      '.JN...NJ.',
      '.XJ...JX.',
      ' .J...J. ',
      ' .IXXXI. ',
      '  I...I  ',
      '  .JJJ.  ',
      'I .JJJ. I',
    ],
  },
  {
    id: 'quadrant-cross',
    name: 'Crossroads Quartet',
    tagline: 'Four 3×3 crystal & berry jam pockets divided by a Frosting cross',
    world: 'lotus-honey',
    moves: 38,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      'III212III',
      'III212III',
      'III212III',
      '222212222',
      '111111111',
      '222212222',
      'JJJ212JJJ',
      'JJJ212JJJ',
      'JJJ212JJJ',
    ],
  },
  {
    id: 'heart-citadel',
    name: 'Berry Jam Heart',
    tagline: 'Romantic jam, frosting & galaxy glaze heart arena',
    world: 'sky-caramel',
    moves: 25,
    colorCount: 5,
    bonusColor: 'red',
    bonusColorTarget: 22,
    layout: [
      ' ..   .. ',
      '.... ....',
      '.J22.22J.',
      '.JgggggJ.',
      '.JgggggJ.',
      ' .JgggJ. ',
      '  .JgJ.  ',
      '   ...   ',
      '    .    ',
    ],
  },
  {
    id: 'star-prism',
    name: 'Star Prism',
    tagline: 'Symmetric double ice, rock candy & fizzy soda star',
    world: 'frost-berry',
    moves: 26,
    colorCount: 5,
    bonusColor: 'blue',
    bonusColorTarget: 24,
    layout: [
      '  .....  ',
      ' .S...S. ',
      '.ScXXXcS.',
      '.SX...XS.',
      '.SX.c.XS.',
      '.SX...XS.',
      '.ScXXXcS.',
      ' .S...S. ',
      '  .....  ',
    ],
  },
  {
    id: 'royal-crown-drop',
    name: 'Truffle Cascade',
    tagline: 'Guide Gummi Dragons through Gold Truffles & thick crystal ice',
    world: 'lotus-honey',
    moves: 25,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      ' .D...D. ',
      '.........',
      '.XX.T.XX.',
      '..J...J..',
      '.T.JJJ.T.',
      '..J...J..',
      '.CC.T.CC.',
      '.........',
      ' ....... ',
    ],
  },
  {
    id: 'twin-bridges',
    name: 'Twin Bridges',
    tagline: 'Chocolate, Gold Truffle & berry jam islands with rapid cascades',
    world: 'lotus-honey',
    moves: 24,
    colorCount: 5,
    bonusColor: 'yellow',
    bonusColorTarget: 26,
    layout: [
      '.........',
      '.CC...CC.',
      '.CJ.T.JC.',
      '..     ..',
      '..  .  ..',
      '..     ..',
      '.CJ.T.JC.',
      '.CC...CC.',
      '.........',
    ],
  },
  {
    id: 'classic-sandbox',
    name: 'Open Canvas',
    tagline: 'Clean 9×9 board ready for your imagination',
    world: 'sky-caramel',
    moves: 24,
    colorCount: 5,
    bonusColor: 'yellow',
    bonusColorTarget: 24,
    layout: [
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
    ],
  },
  {
    id: 'mystery-vault',
    name: 'Mystery Vault',
    tagline: 'Pop glowing Mystery Capsules around a Nougat & Ice core!',
    world: 'frost-berry',
    moves: 24,
    colorCount: 5,
    bonusColor: 'purple',
    bonusColorTarget: 22,
    layout: [
      ' ....... ',
      '.M.....M.',
      '..JNXNJ..',
      '.M.M.M.M.',
      '..X.M.X..',
      '.M.M.M.M.',
      '..JNXNJ..',
      '.M.....M.',
      ' ....... ',
    ],
  },
  {
    id: 'licorice-l-vault',
    name: 'Frosting L-Vault',
    tagline: 'Split 9×9 L-chamber with Frosting shelf & Truffle vault',
    world: 'sky-caramel',
    moves: 38,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      '.... ....',
      '.... ....',
      '.... ....',
      '1111 ....',
      '1111 ....',
      '     ....',
      'J12JTJ..1',
      'J2J21J.11',
      'J12JTJ111',
    ],
  },
  {
    id: 'frosting-medallion',
    name: 'Frosting Medallion',
    tagline: 'Ornamental diamond-cutout lattice framing a Mint Meringue rosette',
    world: 'lotus-honey',
    moves: 36,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      'IIIIIIIII',
      ' ....... ',
      '. .KKK. .',
      '.. 1.1 ..',
      '..11211..',
      ' .12E21. ',
      '. 11211 .',
      '.. 1.1 ..',
      'IIIIIIIII',
    ],
  },
  {
    id: 'dragon-chevron',
    name: 'Dragon Chevron',
    tagline: 'Battlement crown with 4 Dragons above a Berry Jam & Frosting chevron',
    world: 'lotus-honey',
    moves: 33,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      ' . DDD . ',
      ' .. 1 .. ',
      ' ....... ',
      ' 1..D..1 ',
      ' J1...1J ',
      ' JJ121JJ ',
      ' 1JJ1JJ1 ',
      ' J1J1J1J ',
      ' 2J121J2 ',
    ],
  },
  {
    id: 'central-pillar',
    name: 'Central Pillar',
    tagline: 'Scalloped side-comb fortress flanking a 3-column Dragon monument',
    world: 'frost-berry',
    moves: 30,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      '...DDD.. ',
      ' ..JNJ...',
      '...K2K.. ',
      ' ..JNJ...',
      '...K2K.. ',
      ' ..JEJ...',
      '...K2K.. ',
      ' ..JEJ...',
      '...K2K...',
    ],
  },
  {
    id: 'patisserie-showcase',
    name: 'Patisserie Showcase',
    tagline: 'Grand patisserie plaza uniting Mint Meringue, Gold Truffle, Peppermint & Fizzy Soda',
    world: 'sky-caramel',
    moves: 28,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      ' ....... ',
      '..SS.SS..',
      '.SE.Y.ES.',
      '..E.T.E..',
      '.SYTETYS.',
      '..E.T.E..',
      '.SE.Y.ES.',
      '..SS.SS..',
      ' ....... ',
    ],
  },
  {
    id: 'grand-confectionery',
    name: 'Grand Confectionery',
    tagline: 'Royal gallery uniting Nougat, Truffle, Cupcake, Rock Candy, Peppermint, Bubblegum & Galaxy Glaze',
    world: 'lotus-honey',
    moves: 28,
    colorCount: 5,
    bonusColor: null,
    bonusColorTarget: 20,
    layout: [
      ' ....... ',
      '..gg.JJ..',
      '.gN.k.TJ.',
      '..g.G.g..',
      '.gkcGYcg.',
      '..g.G.g..',
      '.JT.k.Ng.',
      '..JJ.gg..',
      ' ....... ',
    ],
  },
];

export function createStudioDraftId(): string {
  return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createDraftFromTemplate(
  template: StudioTemplate = STUDIO_TEMPLATES[0],
  existingId?: string,
): CustomLevelDraft {
  return {
    id: existingId ?? createStudioDraftId(),
    name: template.name,
    world: template.world,
    moves: template.moves,
    colorCount: template.colorCount,
    bonusColor: template.bonusColor,
    bonusColorTarget: template.bonusColorTarget,
    layout: [...template.layout],
    updatedAt: Date.now(),
  };
}

export function normalizeLayout(layout: string[]): string[] {
  const isLegacyShort = layout.length > 0 && layout.length < STUDIO_ROWS;
  const rows: string[] = [];
  for (let r = 0; r < STUDIO_ROWS; r++) {
    const raw =
      typeof layout[r] === 'string'
        ? layout[r]
        : (isLegacyShort ? ' ' : '.').repeat(STUDIO_COLS);
    const padChar = raw.length < STUDIO_COLS && isLegacyShort ? ' ' : '.';
    let out = '';
    for (let c = 0; c < STUDIO_COLS; c++) {
      const ch = raw[c] ?? padChar;
      out += VALID_BRUSH_CHARS.has(ch) ? ch : '.';
    }
    rows.push(out);
  }
  return rows;
}

export function getSymmetryCoords(
  row: number,
  col: number,
  symmetry: SymmetryMode,
  rows: number = STUDIO_ROWS,
  cols: number = STUDIO_COLS,
): GridPos[] {
  if (row < 0 || row >= rows || col < 0 || col >= cols) return [];
  const candidates: GridPos[] = [{ row, col }];
  const mirrorCol = cols - 1 - col;
  const mirrorRow = rows - 1 - row;

  if (symmetry === 'horizontal' || symmetry === 'quad') {
    candidates.push({ row, col: mirrorCol });
  }
  if (symmetry === 'vertical' || symmetry === 'quad') {
    candidates.push({ row: mirrorRow, col });
  }
  if (symmetry === 'quad') {
    candidates.push({ row: mirrorRow, col: mirrorCol });
  }

  const seen = new Set<string>();
  return candidates.filter((p) => {
    const k = `${p.row},${p.col}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function paintLayoutCell(
  layout: string[],
  row: number,
  col: number,
  brush: StudioBrushChar,
  symmetry: SymmetryMode = 'none',
): string[] {
  const safeChar: StudioBrushChar = VALID_BRUSH_CHARS.has(brush) ? brush : '.';
  const grid = normalizeLayout(layout).map((r) => r.split(''));
  const coords = getSymmetryCoords(row, col, symmetry, STUDIO_ROWS, STUDIO_COLS);
  for (const pos of coords) {
    grid[pos.row][pos.col] = safeChar;
  }
  return grid.map((r) => r.join(''));
}

export function clearLayoutObstacles(layout: string[]): string[] {
  return normalizeLayout(layout).map((row) =>
    row
      .split('')
      .map((ch) => (ch === ' ' ? ' ' : '.'))
      .join(''),
  );
}

export function fillEntireLayout(char: StudioBrushChar = '.'): string[] {
  const safeChar: StudioBrushChar = VALID_BRUSH_CHARS.has(char) ? char : '.';
  return Array.from({ length: STUDIO_ROWS }, () => safeChar.repeat(STUDIO_COLS));
}

export function generateRandomStudioDraft(
  rng: () => number = Math.random,
  existingId?: string,
): CustomLevelDraft {
  const shapes: string[][] = [
    [
      ' ....... ',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      ' ....... ',
    ],
    [
      '.........',
      '.........',
      '.       .',
      '.........',
      '.........',
      '.........',
      '.       .',
      '.........',
      '.........',
    ],
    [
      ' ....... ',
      '.........',
      '.........',
      '..     ..',
      '..     ..',
      '..     ..',
      '.........',
      '.........',
      ' ....... ',
    ],
    [
      '  .....  ',
      ' ....... ',
      '.........',
      '.........',
      '.........',
      '.........',
      '.........',
      ' ....... ',
      '  .....  ',
    ],
  ];

  const obsChars: StudioBrushChar[] = [
    '1',
    '2',
    'I',
    'X',
    'C',
    'J',
    'G',
    'S',
    'N',
    'E',
    'T',
    'Y',
    'k',
    'c',
    'g',
  ];
  const prefixes = ['Prism', 'Velvet', 'Sugar', 'Neon', 'Royal', 'Starlight', 'Berry'];
  const nouns = ['Garden', 'Bastion', 'Spire', 'Terrace', 'Vault', 'Mosaic', 'Atrium'];

  const base = shapes[Math.floor(rng() * shapes.length)].map((r) => r.split(''));
  const idxA = Math.floor(rng() * obsChars.length);
  const idxB = (idxA + 1 + Math.floor(rng() * (obsChars.length - 1))) % obsChars.length;
  const charA = obsChars[idxA];
  const charB = obsChars[idxB];

  // Stamp symmetric obstacle clusters across top-left quadrant (skip row 0 so drop spawners stay open)
  const quadActive: GridPos[] = [];
  for (let r = 1; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (base[r][c] === '.') quadActive.push({ row: r, col: c });
    }
  }
  for (let i = quadActive.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [quadActive[i], quadActive[j]] = [quadActive[j], quadActive[i]];
  }

  let layout = base.map((r) => r.join(''));
  for (let i = 0; i < Math.min(3, quadActive.length); i++) {
    layout = paintLayoutCell(layout, quadActive[i].row, quadActive[i].col, charA, 'quad');
  }
  for (let i = 3; i < Math.min(5, quadActive.length); i++) {
    layout = paintLayoutCell(layout, quadActive[i].row, quadActive[i].col, charB, 'quad');
  }

  // Optionally add 2 Sugar Crowns in row 0
  if (rng() < 0.35) {
    const topCols = [1, 7].filter((c) => layout[0][c] !== ' ');
    for (const c of topCols) {
      layout = paintLayoutCell(layout, 0, c, 'D', 'none');
    }
  }

  const worldPick = STUDIO_WORLDS[Math.floor(rng() * STUDIO_WORLDS.length)].id;
  const name = `${prefixes[Math.floor(rng() * prefixes.length)]} ${
    nouns[Math.floor(rng() * nouns.length)]
  }`;
  const bonusColor = rng() < 0.65 ? FIVE_COLORS[Math.floor(rng() * FIVE_COLORS.length)] : null;

  return {
    id: existingId ?? createStudioDraftId(),
    name,
    world: worldPick,
    moves: 22 + Math.floor(rng() * 7),
    colorCount: 5,
    bonusColor,
    bonusColorTarget: 24,
    layout,
    updatedAt: Date.now(),
  };
}

export function validateCustomLevelDraft(draft: CustomLevelDraft): StudioValidationResult {
  const layout = normalizeLayout(draft.layout);
  const errors: string[] = [];
  const warnings: string[] = [];

  const obstacleCounts: Record<ObstacleType, number> = {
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

  let activeCount = 0;
  let dropCount = 0;
  const bottomActiveRow = new Array<number>(STUDIO_COLS).fill(-1);

  for (let c = 0; c < STUDIO_COLS; c++) {
    for (let r = STUDIO_ROWS - 1; r >= 0; r--) {
      if (layout[r][c] !== ' ') {
        bottomActiveRow[c] = r;
        break;
      }
    }
  }

  let crownAtBottom = false;
  for (let r = 0; r < STUDIO_ROWS; r++) {
    for (let c = 0; c < STUDIO_COLS; c++) {
      const ch = layout[r][c];
      if (ch === ' ') continue;
      activeCount += 1;
      if (ch === '1' || ch === '2') obstacleCounts.icing += 1;
      else if (ch === 'N') obstacleCounts.nougat += 1;
      else if (ch === 'E') obstacleCounts.meringue += 1;
      else if (ch === 'T') obstacleCounts.truffle += 1;
      else if (ch === 'Y') obstacleCounts.peppermint += 1;
      else if (ch === 'k') obstacleCounts.cupcake += 1;
      else if (ch === 'c') obstacleCounts.crystal += 1;
      else if (ch === 'K') obstacleCounts.cage += 1;
      else if (ch === 'L') {
        dropCount += 1;
        obstacleCounts.cage += 1;
      } else if (ch === 'I' || ch === 'X') obstacleCounts.ice += 1;
      else if (ch === 'C') obstacleCounts.chocolate += 1;
      else if (ch === 'J') obstacleCounts.jam += 1;
      else if (ch === 'G') obstacleCounts.bubblegum += 1;
      else if (ch === 'S') obstacleCounts.soda += 1;
      else if (ch === 'g') obstacleCounts.glaze += 1;
      else if (ch === 'D') {
        dropCount += 1;
        if (r === bottomActiveRow[c]) {
          crownAtBottom = true;
        }
      }
    }
  }

  if (activeCount < 20) {
    errors.push(`Board needs at least 20 active tiles (currently ${activeCount}).`);
  }
  if (dropCount > 5) {
    errors.push(`Use at most 5 Sugar Crowns on a custom board (currently ${dropCount}).`);
  }
  if (crownAtBottom) {
    warnings.push('A Sugar Crown is on the bottom row — move it higher so it can drop through candies.');
  }
  if (activeCount - dropCount < 14) {
    errors.push('Leave enough open candy tiles for matching.');
  }

  // Build up to 3 balanced objectives from painted elements + optional bonus color
  const objectives: LevelObjective[] = [];

  if (dropCount > 0) {
    objectives.push({
      id: 'custom-drop',
      kind: { type: 'drop' },
      target: Math.min(MAX_LEVEL_OBJECTIVE_TARGET, dropCount),
      label: 'Sugar Crowns',
    });
  }

  const rankedObstacles = (Object.entries(obstacleCounts) as Array<[ObstacleType, number]>)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  for (const [obs, count] of rankedObstacles) {
    if (objectives.length >= 3) break;
    objectives.push({
      id: `custom-${obs}`,
      kind: obs === 'ice' ? { type: 'ice' } : { type: 'obstacle', obstacle: obs },
      target: Math.min(MAX_LEVEL_OBJECTIVE_TARGET, count),
      label: OBSTACLE_META[obs].label,
    });
  }

  const allowedColors = getColorsForCount(draft.colorCount);
  if (
    draft.bonusColor &&
    allowedColors.includes(draft.bonusColor) &&
    objectives.length < 3
  ) {
    objectives.push({
      id: `custom-${draft.bonusColor}`,
      kind: { type: 'candy', color: draft.bonusColor },
      target: Math.max(
        10,
        Math.min(MAX_LEVEL_OBJECTIVE_TARGET, Math.round(draft.bonusColorTarget || 24)),
      ),
      label: STUDIO_COLOR_LABELS[draft.bonusColor],
    });
  }

  if (objectives.length === 0) {
    objectives.push({
      id: 'custom-score',
      kind: { type: 'score' },
      target: Math.max(4500, draft.moves * 350),
      label: 'Target Score',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    activeCount,
    dropCount,
    obstacleCounts,
    objectives,
  };
}

export function buildCustomLevelConfig(draft: CustomLevelDraft): LevelConfig {
  const sanitized = sanitizeCustomLevelDraft(draft);
  const validation = validateCustomLevelDraft(sanitized);
  const worldSpec =
    STUDIO_WORLDS.find((w) => w.id === sanitized.world) ?? STUDIO_WORLDS[0];
  const colors = [...getColorsForCount(sanitized.colorCount)];

  return {
    id: CUSTOM_LEVEL_ID,
    name: sanitized.name,
    world: sanitized.world,
    worldTitle: `${worldSpec.title} · Workshop`,
    isCustomLevel: true,
    customLevelId: sanitized.id,
    rows: STUDIO_ROWS,
    cols: STUDIO_COLS,
    moves: sanitized.moves,
    colors,
    starThresholds: getCustomLevelStarThresholds({
      layout: sanitized.layout,
      colors,
      moves: sanitized.moves,
    }),
    layout: sanitized.layout,
    exitCols:
      validation.dropCount > 0
        ? Array.from({ length: STUDIO_COLS }, (_, c) => c)
        : undefined,
    objectives: validation.objectives,
  };
}

export function sanitizeCustomLevelDraft(
  raw: Partial<CustomLevelDraft>,
): CustomLevelDraft {
  const world: WorldTheme = STUDIO_WORLDS.some((w) => w.id === raw.world)
    ? (raw.world as WorldTheme)
    : 'sky-caramel';
  const colorCount: 4 | 5 = raw.colorCount === 4 ? 4 : 5;
  const allowedColors = getColorsForCount(colorCount);
  const bonusColor: CandyColor | null =
    raw.bonusColor && allowedColors.includes(raw.bonusColor) ? raw.bonusColor : null;
  const moves = Math.max(10, Math.min(45, Math.round(Number(raw.moves) || 24)));
  const bonusColorTarget = Math.max(
    10,
    Math.min(MAX_LEVEL_OBJECTIVE_TARGET, Math.round(Number(raw.bonusColorTarget) || 24)),
  );
  const cleanName =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 28)
      : 'My Sweet Stage';

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim().slice(0, 40)
        : createStudioDraftId(),
    name: cleanName,
    world,
    moves,
    colorCount,
    bonusColor,
    bonusColorTarget,
    layout: normalizeLayout(Array.isArray(raw.layout) ? raw.layout : STUDIO_TEMPLATES[0].layout),
    updatedAt:
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
        ? raw.updatedAt
        : Date.now(),
  };
}

// Pure base64url helpers that work identically in Browser & Node test environments
const B64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += B64_ALPHABET[(triplet >> 18) & 63];
    out += B64_ALPHABET[(triplet >> 12) & 63];
    if (i + 1 < bytes.length) out += B64_ALPHABET[(triplet >> 6) & 63];
    if (i + 2 < bytes.length) out += B64_ALPHABET[triplet & 63];
  }
  return out;
}

function fromBase64Url(encoded: string): string | null {
  const clean = encoded.replace(/=+$/, '');
  if (clean.length === 0 || clean.length % 4 === 1) return null;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_ALPHABET.indexOf(clean[i]);
    const c1 = B64_ALPHABET.indexOf(clean[i + 1]);
    const c2 = i + 2 < clean.length ? B64_ALPHABET.indexOf(clean[i + 2]) : -1;
    const c3 = i + 3 < clean.length ? B64_ALPHABET.indexOf(clean[i + 3]) : -1;
    if (c0 < 0 || c1 < 0) return null;
    if (i + 2 < clean.length && c2 < 0) return null;
    if (i + 3 < clean.length && c3 < 0) return null;

    const triplet =
      (c0 << 18) | (c1 << 12) | ((c2 >= 0 ? c2 : 0) << 6) | (c3 >= 0 ? c3 : 0);
    bytes.push((triplet >> 16) & 255);
    if (c2 >= 0) bytes.push((triplet >> 8) & 255);
    if (c3 >= 0) bytes.push(triplet & 255);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return null;
  }
}

const WORLD_CODE: Record<WorldTheme, string> = {
  'sky-caramel': 's',
  'lotus-honey': 'l',
  'frost-berry': 'f',
};

const CODE_TO_WORLD: Record<string, WorldTheme> = {
  s: 'sky-caramel',
  l: 'lotus-honey',
  f: 'frost-berry',
};

const COLOR_CODE: Record<CandyColor, string> = {
  red: 'r',
  orange: 'o',
  yellow: 'y',
  green: 'g',
  blue: 'b',
  purple: 'p',
};

const CODE_TO_COLOR: Record<string, CandyColor> = {
  r: 'red',
  o: 'orange',
  y: 'yellow',
  g: 'green',
  b: 'blue',
  p: 'purple',
};

/**
 * Encodes a CustomLevelDraft into a compact URL-safe share code (`SC1-...`).
 */
export function encodeCustomLevelCode(draft: CustomLevelDraft): string {
  const s = sanitizeCustomLevelDraft(draft);
  const payload = {
    n: s.name,
    w: WORLD_CODE[s.world],
    m: s.moves,
    k: s.colorCount,
    b: s.bonusColor ? COLOR_CODE[s.bonusColor] : '',
    t: s.bonusColorTarget,
    g: s.layout.join(''),
  };
  return `SC1-${toBase64Url(JSON.stringify(payload))}`;
}

/**
 * Decodes an `SC1-...` share code (or full URL containing `?custom=SC1-...`) into a CustomLevelDraft.
 */
export function decodeCustomLevelCode(rawInput: string): CustomLevelDraft | null {
  if (typeof rawInput !== 'string') return null;
  let token = rawInput.trim();
  if (!token) return null;

  // Support pasting a full share URL containing ?custom=SC1-...
  const match = token.match(/SC1-[A-Za-z0-9_-]+/);
  if (match) {
    token = match[0];
  }
  if (!token.startsWith('SC1-')) return null;

  const jsonStr = fromBase64Url(token.slice(4));
  if (!jsonStr) return null;

  try {
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    if (typeof parsed.g !== 'string') {
      return null;
    }
    const gLen = parsed.g.length;
    if (gLen !== STUDIO_ROWS * STUDIO_COLS && gLen !== 64 && gLen !== 49) {
      return null;
    }
    const layout: string[] = [];
    if (gLen === 49) {
      for (let r = 0; r < 7; r++) {
        layout.push(parsed.g.slice(r * 7, (r + 1) * 7) + '  ');
      }
      layout.push(' '.repeat(STUDIO_COLS));
      layout.push(' '.repeat(STUDIO_COLS));
    } else if (gLen === 64) {
      for (let r = 0; r < 8; r++) {
        layout.push(parsed.g.slice(r * 8, (r + 1) * 8) + ' ');
      }
      layout.push(' '.repeat(STUDIO_COLS));
    } else {
      for (let r = 0; r < STUDIO_ROWS; r++) {
        layout.push(parsed.g.slice(r * STUDIO_COLS, (r + 1) * STUDIO_COLS));
      }
    }
    const world = CODE_TO_WORLD[String(parsed.w)] ?? 'sky-caramel';
    const bonusColor =
      typeof parsed.b === 'string' && CODE_TO_COLOR[parsed.b]
        ? CODE_TO_COLOR[parsed.b]
        : null;
    const draft = sanitizeCustomLevelDraft({
      id: createStudioDraftId(),
      name: typeof parsed.n === 'string' ? parsed.n : 'Shared Stage',
      world,
      moves: Number(parsed.m) || 24,
      colorCount: parsed.k === 4 ? 4 : 5,
      bonusColor,
      bonusColorTarget: Number(parsed.t) || 24,
      layout,
      updatedAt: Date.now(),
    });
    const validation = validateCustomLevelDraft(draft);
    if (!validation.valid) return null;
    return draft;
  } catch {
    return null;
  }
}

export function loadSavedCustomLevels(): CustomLevelDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_LEVELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, MAX_SAVED_CUSTOM_LEVELS)
      .map((item) => sanitizeCustomLevelDraft(item as Partial<CustomLevelDraft>));
  } catch {
    return [];
  }
}

export function saveCustomLevels(levels: CustomLevelDraft[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      CUSTOM_LEVELS_STORAGE_KEY,
      JSON.stringify(levels.slice(0, MAX_SAVED_CUSTOM_LEVELS)),
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function upsertSavedCustomLevel(
  existing: CustomLevelDraft[],
  draft: CustomLevelDraft,
): CustomLevelDraft[] {
  const clean = sanitizeCustomLevelDraft({ ...draft, updatedAt: Date.now() });
  const filtered = existing.filter((item) => item.id !== clean.id);
  return [clean, ...filtered].slice(0, MAX_SAVED_CUSTOM_LEVELS);
}

export function deleteSavedCustomLevel(
  existing: CustomLevelDraft[],
  id: string,
): CustomLevelDraft[] {
  return existing.filter((item) => item.id !== id);
}
