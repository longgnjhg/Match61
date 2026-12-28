export type CandyColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple';

export type SpecialType =
  | 'none'
  | 'striped-h'
  | 'striped-v'
  | 'wrapped'
  | 'fish'
  | 'color-bomb'
  | 'mystery'
  | 'drop-target';

export type BoosterId = 'hammer' | 'colorBomb' | 'stripeBrush' | 'shuffle' | 'magicWand' | 'candyUfo';

export type WorldTheme = 'sky-caramel' | 'lotus-honey' | 'frost-berry';

export type VisualThemeCategory = 'neon' | 'dark' | 'classic';

export type VisualThemeId =
  | 'neon-pulse'
  | 'neon-prism'
  | 'neon-aurora'
  | 'neon-sunset'
  | 'neon-circuit'
  | 'classic'
  | 'sunlit-citrus'
  | 'sakura-breeze'
  | 'midnight-velvet'
  | 'obsidian-cocoa'
  | 'nebula-prism';

export type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

export type SugarGameMode = 'boss' | 'duel' | 'zen';

export type ObstacleType =
  | 'ice'
  | 'chocolate'
  | 'jam'
  | 'bubblegum'
  | 'soda'
  | 'glaze'
  | 'icing'
  | 'nougat'
  | 'meringue'
  | 'truffle'
  | 'peppermint'
  | 'cupcake'
  | 'crystal'
  | 'cage';

export const SOLID_FROST_OBSTACLES: ObstacleType[] = [
  'icing',
  'nougat',
  'meringue',
  'truffle',
  'peppermint',
  'cupcake',
  'crystal',
];

export const ALL_OBSTACLE_TYPES: ObstacleType[] = [
  'icing',
  'nougat',
  'meringue',
  'truffle',
  'peppermint',
  'cupcake',
  'crystal',
  'cage',
  'ice',
  'chocolate',
  'jam',
  'bubblegum',
  'soda',
  'glaze',
];

export type LevelDifficulty = 'easy' | 'normal' | 'hard' | 'boss';

export type SpecialObjectiveFilter = 'any' | 'striped' | 'wrapped' | 'fish' | 'color-bomb';

export type ObjectiveKind =
  | { type: 'ice' }
  | { type: 'obstacle'; obstacle: ObstacleType }
  | { type: 'candy'; color: CandyColor }
  | { type: 'drop' }
  | { type: 'special'; special?: SpecialObjectiveFilter }
  | { type: 'combo' }
  | { type: 'score' };

export interface LevelObjective {
  id: string;
  kind: ObjectiveKind;
  target: number;
  label: string;
}

export interface CellObstacle {
  ice: number; // I: 1 HP, X: 2 HP crystal ice
  chocolate: number; // C: 1 HP dark chocolate truffle block
  jam: number; // J: 1 HP berry jam swirl
  bubblegum: number; // G: 1 HP iridescent bubblegum bubble
  soda: number; // S: 1 HP fizzy soda gel
  glaze: number; // g: 1 HP midnight stardust galaxy mirror-glaze underlay
  icing: number; // 1/2/3: 1-3 HP solid swirl frosting blocker (adjacent match clears)
  nougat: number; // N: 2 HP solid berry nougat brick (adjacent match clears)
  meringue: number; // E: 3 HP solid royal mint meringue crown (adjacent match clears)
  truffle: number; // T: 2 HP solid velvet espresso gold-leaf truffle blocker (adjacent match clears)
  peppermint: number; // Y: 3 HP solid crimson-ivory pinwheel peppermint disk (adjacent match clears)
  cupcake: number; // k: 3 HP solid royal cherry-topped cupcake blocker (adjacent match clears)
  crystal: number; // c: 3 HP solid amethyst rock-candy prism cluster blocker (adjacent match clears)
  cage: number; // K/L: 1 HP licorice lock X-cage trapping a candy or Gummi Dragon
}

export function createEmptyObstacle(): CellObstacle {
  return {
    ice: 0,
    chocolate: 0,
    jam: 0,
    bubblegum: 0,
    soda: 0,
    glaze: 0,
    icing: 0,
    nougat: 0,
    meringue: 0,
    truffle: 0,
    peppermint: 0,
    cupcake: 0,
    crystal: 0,
    cage: 0,
  };
}

export interface LevelDispenser {
  col: number;
  special: 'striped-v' | 'striped-h' | 'wrapped' | 'fish' | 'mystery';
  interval?: number; // Spawn 1 special every N refills in this column (default 4)
  maxOnBoard?: number; // Max simultaneous specials of this type on board (default 3)
}

export interface LevelPortal {
  from: GridPos;
  to: GridPos;
  hue?: string;
}

export type RushTumblingObstacle = 'frost' | 'caramel';
export type RushTumblingObstacleKind = 'frost' | 'caramel';

