import {
  areAdjacent, findObjectiveMatchingCells, findValidMoves, matchesSpecialFilter,
  findSodaSplashTarget, posKey, previewSwapOutcome, takesAdjacentHit, type SwapPreviewOutcome,
} from './engine';
import { OBSTACLE_CLEAR_GUIDE } from './levels';
import { ALL_OBSTACLE_TYPES, type GridCell, type GridPos, type LevelObjective, type ObjectiveKind } from './types';
import type { BoardMetrics } from './renderer';

export function targetInstruction(kind: ObjectiveKind): string {
  switch (kind.type) {
    case 'candy': return `Match ${kind.color} candies.`;
    case 'score': return 'Chain matches to multiply your score.';
    case 'drop': return 'Clear the path below each dragon.';
    case 'combo': return 'Swap two neighboring specials.';
    case 'special':
      switch (kind.special) {
        case 'wrapped': return 'Make a T or L with five candies.';
        case 'striped': return 'Line up four candies.';
        case 'fish': return 'Make a 2×2 square.';
        case 'color-bomb': return 'Line up five candies.';
        default: return 'Match four or more to make a special.';
      }
    case 'ice': return 'Match frozen candies to crack each layer.';
    case 'obstacle':
      switch (kind.obstacle) {
        case 'cage': return 'Match inside a lock or beside a trapped dragon.';
        case 'soda': return 'Match on soda to splash a nearby block.';
        case 'bubblegum': return 'Match on or beside a bubble to pop it.';
        case 'chocolate': return 'Match on chocolate to stop its spread.';
        default:
          return OBSTACLE_CLEAR_GUIDE[kind.obstacle].mode === 'adjacent'
            ? 'Match beside a block to remove one layer.'
            : 'Match on the marked tiles to clear them.';
      }
  }
}

export interface ImpactTile extends GridPos {
  layers: number;
  splashFrom?: GridPos;
  doubleHit?: boolean;
}

// Only promise damage from the first match. Cascades, special chains and
// homing fish can hit other tiles after this move resolves.
export function directImpacts(grid: GridCell[][], preview: SwapPreviewOutcome): ImpactTile[] {
  if (!preview.valid) return [];
  const affected = preview.blast?.cells ?? preview.matchedCells;
  const impacts: ImpactTile[] = [];
  for (const row of grid) {
    for (const cell of row) {
      if (!cell.active) continue;
      const same = affected.some(p => p.row === cell.row && p.col === cell.col);
      if (!same && (preview.isCombo || !(takesAdjacentHit(cell) || cell.obstacle.bubblegum) ||
        !preview.matchedCells.some(p => areAdjacent(p, cell)))) continue;
      let layers = 0;
      for (const key of ALL_OBSTACLE_TYPES) layers = Math.max(layers, cell.obstacle[key]);
      if (layers) impacts.push({ row: cell.row, col: cell.col, layers });
    }
  }
  if (!preview.isCombo && affected.some(p => grid[p.row][p.col].obstacle.soda)) {
    // Bubblegum beside the match pops before soda, and a splash cannot
    // revisit a tile already cleared by an earlier candy in this group.
    const processed = new Set<string>();
    for (const tile of impacts) {
      if (grid[tile.row][tile.col].obstacle.bubblegum &&
          !affected.some(p => p.row === tile.row && p.col === tile.col)) processed.add(posKey(tile.row, tile.col));
    }
    for (const p of affected) {
      processed.add(posKey(p.row, p.col));
      if (!grid[p.row][p.col].obstacle.soda) continue;
      const target = findSodaSplashTarget(grid, p.row, p.col, processed);
      if (!target) continue;
      const { row, col, obstacle } = target;
      const layers = grid[row][col].obstacle[obstacle];
      let hit = impacts.find(tile => tile.row === row && tile.col === col);
      if (!hit) {
        hit = { row, col, layers };
        impacts.push(hit);
      } else if (layers > 1) {
        hit.doubleHit = true;
      }
      if (layers === 1 || hit.splashFrom && layers === 2) processed.add(posKey(row, col));
      hit.splashFrom = p;
    }
  }
  return impacts;
}

export interface TargetChoice {
  from: GridPos;
  to: GridPos;
  score: number;
  description: string;
}

export interface TargetGuide {
  id: string;
  cells: GridPos[];
  choices: TargetChoice[];
}

