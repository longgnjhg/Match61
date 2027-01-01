import type { FallTrace } from './fallMotion';
import {
  ALL_OBSTACLE_TYPES,
  SOLID_FROST_OBSTACLES,
  createEmptyObstacle,
  type BoosterId,
  type CandyColor,
  type CandyPiece,
  type CellObstacle,
  type ComboKind,
  type GridCell,
  type GridPos,
  type LevelConfig,
  type LevelObjective,
  type MatchGroup,
  type ObstacleType,
  type PendingFishStrike,
  type ResolutionEffect,
  type SpecialType,
} from './types';
import {
  countRushTumblingObstacles,
  pickRushTumblingObstacle,
  type RushTumbleSpawnConfig,
} from './rushMode';

export const FISH_FLIGHT_DURATION = 1.34;

let nextPieceId = 1;
export function allocatePieceId(): number {
  return nextPieceId++;
}

/** Keeps new candies from reusing the ids of a board restored from storage. */
export function reservePieceIds(upTo: number): void {
  nextPieceId = Math.max(nextPieceId, upTo + 1);
}

export function resetPieceIdCounter(): void {
  nextPieceId = 1;
}

export function posKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function areAdjacent(a: GridPos, b: GridPos): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function isStriped(special: SpecialType): boolean {
  return special === 'striped-h' || special === 'striped-v';
}

export function getSolidFrostObstacle(cell: GridCell | undefined): ObstacleType | null {
  if (!cell) return null;
  for (let i = 0; i < SOLID_FROST_OBSTACLES.length; i++) {
    const obs = SOLID_FROST_OBSTACLES[i];
    if (cell.obstacle[obs] > 0) return obs;
  }
  return null;
}

export function hasSolidFrostBlocker(cell: GridCell | undefined): boolean {
  return getSolidFrostObstacle(cell) !== null;
}

export function hasSolidBlocker(cell: GridCell | undefined): boolean {
  return Boolean(cell && hasSolidFrostBlocker(cell));
}

export function isSwappableCell(cell: GridCell | undefined): boolean {
  return Boolean(
    cell &&
      cell.active &&
      cell.candy &&
      cell.candy.rushObstacle !== 'caramel' &&
      cell.obstacle.cage <= 0 &&
      !hasSolidFrostBlocker(cell),
  );
}

export function isCellFallable(cell: GridCell | undefined): boolean {
  return Boolean(
    cell &&
      cell.active &&
      cell.obstacle.cage <= 0 &&
      !hasSolidFrostBlocker(cell) &&
      cell.candy !== null,
  );
}

export function isEmptyOpenCell(cell: GridCell | undefined): boolean {
  return Boolean(
    cell &&
      cell.active &&
      cell.candy === null &&
      !hasSolidFrostBlocker(cell) &&
      cell.obstacle.cage <= 0,
  );
}

export function isSolidBarrier(cell: GridCell | undefined): boolean {
  return Boolean(cell && cell.active && (hasSolidFrostBlocker(cell) || cell.obstacle.cage > 0));
}

export function computeFeverMultiplier(feverMeter: number): number {
  if (feverMeter >= 100) return 2.0;
  if (feverMeter >= 65) return 1.5;
  if (feverMeter >= 35) return 1.25;
  return 1.0;
}

export function calculateStars(
  score: number,
  thresholds: [number, number, number],
): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

export function areObjectivesComplete(
  objectives: LevelObjective[],
  progress: Record<string, number>,
  score: number,
): boolean {
  return objectives.every((obj) => {
    if (obj.kind.type === 'score') {
      return score >= obj.target;
    }
    return (progress[obj.id] ?? 0) >= obj.target;
  });
}

export function countRemainingObstacles(grid: GridCell[][]): Record<ObstacleType, number> {
  const counts = createEmptyObstacle();
  for (const row of grid) {
    for (const cell of row) {
      if (!cell.active) continue;
      for (const obs of ALL_OBSTACLE_TYPES) {
        if (cell.obstacle[obs] > 0) {
          counts[obs]++;
        }
      }
    }
  }
  return counts;
}

export function parseObstacleChar(ch: string): CellObstacle {
  const obs = createEmptyObstacle();
  switch (ch) {
    case '1':
      obs.icing = 1;
      break;
    case '2':
      obs.icing = 2;
      break;
    case '3':
      obs.icing = 3;
      break;
    case 'N':
      obs.nougat = 2;
      break;
    case 'E':
      obs.meringue = 3;
      break;
    case 'T':
      obs.truffle = 2;
      break;
    case 'Y':
      obs.peppermint = 3;
      break;
    case 'k':
      obs.cupcake = 3;
      break;
    case 'c':
      obs.crystal = 3;
      break;
    case 'K':
    case 'L':
      obs.cage = 1;
      break;
    case 'I':
      obs.ice = 1;
      break;
    case 'X':
      obs.ice = 2;
      break;
    case 'C':
      obs.chocolate = 1;
      break;
    case 'J':
      obs.jam = 1;
      break;
    case 'G':
      obs.bubblegum = 1;
      break;
    case 'S':
      obs.soda = 1;
      break;
    case 'g':
      obs.glaze = 1;
      break;
    default:
      break;
  }
  return obs;
}

export interface ExplosionImpulse {
  id: number;
  row: number;
  col: number;
  dvx: number;
  dvy: number;
  dRotVel: number;
  scaleKick: number;
}

/**
 * Computes radial shockwave impulses applied to surviving items around an explosion.
 * Defaults to 3x force multiplier so surrounding candies visibly jolt outward
 * and spring elastically back into their tiles.
 */
export function computeExplosionImpulses(
  grid: GridCell[][],
  centerRow: number,
  centerCol: number,
  radius: number = 1.7,
  forceMultiplier: number = 3,
): ExplosionImpulse[] {
  const impulses: ExplosionImpulse[] = [];
  const blastRadius = Math.max(3.6, radius * 2.25);
  const baseVelocity = 6.4 * forceMultiplier; // tile-widths per second (x3 amplified)

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (!cell.active || !cell.candy) continue;
      const dx = c - centerCol;
      const dy = r - centerRow;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.01 || dist > blastRadius) continue;

      const falloff = Math.pow(1 - dist / blastRadius, 1.05);
      const speed = baseVelocity * (0.28 + 0.72 * falloff);
      const nx = dx / dist;
      const ny = dy / dist;
      const dirSign = dx >= 0 ? 1 : -1;

      impulses.push({
        id: cell.candy.id,
        row: r,
        col: c,
        dvx: nx * speed,
        dvy: ny * speed,
        dRotVel: dirSign * (2.6 + 5.2 * falloff) * forceMultiplier,
        scaleKick: Math.min(0.45, (0.1 + 0.14 * falloff) * forceMultiplier * 0.5),
      });
    }
  }

  return impulses;
}

function makeCandy(
  color: CandyColor,
  row: number,
  col: number,
  special: SpecialType = 'none',
  startY?: number,
): CandyPiece {
  return {
    id: allocatePieceId(),
    color,
    special,
    row,
    col,
    x: col,
    y: startY ?? row,
    scaleX: 1,
    scaleY: 1,
    alpha: 1,
    rotation: 0,
    pulsePhase: (row * 0.7 + col * 1.1) % (Math.PI * 2),
  };
}

export function computeTopActiveRows(grid: GridCell[][]): number[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const tops = new Array<number>(cols).fill(-1);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      if (grid[r][c]?.active) {
        tops[c] = r;
        break;
      }
    }
  }
  return tops;
}

export function computeBottomActiveRows(grid: GridCell[][]): number[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const bottoms = new Array<number>(cols).fill(-1);
  for (let c = 0; c < cols; c++) {
    for (let r = rows - 1; r >= 0; r--) {
      if (grid[r][c]?.active) {
        bottoms[c] = r;
        break;
      }
    }
  }
  return bottoms;
}

export function countDropTargetsOnBoard(grid: GridCell[][]): number {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell.active && cell.candy?.special === 'drop-target') {
        count++;
      }
    }
  }
  return count;
}

export function countMysteryCandiesOnBoard(grid: GridCell[][]): number {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell.active && cell.candy?.special === 'mystery') {
        count++;
      }
    }
  }
  return count;
}

export function rollMysterySpecial(rng: () => number = Math.random): SpecialType {
  const roll = rng();
  if (roll < 0.28) return 'striped-h';
  if (roll < 0.56) return 'striped-v';
  if (roll < 0.78) return 'wrapped';
  if (roll < 0.9) return 'fish';
  return 'color-bomb';
}

export function parseInitialSpecialChar(ch: string): SpecialType {
  switch (ch) {
    case 'V':
      return 'striped-v';
    case '-':
      return 'striped-h';
    case 'P':
      return 'wrapped';
    case 'F':
      return 'fish';
    case '*':
      return 'color-bomb';
    case 'M':
      return 'mystery';
    default:
      return 'none';
  }
}

function parsePresetColorChar(ch: string): CandyColor | null {
  switch (ch) {
    case 'R':
      return 'red';
    case 'O':
      return 'orange';
    case 'Y':
      return 'yellow';
    case 'G':
      return 'green';
    case 'B':
      return 'blue';
    case 'P':
      return 'purple';
    default:
      return null;
  }
}

export function createBoard(
  level: LevelConfig,
  rng: () => number = Math.random,
): GridCell[][] {
  const grid: GridCell[][] = [];
  for (let r = 0; r < level.rows; r++) {
    const rowArr: GridCell[] = [];
    const maskRow = level.layout[r] ?? '.'.repeat(level.cols);
    const underlayRow = level.underlayLayout?.[r] ?? '';
    const glassRow = level.glassLayout?.[r] ?? '';
    for (let c = 0; c < level.cols; c++) {
      const ch = maskRow[c] ?? ' ';
      const active = ch !== ' ';
      const obstacle = parseObstacleChar(ch);
      const isSolid = SOLID_FROST_OBSTACLES.some((obs) => obstacle[obs] > 0);
      if (active && !isSolid) {
        const uCh = underlayRow[c];
        if (uCh && uCh !== ' ' && uCh !== '.') {
          const uObs = parseObstacleChar(uCh);
          for (const obs of ALL_OBSTACLE_TYPES) {
            if (!SOLID_FROST_OBSTACLES.includes(obs) && uObs[obs] > 0) {
              obstacle[obs] = Math.max(obstacle[obs], uObs[obs]);
            }
          }
        }
        const gCh = glassRow[c];
        if (gCh && gCh !== ' ' && gCh !== '.') {
          const gObs = parseObstacleChar(gCh);
          if (gObs.ice > 0) {
            obstacle.ice = Math.max(obstacle.ice, gObs.ice);
          }
        }
      }
      const colWave = 2.1 + Math.abs(c - (level.cols - 1) * 0.5) * 0.16;
      const candy =
        ch === 'D' || ch === 'L'
          ? makeCandy('yellow', r, c, 'drop-target', r - colWave)
          : null;
      rowArr.push({
        row: r,
        col: c,
        active,
        obstacle,
        candy,
      });
    }
    grid.push(rowArr);
  }

  // Pass A: Place any deterministic preset colors (used by scripted tutorial boards)
  if (level.presetColors && level.presetColors.length > 0) {
    for (let r = 0; r < level.rows; r++) {
      const presetRow = level.presetColors[r] ?? '';
      for (let c = 0; c < level.cols; c++) {
        const cell = grid[r][c];
        if (!cell.active || cell.candy || hasSolidBlocker(cell)) continue;
        const presetColor = parsePresetColorChar(presetRow[c] ?? '');
        if (!presetColor) continue;
        const colWave = 2.1 + Math.abs(c - (level.cols - 1) * 0.5) * 0.16;
        cell.candy = makeCandy(presetColor, r, c, 'none', r - colWave);
      }
    }
  }

  const getMatchableColor = (rr: number, cc: number): CandyColor | null => {
    const c = grid[rr]?.[cc]?.candy;
    if (!c || c.special === 'drop-target' || c.special === 'color-bomb') return null;
    return c.color;
  };

  // Pass B: Fill remaining open cells with zero immediate 3-in-a-row or 2x2 matches
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      const cell = grid[r][c];
      if (!cell.active || cell.candy || hasSolidBlocker(cell)) continue;

      const forbidden = new Set<CandyColor>();
      // Prevent horizontal 3 (left, right, or straddling)
      const l1 = getMatchableColor(r, c - 1);
      const l2 = getMatchableColor(r, c - 2);
      const r1 = getMatchableColor(r, c + 1);
      const r2 = getMatchableColor(r, c + 2);
      if (l1 && l1 === l2) forbidden.add(l1);
      if (r1 && r1 === r2) forbidden.add(r1);
      if (l1 && l1 === r1) forbidden.add(l1);

      // Prevent vertical 3 (up, down, or straddling)
      const u1 = getMatchableColor(r - 1, c);
      const u2 = getMatchableColor(r - 2, c);
      const d1 = getMatchableColor(r + 1, c);
      const d2 = getMatchableColor(r + 2, c);
      if (u1 && u1 === u2) forbidden.add(u1);
      if (d1 && d1 === d2) forbidden.add(d1);
      if (u1 && u1 === d1) forbidden.add(u1);

      // Prevent 2x2 square in all 4 quadrants around (r, c)
      const quadOffsets: Array<[number, number]> = [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ];
      for (const [dr, dc] of quadOffsets) {
        const a = getMatchableColor(r + dr, c);
        const b = getMatchableColor(r, c + dc);
        const diag = getMatchableColor(r + dr, c + dc);
        if (a && a === b && a === diag) {
          forbidden.add(a);
        }
      }

      const choices = level.colors.filter((col) => !forbidden.has(col));
      const pool = choices.length > 0 ? choices : level.colors;
      const chosen = pool[Math.floor(rng() * pool.length)];
      const colWave = 2.1 + Math.abs(c - (level.cols - 1) * 0.5) * 0.16;
      cell.candy = makeCandy(chosen, r, c, 'none', r - colWave);
    }
  }

  // Guarantee at least one valid move exists
  if (findValidMoves(grid).length === 0) {
    shuffleBoard(grid, rng);
  }

  return grid;
}

export function detectCombo(a: CandyPiece | null, b: CandyPiece | null): ComboKind | null {
  if (!a || !b) return null;
  const s1 = a.special;
  const s2 = b.special;
  if (s1 === 'drop-target' || s2 === 'drop-target') return null;
  if (s1 === 'none' && s2 === 'none') return null;

  if (s1 === 'color-bomb' && s2 === 'color-bomb') return 'color-color';
  if (
    (s1 === 'color-bomb' && isStriped(s2)) ||
    (s2 === 'color-bomb' && isStriped(s1))
  ) {
    return 'color-striped';
  }
  if (
    (s1 === 'color-bomb' && s2 === 'wrapped') ||
    (s2 === 'color-bomb' && s1 === 'wrapped')
  ) {
    return 'color-wrapped';
  }
  if (
    (s1 === 'color-bomb' && s2 === 'fish') ||
    (s2 === 'color-bomb' && s1 === 'fish')
  ) {
    return 'color-fish';
  }
  if (s1 === 'color-bomb' || s2 === 'color-bomb') return 'color-normal';

  if (isStriped(s1) && isStriped(s2)) return 'striped-striped';
  if (
    (isStriped(s1) && s2 === 'wrapped') ||
    (isStriped(s2) && s1 === 'wrapped')
  ) {
    return 'striped-wrapped';
  }
  if (s1 === 'wrapped' && s2 === 'wrapped') return 'wrapped-wrapped';

  if (
    (s1 === 'fish' && isStriped(s2)) ||
    (s2 === 'fish' && isStriped(s1))
  ) {
    return 'fish-striped';
  }
  if (
    (s1 === 'fish' && s2 === 'wrapped') ||
    (s2 === 'fish' && s1 === 'wrapped')
  ) {
    return 'fish-wrapped';
  }
  if (s1 === 'fish' && s2 === 'fish') return 'fish-fish';

  return null;
}