export interface CandyPiece {
  id: number;
  color: CandyColor;
  special: SpecialType;
  /** Tumbling obstacle coat carried by this candy in Endless Score-Attack Rush Mode */
  rushObstacle?: RushTumblingObstacle;
  row: number;
  col: number;
  // Visual interpolation fields (driven smoothly by renderer)
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
  rotation: number;
  pulsePhase: number;
  // Blast impulse spring offsets (x3 explosion forces!)
  blastX?: number;
  blastY?: number;
  blastVx?: number;
  blastVy?: number;
  blastRotVel?: number;
}

export interface GridCell {
  row: number;
  col: number;
  active: boolean; // false for cut-out shaped board corners
  obstacle: CellObstacle;
  candy: CandyPiece | null;
}

export interface LevelConfig {
  id: number;
  name: string;
  world: WorldTheme;
  worldTitle: string;
  isGenerated?: boolean;
  isDailyChallenge?: boolean;
  isCustomLevel?: boolean;
  customLevelId?: string;
  isRushMode?: boolean;
  rushDurationSeconds?: number;
  sugarMode?: SugarGameMode;
  bossMaxHp?: number;
  duelTurnsEach?: number;
  dailyDateKey?: string;
  dailyTwist?: {
    id: string;
    title: string;
    summary: string;
    specials: SpecialType[];
  };
  rows: number;
  cols: number;
  moves: number;
  colors: CandyColor[];
  starThresholds: [number, number, number];
  /**
   * Mask characters:
   * '.' = normal active cell
   * ' ' = inactive void (shaped board cutout)
   * '1' = 1-Layer White Swirl Frosting (solid blocker, 1 HP)
   * '2' = 2-Layer Pink Swirl Frosting (solid blocker, 2 HP)
   * '3' = 3-Layer Royal Cupcake Frosting (solid blocker, 3 HP)
   * '#' = Falling Licorice Swirl (1 HP, stops striped beams)
   * 'K' = Licorice Lock Cage trapping a candy (1 HP)
   * 'L' = Licorice Lock Cage trapping a Gummi Dragon (1 HP)
   * 'D' = Free Gummi Dragon (falling-down target)
   * 'V' = Pre-placed Vertical Striped Candy
   * '-' = Pre-placed Horizontal Striped Candy
   * 'P' = Pre-placed Wrapped Candy
   * 'F' = Pre-placed Swedish Fish
   * '*' = Pre-placed Color Bomb
   * 'H' = Honey glaze (1 HP)
   * 'I' = Frosted Ice (1 HP)
   * 'X' = Crystal Ice (2 HP)
   * 'B' = Honey + 1-layer Ice
   * 'C' = Chocolate Block (1 HP)
   * 'W' = Crispy Wafer (2 HP)
   * 'J' = Berry Jam (1 HP)
   * 'G' = Bubblegum Bubble (1 HP)
   * 'S' = Fizzy Soda Gel (1 HP)
   * 'M' = Mystery Candy (reveals a surprise Special when cleared)
   */
  layout: string[];
  /** Optional Sugar5-style behind-candy underlay mask ('J' Berry Jam, 'g' Galaxy Glaze, 'S' Fizzy Soda) */
  underlayLayout?: string[];
  /** Optional Sugar5-style front translucent glass mask ('I' 1-layer Crystal Ice, 'X' 2-layer Crystal Ice) */
  glassLayout?: string[];
  /** Optional glowing Warp Portals that teleport falling candies and Gummi Dragons across void chasms */
  portals?: LevelPortal[];
  /** Optional deterministic color layout ('R','O','Y','G','B','P' or '.' for auto-fill) used by scripted tutorial boards */
  presetColors?: string[];
  /** Optional first hint on a partially scripted board. Other legal moves remain available. */
  openingMove?: { from: GridPos; to: GridPos; tip: string };
  /** Short lesson subtitle for beginner campaign levels (1–20) */
  tutorialLessonTitle?: string;
  /** Marks curated beginner campaign levels */
  isBeginnerLevel?: boolean;
  /** Difficulty tier for UI badges and milestone rewards */
  difficulty?: LevelDifficulty;
  /** Extra Sugar Coins awarded on victory for Hard/Boss milestone levels */
  bonusCoins?: number;
  objectives: LevelObjective[];
  /** Optional Special Candy Dispensers (blue cannons) perched atop specific columns */
  dispensers?: LevelDispenser[];
  /** Optional explicit exit columns for Gummi Dragon drop targets (defaults to all bottom active cells) */
  exitCols?: number[];
}

/** A level before its star targets are filled in from `starTargets.ts`. */
export type LevelDraft = Omit<LevelConfig, 'starThresholds'>;

export interface GridPos {
  row: number;
  col: number;
}