// Check only the certain effects of this swap. Never resolve a random cascade
// or consume a candy ID while the player is browsing alternatives.
function rateChoice(
  grid: GridCell[][], kind: ObjectiveKind, cells: GridPos[],
  from: GridPos, to: GridPos, preview: SwapPreviewOutcome,
): TargetChoice {
  const affected = preview.blast?.cells ?? preview.matchedCells;
  let score = 0;
  let description = '';
  switch (kind.type) {
    case 'combo':
      if (preview.isCombo) {
        score = affected.length;
        description = preview.blast?.label ?? '';
      }
      break;
    case 'special':
      score = preview.spawns?.filter(item => matchesSpecialFilter(item.special, kind.special)).length ?? 0;
      break;
    case 'score':
      score = affected.length + (preview.isCombo ? 10 : 0);
      break;
    case 'drop':
      score = affected.filter(p => cells.some(dragon => p.col === dragon.col && p.row > dragon.row)).length;
      break;
    case 'candy':
      for (const p of affected) {
        const atFrom = p.row === from.row && p.col === from.col;
        const atTo = p.row === to.row && p.col === to.col;
        // Combo sources are consumed directly, without a collection event.
        if (preview.isCombo && (atFrom || atTo)) continue;
        if (preview.spawns?.some(item => item.pos.row === p.row && item.pos.col === p.col)) continue;
        const origin = atFrom ? to : atTo ? from : p;
        const piece = grid[origin.row][origin.col].candy;
        if (!grid[p.row][p.col].obstacle.cage && piece?.color === kind.color &&
          piece.special !== 'drop-target' && piece.rushObstacle !== 'caramel') score++;
      }
      if (score) description = 'Collect ' + score;
      break;
    default: {
      const key = kind.type === 'obstacle' ? kind.obstacle : kind.type;
      let breaks = 0;
      let chips = 0;
      for (const tile of directImpacts(grid, preview)) {
        const layers = grid[tile.row][tile.col].obstacle[key];
        if (!layers) continue;
        if (layers <= (tile.doubleHit ? 2 : 1)) breaks++;
        else chips++;
      }
      score = breaks * 2 + chips;
      description = [breaks && 'Clear ' + breaks, chips && 'Chip ' + chips].filter(Boolean).join(' · ');
    }
  }
  return { from, to, score, description };
}

export function buildTargetGuide(grid: GridCell[][], objective: LevelObjective): TargetGuide {
  const { id, kind } = objective;
  const cells = findObjectiveMatchingCells(grid, objective);
  const choices: TargetChoice[] = [];
  for (const { from, to } of findValidMoves(grid)) {
    const preview = previewSwapOutcome(grid, from, to);
    let choice = rateChoice(grid, kind, cells, from, to, preview);
    // A cross or wrapped blast is centered where the swipe ends. Show
    // the better direction once, so Next always shows a different pair.
    if (preview.combo === 'striped-striped' || preview.combo === 'striped-wrapped' ||
        preview.combo === 'wrapped-wrapped') {
      const reverse = rateChoice(grid, kind, cells, to, from, previewSwapOutcome(grid, to, from));
      if (reverse.score > choice.score) choice = reverse;
    }
    if (choice.score > 0) choices.push(choice);
  }
  choices.sort((a, b) => b.score - a.score);
  return { id, cells, choices };
}

export function drawTargetFocus(ctx: CanvasRenderingContext2D, metrics: BoardMetrics, guide: TargetGuide, time: number) {
  const { cellSize: size, originX, originY } = metrics;
  const pulse = Math.sin(time * 5);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cell of guide.cells) {
    const x = originX + size * (cell.col + 0.5);
    const y = originY + size * (cell.row + 0.5);
    const half = size * (0.426 + pulse * 0.012);
    ctx.beginPath();
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        ctx.moveTo(x + dx * half, y + dy * half * 0.59);
        ctx.lineTo(x + dx * half, y + dy * half);
        ctx.lineTo(x + dx * half * 0.59, y + dy * half);
      }
    }
    ctx.lineWidth = size * 0.087;
    ctx.strokeStyle = '#08396c';
    ctx.stroke();
    ctx.lineWidth = size * 0.047;
    ctx.strokeStyle = '#70fff6';
    ctx.stroke();
  }
  ctx.restore();
}

// One pip for each remaining layer. The lighter pip is the one about to break.
export function drawImpactPips(ctx: CanvasRenderingContext2D, x: number, y: number, layers: number, struck: boolean, damage = 1) {
  const n = Math.min(3, layers);
  const width = 0.13 * n + 0.09;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-width / 2 + 0.08, 0);
  ctx.lineTo(width / 2 - 0.08, 0);
  ctx.lineWidth = 0.204;
  ctx.strokeStyle = '#fff9dc';
  ctx.stroke();
  ctx.lineWidth = 0.158;
  ctx.strokeStyle = '#512458';
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc((i - (n - 1) / 2) * 0.13, 0, 0.05, 0, Math.PI * 2);
    ctx.fillStyle = i >= n - damage && !struck ? '#ffeb7b' : '#ff81a8';
    ctx.fill();
  }
  ctx.restore();
}