interface RawRun {
  cells: GridPos[];
  color: CandyColor;
  orientation: 'h' | 'v';
}

let _scratchGroupIndex = new Int32Array(256);
let _scratchClusterMark = new Uint8Array(256);

function ensureMatchScratch(total: number): void {
  if (_scratchGroupIndex.length < total) {
    _scratchGroupIndex = new Int32Array(total);
    _scratchClusterMark = new Uint8Array(total);
  }
  _scratchGroupIndex.fill(-1, 0, total);
}

function isMatchableCandy(cell: GridCell | undefined): CandyColor | null {
  if (!cell || !cell.active || !cell.candy) return null;
  const sp = cell.candy.special;
  if (sp === 'color-bomb' || sp === 'drop-target') return null;
  return cell.candy.color;
}

function hasLocalMatchAt(
  grid: GridCell[][],
  rows: number,
  cols: number,
  r: number,
  c: number,
): boolean {
  const color = isMatchableCandy(grid[r]?.[c]);
  if (!color) return false;

  // Horizontal run through (r, c)
  let hCount = 1;
  for (let cc = c - 1; cc >= 0 && isMatchableCandy(grid[r][cc]) === color; cc--) hCount++;
  for (let cc = c + 1; cc < cols && isMatchableCandy(grid[r][cc]) === color; cc++) hCount++;
  if (hCount >= 3) return true;

  // Vertical run through (r, c)
  let vCount = 1;
  for (let rr = r - 1; rr >= 0 && isMatchableCandy(grid[rr][c]) === color; rr--) vCount++;
  for (let rr = r + 1; rr < rows && isMatchableCandy(grid[rr][c]) === color; rr++) vCount++;
  if (vCount >= 3) return true;

  // 2x2 square containing (r, c)
  const rMin = r > 0 ? r - 1 : 0;
  const rMax = r + 1 < rows ? r : rows - 2;
  const cMin = c > 0 ? c - 1 : 0;
  const cMax = c + 1 < cols ? c : cols - 2;
  for (let sr = rMin; sr <= rMax; sr++) {
    for (let sc = cMin; sc <= cMax; sc++) {
      if (
        isMatchableCandy(grid[sr][sc]) === color &&
        isMatchableCandy(grid[sr][sc + 1]) === color &&
        isMatchableCandy(grid[sr + 1][sc]) === color &&
        isMatchableCandy(grid[sr + 1][sc + 1]) === color
      ) {
        return true;
      }
    }
  }
  return false;
}

export function findMatches(
  grid: GridCell[][],
  preferredPositions: GridPos[] = [],
): MatchGroup[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return [];
  const total = rows * cols;
  const runs: RawRun[] = [];

  // Horizontal runs
  for (let r = 0; r < rows; r++) {
    const rowCells = grid[r];
    let c = 0;
    while (c < cols) {
      const piece = rowCells[c].active ? rowCells[c].candy : null;
      if (!piece || piece.special === 'color-bomb' || piece.special === 'drop-target') {
        c++;
        continue;
      }
      const color = piece.color;
      const start = c;
      while (c + 1 < cols) {
        const nextCell = rowCells[c + 1];
        const nextCandy = nextCell.active ? nextCell.candy : null;
        if (
          !nextCandy ||
          nextCandy.special === 'color-bomb' ||
          nextCandy.special === 'drop-target' ||
          nextCandy.color !== color
        ) {
          break;
        }
        c++;
      }
      if (c - start + 1 >= 3) {
        const cells: GridPos[] = new Array(c - start + 1);
        for (let k = start; k <= c; k++) cells[k - start] = { row: r, col: k };
        runs.push({ cells, color, orientation: 'h' });
      }
      c++;
    }
  }

  // Vertical runs
  for (let c = 0; c < cols; c++) {
    let r = 0;
    while (r < rows) {
      const piece = grid[r][c].active ? grid[r][c].candy : null;
      if (!piece || piece.special === 'color-bomb' || piece.special === 'drop-target') {
        r++;
        continue;
      }
      const color = piece.color;
      const start = r;
      while (r + 1 < rows) {
        const nextCell = grid[r + 1][c];
        const nextCandy = nextCell.active ? nextCell.candy : null;
        if (
          !nextCandy ||
          nextCandy.special === 'color-bomb' ||
          nextCandy.special === 'drop-target' ||
          nextCandy.color !== color
        ) {
          break;
        }
        r++;
      }
      if (r - start + 1 >= 3) {
        const cells: GridPos[] = new Array(r - start + 1);
        for (let k = start; k <= r; k++) cells[k - start] = { row: k, col: c };
        runs.push({ cells, color, orientation: 'v' });
      }
      r++;
    }
  }

  ensureMatchScratch(total);
  const groupIndexByCell = _scratchGroupIndex;
  const inCluster = _scratchClusterMark;
  const groups: MatchGroup[] = [];

  const pickSpawnPos = (cells: GridPos[]): GridPos => {
    for (let pi = 0; pi < preferredPositions.length; pi++) {
      const pref = preferredPositions[pi];
      if (grid[pref.row]?.[pref.col]?.obstacle.cage <= 0) {
        for (let ci = 0; ci < cells.length; ci++) {
          if (cells[ci].row === pref.row && cells[ci].col === pref.col) {
            return { row: pref.row, col: pref.col };
          }
        }
      }
    }
    let uncagedCount = 0;
    for (let ci = 0; ci < cells.length; ci++) {
      const p = cells[ci];
      if (grid[p.row][p.col].obstacle.cage <= 0) uncagedCount++;
    }
    if (uncagedCount > 0) {
      const targetIdx = Math.floor(uncagedCount / 2);
      let seenUncaged = 0;
      for (let ci = 0; ci < cells.length; ci++) {
        const p = cells[ci];
        if (grid[p.row][p.col].obstacle.cage <= 0) {
          if (seenUncaged === targetIdx) return p;
          seenUncaged++;
        }
      }
    }
    return cells[Math.floor(cells.length / 2)];
  };

  if (runs.length > 0) {
    const usedRun = new Uint8Array(runs.length);
    const queue: number[] = [];

    for (let i = 0; i < runs.length; i++) {
      if (usedRun[i]) continue;
      usedRun[i] = 1;
      queue.length = 0;
      queue.push(i);
      let qHead = 0;

      inCluster.fill(0, 0, total);
      const cells: GridPos[] = [];
      let maxLen = runs[i].cells.length;
      let hasH = runs[i].orientation === 'h';
      let hasV = runs[i].orientation === 'v';
      const clusterColor = runs[i].color;

      for (let k = 0; k < runs[i].cells.length; k++) {
        const p = runs[i].cells[k];
        const idx = p.row * cols + p.col;
        if (!inCluster[idx]) {
          inCluster[idx] = 1;
          cells.push(p);
        }
      }

      while (qHead < queue.length) {
        queue[qHead++];
        for (let j = 0; j < runs.length; j++) {
          if (usedRun[j] || runs[j].color !== clusterColor) continue;
          const rCells = runs[j].cells;
          let overlaps = false;
          for (let k = 0; k < rCells.length; k++) {
            const p = rCells[k];
            if (inCluster[p.row * cols + p.col]) {
              overlaps = true;
              break;
            }
          }
          if (overlaps) {
            usedRun[j] = 1;
            queue.push(j);
            if (rCells.length > maxLen) maxLen = rCells.length;
            if (runs[j].orientation === 'h') hasH = true;
            else hasV = true;
            for (let k = 0; k < rCells.length; k++) {
              const p = rCells[k];
              const idx = p.row * cols + p.col;
              if (!inCluster[idx]) {
                inCluster[idx] = 1;
                cells.push(p);
              }
            }
          }
        }
      }

      let spawnSpecial: SpecialType = 'none';
      if (maxLen >= 5) {
        spawnSpecial = 'color-bomb';
      } else if (hasH && hasV) {
        spawnSpecial = 'wrapped';
      } else if (maxLen === 4) {
        // Horizontal 4 -> striped-v (clears vertical) or striped-h; classic Candy Crush:
        // horizontal match creates vertical stripe so it sweeps perpendicular to the match!
        spawnSpecial = hasH ? 'striped-v' : 'striped-h';
      }

      const groupIdx = groups.length;
      for (let k = 0; k < cells.length; k++) {
        groupIndexByCell[cells[k].row * cols + cells[k].col] = groupIdx;
      }

      groups.push({
        cells,
        color: clusterColor,
        spawnSpecial,
        spawnPos: pickSpawnPos(cells),
      });
    }
  }

  // Detect 2x2 squares -> Swedish Fish (preserve larger specials like striped, wrapped, or color-bomb,
  // but merge with any overlapping plain 3-in-a-row match so 2x2+1 and 2x3 shapes always spawn a fish).
  const mergedAway = new Set<number>();
  for (let r = 0; r < rows - 1; r++) {
    const base = r * cols;
    const nextBase = (r + 1) * cols;
    for (let c = 0; c < cols - 1; c++) {
      const c0 = isMatchableCandy(grid[r][c]);
      if (!c0) continue;
      if (
        isMatchableCandy(grid[r][c + 1]) !== c0 ||
        isMatchableCandy(grid[r + 1][c]) !== c0 ||
        isMatchableCandy(grid[r + 1][c + 1]) !== c0
      ) {
        continue;
      }

      const cornerIndices = [base + c, base + c + 1, nextBase + c, nextBase + c + 1];
      let blockedBySpecial = false;
      const overlappingPlain: number[] = [];
      for (let k = 0; k < cornerIndices.length; k++) {
        const gi = groupIndexByCell[cornerIndices[k]];
        if (gi < 0) continue;
        if (groups[gi].spawnSpecial !== 'none') {
          blockedBySpecial = true;
          break;
        }
        if (!overlappingPlain.includes(gi)) {
          overlappingPlain.push(gi);
        }
      }
      if (blockedBySpecial) continue;

      const coords: GridPos[] = [
        { row: r, col: c },
        { row: r, col: c + 1 },
        { row: r + 1, col: c },
        { row: r + 1, col: c + 1 },
      ];

      if (overlappingPlain.length === 0) {
        const groupIdx = groups.length;
        for (let k = 0; k < cornerIndices.length; k++) {
          groupIndexByCell[cornerIndices[k]] = groupIdx;
        }
        groups.push({
          cells: coords,
          color: c0,
          spawnSpecial: 'fish',
          spawnPos: pickSpawnPos(coords),
        });
      } else {
        const primaryIdx = overlappingPlain[0];
        const mergedCells: GridPos[] = [];
        const seenIdx = new Set<number>();
        const appendCell = (p: GridPos) => {
          const idx = p.row * cols + p.col;
          if (!seenIdx.has(idx)) {
            seenIdx.add(idx);
            mergedCells.push(p);
          }
        };
        for (const p of coords) appendCell(p);
        for (let m = 0; m < overlappingPlain.length; m++) {
          const gi = overlappingPlain[m];
          for (const p of groups[gi].cells) appendCell(p);
          if (m > 0) mergedAway.add(gi);
        }
        for (const idx of seenIdx) {
          groupIndexByCell[idx] = primaryIdx;
        }
        groups[primaryIdx] = {
          cells: mergedCells,
          color: c0,
          spawnSpecial: 'fish',
          spawnPos: pickSpawnPos(coords),
        };
      }
    }
  }

  return mergedAway.size > 0 ? groups.filter((_, idx) => !mergedAway.has(idx)) : groups;
}

function swapCandiesAt(
  grid: GridCell[][],
  r1: number,
  c1: number,
  r2: number,
  c2: number,
): void {
  const ca = grid[r1][c1].candy;
  const cb = grid[r2][c2].candy;
  grid[r1][c1].candy = cb;
  grid[r2][c2].candy = ca;
  if (cb) {
    cb.row = r1;
    cb.col = c1;
  }
  if (ca) {
    ca.row = r2;
    ca.col = c2;
  }
}

export function swapCandiesInPlace(grid: GridCell[][], a: GridPos, b: GridPos): void {
  swapCandiesAt(grid, a.row, a.col, b.row, b.col);
}

export function isValidSwap(grid: GridCell[][], a: GridPos, b: GridPos): boolean {
  if (!areAdjacent(a, b)) return false;
  const cellA = grid[a.row]?.[a.col];
  const cellB = grid[b.row]?.[b.col];
  if (!isSwappableCell(cellA) || !isSwappableCell(cellB)) return false;

  if (detectCombo(cellA!.candy, cellB!.candy)) return true;

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  swapCandiesAt(grid, a.row, a.col, b.row, b.col);
  const valid =
    hasLocalMatchAt(grid, rows, cols, a.row, a.col) ||
    hasLocalMatchAt(grid, rows, cols, b.row, b.col);
  swapCandiesAt(grid, a.row, a.col, b.row, b.col);
  return valid;
}

export interface SuggestedMove {
  from: GridPos;
  to: GridPos;
  priority: number;
}

export function findValidMoves(grid: GridCell[][]): SuggestedMove[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const moves: SuggestedMove[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!isSwappableCell(cell)) continue;

      // Right neighbor
      if (c + 1 < cols && isSwappableCell(grid[r][c + 1])) {
        if (detectCombo(cell.candy, grid[r][c + 1].candy)) {
          moves.push({ from: { row: r, col: c }, to: { row: r, col: c + 1 }, priority: 100 });
        } else {
          swapCandiesAt(grid, r, c, r, c + 1);
          const hasMatch =
            hasLocalMatchAt(grid, rows, cols, r, c) ||
            hasLocalMatchAt(grid, rows, cols, r, c + 1);
          if (hasMatch) {
            const from = { row: r, col: c };
            const to = { row: r, col: c + 1 };
            const matches = findMatches(grid, [from, to]);
            swapCandiesAt(grid, r, c, r, c + 1);
            if (matches.length > 0) {
              let bestSpecial = 0;
              let cellSum = 0;
              for (let mi = 0; mi < matches.length; mi++) {
                const m = matches[mi];
                cellSum += m.cells.length;
                if (m.spawnSpecial === 'color-bomb') bestSpecial = Math.max(bestSpecial, 90);
                else if (m.spawnSpecial === 'wrapped') bestSpecial = Math.max(bestSpecial, 70);
                else if (m.spawnSpecial !== 'none') bestSpecial = Math.max(bestSpecial, 50);
              }
              moves.push({ from, to, priority: bestSpecial > 0 ? bestSpecial : 10 + cellSum });
            }
          } else {
            swapCandiesAt(grid, r, c, r, c + 1);
          }
        }
      }

      // Bottom neighbor
      if (r + 1 < rows && isSwappableCell(grid[r + 1][c])) {
        if (detectCombo(cell.candy, grid[r + 1][c].candy)) {
          moves.push({ from: { row: r, col: c }, to: { row: r + 1, col: c }, priority: 100 });
        } else {
          swapCandiesAt(grid, r, c, r + 1, c);
          const hasMatch =
            hasLocalMatchAt(grid, rows, cols, r, c) ||
            hasLocalMatchAt(grid, rows, cols, r + 1, c);
          if (hasMatch) {
            const from = { row: r, col: c };
            const to = { row: r + 1, col: c };
            const matches = findMatches(grid, [from, to]);
            swapCandiesAt(grid, r, c, r + 1, c);
            if (matches.length > 0) {
              let bestSpecial = 0;
              let cellSum = 0;
              for (let mi = 0; mi < matches.length; mi++) {
                const m = matches[mi];
                cellSum += m.cells.length;
                if (m.spawnSpecial === 'color-bomb') bestSpecial = Math.max(bestSpecial, 90);
                else if (m.spawnSpecial === 'wrapped') bestSpecial = Math.max(bestSpecial, 70);
                else if (m.spawnSpecial !== 'none') bestSpecial = Math.max(bestSpecial, 50);
              }
              moves.push({ from, to, priority: bestSpecial > 0 ? bestSpecial : 10 + cellSum });
            }
          } else {
            swapCandiesAt(grid, r, c, r + 1, c);
          }
        }
      }
    }
  }

  moves.sort((a, b) => b.priority - a.priority);
  return moves;
}