export interface TutorialBoardHighlight {
  focusCells: GridPos[];
  swapFrom?: GridPos | null;
  swapTo?: GridPos | null;
  dimNonFocus?: boolean;
  pulseStyle?: 'gold' | 'cyan' | 'rose';
  actionKind?: 'swap' | 'tap' | 'inspect';
  /** Special candy the guided swap creates, shown at the end of the demonstration. */
  resultSpecial?: SpecialType;
  /** What the guided swap sets off, previewed at the end of the demonstration. */
  blast?: PracticeBlast;
}

export interface PracticeBlast {
  special: SpecialType;
  /** Where the special candy sits once the swap lands. */
  origin: GridPos;
  /** Candy color the special is matched with, or the color a color bomb zaps. */
  color: CandyColor;
  cells: GridPos[];
}

export interface MatchGroup {
  cells: GridPos[];
  color: CandyColor;
  spawnSpecial: SpecialType;
  spawnPos: GridPos;
}

export type ComboKind =
  | 'color-color'
  | 'color-striped'
  | 'color-wrapped'
  | 'color-fish'
  | 'color-normal'
  | 'striped-striped'
  | 'striped-wrapped'
  | 'wrapped-wrapped'
  | 'fish-striped'
  | 'fish-wrapped'
  | 'fish-fish';

export interface ResolutionEffect {
  type:
    | 'clear'
    | 'laser-h'
    | 'laser-v'
    | 'lightning'
    | 'explosion'
    | 'fish-launch'
    | 'popup'
    | 'objective-fly'
    | 'callout'
    | 'color-bomb-spawn'
    | 'mystery-reveal'
    | 'obstacle-hit';
  row: number;
  col: number;
  targetRow?: number;
  targetCol?: number;
  targets?: GridPos[];
  color?: CandyColor;
  special?: SpecialType;
  obstacle?: ObstacleType;
  damagedObstacle?: ObstacleType;
  splashFrom?: GridPos;
  remainingLayers?: number;
  rushObstacleCleared?: RushTumblingObstacleKind;
  dropTarget?: boolean;
  revealedSpecial?: SpecialType;
  text?: string;
  points?: number;
  cascade?: number;
  objectiveId?: string;
  radius?: number;
  source?: 'color-bomb' | 'magic-wand';
}

export interface PendingFishStrike {
  fromRow: number;
  fromCol: number;
  targetRow: number;
  targetCol: number;
  color: CandyColor;
  payload: 'normal' | 'laser-h' | 'laser-v' | 'wrapped';
}

export interface BoosterInventory {
  hammer: number;
  colorBomb: number;
  stripeBrush: number;
  shuffle: number;
  magicWand: number;
  candyUfo: number;
}

export interface DailyRewardDay {
  day: number;
  title: string;
  coins: number;
  booster?: { id: BoosterId; amount: number; label: string };
  grand?: boolean;
}

export interface DailyQuestState {
  dateKey: string; // UTC YYYY-MM-DD
  progress: Record<string, number>;
  claimedIds: string[];
  masterClaimed: boolean;
}

export interface CareerStats {
  candiesCleared: number;
  specialsCreated: number;
  combosTriggered: number;
  obstaclesCleared: number;
  maxCascade: number;
  levelsWon: number;
  dailyChallengesWon: number;
  wheelSpins: number;
}

export interface DailyChallengeState {
  lastCompletedDate: string; // UTC YYYY-MM-DD
  streak: number;
  totalCompleted: number;
  bestScores: Record<string, number>;
}

export interface RushModeStats {
  bestScore: number;
  gamesPlayed: number;
  bestCascade: number;
  totalBonusSeconds: number;
  bestWave?: number;
  totalObstaclesCleared?: number;
}

export interface SugarModeStats {
  bossWins: number;
  bossGamesPlayed: number;
  bossBestScore: number;
  duelWins: number;
  duelGamesPlayed: number;
  duelBestScore: number;
  zenBestScore: number;
}

export interface PlayerProgress {
  displayName: string;
  avatarColor: string;
  coins: number;
  highestLevel: number;
  totalScore: number;
  totalStars: number;
  winStreak: number;
  dailyStreak: number;
  lastClaimDate: string; // UTC YYYY-MM-DD
  boosters: BoosterInventory;
  levelStars: Record<string, number>;
  levelBestScores: Record<string, number>;
  claimedStarChests?: number[];
  dailyQuests?: DailyQuestState;
  lastWheelSpinDate?: string; // UTC YYYY-MM-DD
  careerStats?: CareerStats;
  claimedAchievements?: string[];
  dailyChallenge?: DailyChallengeState;
  rushStats?: RushModeStats;
  sugarModeStats?: SugarModeStats;
}

export interface LeaderboardEntry {
  playerId: string;
  displayName: string;
  avatarColor: string;
  totalScore: number;
  totalStars: number;
  highestLevel: number;
  winStreak: number;
  isCurrentUser?: boolean;
  /** Built-in rival, not a real player. */
  isBot?: boolean;
}