export function findHintMove(grid: GridCell[][]): SuggestedMove | null {
  const moves = findValidMoves(grid);
  return moves[0] ?? null;
}

export function shuffleBoard(
  grid: GridCell[][],
  rng: () => number = Math.random,
): boolean {
  const movableCells: GridCell[] = [];
  for (const row of grid) {
    for (const cell of row) {
      if (isSwappableCell(cell) && cell.candy!.special === 'none') {
        movableCells.push(cell);
      }
    }
  }
  if (movableCells.length < 3) return false;

  const colors = movableCells.map((c) => c.candy!.color);

  for (let attempt = 0; attempt < 40; attempt++) {
    // Fisher-Yates shuffle
    for (let i = colors.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [colors[i], colors[j]] = [colors[j], colors[i]];
    }
    for (let i = 0; i < movableCells.length; i++) {
      movableCells[i].candy!.color = colors[i];
    }
    if (findMatches(grid).length === 0 && findValidMoves(grid).length > 0) {
      return true;
    }
  }

  // A random order rarely avoids every match on a big board, so trade away the few it has.
  const matchedCells = () => findMatches(grid).reduce((sum, match) => sum + match.cells.length, 0);
  let matched = matchedCells();
  for (let step = 0; step < 400; step++) {
    if (matched === 0 && findValidMoves(grid).length > 0) return true;
    const lined = findMatches(grid).flatMap((match) => match.cells);
    const spot = lined.length > 0 ? lined[Math.floor(rng() * lined.length)] : null;
    const from =
      movableCells.find((cell) => cell.row === spot?.row && cell.col === spot.col) ??
      movableCells[Math.floor(rng() * movableCells.length)];
    const to = movableCells[Math.floor(rng() * movableCells.length)];
    const trade = () => {
      [from.candy!.color, to.candy!.color] = [to.candy!.color, from.candy!.color];
    };
    trade();
    const now = matchedCells();
    // Without a match in the way, any trade that makes none may bring a move.
    if (now <= matched) matched = now;
    else trade();
  }

  // Rearranging the existing colors found nothing (too few of any one color, or blockers in the
  // way), so redraw them from the colors in play instead of leaving the player without a move.
  const palette = [...new Set(colors)];
  for (let attempt = 0; attempt < 120; attempt++) {
    // Fewer colors make a move likelier, so narrow the palette as attempts run out.
    const size = Math.max(2, palette.length - Math.floor(attempt / 40));
    for (const cell of movableCells) {
      cell.candy!.color = palette[Math.floor(rng() * Math.min(size, palette.length))];
    }
    if (findMatches(grid).length === 0 && findValidMoves(grid).length > 0) {
      return true;
    }
  }
  return findValidMoves(grid).length > 0;
}

function findPriorityFishTarget(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  exclude: Set<string>,
  rng: () => number,
): GridPos | null {
  const dropSupportTargets: GridPos[] = [];
  const obstacleTargets: GridPos[] = [];
  const blockerTargets: GridPos[] = [];
  const colorTargets: GridPos[] = [];
  const fallbackTargets: GridPos[] = [];

  const neededColors = new Set<CandyColor>();
  const neededObstacles = new Set<ObstacleType>();
  let needsDrop = false;

  for (const obj of objectives) {
    if ((progress[obj.id] ?? 0) >= obj.target) continue;
    if (obj.kind.type === 'ice') neededObstacles.add('ice');
    if (obj.kind.type === 'obstacle') neededObstacles.add(obj.kind.obstacle);
    if (obj.kind.type === 'candy') neededColors.add(obj.kind.color);
    if (obj.kind.type === 'drop') needsDrop = true;
  }

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (!cell.active) continue;
      const key = posKey(r, c);

      if (cell.candy?.special === 'drop-target') {
        // Prioritize unlocking a caged Gummi Dragon directly!
        if (needsDrop && cell.obstacle.cage > 0 && !exclude.has(key)) {
          dropSupportTargets.push({ row: r, col: c });
        }
        // Or clear the tile/frosting directly underneath a free Gummi Dragon!
        if (needsDrop && cell.obstacle.cage <= 0 && r + 1 < grid.length) {
          const below = grid[r + 1][c];
          if (
            below?.active &&
            below.candy?.special !== 'drop-target' &&
            (below.candy !== null || hasSolidBlocker(below) || below.obstacle.cage > 0) &&
            !exclude.has(posKey(r + 1, c))
          ) {
            dropSupportTargets.push({ row: r + 1, col: c });
          }
        }
        continue;
      }

      if (exclude.has(key)) continue;

      const isSolidOrCage = hasSolidBlocker(cell) || cell.obstacle.cage > 0;
      if (!cell.candy && !isSolidOrCage) continue;

      let hasNeededObs = false;
      for (const obs of neededObstacles) {
        if (cell.obstacle[obs] > 0) {
          hasNeededObs = true;
          break;
        }
      }
      if (hasNeededObs) obstacleTargets.push({ row: r, col: c });
      if (isSolidOrCage || cell.candy?.rushObstacle) blockerTargets.push({ row: r, col: c });
      if (cell.candy && neededColors.has(cell.candy.color)) colorTargets.push({ row: r, col: c });
      fallbackTargets.push({ row: r, col: c });
    }
  }

  const pick = (arr: GridPos[]) =>
    arr.length > 0 ? arr[Math.floor(rng() * arr.length)] : null;

  return (
    pick(dropSupportTargets) ??
    pick(obstacleTargets) ??
    pick(blockerTargets) ??
    pick(colorTargets) ??
    pick(fallbackTargets)
  );
}

export function selectMagicWandTargets(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  rng: () => number = Math.random,
  count: number = 3,
): GridPos[] {
  const exclude = new Set<string>();
  const chosen: GridPos[] = [];
  for (let i = 0; i < count; i++) {
    const t = findPriorityFishTarget(grid, objectives, progress, exclude, rng);
    if (t) {
      exclude.add(posKey(t.row, t.col));
      chosen.push(t);
    }
  }
  return chosen;
}

/**
 * Selects up to `count` spaced-out high-value cells for the Candy UFO booster to drop Wrapped Bombs onto.
 * Avoids drop-targets, solid blockers, cages, and existing Color Bombs, and favors spacing bombs apart for maximum 3x3 blast coverage.
 */
export function selectCandyUfoTargets(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  rng: () => number = Math.random,
  count: number = 3,
): GridPos[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const exclude = new Set<string>();

  // Protect drop-targets, color-bombs, solid blockers, and caged tiles from being overwritten by UFO drops
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const piece = cell.candy;
      if (
        !piece ||
        piece.special === 'drop-target' ||
        piece.special === 'color-bomb' ||
        hasSolidBlocker(cell) ||
        cell.obstacle.cage > 0
      ) {
        exclude.add(posKey(r, c));
      }
    }
  }

  const chosen: GridPos[] = [];
  for (let i = 0; i < count; i++) {
    // Prefer targets at least 2 tiles away from already chosen drop points for wider board coverage
    const spacedExclude = new Set<string>(exclude);
    for (const prev of chosen) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          spacedExclude.add(posKey(prev.row + dr, prev.col + dc));
        }
      }
    }
    const target =
      findPriorityFishTarget(grid, objectives, progress, spacedExclude, rng) ??
      findPriorityFishTarget(grid, objectives, progress, exclude, rng);
    if (target) {
      exclude.add(posKey(target.row, target.col));
      chosen.push(target);
    }
  }
  return chosen;
}

export interface LightningPreview {
  origin: GridPos;
  targets: GridPos[];
  color?: CandyColor;
  combo?: ComboKind;
}

export function previewComboLightningTargets(
  grid: GridCell[][],
  a: GridPos,
  b: GridPos,
  objectives: LevelObjective[],
  progress: Record<string, number>,
  rng: () => number = Math.random,
): LightningPreview | null {
  const candyA = grid[a.row]?.[a.col]?.candy ?? null;
  const candyB = grid[b.row]?.[b.col]?.candy ?? null;
  const combo = detectCombo(candyA, candyB);
  if (!combo || !candyA || !candyB) return null;

  const isLightningCombo =
    combo === 'color-color' ||
    combo === 'color-normal' ||
    combo === 'color-striped' ||
    combo === 'color-wrapped' ||
    combo === 'color-fish';
  if (!isLightningCombo) return null;

  const targetColor: CandyColor =
    candyA.special === 'color-bomb' ? candyB.color : candyA.color;
  const origin: GridPos =
    candyA.special === 'color-bomb' && candyB.special !== 'color-bomb' ? a : b;
  const targets: GridPos[] = [];

  if (combo === 'color-color') {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if ((r === a.row && c === a.col) || (r === b.row && c === b.col)) continue;
        const piece = grid[r][c].candy;
        if (grid[r][c].active && piece && piece.special !== 'drop-target') {
          targets.push({ row: r, col: c });
        }
      }
    }
    return { origin, targets, combo };
  }

  if (combo === 'color-fish') {
    const exclude = new Set<string>([posKey(a.row, a.col), posKey(b.row, b.col)]);
    for (let i = 0; i < 6; i++) {
      const t = findPriorityFishTarget(grid, objectives, progress, exclude, rng);
      if (t) {
        exclude.add(posKey(t.row, t.col));
        targets.push(t);
      }
    }
    return { origin, targets, color: targetColor, combo };
  }

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if ((r === a.row && c === a.col) || (r === b.row && c === b.col)) continue;
      const piece = grid[r][c].candy;
      if (
        grid[r][c].active &&
        piece &&
        piece.special !== 'drop-target' &&
        piece.color === targetColor
      ) {
        targets.push({ row: r, col: c });
      }
    }
  }
  return { origin, targets, color: targetColor, combo };
}

export interface ComboBlastPreview {
  combo: ComboKind;
  cells: GridPos[];
  label: string;
}

/**
 * Computes the exact active board cells that will be struck by a Special+Special
 * (or Color Bomb + Candy) combo swap between `a` and `b` so the board renderer can
 * preview the blast footprint in real time during drag/hover anticipation.
 */
export function computeComboPreviewCells(
  grid: GridCell[][],
  a: GridPos,
  b: GridPos,
): ComboBlastPreview | null {
  if (!areAdjacent(a, b)) return null;
  const cellA = grid[a.row]?.[a.col];
  const cellB = grid[b.row]?.[b.col];
  if (!cellA?.active || !cellB?.active) return null;
  const candyA = cellA.candy;
  const candyB = cellB.candy;
  const combo = detectCombo(candyA, candyB);
  if (!combo || !candyA || !candyB) return null;

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const seen = new Uint8Array(rows * cols);
  const cells: GridPos[] = [];
  const pushCell = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    if (!grid[r]?.[c]?.active) return;
    const idx = r * cols + c;
    if (seen[idx]) return;
    seen[idx] = 1;
    cells.push({ row: r, col: c });
  };

  let label = '★ COMBO';

  if (combo === 'striped-striped' || combo === 'striped-wrapped') {
    const radius = combo === 'striped-striped' ? 0 : 1;
    label = radius ? '★ MEGA 3×3' : '★ CROSS';
    for (let d = -radius; d <= radius; d++) {
      for (const p of collectLaserRayTargets(grid, b.row + d, b.col, 'h')) pushCell(p.row, p.col);
      for (const p of collectLaserRayTargets(grid, b.row, b.col + d, 'v')) pushCell(p.row, p.col);
    }
  } else if (combo === 'wrapped-wrapped') {
    label = '★ 5×5 BLAST';
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        pushCell(b.row + dr, b.col + dc);
      }
    }
  } else if (combo === 'color-color') {
    label = '★ SUPERNOVA';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const { candy, obstacle } = grid[r][c];
        if (hasSolidBlocker(grid[r][c]) || obstacle.cage || (candy && candy.special !== 'drop-target')) {
          pushCell(r, c);
        }
      }
    }
  } else if (
    combo === 'color-normal' ||
    combo === 'color-striped' ||
    combo === 'color-wrapped'
  ) {
    label =
      combo === 'color-striped'
        ? '★ STRIPE STORM'
        : combo === 'color-wrapped'
          ? '★ BOMB STORM'
          : '★ COLOR ZAP';
    const targetColor = candyA.special === 'color-bomb' ? candyB.color : candyA.color;
    pushCell(a.row, a.col);
    pushCell(b.row, b.col);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const piece = grid[r][c].candy;
        if (piece && piece.special !== 'drop-target' && piece.color === targetColor) {
          pushCell(r, c);
        }
      }
    }
  } else {
    // Homing fish choose targets at detonation. Only the two source tiles are certain.
    label = combo === 'color-fish' ? '★ FISH SWARM' :
      combo === 'fish-fish'
        ? '★ FISH TRIO'
        : combo === 'fish-striped'
          ? '★ FISH STRIPE'
          : '★ FISH BLAST';
    pushCell(a.row, a.col);
    pushCell(b.row, b.col);
  }

  return { combo, cells, label };
}

export interface SingleSpecialPreview {
  special: 'striped-h' | 'striped-v' | 'wrapped';
  label: string;
  cells: GridPos[];
}

/**
 * Computes the active board cells that a single Striped or Wrapped candy would blast
 * on double-tap detonation so hovering or selecting it previews its exact footprint.
 */
export function computeSingleSpecialPreviewCells(
  grid: GridCell[][],
  pos: GridPos,
): SingleSpecialPreview | null {
  const cell = grid[pos.row]?.[pos.col];
  if (!cell?.active || !cell.candy) return null;
  const sp = cell.candy.special;
  if (sp !== 'striped-h' && sp !== 'striped-v' && sp !== 'wrapped') return null;

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const seen = new Uint8Array(rows * cols);
  const cells: GridPos[] = [];
  const pushCell = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    if (!grid[r]?.[c]?.active) return;
    const idx = r * cols + c;
    if (seen[idx]) return;
    seen[idx] = 1;
    cells.push({ row: r, col: c });
  };

  if (sp === 'striped-h') {
    for (const p of collectLaserRayTargets(grid, pos.row, pos.col, 'h')) pushCell(p.row, p.col);
    return { special: sp, label: 'ROW ZAP', cells };
  }
  if (sp === 'striped-v') {
    for (const p of collectLaserRayTargets(grid, pos.row, pos.col, 'v')) pushCell(p.row, p.col);
    return { special: sp, label: 'COL ZAP', cells };
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      pushCell(pos.row + dr, pos.col + dc);
    }
  }
  return { special: sp, label: '3×3 BLAST', cells };
}

export interface ResolutionResult {
  pointsEarned: number;
  clearedCount: number;
  effects: ResolutionEffect[];
  objectiveDelta: Record<string, number>;
  feverGain: number;
  pendingFishStrikes?: PendingFishStrike[];
}

const OBSTACLE_SET = new Set<string>(ALL_OBSTACLE_TYPES);

export function matchesSpecialFilter(
  spawned: SpecialType,
  filter?: 'any' | 'striped' | 'wrapped' | 'fish' | 'color-bomb',
): boolean {
  if (
    spawned !== 'striped-h' &&
    spawned !== 'striped-v' &&
    spawned !== 'wrapped' &&
    spawned !== 'fish' &&
    spawned !== 'color-bomb'
  ) {
    return false;
  }
  if (!filter || filter === 'any') return true;
  if (filter === 'striped') return spawned === 'striped-h' || spawned === 'striped-v';
  return spawned === filter;
}

function recordSpecialObjective(
  objectives: LevelObjective[],
  progress: Record<string, number>,
  delta: Record<string, number>,
  effects: ResolutionEffect[],
  spawned: SpecialType,
  row: number,
  col: number,
  color?: CandyColor,
): void {
  for (const obj of objectives) {
    if (obj.kind.type === 'special' && matchesSpecialFilter(spawned, obj.kind.special)) {
      progress[obj.id] = (progress[obj.id] ?? 0) + 1;
      delta[obj.id] = (delta[obj.id] ?? 0) + 1;
      effects.push({
        type: 'objective-fly',
        row,
        col,
        objectiveId: obj.id,
        color: color ?? 'yellow',
        special: spawned !== 'none' ? spawned : undefined,
      });
    }
  }
}

function recordComboObjective(
  objectives: LevelObjective[],
  progress: Record<string, number>,
  delta: Record<string, number>,
  effects: ResolutionEffect[],
  row: number,
  col: number,
  color?: CandyColor,
): void {
  for (const obj of objectives) {
    if (obj.kind.type === 'combo') {
      progress[obj.id] = (progress[obj.id] ?? 0) + 1;
      delta[obj.id] = (delta[obj.id] ?? 0) + 1;
      effects.push({
        type: 'objective-fly',
        row,
        col,
        objectiveId: obj.id,
        color: color ?? 'yellow',
      });
    }
  }
}

function recordObjective(
  objectives: LevelObjective[],
  progress: Record<string, number>,
  delta: Record<string, number>,
  effects: ResolutionEffect[],
  kind: ObstacleType | CandyColor,
  row: number,
  col: number,
  special?: SpecialType,
): void {
  const isObstacle = OBSTACLE_SET.has(kind);
  for (const obj of objectives) {
    const matches =
      (kind === 'ice' && obj.kind.type === 'ice') ||
      (isObstacle && obj.kind.type === 'obstacle' && obj.kind.obstacle === kind) ||
      (!isObstacle && obj.kind.type === 'candy' && obj.kind.color === kind);
    if (matches) {
      progress[obj.id] = (progress[obj.id] ?? 0) + 1;
      delta[obj.id] = (delta[obj.id] ?? 0) + 1;
      effects.push({
        type: 'objective-fly',
        row,
        col,
        objectiveId: obj.id,
        color: obj.kind.type === 'candy' ? obj.kind.color : undefined,
        special: !isObstacle && special && special !== 'none' ? special : undefined,
        obstacle: isObstacle ? (kind as ObstacleType) : undefined,
      });
    }
  }
}

const OBSTACLE_POINTS: Record<ObstacleType, number> = {
  icing: 160,
  nougat: 175,
  meringue: 185,
  truffle: 180,
  peppermint: 195,
  cupcake: 200,
  crystal: 195,
  cage: 170,
  ice: 150,
  chocolate: 140,
  jam: 130,
  bubblegum: 140,
  soda: 150,
  glaze: 160,
};

const OVERLAY_OBSTACLES: ObstacleType[] = [
  'ice',
  'chocolate',
  'jam',
  'bubblegum',
  'soda',
  'glaze',
];

/**
 * Traces a horizontal or vertical Striped Candy laser beam outward in both directions.
 */
function collectLaserRayTargets(
  grid: GridCell[][],
  originRow: number,
  originCol: number,
  axis: 'h' | 'v',
): GridPos[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const out: GridPos[] = [{ row: originRow, col: originCol }];
  const dirs: Array<[number, number]> =
    axis === 'h'
      ? [
          [0, -1],
          [0, 1],
        ]
      : [
          [-1, 0],
          [1, 0],
        ];

  for (const [dr, dc] of dirs) {
    let r = originRow + dr;
    let c = originCol + dc;
    while (r >= 0 && r < rows && c >= 0 && c < cols) {
      const cell = grid[r][c];
      if (cell.active) {
        out.push({ row: r, col: c });
      }
      r += dr;
      c += dc;
    }
  }
  return out;
}

const SPLASH_PRIORITY: ObstacleType[] = [
  'icing', 'nougat', 'meringue', 'truffle', 'peppermint', 'cupcake', 'crystal',
  'cage', 'chocolate', 'ice', 'bubblegum', 'glaze', 'jam',
];
const SPLASH_DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]] as const;

export function findSodaSplashTarget(
  grid: GridCell[][], row: number, col: number, processed: ReadonlySet<string>,
): (GridPos & { obstacle: ObstacleType }) | null {
  for (const obstacle of SPLASH_PRIORITY) {
    for (const [dr, dc] of SPLASH_DIRS) {
      const cell = grid[row + dr]?.[col + dc];
      if (cell?.active && cell.obstacle[obstacle] > 0 && !processed.has(posKey(cell.row, cell.col))) {
        return { row: cell.row, col: cell.col, obstacle };
      }
    }
  }
  return null;
}

/** A blocker that leaves something behind on its last hit, so that breaking it is worth a detour. */
export const BLOCKER_REWARDS: Partial<Record<ObstacleType, 'wrapped' | 'striped' | 'fish' | 'shatter' | 'fever'>> = {
  cupcake: 'wrapped',
  peppermint: 'striped',
  meringue: 'fish',
  crystal: 'shatter',
  truffle: 'fever',
};

/** Fever a Gold Truffle gives when it breaks, out of 100. */
const TRUFFLE_FEVER = 8;

/** Puts the special candy a broken blocker held on its square. */
function leaveBlockerCandy(
  grid: GridCell[][], row: number, col: number, obstacle: ObstacleType, rng: () => number,
): void {
  const reward = BLOCKER_REWARDS[obstacle];
  if (reward !== 'wrapped' && reward !== 'striped' && reward !== 'fish') return;
  // Only a color already in play: the level may use four of them.
  const colors = [...new Set(
    grid.flat().flatMap(({ active, candy }) =>
      active && candy && candy.special !== 'drop-target' && candy.special !== 'color-bomb' ? [candy.color] : [],
    ),
  )];
  if (colors.length === 0) return;
  const special = reward !== 'striped' ? reward : rng() < 0.5 ? 'striped-h' : 'striped-v';
  const candy = makeCandy(colors[Math.floor(rng() * colors.length)], row, col, special);
  candy.scaleX = 1.35;
  candy.scaleY = 1.35;
  grid[row][col].candy = candy;
}

function clearCellsWithChain(
  grid: GridCell[][],
  initialQueue: GridPos[],
  protectedKeys: Set<string>,
  objectives: LevelObjective[],
  progress: Record<string, number>,
  cascade: number,
  feverMultiplier: number,
  rng: () => number,
  effects: ResolutionEffect[],
  objectiveDelta: Record<string, number>,
  pendingFishStrikes?: PendingFishStrike[],
): { points: number; cleared: number; bonusFever: number } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const processed = new Set<string>();
  const reservedFishKeys = new Set<string>();
  if (pendingFishStrikes) {
    for (const strike of pendingFishStrikes) {
      reservedFishKeys.add(posKey(strike.targetRow, strike.targetCol));
    }
  }
  const queue: GridPos[] = [...initialQueue];
  let cleared = 0;
  let points = 0;
  let bonusFever = 0;
  const cascadeMult = 1 + (cascade - 1) * 0.35;

  const enqueue = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    if (!grid[r][c].active) return;
    const k = posKey(r, c);
    if (!processed.has(k)) {
      queue.push({ row: r, col: c });
    }
  };

  /** Nougat is one slab: where a piece breaks out, each piece touching it cracks. */
  const crackNougatAround = (r: number, c: number) => {
    for (const [dr, dc] of SPLASH_DIRS) {
      if (grid[r + dr]?.[c + dc]?.obstacle.nougat > 0) enqueue(r + dr, c + dc);
    }
  };

  /** Rock Candy bursts into shards that hit the four squares around it. */
  const shatterAround = (r: number, c: number) => {
    for (const [dr, dc] of SPLASH_DIRS) enqueue(r + dr, c + dc);
  };

  /** What a blocker does on its last hit. */
  const rewardBroken = (obstacle: ObstacleType, r: number, c: number) => {
    leaveBlockerCandy(grid, r, c, obstacle, rng);
    if (obstacle === 'nougat') crackNougatAround(r, c);
    if (BLOCKER_REWARDS[obstacle] === 'shatter') shatterAround(r, c);
    if (BLOCKER_REWARDS[obstacle] === 'fever') bonusFever += TRUFFLE_FEVER;
  };

  while (queue.length > 0) {
    const { row, col } = queue.shift()!;
    const key = posKey(row, col);
    if (processed.has(key)) continue;
    processed.add(key);

    const cell = grid[row]?.[col];
    if (!cell || !cell.active) continue;

    // 1. Solid Multi-Layer Frost-Like Blockers (icing, glacier, marshmallow, caramel, nougat, meringue):
    // takes 1 HP damage and stops here (no candy inside)
    const solidFrost = getSolidFrostObstacle(cell);
    if (solidFrost) {
      cell.obstacle[solidFrost] = Math.max(0, cell.obstacle[solidFrost] - 1);
      points += Math.round(OBSTACLE_POINTS[solidFrost] * cascadeMult * feverMultiplier);
      cleared++;
      effects.push({
        type: 'obstacle-hit',
        row,
        col,
        damagedObstacle: solidFrost,
        remainingLayers: cell.obstacle[solidFrost],
      });
      if (cell.obstacle[solidFrost] === 0) {
        recordObjective(objectives, progress, objectiveDelta, effects, solidFrost, row, col);
        rewardBroken(solidFrost, row, col);
      }
      continue;
    }

    // 2. Licorice Lock Cage (cage): breaks the X-cage and frees the candy or Gummi Dragon intact!
    if (cell.obstacle.cage > 0) {
      cell.obstacle.cage = Math.max(0, cell.obstacle.cage - 1);
      points += Math.round(OBSTACLE_POINTS.cage * cascadeMult * feverMultiplier);
      cleared++;
      effects.push({
        type: 'obstacle-hit',
        row,
        col,
        damagedObstacle: 'cage',
        remainingLayers: cell.obstacle.cage,
      });
      if (cell.obstacle.cage === 0) {
        recordObjective(objectives, progress, objectiveDelta, effects, 'cage', row, col);
      }
      continue;
    }

    // 3. Damage overlay/underlay obstacles on cleared cell
    for (const obs of OVERLAY_OBSTACLES) {
      if (cell.obstacle[obs] > 0) {
        cell.obstacle[obs] = Math.max(0, cell.obstacle[obs] - 1);
        points += Math.round(OBSTACLE_POINTS[obs] * cascadeMult * feverMultiplier);
        effects.push({
          type: 'obstacle-hit',
          row,
          col,
          damagedObstacle: obs,
          remainingLayers: cell.obstacle[obs],
        });
        if (cell.obstacle[obs] === 0) {
          recordObjective(objectives, progress, objectiveDelta, effects, obs, row, col);
          // Signature underlay Fever surges
          if (obs === 'jam' || obs === 'glaze') {
            bonusFever += 6;
          }
          // Signature Fizzy Soda mechanic: splashes 1 adjacent obstacle tile with fizz damage!
          if (obs === 'soda') {
            const splash = findSodaSplashTarget(grid, row, col, processed);
            if (splash) {
              const { row: nr, col: nc, obstacle: targetObs } = splash;
              const nCell = grid[nr][nc];
              nCell.obstacle[targetObs] = Math.max(0, nCell.obstacle[targetObs] - 1);
              points += Math.round(OBSTACLE_POINTS[targetObs] * cascadeMult * feverMultiplier);
              effects.push({
                type: 'explosion',
                row: nr,
                col: nc,
                color: 'blue',
                radius: 0.9,
              });
              effects.push({
                type: 'obstacle-hit',
                row: nr,
                col: nc,
                damagedObstacle: targetObs,
                splashFrom: { row, col },
                remainingLayers: nCell.obstacle[targetObs],
              });
              if (nCell.obstacle[targetObs] === 0) {
                recordObjective(objectives, progress, objectiveDelta, effects, targetObs, nr, nc);
                rewardBroken(targetObs, nr, nc);
              }
            }
          }
        }
      }
    }

    if (protectedKeys.has(key)) continue;

    const candy = cell.candy;
    if (!candy) continue;

    // Falling-down target obstacles cannot be destroyed by matches/lasers/explosions
    if (candy.special === 'drop-target') continue;

    // Endless Rush Tumbling Caramel-Lock Candy: first hit cracks the golden shell and frees the candy intact!
    if (candy.rushObstacle === 'caramel') {
      candy.rushObstacle = undefined;
      candy.scaleX = 1.32;
      candy.scaleY = 0.78;
      points += Math.round(280 * cascadeMult * feverMultiplier);
      bonusFever += 4;
      cleared++;
      effects.push({
        type: 'obstacle-hit',
        row,
        col,
        damagedObstacle: 'truffle',
        remainingLayers: 0,
        rushObstacleCleared: 'caramel',
      });
      continue;
    }

    // Endless Rush Tumbling Frost-Shell Candy: shatters crystal shell for bonus points & time refund, then clears candy
    if (candy.rushObstacle === 'frost') {
      candy.rushObstacle = undefined;
      points += Math.round(200 * cascadeMult * feverMultiplier);
      bonusFever += 3;
      effects.push({
        type: 'obstacle-hit',
        row,
        col,
        damagedObstacle: 'ice',
        remainingLayers: 0,
        rushObstacleCleared: 'frost',
      });
    }

    // Mystery Candy bursts open into a surprise Special Candy right on its tile!
    if (candy.special === 'mystery') {
      const revealedSpecial = rollMysterySpecial(rng);
      const revealedPiece = makeCandy(candy.color, row, col, revealedSpecial);
      revealedPiece.scaleX = 1.48;
      revealedPiece.scaleY = 0.72;
      cell.candy = revealedPiece;
      cleared++;
      const earned = Math.round(250 * cascadeMult * feverMultiplier);
      points += earned;

      effects.push({
        type: 'mystery-reveal',
        row,
        col,
        color: candy.color,
        revealedSpecial,
        points: earned,
      });
      if (revealedSpecial === 'color-bomb') {
        effects.push({
          type: 'color-bomb-spawn',
          row,
          col,
          color: candy.color,
        });
      }
      recordObjective(objectives, progress, objectiveDelta, effects, candy.color, row, col, revealedSpecial);
      recordSpecialObjective(
        objectives,
        progress,
        objectiveDelta,
        effects,
        revealedSpecial,
        row,
        col,
        candy.color,
      );
      continue;
    }

    cell.candy = null;
    cleared++;
    const basePts = candy.special !== 'none' ? 180 : 60;
    const earned = Math.round(basePts * cascadeMult * feverMultiplier);
    points += earned;

    effects.push({
      type: 'clear',
      row,
      col,
      color: candy.color,
      points: earned,
    });

    recordObjective(objectives, progress, objectiveDelta, effects, candy.color, row, col, candy.special);

    // Chain-trigger specials!
    if (candy.special === 'striped-h') {
      effects.push({ type: 'laser-h', row, col, color: candy.color });
      for (const t of collectLaserRayTargets(grid, row, col, 'h')) enqueue(t.row, t.col);
    } else if (candy.special === 'striped-v') {
      effects.push({ type: 'laser-v', row, col, color: candy.color });
      for (const t of collectLaserRayTargets(grid, row, col, 'v')) enqueue(t.row, t.col);
    } else if (candy.special === 'wrapped') {
      effects.push({ type: 'explosion', row, col, color: candy.color, radius: 1.7 });
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          enqueue(row + dr, col + dc);
        }
      }
    } else if (candy.special === 'fish') {
      const exclude = new Set<string>([...processed, ...reservedFishKeys]);
      const target = findPriorityFishTarget(grid, objectives, progress, exclude, rng);
      if (target) {
        effects.push({
          type: 'fish-launch',
          row,
          col,
          targetRow: target.row,
          targetCol: target.col,
          color: candy.color,
        });
        if (pendingFishStrikes) {
          reservedFishKeys.add(posKey(target.row, target.col));
          pendingFishStrikes.push({
            fromRow: row,
            fromCol: col,
            targetRow: target.row,
            targetCol: target.col,
            color: candy.color,
            payload: 'normal',
          });
        } else {
          enqueue(target.row, target.col);
        }
      }
    } else if (candy.special === 'color-bomb') {
      // Pick most abundant color on board
      const counts = new Map<CandyColor, GridPos[]>();
      for (let r2 = 0; r2 < rows; r2++) {
        for (let c2 = 0; c2 < cols; c2++) {
          const p = grid[r2][c2].candy;
          if (grid[r2][c2].active && p && p.special !== 'drop-target') {
            const list = counts.get(p.color) ?? [];
            list.push({ row: r2, col: c2 });
            counts.set(p.color, list);
          }
        }
      }
      let bestList: GridPos[] = [];
      for (const list of counts.values()) {
        if (list.length > bestList.length) bestList = list;
      }
      if (bestList.length > 0) {
        effects.push({ type: 'lightning', row, col, targets: bestList, source: 'color-bomb' });
        for (const t of bestList) enqueue(t.row, t.col);
      }
    }
  }

  return { points, cleared, bonusFever };
}

export function takesAdjacentHit(cell: GridCell): boolean {
  return hasSolidFrostBlocker(cell) ||
    cell.candy?.rushObstacle === 'caramel' ||
    (cell.obstacle.cage > 0 && cell.candy?.special === 'drop-target');
}

export function resolveMatches(
  grid: GridCell[][],
  matches: MatchGroup[],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  cascade: number,
  feverMultiplier: number,
  rng: () => number = Math.random,
  deferFishImpact = false,
): ResolutionResult {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const effects: ResolutionEffect[] = [];
  const objectiveDelta: Record<string, number> = {};
  const protectedKeys = new Set<string>();
  const cellsToClear: GridPos[] = [];
  const matchedKeySet = new Set<string>();
  const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;

  for (const group of matches) {
    if (group.spawnSpecial !== 'none') {
      protectedKeys.add(posKey(group.spawnPos.row, group.spawnPos.col));
    }
    for (const p of group.cells) {
      cellsToClear.push(p);
      matchedKeySet.add(posKey(p.row, p.col));
    }
  }

  // Orthogonally adjacent matches damage solid Frosting (icing), Licorice Swirls, caged Gummi Dragons,
  // and elastically pop Bubblegum bubbles (freeing the candy inside without destroying it)!
  const adjacentBlockerKeys = new Set<string>();
  const adjacentBubblegumKeys = new Set<string>();
  const orthoDirs: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  let adjacentBubblegumPoints = 0;
  const cascadeMult = 1 + (cascade - 1) * 0.35;
  for (const group of matches) {
    for (const p of group.cells) {
      for (const [dr, dc] of orthoDirs) {
        const nr = p.row + dr;
        const nc = p.col + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nKey = posKey(nr, nc);
        if (matchedKeySet.has(nKey)) continue;
        const nCell = grid[nr][nc];
        if (!nCell.active) continue;
        if (takesAdjacentHit(nCell) && !adjacentBlockerKeys.has(nKey)) {
          adjacentBlockerKeys.add(nKey);
          cellsToClear.push({ row: nr, col: nc });
        } else if (nCell.obstacle.bubblegum > 0 && !adjacentBubblegumKeys.has(nKey)) {
          adjacentBubblegumKeys.add(nKey);
          nCell.obstacle.bubblegum = Math.max(0, nCell.obstacle.bubblegum - 1);
          adjacentBubblegumPoints += Math.round(
            OBSTACLE_POINTS.bubblegum * cascadeMult * feverMultiplier,
          );
          effects.push({
            type: 'obstacle-hit',
            row: nr,
            col: nc,
            damagedObstacle: 'bubblegum',
            remainingLayers: nCell.obstacle.bubblegum,
          });
          if (nCell.obstacle.bubblegum === 0) {
            recordObjective(objectives, progress, objectiveDelta, effects, 'bubblegum', nr, nc);
          }
        }
      }
    }
  }

  // Trigger any existing special located on a spawnPos BEFORE replacing it
  for (const group of matches) {
    if (group.spawnSpecial !== 'none') {
      const existing = grid[group.spawnPos.row][group.spawnPos.col].candy;
      if (existing && existing.special !== 'none') {
        // Temporarily unprotect so its special triggers, then we place new special
        protectedKeys.delete(posKey(group.spawnPos.row, group.spawnPos.col));
      }
    }
  }

  const { points, cleared, bonusFever } = clearCellsWithChain(
    grid,
    cellsToClear,
    protectedKeys,
    objectives,
    progress,
    cascade,
    feverMultiplier,
    rng,
    effects,
    objectiveDelta,
    pendingFishStrikes,
  );

  // Spawn earned special candies
  let bonusPoints = 0;
  for (const group of matches) {
    if (group.spawnSpecial !== 'none') {
      const { row, col } = group.spawnPos;
      const priorCoat = grid[row][col].candy?.rushObstacle;
      if (priorCoat) {
        bonusPoints += Math.round(220 * cascadeMult * feverMultiplier);
        effects.push({
          type: 'obstacle-hit',
          row,
          col,
          damagedObstacle: priorCoat === 'caramel' ? 'truffle' : 'ice',
          remainingLayers: 0,
          rushObstacleCleared: priorCoat,
        });
      }
      grid[row][col].candy = makeCandy(group.color, row, col, group.spawnSpecial);
      if (group.spawnSpecial === 'color-bomb') {
        grid[row][col].candy!.scaleX = 1.48;
        grid[row][col].candy!.scaleY = 0.72;
        effects.push({ type: 'color-bomb-spawn', row, col, color: group.color });
      } else {
        grid[row][col].candy!.scaleX = 1.35;
        grid[row][col].candy!.scaleY = 1.35;
      }
      recordSpecialObjective(
        objectives,
        progress,
        objectiveDelta,
        effects,
        group.spawnSpecial,
        row,
        col,
        group.color,
      );
      bonusPoints += group.spawnSpecial === 'color-bomb' ? 350 : 180;
    }
  }

  // Floating candy-tinted score popup(s) anchored at each match cluster center
  const totalPoints = points + bonusPoints + adjacentBubblegumPoints;
  if (matches.length > 0 && totalPoints > 0) {
    if (matches.length === 1) {
      const anchor = matches[0].spawnPos;
      effects.push({
        type: 'popup',
        row: anchor.row,
        col: anchor.col,
        color: matches[0].color,
        points: totalPoints,
        cascade,
        text: `+${totalPoints}`,
      });
    } else {
      const totalCells = matches.reduce((sum, g) => sum + Math.max(1, g.cells.length), 0);
      let remaining = totalPoints;
      for (let mi = 0; mi < matches.length; mi++) {
        const group = matches[mi];
        const share =
          mi === matches.length - 1
            ? remaining
            : Math.max(
                10,
                Math.round((totalPoints * Math.max(1, group.cells.length)) / totalCells),
              );
        const clampedShare = Math.min(remaining, share);
        remaining -= clampedShare;
        if (clampedShare <= 0) continue;
        effects.push({
          type: 'popup',
          row: group.spawnPos.row,
          col: group.spawnPos.col,
          color: group.color,
          points: clampedShare,
          cascade,
          text: `+${clampedShare}`,
        });
      }
    }
  }

  return {
    pointsEarned: totalPoints,
    clearedCount: cleared,
    effects,
    objectiveDelta,
    feverGain: Math.min(42, 8 + cleared * 2 + cascade * 4 + bonusFever),
    pendingFishStrikes: pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
  };
}

export function resolveCombo(
  grid: GridCell[][],
  a: GridPos,
  b: GridPos,
  objectives: LevelObjective[],
  progress: Record<string, number>,
  cascade: number,
  feverMultiplier: number,
  rng: () => number = Math.random,
  deferFishImpact = false,
): ResolutionResult {
  const candyA = grid[a.row][a.col].candy;
  const candyB = grid[b.row][b.col].candy;
  const combo = detectCombo(candyA, candyB);
  const effects: ResolutionEffect[] = [];
  const objectiveDelta: Record<string, number> = {};
  const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;

  if (!combo || !candyA || !candyB) {
    return { pointsEarned: 0, clearedCount: 0, effects, objectiveDelta, feverGain: 0 };
  }

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const center = b; // Focus blast at destination cell
  const targets: GridPos[] = [a, b];

  // Clear the two combo source specials directly so they don't recursively misfire
  const targetColor: CandyColor =
    candyA.special === 'color-bomb' ? candyB.color : candyA.color;

  grid[a.row][a.col].candy = null;
  grid[b.row][b.col].candy = null;

  let comboBonus = 400;

  if (combo === 'color-color') {
    // Prismatic Board Wipe! Hits all candies, solid frosting, licorice, and cages!
    comboBonus = 2500;
    const allTargets: GridPos[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (!cell.active) continue;
        const piece = cell.candy;
        if (
          hasSolidBlocker(cell) ||
          cell.obstacle.cage > 0 ||
          (piece && piece.special !== 'drop-target')
        ) {
          allTargets.push({ row: r, col: c });
          targets.push({ row: r, col: c });
        }
      }
    }
    effects.push({ type: 'lightning', row: center.row, col: center.col, targets: allTargets, source: 'color-bomb' });
  } else if (combo === 'color-normal') {
    comboBonus = 850;
    const zapTargets: GridPos[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const piece = grid[r][c].candy;
        if (
          grid[r][c].active &&
          piece &&
          piece.special !== 'drop-target' &&
          piece.color === targetColor
        ) {
          zapTargets.push({ row: r, col: c });
          targets.push({ row: r, col: c });
        }
      }
    }
    effects.push({
      type: 'lightning',
      row: center.row,
      col: center.col,
      targets: zapTargets,
      color: targetColor,
      source: 'color-bomb',
    });
  } else if (combo === 'color-striped') {
    comboBonus = 1500;
    const zapTargets: GridPos[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const piece = grid[r][c].candy;
        if (
          grid[r][c].active &&
          piece &&
          piece.special !== 'drop-target' &&
          piece.color === targetColor
        ) {
          piece.special = rng() < 0.5 ? 'striped-h' : 'striped-v';
          zapTargets.push({ row: r, col: c });
          targets.push({ row: r, col: c });
        }
      }
    }
    effects.push({
      type: 'lightning',
      row: center.row,
      col: center.col,
      targets: zapTargets,
      color: targetColor,
      source: 'color-bomb',
    });
  } else if (combo === 'color-wrapped') {
    comboBonus = 1600;
    const zapTargets: GridPos[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const piece = grid[r][c].candy;
        if (
          grid[r][c].active &&
          piece &&
          piece.special !== 'drop-target' &&
          piece.color === targetColor
        ) {
          piece.special = 'wrapped';
          zapTargets.push({ row: r, col: c });
          targets.push({ row: r, col: c });
        }
      }
    }
    effects.push({
      type: 'lightning',
      row: center.row,
      col: center.col,
      targets: zapTargets,
      color: targetColor,
      source: 'color-bomb',
    });
  } else if (combo === 'color-fish') {
    comboBonus = 1400;
    const zapTargets: GridPos[] = [];
    const exclude = new Set<string>([posKey(a.row, a.col), posKey(b.row, b.col)]);
    for (let i = 0; i < 6; i++) {
      const t = findPriorityFishTarget(grid, objectives, progress, exclude, rng);
      if (t) {
        exclude.add(posKey(t.row, t.col));
        zapTargets.push(t);
        effects.push({
          type: 'fish-launch',
          row: center.row,
          col: center.col,
          targetRow: t.row,
          targetCol: t.col,
          color: targetColor,
        });
        if (pendingFishStrikes) {
          pendingFishStrikes.push({
            fromRow: center.row,
            fromCol: center.col,
            targetRow: t.row,
            targetCol: t.col,
            color: targetColor,
            payload: 'normal',
          });
        } else {
          targets.push(t);
        }
      }
    }
    effects.push({ type: 'lightning', row: center.row, col: center.col, targets: zapTargets, source: 'color-bomb' });
  } else if (combo === 'striped-striped') {
    comboBonus = 750;
    const hColor =
      candyA.special === 'striped-h' && candyB.special !== 'striped-h'
        ? candyA.color
        : candyB.special === 'striped-h' && candyA.special !== 'striped-h'
          ? candyB.color
          : candyA.color;
    const vColor =
      candyA.special === 'striped-v' && candyB.special !== 'striped-v'
        ? candyA.color
        : candyB.special === 'striped-v' && candyA.special !== 'striped-v'
          ? candyB.color
          : candyB.color;
    effects.push({ type: 'laser-h', row: center.row, col: center.col, color: hColor });
    effects.push({ type: 'laser-v', row: center.row, col: center.col, color: vColor });
    for (const t of collectLaserRayTargets(grid, center.row, center.col, 'h')) targets.push(t);
    for (const t of collectLaserRayTargets(grid, center.row, center.col, 'v')) targets.push(t);
  } else if (combo === 'striped-wrapped') {
    comboBonus = 1200;
    for (let d = -1; d <= 1; d++) {
      const rr = center.row + d;
      const cc = center.col + d;
      if (rr >= 0 && rr < rows) {
        effects.push({ type: 'laser-h', row: rr, col: center.col, color: targetColor });
        for (const t of collectLaserRayTargets(grid, rr, center.col, 'h')) targets.push(t);
      }
      if (cc >= 0 && cc < cols) {
        effects.push({ type: 'laser-v', row: center.row, col: cc, color: targetColor });
        for (const t of collectLaserRayTargets(grid, center.row, cc, 'v')) targets.push(t);
      }
    }
  } else if (combo === 'wrapped-wrapped') {
    comboBonus = 1100;
    effects.push({
      type: 'explosion',
      row: center.row,
      col: center.col,
      color: targetColor,
      radius: 2.8,
    });
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        targets.push({ row: center.row + dr, col: center.col + dc });
      }
    }
  } else if (combo === 'fish-striped' || combo === 'fish-wrapped' || combo === 'fish-fish') {
    comboBonus = 950;
    const fishCount = combo === 'fish-fish' ? 3 : 2;
    const exclude = new Set<string>([posKey(a.row, a.col), posKey(b.row, b.col)]);
    for (let i = 0; i < fishCount; i++) {
      const t = findPriorityFishTarget(grid, objectives, progress, exclude, rng);
      if (!t) continue;
      exclude.add(posKey(t.row, t.col));
      effects.push({
        type: 'fish-launch',
        row: center.row,
        col: center.col,
        targetRow: t.row,
        targetCol: t.col,
        color: targetColor,
      });
      if (pendingFishStrikes) {
        const payload: PendingFishStrike['payload'] =
          combo === 'fish-striped'
            ? i % 2 === 0
              ? 'laser-h'
              : 'laser-v'
            : combo === 'fish-wrapped'
              ? 'wrapped'
              : 'normal';
        pendingFishStrikes.push({
          fromRow: center.row,
          fromCol: center.col,
          targetRow: t.row,
          targetCol: t.col,
          color: targetColor,
          payload,
        });
      } else {
        targets.push(t);
        if (combo === 'fish-striped') {
          if (i % 2 === 0) {
            effects.push({ type: 'laser-h', row: t.row, col: t.col, color: targetColor });
            for (const lt of collectLaserRayTargets(grid, t.row, t.col, 'h')) targets.push(lt);
          } else {
            effects.push({ type: 'laser-v', row: t.row, col: t.col, color: targetColor });
            for (const lt of collectLaserRayTargets(grid, t.row, t.col, 'v')) targets.push(lt);
          }
        } else if (combo === 'fish-wrapped') {
          effects.push({ type: 'explosion', row: t.row, col: t.col, color: targetColor, radius: 1.7 });
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              targets.push({ row: t.row + dr, col: t.col + dc });
            }
          }
        }
      }
    }
  }

  const { points, cleared, bonusFever } = clearCellsWithChain(
    grid,
    targets,
    new Set(),
    objectives,
    progress,
    cascade,
    feverMultiplier,
    rng,
    effects,
    objectiveDelta,
    pendingFishStrikes,
  );

  recordComboObjective(objectives, progress, objectiveDelta, effects, center.row, center.col, targetColor);

  // `points` already includes the fever multiplier, so only the flat bonus still needs it.
  const totalPoints = points + Math.round(comboBonus * feverMultiplier);
  effects.push({
    type: 'popup',
    row: center.row,
    col: center.col,
    color: targetColor,
    points: totalPoints,
    cascade,
    text: `+${totalPoints}`,
  });

  return {
    pointsEarned: totalPoints,
    clearedCount: cleared + 2,
    effects,
    objectiveDelta,
    feverGain: Math.min(45, 32 + bonusFever),
    pendingFishStrikes: pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
  };
}

/**
 * Resolves one or more swimming Swedish Fish arriving at their target items,
 * causing each hit item to explode with shockwave/particles/payload right AFTER impact.
 */
export function resolveFishStrikes(
  grid: GridCell[][],
  strikes: PendingFishStrike[],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  cascade: number,
  feverMultiplier: number,
  rng: () => number = Math.random,
  deferNestedFish = true,
): ResolutionResult {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const effects: ResolutionEffect[] = [];
  const objectiveDelta: Record<string, number> = {};
  const targets: GridPos[] = [];
  const nestedFishStrikes: PendingFishStrike[] | undefined = deferNestedFish ? [] : undefined;

  for (const strike of strikes) {
    const tr = strike.targetRow;
    const tc = strike.targetCol;
    if (tr < 0 || tr >= rows || tc < 0 || tc >= cols) continue;
    const cellColor = grid[tr][tc].candy?.color ?? strike.color;
    targets.push({ row: tr, col: tc });

    // Every fish impact triggers an immediate crisp item explosion at the hit target!
    effects.push({
      type: 'explosion',
      row: tr,
      col: tc,
      color: cellColor,
      radius: strike.payload === 'wrapped' ? 1.85 : 1.28,
    });

    if (strike.payload === 'laser-h') {
      effects.push({ type: 'laser-h', row: tr, col: tc, color: strike.color });
      for (const lt of collectLaserRayTargets(grid, tr, tc, 'h')) targets.push(lt);
    } else if (strike.payload === 'laser-v') {
      effects.push({ type: 'laser-v', row: tr, col: tc, color: strike.color });
      for (const lt of collectLaserRayTargets(grid, tr, tc, 'v')) targets.push(lt);
    } else if (strike.payload === 'wrapped') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          targets.push({ row: tr + dr, col: tc + dc });
        }
      }
    }
  }

  const { points, cleared } = clearCellsWithChain(
    grid,
    targets,
    new Set(),
    objectives,
    progress,
    cascade,
    feverMultiplier,
    rng,
    effects,
    objectiveDelta,
    nestedFishStrikes,
  );

  const bonus = strikes.length * 120;
  // `points` already includes the fever multiplier, so only the flat bonus still needs it.
  const totalPoints = points + Math.round(bonus * feverMultiplier);
  if (strikes.length > 0 && totalPoints > 0) {
    const anchor = strikes[0];
    effects.push({
      type: 'popup',
      row: anchor.targetRow,
      col: anchor.targetCol,
      color: anchor.color,
      points: totalPoints,
      cascade,
      text: `+${totalPoints}`,
    });
  }

  return {
    pointsEarned: totalPoints,
    clearedCount: cleared,
    effects,
    objectiveDelta,
    feverGain: Math.min(24, 6 + cleared * 2),
    pendingFishStrikes: nestedFishStrikes && nestedFishStrikes.length > 0 ? nestedFishStrikes : undefined,
  };
}

/**
 * Collects any falling-down target obstacles ('drop-target') that have reached
 * the bottom-most active exit row of their column, awarding points and updating
 * `{ type: 'drop' }` level objectives.
 */
export function resolveDropTargets(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  cascade: number,
  feverMultiplier: number,
  exitCols?: number[],
): ResolutionResult {
  const cols = grid[0]?.length ?? 0;
  const bottomActiveRows = computeBottomActiveRows(grid);
  const exitSet = exitCols && exitCols.length > 0 ? new Set(exitCols) : null;
  const effects: ResolutionEffect[] = [];
  const objectiveDelta: Record<string, number> = {};
  const cascadeMult = 1 + (cascade - 1) * 0.35;
  let pointsEarned = 0;
  let clearedCount = 0;

  for (let c = 0; c < cols; c++) {
    if (exitSet && !exitSet.has(c)) continue;
    const exitRow = bottomActiveRows[c];
    if (exitRow < 0) continue;
    const cell = grid[exitRow]?.[c];
    if (!cell?.active || !cell.candy || cell.candy.special !== 'drop-target') continue;
    // Locked Gummi Dragons cannot escape until their cage is shattered!
    if (cell.obstacle.cage > 0) continue;

    cell.candy = null;
    clearedCount++;
    const earned = Math.round(500 * cascadeMult * feverMultiplier);
    pointsEarned += earned;

    effects.push({
      type: 'explosion',
      row: exitRow,
      col: c,
      color: 'yellow',
      radius: 1.45,
    });
    effects.push({
      type: 'popup',
      row: exitRow,
      col: c,
      color: 'yellow',
      points: earned,
      cascade,
      text: `+${earned}`,
    });

    for (const obj of objectives) {
      if (obj.kind.type === 'drop') {
        progress[obj.id] = (progress[obj.id] ?? 0) + 1;
        objectiveDelta[obj.id] = (objectiveDelta[obj.id] ?? 0) + 1;
        effects.push({
          type: 'objective-fly',
          row: exitRow,
          col: c,
          objectiveId: obj.id,
          color: 'yellow',
          dropTarget: true,
        });
      }
    }
  }

  return {
    pointsEarned,
    clearedCount,
    effects,
    objectiveDelta,
    feverGain: clearedCount * 14,
  };
}

export function applyGravityAndRefill(
  grid: GridCell[][],
  level: LevelConfig,
  rng: () => number = Math.random,
  objectives?: LevelObjective[],
  progress?: Record<string, number>,
  dispenserState?: Record<number, number>,
  rushTumbleConfig?: RushTumbleSpawnConfig,
  trace?: FallTrace,
): boolean {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  let moved = false;
  const topActiveRows = computeTopActiveRows(grid);
  const topEmptyCols: Array<{ col: number; row: number }> = [];
  const topEmptySeen = new Set<string>();
  const spawnCountsPerCol = new Array<number>(cols).fill(0);
  let currentRushObstacles = rushTumbleConfig ? countRushTumblingObstacles(grid) : 0;

  const moveFallable = (fromR: number, fromC: number, toR: number, toC: number): void => {
    const src = grid[fromR][fromC];
    const dst = grid[toR][toC];
    if (src.candy) {
      dst.candy = src.candy;
      src.candy = null;
      dst.candy.row = toR;
      dst.candy.col = toC;
      trace?.move(dst.candy.id, fromR, fromC, toR, toC);
    }
    moved = true;
  };

  void dispenserState;

  const spawnAtCell = (r: number, c: number): void => {
    spawnCountsPerCol[c]++;
    const topR = topActiveRows[c] >= 0 ? topActiveRows[c] : 0;
    const startY = topR - spawnCountsPerCol[c] * 1.05;

    if (
      rushTumbleConfig &&
      currentRushObstacles < rushTumbleConfig.maxOnBoard &&
      rng() < rushTumbleConfig.spawnChance
    ) {
      const kind = pickRushTumblingObstacle(rushTumbleConfig, rng);
      currentRushObstacles += 1;
      const color = level.colors[Math.floor(rng() * level.colors.length)];
      const armored = makeCandy(color, r, c, 'none', startY);
      armored.rushObstacle = kind;
      grid[r][c].candy = armored;
      trace?.spawn(armored.id, startY, topR, r, c);
      moved = true;
      return;
    }

    const color = level.colors[Math.floor(rng() * level.colors.length)];
    const fresh = makeCandy(color, r, c, 'none', startY);
    grid[r][c].candy = fresh;
    trace?.spawn(fresh.id, startY, topR, r, c);
    moved = true;
  };

  const portals = level.portals;
  let portalPasses = portals?.length ? 10 : 0;

  /** Whether the next pass fills this empty cell from straight above, by a fall or from the top. */
  const fillsFromAbove = (r: number, c: number, portalsRoute: boolean): boolean => {
    for (let sr = r - 1; sr >= topActiveRows[c]; sr--) {
      const cell = grid[sr][c];
      if (!cell.active) {
        if (portalsRoute) return false;
        continue;
      }
      if (isSolidBarrier(cell)) return false;
      if (!isEmptyOpenCell(cell)) return isCellFallable(cell);
    }
    return true;
  };

  // Iterative gravity settlement: vertical fall -> warp portals -> top refill -> diagonal slide under solid frosting/cages/voids
  const maxPasses = rows * cols + 8;
  for (let pass = 0; pass < maxPasses; pass++) {
    let passChanged = false;
    const preferPortals = pass < portalPasses;

    // 1. Vertical fall (skips inactive void gaps unless a Warp Portal routes across them, blocked by solid icing or cages)
    for (let c = 0; c < cols; c++) {
      for (let r = rows - 1; r >= 0; r--) {
        if (!isEmptyOpenCell(grid[r][c])) continue;
        for (let sr = r - 1; sr >= 0; sr--) {
          const srcCell = grid[sr][c];
          if (!srcCell.active) {
            if (preferPortals) break;
            continue;
          }
          if (isSolidBarrier(srcCell)) break;
          if (isCellFallable(srcCell)) {
            moveFallable(sr, c, r, c);
            passChanged = true;
            break;
          }
        }
      }
    }

    // 1b. Warp Portal teleportation (warps falling candies & Gummi Dragons from exit slit -> entry slit)
    if (portals) {
      for (let pi = 0; pi < portals.length; pi++) {
        const p = portals[pi];
        const src = grid[p.from.row]?.[p.from.col];
        const dst = grid[p.to.row]?.[p.to.col];
        if (isCellFallable(src) && isEmptyOpenCell(dst) && src!.candy) {
          const piece = src!.candy;
          dst!.candy = piece;
          src!.candy = null;
          piece.row = p.to.row;
          piece.col = p.to.col;
          piece.x = p.to.col;
          piece.y = p.to.row - 0.85;
          piece.scaleX = 0.82;
          piece.scaleY = 1.24;
          trace?.move(piece.id, p.from.row, p.from.col, p.to.row, p.to.col, true);
          moved = true;
          passChanged = true;
        }
      }
    }

    // 2. Top-of-column refill into open cells directly reachable from top portal
    for (let c = 0; c < cols; c++) {
      const topR = topActiveRows[c];
      if (topR < 0) continue;
      const openFromTop: number[] = [];
      for (let r = topR; r < rows; r++) {
        const cell = grid[r][c];
        if (!cell.active) {
          if (preferPortals) break;
          continue;
        }
        if (isSolidBarrier(cell)) break;
        if (isEmptyOpenCell(cell)) {
          openFromTop.push(r);
        } else {
          break;
        }
      }
      if (openFromTop.length > 0) {
        for (let i = openFromTop.length - 1; i >= 0; i--) {
          spawnAtCell(openFromTop[i], c);
        }
        const k = posKey(topR, c);
        if (!topEmptySeen.has(k)) {
          topEmptySeen.add(k);
          topEmptyCols.push({ col: c, row: topR });
        }
        passChanged = true;
      }
    }

    // 3. Diagonal slide into pockets shadowed beneath solid frosting, cages, or shaped cutouts
    const leftFirst = rng() < 0.5;
    for (let r = rows - 1; r >= 1; r--) {
      for (let c = 0; c < cols; c++) {
        if (!isEmptyOpenCell(grid[r][c])) continue;
        // Sliding in from the side here would make candies cross over each other.
        if (fillsFromAbove(r, c, preferPortals)) {
          passChanged = true;
          continue;
        }
        const diagCols = leftFirst ? [c - 1, c + 1] : [c + 1, c - 1];
        for (const pc of diagCols) {
          if (pc < 0 || pc >= cols) continue;
          if (isCellFallable(grid[r - 1][pc])) {
            moveFallable(r - 1, pc, r, c);
            passChanged = true;
            break;
          }
        }
      }
    }

    if (!passChanged) {
      // Once the portals settle, let ordinary gravity cross the gaps in unfed columns.
      if (!preferPortals || !grid.some(row => row.some(isEmptyOpenCell))) break;
      portalPasses = 0;
    }
  }

  // Spawn additional falling-down targets from the top if the level needs more than are currently on board
  if (objectives && progress && topEmptyCols.length > 0) {
    let remainingDropNeeded = 0;
    for (const obj of objectives) {
      if (obj.kind.type === 'drop') {
        remainingDropNeeded += Math.max(0, obj.target - (progress[obj.id] ?? 0));
      }
    }
    const onBoard = countDropTargetsOnBoard(grid);
    const maxConcurrent = 2;
    let toSpawn = Math.max(
      0,
      Math.min(remainingDropNeeded - onBoard, maxConcurrent - onBoard, topEmptyCols.length),
    );
    // Prefer normal candies over freshly dispensed specials when picking a top drop slot
    const preferredSlots = topEmptyCols.filter(
      (s) => grid[s.row][s.col].candy?.special === 'none',
    );
    const slotPool = preferredSlots.length >= toSpawn ? preferredSlots : [...topEmptyCols];

    while (toSpawn > 0 && slotPool.length > 0) {
      const pickIdx = Math.floor(rng() * slotPool.length);
      const slot = slotPool.splice(pickIdx, 1)[0];
      const existing = grid[slot.row][slot.col].candy;
      const target = makeCandy(
        'yellow',
        slot.row,
        slot.col,
        'drop-target',
        existing ? existing.y : -1.2,
      );
      grid[slot.row][slot.col].candy = target;
      if (existing) trace?.replace(existing.id, target.id);
      toSpawn--;
    }
  }

  return moved;
}

/**
 * Fills the holes left by the end-of-level blasts, for show: nothing is played after this. New
 * candies change color where they would line up, as no one is left to clear the match.
 */
export function refillFinishedBoard(
  grid: GridCell[][], level: LevelConfig, rng: () => number = Math.random, trace?: FallTrace,
): void {
  const before = new Set(grid.flatMap((row) => row.map((cell) => cell.candy?.id)));
  applyGravityAndRefill(grid, level, rng, undefined, undefined, undefined, undefined, trace);
  for (let tries = 0; tries < 12; tries++) {
    const fresh = findMatches(grid)
      .map((match) => match.cells.map(({ row, col }) => grid[row][col].candy).find((candy) => candy && !before.has(candy.id)))
      .filter((candy) => candy != null);
    if (fresh.length === 0) return;
    for (const candy of fresh) candy.color = level.colors[Math.floor(rng() * level.colors.length)];
  }
}

/**
 * The Stripe Brush paints whichever way reaches more of what the level still needs, then more
 * blockers, then more candies. A dragon counts for its column only: clearing there makes it fall.
 */
export function chooseBrushStripe(
  grid: GridCell[][],
  target: GridPos,
  objectives: LevelObjective[],
  progress: Record<string, number>,
): 'striped-h' | 'striped-v' {
  const wanted = new Set<string>();
  for (const objective of objectives) {
    if ((progress[objective.id] ?? 0) >= objective.target) continue;
    for (const pos of findObjectiveMatchingCells(grid, objective)) wanted.add(posKey(pos.row, pos.col));
  }
  const lineValue = (cells: GridPos[], isColumn: boolean) => {
    let value = 0;
    for (const { row, col } of cells) {
      const cell = grid[row]?.[col];
      if (!cell?.active || (row === target.row && col === target.col)) continue;
      if (cell.candy?.special === 'drop-target') {
        if (isColumn) value += 10;
        continue;
      }
      if (wanted.has(posKey(row, col))) value += 10;
      else if (Object.values(cell.obstacle).some((layers) => layers > 0)) value += 3;
      value += 1;
    }
    return value;
  };
  const rowCells = grid[target.row].map((_, col) => ({ row: target.row, col }));
  const colCells = grid.map((_, row) => ({ row, col: target.col }));
  return lineValue(colCells, true) > lineValue(rowCells, false) ? 'striped-v' : 'striped-h';
}

export function applyBooster(
  grid: GridCell[][],
  booster: BoosterId,
  target: GridPos | null,
  objectives: LevelObjective[],
  progress: Record<string, number>,
  feverMultiplier: number,
  rng: () => number = Math.random,
  preselectedTargets?: GridPos[],
  deferFishImpact = false,
): { applied: boolean; result: ResolutionResult } {
  const emptyResult: ResolutionResult = {
    pointsEarned: 0,
    clearedCount: 0,
    effects: [],
    objectiveDelta: {},
    feverGain: 0,
  };

  if (booster === 'shuffle') {
    const ok = shuffleBoard(grid, rng);
    return {
      applied: ok,
      result: {
        ...emptyResult,
        effects: [{ type: 'callout', row: 3.5, col: 3.5, text: 'SHUFFLED!' }],
      },
    };
  }

  if (booster === 'magicWand') {
    const chosen =
      preselectedTargets && preselectedTargets.length > 0
        ? preselectedTargets.filter((p) => {
            const c = grid[p.row]?.[p.col];
            return Boolean(c?.active && (c.candy || hasSolidBlocker(c) || c.obstacle.cage > 0));
          })
        : selectMagicWandTargets(grid, objectives, progress, rng, 3);
    if (chosen.length === 0) return { applied: false, result: emptyResult };
    const effects: ResolutionEffect[] = [
      { type: 'callout', row: 3.5, col: 3.5, text: 'LIGHTNING ZAP!' },
      ...chosen.map((t) => ({
        type: 'explosion' as const,
        row: t.row,
        col: t.col,
        color: grid[t.row]?.[t.col]?.candy?.color,
        radius: 1.5,
      })),
    ];
    if (!preselectedTargets) {
      effects.unshift({ type: 'lightning', row: 3.5, col: 3.5, targets: chosen });
    }
    const objectiveDelta: Record<string, number> = {};
    const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;
    const { points, cleared } = clearCellsWithChain(
      grid,
      chosen,
      new Set(),
      objectives,
      progress,
      2,
      feverMultiplier,
      rng,
      effects,
      objectiveDelta,
      pendingFishStrikes,
    );
    return {
      applied: true,
      result: {
        pointsEarned: points + 300,
        clearedCount: cleared,
        effects,
        objectiveDelta,
        feverGain: 18,
        pendingFishStrikes:
          pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
      },
    };
  }

  if (booster === 'candyUfo') {
    const chosen =
      preselectedTargets && preselectedTargets.length > 0
        ? preselectedTargets.filter(
            (p) =>
              grid[p.row]?.[p.col]?.active &&
              grid[p.row][p.col].candy &&
              grid[p.row][p.col].candy!.special !== 'drop-target' &&
              !hasSolidBlocker(grid[p.row][p.col]) &&
              grid[p.row][p.col].obstacle.cage <= 0,
          )
        : selectCandyUfoTargets(grid, objectives, progress, rng, 3);
    if (chosen.length === 0) return { applied: false, result: emptyResult };

    // Upgrade each targeted cell to a Wrapped Candy Bomb before detonating all 3 in a chain reaction!
    const effects: ResolutionEffect[] = [];
    for (const pos of chosen) {
      const piece = grid[pos.row][pos.col].candy;
      if (piece && piece.special !== 'color-bomb' && piece.special !== 'drop-target') {
        piece.special = 'wrapped';
      }
    }

    const objectiveDelta: Record<string, number> = {};
    const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;
    const { points, cleared } = clearCellsWithChain(
      grid,
      chosen,
      new Set(),
      objectives,
      progress,
      2,
      feverMultiplier,
      rng,
      effects,
      objectiveDelta,
      pendingFishStrikes,
    );
    return {
      applied: true,
      result: {
        pointsEarned: points + 400,
        clearedCount: cleared,
        effects,
        objectiveDelta,
        feverGain: 24,
        pendingFishStrikes:
          pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
      },
    };
  }

  if (!target) return { applied: false, result: emptyResult };
  const cell = grid[target.row]?.[target.col];
  if (!cell || !cell.active) return { applied: false, result: emptyResult };

  if (booster === 'hammer') {
    const canSmash =
      hasSolidBlocker(cell) ||
      cell.obstacle.cage > 0 ||
      Boolean(cell.candy && cell.candy.special !== 'drop-target');
    if (!canSmash) return { applied: false, result: emptyResult };

    const effects: ResolutionEffect[] = [
      {
        type: 'explosion',
        row: target.row,
        col: target.col,
        color: cell.candy?.color ?? 'yellow',
        radius: 1.4,
      },
    ];
    const objectiveDelta: Record<string, number> = {};
    const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;
    const { points, cleared } = clearCellsWithChain(
      grid,
      [target],
      new Set(),
      objectives,
      progress,
      1,
      feverMultiplier,
      rng,
      effects,
      objectiveDelta,
      pendingFishStrikes,
    );
    effects.push({
      type: 'popup',
      row: target.row,
      col: target.col,
      color: cell.candy?.color ?? 'yellow',
      points: points + 150,
      cascade: 1,
      text: `+${points + 150}`,
    });
    return {
      applied: true,
      result: {
        pointsEarned: points + 150,
        clearedCount: cleared,
        effects,
        objectiveDelta,
        feverGain: 12,
        pendingFishStrikes:
          pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
      },
    };
  }

  const targetCandy = cell.candy;
  if (!isSwappableCell(cell) || !targetCandy || targetCandy.special === 'drop-target') {
    return { applied: false, result: emptyResult };
  }

  if (booster === 'colorBomb') {
    targetCandy.special = 'color-bomb';
    targetCandy.scaleX = 1.48;
    targetCandy.scaleY = 0.72;
    const cbEffects: ResolutionEffect[] = [
      { type: 'color-bomb-spawn', row: target.row, col: target.col, color: targetCandy.color },
      { type: 'callout', row: target.row, col: target.col, text: 'COLOR BOMB!' },
    ];
    const cbDelta: Record<string, number> = {};
    recordSpecialObjective(
      objectives,
      progress,
      cbDelta,
      cbEffects,
      'color-bomb',
      target.row,
      target.col,
      targetCandy.color,
    );
    return {
      applied: true,
      result: {
        ...emptyResult,
        pointsEarned: 200,
        effects: cbEffects,
        objectiveDelta: cbDelta,
        feverGain: 10,
      },
    };
  }

  if (booster === 'stripeBrush') {
    targetCandy.special = chooseBrushStripe(grid, target, objectives, progress);
    targetCandy.scaleX = 1.35;
    targetCandy.scaleY = 1.35;
    const sbEffects: ResolutionEffect[] = [
      {
        type: targetCandy.special === 'striped-h' ? 'laser-h' : 'laser-v',
        row: target.row,
        col: target.col,
        color: targetCandy.color,
      },
      { type: 'callout', row: target.row, col: target.col, text: 'STRIPED!' },
    ];
    const sbDelta: Record<string, number> = {};
    recordSpecialObjective(
      objectives,
      progress,
      sbDelta,
      sbEffects,
      targetCandy.special,
      target.row,
      target.col,
      targetCandy.color,
    );
    return {
      applied: true,
      result: {
        ...emptyResult,
        pointsEarned: 150,
        effects: sbEffects,
        objectiveDelta: sbDelta,
        feverGain: 8,
      },
    };
  }

  return { applied: false, result: emptyResult };
}

/**
 * Unleashes a charged 100% Fever Overdrive Blast:
 * 1) Zaps up to 4 priority objective/obstacle/candy targets with golden lightning & chain reactions
 * 2) Forges 1 bonus Striped or Wrapped Special Candy on a surviving swappable tile
 */
export function executeFeverOverdrive(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  feverMultiplier: number,
  rng: () => number = Math.random,
  deferFishImpact = false,
): { applied: boolean; result: ResolutionResult; forgedPos: GridPos | null } {
  const emptyResult: ResolutionResult = {
    pointsEarned: 0,
    clearedCount: 0,
    effects: [],
    objectiveDelta: {},
    feverGain: 0,
  };

  const chosen = selectMagicWandTargets(grid, objectives, progress, rng, 4);
  if (chosen.length === 0) {
    return { applied: false, result: emptyResult, forgedPos: null };
  }

  const centerRow = Math.max(0, (grid.length - 1) * 0.5);
  const centerCol = Math.max(0, ((grid[0]?.length ?? 7) - 1) * 0.5);

  const effects: ResolutionEffect[] = [
    { type: 'lightning', row: centerRow, col: centerCol, targets: chosen },
    { type: 'callout', row: Math.max(1, centerRow - 0.5), col: centerCol, text: 'FEVER OVERDRIVE!' },
    ...chosen.map((t) => ({
      type: 'explosion' as const,
      row: t.row,
      col: t.col,
      color: grid[t.row]?.[t.col]?.candy?.color ?? 'yellow',
      radius: 1.65,
    })),
  ];

  const objectiveDelta: Record<string, number> = {};
  const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;
  const { points, cleared } = clearCellsWithChain(
    grid,
    chosen,
    new Set(),
    objectives,
    progress,
    2,
    Math.max(1.5, feverMultiplier),
    rng,
    effects,
    objectiveDelta,
    pendingFishStrikes,
  );

  // Forge 1 bonus Striped or Wrapped special on a clean surviving normal candy
  const forgeCandidates: GridPos[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < (grid[r]?.length ?? 0); c++) {
      const cell = grid[r][c];
      if (isSwappableCell(cell) && cell.candy && cell.candy.special === 'none') {
        forgeCandidates.push({ row: r, col: c });
      }
    }
  }

  let forgedPos: GridPos | null = null;
  if (forgeCandidates.length > 0) {
    const pick = forgeCandidates[Math.floor(rng() * forgeCandidates.length)];
    const targetCandy = grid[pick.row][pick.col].candy;
    if (targetCandy) {
      const roll = rng();
      const forgedSpecial: SpecialType =
        roll < 0.36 ? 'striped-h' : roll < 0.72 ? 'striped-v' : 'wrapped';
      targetCandy.special = forgedSpecial;
      targetCandy.scaleX = 1.38;
      targetCandy.scaleY = 0.78;
      forgedPos = pick;
      effects.push(
        forgedSpecial === 'wrapped'
          ? { type: 'explosion', row: pick.row, col: pick.col, color: targetCandy.color, radius: 1.25 }
          : {
              type: forgedSpecial === 'striped-h' ? 'laser-h' : 'laser-v',
              row: pick.row,
              col: pick.col,
              color: targetCandy.color,
            },
      );
      recordSpecialObjective(
        objectives,
        progress,
        objectiveDelta,
        effects,
        forgedSpecial,
        pick.row,
        pick.col,
        targetCandy.color,
      );
    }
  }

  const bonusPoints = 500;
  effects.push({
    type: 'popup',
    row: centerRow,
    col: centerCol,
    color: 'yellow',
    points: points + bonusPoints,
    cascade: 2,
    text: `+${(points + bonusPoints).toLocaleString()}`,
  });

  return {
    applied: true,
    forgedPos,
    result: {
      pointsEarned: points + bonusPoints,
      clearedCount: cleared,
      effects,
      objectiveDelta,
      feverGain: 0,
      pendingFishStrikes:
        pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
    },
  };
}

export interface SpecialComboLink {
  a: GridPos;
  b: GridPos;
  combo: ComboKind;
}

/**
 * Scans the active grid for adjacent special candies that can be swapped into a super combo.
 */
export function findSpecialComboPairs(grid: GridCell[][]): SpecialComboLink[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const links: SpecialComboLink[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!isSwappableCell(cell)) continue;
      if (
        cell.candy!.special === 'none' ||
        cell.candy!.special === 'drop-target' ||
        cell.candy!.special === 'mystery'
      ) {
        continue;
      }
      if (cell.obstacle.chocolate > 0 || cell.obstacle.bubblegum > 0) continue;

      // Check right neighbor
      if (c + 1 < cols) {
        const rightCell = grid[r][c + 1];
        if (
          isSwappableCell(rightCell) &&
          rightCell.obstacle.chocolate === 0 &&
          rightCell.obstacle.bubblegum === 0 &&
          rightCell.candy!.special !== 'none'
        ) {
          const combo = detectCombo(cell.candy, rightCell.candy);
          if (combo) {
            links.push({ a: { row: r, col: c }, b: { row: r, col: c + 1 }, combo });
          }
        }
      }
      // Check bottom neighbor
      if (r + 1 < rows) {
        const downCell = grid[r + 1][c];
        if (
          isSwappableCell(downCell) &&
          downCell.obstacle.chocolate === 0 &&
          downCell.obstacle.bubblegum === 0 &&
          downCell.candy!.special !== 'none'
        ) {
          const combo = detectCombo(cell.candy, downCell.candy);
          if (combo) {
            links.push({ a: { row: r, col: c }, b: { row: r + 1, col: c }, combo });
          }
        }
      }
    }
  }
  return links;
}

/**
 * Rewards filling the Fever meter to 100% by upgrading one random normal candy on the board
 * into a Striped Candy or Swedish Fish special.
 */
export function triggerFeverOverdriveBonus(
  grid: GridCell[][],
  rng: () => number = Math.random,
): { pos: GridPos; color: CandyColor; special: SpecialType } | null {
  const candidates: GridPos[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (!isSwappableCell(cell)) continue;
      if (cell.candy!.special !== 'none') continue;
      if (cell.obstacle.ice > 0 || cell.obstacle.chocolate > 0 || cell.obstacle.bubblegum > 0) {
        continue;
      }
      candidates.push({ row: r, col: c });
    }
  }
  if (candidates.length === 0) return null;

  const pick = candidates[Math.floor(rng() * candidates.length)];
  const candy = grid[pick.row][pick.col].candy!;
  const roll = rng();
  const special: SpecialType =
    roll < 0.36 ? 'striped-h' : roll < 0.72 ? 'striped-v' : 'fish';
  candy.special = special;
  candy.scaleX = 1.42;
  candy.scaleY = 0.78;
  return { pos: pick, color: candy.color, special };
}

/**
 * Places starting Special Candies earned from the player's active Win Streak onto unobstructed
 * normal cells so high-streak runs open with immediate explosive combo potential.
 */
export function applyWinStreakBonuses(
  grid: GridCell[][],
  specials: SpecialType[],
  rng: () => number = Math.random,
): Array<{ pos: GridPos; color: CandyColor; special: SpecialType }> {
  if (specials.length === 0) return [];

  const candidates: GridPos[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (!isSwappableCell(cell)) continue;
      if (cell.candy!.special !== 'none') continue;
      if (cell.obstacle.ice > 0 || cell.obstacle.chocolate > 0 || cell.obstacle.bubblegum > 0) {
        continue;
      }
      candidates.push({ row: r, col: c });
    }
  }

  // Deterministic Fisher-Yates shuffle using provided rng
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const placed: Array<{ pos: GridPos; color: CandyColor; special: SpecialType }> = [];
  for (let i = 0; i < specials.length && i < candidates.length; i++) {
    const pos = candidates[i];
    const candy = grid[pos.row][pos.col].candy;
    if (!candy) continue;
    candy.special = specials[i];
    candy.scaleX = 1.36;
    candy.scaleY = 0.82;
    placed.push({ pos, color: candy.color, special: specials[i] });
  }

  return placed;
}

/**
 * Returns true if the cell holds an uncaged Special Candy that can be double-tapped to fire in place.
 * (Color Bombs require swapping with a neighbor to choose a target color.)
 */
export function canDetonateSingleSpecial(cell: GridCell | undefined): boolean {
  if (!cell || !isSwappableCell(cell) || !cell.candy) return false;
  const sp = cell.candy.special;
  return sp === 'striped-h' || sp === 'striped-v' || sp === 'wrapped' || sp === 'fish';
}

/**
 * Detonates a single Striped, Wrapped, or Swedish Fish Special Candy right in place
 * (triggered by double-tapping a selected Special Candy or during the Sugar Crush finale).
 */
export function detonateSingleSpecial(
  grid: GridCell[][],
  pos: GridPos,
  objectives: LevelObjective[],
  progress: Record<string, number>,
  cascade: number,
  feverMultiplier: number,
  rng: () => number = Math.random,
  deferFishImpact = false,
): ResolutionResult {
  const cell = grid[pos.row]?.[pos.col];
  const effects: ResolutionEffect[] = [];
  const objectiveDelta: Record<string, number> = {};
  if (!cell || !cell.active || !cell.candy) {
    return { pointsEarned: 0, clearedCount: 0, effects, objectiveDelta, feverGain: 0 };
  }
  const sp = cell.candy.special;
  if (
    sp !== 'striped-h' &&
    sp !== 'striped-v' &&
    sp !== 'wrapped' &&
    sp !== 'fish' &&
    sp !== 'color-bomb'
  ) {
    return { pointsEarned: 0, clearedCount: 0, effects, objectiveDelta, feverGain: 0 };
  }

  const pendingFishStrikes: PendingFishStrike[] | undefined = deferFishImpact ? [] : undefined;
  const { points, cleared, bonusFever } = clearCellsWithChain(
    grid,
    [pos],
    new Set(),
    objectives,
    progress,
    cascade,
    feverMultiplier,
    rng,
    effects,
    objectiveDelta,
    pendingFishStrikes,
  );

  const bonus = 160;
  // `points` already includes the fever multiplier, so only the flat bonus still needs it.
  const totalPoints = points + Math.round(bonus * feverMultiplier);
  if (totalPoints > 0) {
    effects.push({
      type: 'popup',
      row: pos.row,
      col: pos.col,
      points: totalPoints,
      text: `+${totalPoints}`,
    });
  }

  return {
    pointsEarned: totalPoints,
    clearedCount: cleared,
    effects,
    objectiveDelta,
    feverGain: Math.min(35, 10 + cleared * 2 + bonusFever),
    pendingFishStrikes:
      pendingFishStrikes && pendingFishStrikes.length > 0 ? pendingFishStrikes : undefined,
  };
}

export interface ChocolateSpreadResult {
  from: GridPos | null;
  spreadTo: GridPos | null;
  effects: ResolutionEffect[];
}

function hasAnyCellObstacle(cell: GridCell): boolean {
  return hasCellObstacle(cell.obstacle);
}

/**
 * Signature Chocolate obstacle mechanic: if Chocolate exists on the board and none was damaged
 * during the player's turn, it creeps onto 1 orthogonally adjacent plain candy tile.
 */
export function spreadChocolateAfterTurn(
  grid: GridCell[][],
  chocolateDamagedThisTurn: boolean,
  rng: () => number = Math.random,
): ChocolateSpreadResult {
  if (chocolateDamagedThisTurn) {
    return { from: null, spreadTo: null, effects: [] };
  }

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const dirs: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const candidates: Array<{ from: GridPos; to: GridPos }> = [];
  const seenTargets = new Set<string>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell.active || cell.obstacle.chocolate <= 0) continue;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const key = posKey(nr, nc);
        if (seenTargets.has(key)) continue;
        const neighbor = grid[nr][nc];
        if (!neighbor.active || !neighbor.candy) continue;
        if (neighbor.candy.special !== 'none') continue;
        if (hasAnyCellObstacle(neighbor)) continue;
        seenTargets.add(key);
        candidates.push({ from: { row: r, col: c }, to: { row: nr, col: nc } });
      }
    }
  }

  if (candidates.length === 0) {
    return { from: null, spreadTo: null, effects: [] };
  }

  const pick = candidates[Math.floor(rng() * candidates.length)];
  grid[pick.to.row][pick.to.col].obstacle.chocolate = 1;

  return {
    from: pick.from,
    spreadTo: pick.to,
    effects: [
      {
        type: 'obstacle-hit',
        row: pick.to.row,
        col: pick.to.col,
        damagedObstacle: 'chocolate',
        remainingLayers: 1,
      },
    ],
  };
}

/**
 * Returns all active grid cells currently matching a HUD LevelObjective so tapping an objective
 * ring can softly spotlight matching targets right on the board.
 */
export function findObjectiveMatchingCells(
  grid: GridCell[][],
  objective: LevelObjective,
): GridPos[] {
  const out: GridPos[] = [];
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell.active) continue;
      const kind = objective.kind;
      if (kind.type === 'ice' && cell.obstacle.ice > 0) {
        out.push({ row: r, col: c });
      } else if (kind.type === 'obstacle' && cell.obstacle[kind.obstacle] > 0) {
        out.push({ row: r, col: c });
      } else if (kind.type === 'drop' && cell.candy?.special === 'drop-target') {
        out.push({ row: r, col: c });
      } else if (
        kind.type === 'candy' &&
        cell.candy &&
        cell.candy.special !== 'drop-target' &&
        cell.candy.color === kind.color
      ) {
        out.push({ row: r, col: c });
      } else if (
        (kind.type === 'special' || kind.type === 'combo') && cell.candy &&
        matchesSpecialFilter(cell.candy.special, kind.type === 'special' ? kind.special : undefined)
      ) {
        out.push({ row: r, col: c });
      }
    }
  }
  return out;
}

export interface SwapPreviewOutcome {
  valid: boolean;
  isCombo: boolean;
  combo: ComboKind | null;
  blast?: ComboBlastPreview;
  // Both swapped candies can independently earn a special.
  spawns?: { pos: GridPos; special: SpecialType }[];
  matchedCells: GridPos[];
  spawnSpecial: SpecialType;
  spawnPos: GridPos | null;
}

const SPECIAL_PREVIEW_PRIORITY: Record<SpecialType, number> = {
  none: 0,
  mystery: 0,
  'drop-target': 0,
  fish: 1,
  'striped-h': 2,
  'striped-v': 2,
  wrapped: 3,
  'color-bomb': 4,
};

/**
 * Pure, non-mutating lookahead predicting whether swapping `from` and `to` forms a match,
 * creates a Special Candy, or triggers a Special Combo. Restores swapped references immediately.
 */
export function previewSwapOutcome(
  grid: GridCell[][],
  from: GridPos,
  to: GridPos,
): SwapPreviewOutcome {
  const empty: SwapPreviewOutcome = {
    valid: false,
    isCombo: false,
    combo: null,
    matchedCells: [],
    spawnSpecial: 'none',
    spawnPos: null,
  };
  if (!areAdjacent(from, to)) return empty;
  const cellA = grid[from.row]?.[from.col];
  const cellB = grid[to.row]?.[to.col];
  if (!isSwappableCell(cellA) || !isSwappableCell(cellB)) return empty;

  const blast = computeComboPreviewCells(grid, from, to);
  if (blast) {
    return {
      valid: true,
      isCombo: true,
      combo: blast.combo,
      blast,
      matchedCells: [
        { row: from.row, col: from.col },
        { row: to.row, col: to.col },
      ],
      spawnSpecial: 'none',
      spawnPos: { row: to.row, col: to.col },
    };
  }

  const origA = cellA.candy;
  const origB = cellB.candy;
  let matches: MatchGroup[] = [];
  try {
    cellA.candy = origB;
    cellB.candy = origA;
    matches = findMatches(grid, [to, from]);
  } finally {
    cellA.candy = origA;
    cellB.candy = origB;
  }

  if (matches.length === 0) return empty;

  const seen = new Set<string>();
  const matchedCells: GridPos[] = [];
  let bestSpecial: SpecialType = 'none';
  let bestSpawnPos: GridPos | null = null;

  for (const m of matches) {
    for (const pos of m.cells) {
      const k = `${pos.row},${pos.col}`;
      if (!seen.has(k)) {
        seen.add(k);
        matchedCells.push({ row: pos.row, col: pos.col });
      }
    }
    if (SPECIAL_PREVIEW_PRIORITY[m.spawnSpecial] > SPECIAL_PREVIEW_PRIORITY[bestSpecial]) {
      bestSpecial = m.spawnSpecial;
      bestSpawnPos = { row: m.spawnPos.row, col: m.spawnPos.col };
    }
  }

  return {
    valid: true,
    isCombo: false,
    combo: null,
    matchedCells,
    spawns: matches.filter(m => m.spawnSpecial !== 'none').map(m => ({ pos: m.spawnPos, special: m.spawnSpecial })),
    spawnSpecial: bestSpecial,
    spawnPos: bestSpawnPos,
  };
}

export function hasCellObstacle(obstacle: CellObstacle | undefined): boolean {
  if (!obstacle) return false;
  return (
    obstacle.ice > 0 ||
    obstacle.jam > 0 ||
    obstacle.soda > 0 ||
    obstacle.glaze > 0 ||
    obstacle.chocolate > 0 ||
    obstacle.bubblegum > 0 ||
    obstacle.icing > 0 ||
    obstacle.nougat > 0 ||
    obstacle.meringue > 0 ||
    obstacle.truffle > 0 ||
    obstacle.peppermint > 0 ||
    obstacle.cupcake > 0 ||
    obstacle.crystal > 0 ||
    obstacle.cage > 0
  );
}

export interface ExplosionThreatCenter {
  row: number;
  col: number;
  radiusCells?: number;
  crossLines?: boolean;
  rowLine?: boolean;
  colLine?: boolean;
}

/**
 * Collects unique active grid coordinates that hold at least one obstacle
 * inside any of the given impending explosion zones.
 */
export function collectObstaclesThreatenedByExplosion(
  grid: GridCell[][],
  centers: ExplosionThreatCenter[],
): GridPos[] {
  if (centers.length === 0 || grid.length === 0) return [];
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const threatened = new Uint8Array(rows * cols);
  const result: GridPos[] = [];

  const markCell = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const cell = grid[r]?.[c];
    if (!cell || !cell.active) return;
    if (!hasCellObstacle(cell.obstacle) && !cell.candy?.rushObstacle) return;
    const idx = r * cols + c;
    if (threatened[idx]) return;
    threatened[idx] = 1;
    result.push({ row: r, col: c });
  };

  for (const center of centers) {
    const rad = Math.max(0, Math.round(center.radiusCells ?? 1));
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        markCell(center.row + dr, center.col + dc);
      }
    }
    if (center.crossLines || center.rowLine) {
      const band = center.crossLines ? Math.max(1, rad) : Math.min(1, rad);
      for (let dr = -band; dr <= band; dr++) {
        const rr = center.row + dr;
        if (rr < 0 || rr >= rows) continue;
        for (let c = 0; c < cols; c++) markCell(rr, c);
      }
    }
    if (center.crossLines || center.colLine) {
      const band = center.crossLines ? Math.max(1, rad) : Math.min(1, rad);
      for (let dc = -band; dc <= band; dc++) {
        const cc = center.col + dc;
        if (cc < 0 || cc >= cols) continue;
        for (let r = 0; r < rows; r++) markCell(r, cc);
      }
    }
  }

  return result;
}

/**
 * Collects unique active grid coordinates that hold at least one obstacle
 * inside or near (within `extraRing` cells around) any given explosion zone.
 */
export function collectObstaclesNearExplosion(
  grid: GridCell[][],
  centers: ExplosionThreatCenter[],
  extraRing = 1,
): GridPos[] {
  if (centers.length === 0 || grid.length === 0) return [];
  const margin = Math.max(0, Math.round(extraRing));
  return collectObstaclesThreatenedByExplosion(
    grid,
    centers.map((c) => ({
      ...c,
      radiusCells: Math.max(0, Math.round(c.radiusCells ?? 1)) + margin,
    })),
  );
}

export interface FishFlightShakeTargetResult {
  targets: GridPos[];
  progress: number;
  blastCenters: GridPos[];
  wrappedTargets: GridPos[];
}

/**
 * Obstacles stay still while Swedish Fish jump/swim toward their targets.
 */
export function collectFishFlightObstacleShakeTargets(
  _grid: GridCell[][],
  _pendingFish: ReadonlyArray<{ strike: PendingFishStrike; elapsed: number; duration: number }>,
): FishFlightShakeTargetResult | null {
  return null;
}

/**
 * Whether the post-win Sugar Crush bonus sequence runs after objectives are completed.
 * Disabled so winning proceeds directly to the victory screen without a board bonus sequence.
 */
export const WIN_BONUS_SEQUENCE_ENABLED = false;

export function shouldStartWinBonusSequence(): boolean {
  return WIN_BONUS_SEQUENCE_ENABLED;
}

