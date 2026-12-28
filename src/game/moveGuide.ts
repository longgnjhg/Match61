import { buildCellOutline, traceCellOutline } from './cellOutline';
import { drawSodaJet } from './obstacleMotion';
import { directImpacts, drawImpactPips, type ImpactTile } from './targetGuide';
import { isSwappableCell, previewSwapOutcome, type SwapPreviewOutcome } from './engine';
import type { BoardMetrics } from './renderer';
import type { GridCell, GridPos } from './types';

interface MoveOption extends SwapPreviewOutcome {
  to: GridPos;
  impacts: ImpactTile[];
}

export interface MoveGuide {
  from: GridPos;
  options: MoveOption[];
  startedAt: number;
}

const neighbors = [[-1, 0], [0, 1], [1, 0], [0, -1]] as const;

// Evaluate only the four edges around the selected cell, once per selection.
// Keep the real engine's spawn position, including matches made by the returning candy.
export function buildMoveGuide(
  grid: GridCell[][], from: GridPos, startedAt: number, hintTarget?: GridPos,
): MoveGuide {
  const options: MoveOption[] = [];
  if (isSwappableCell(grid[from.row]?.[from.col])) {
    for (const [dr, dc] of neighbors) {
      const to = { row: from.row + dr, col: from.col + dc };
      if (hintTarget && (to.row !== hintTarget.row || to.col !== hintTarget.col)) continue;
      if (!isSwappableCell(grid[to.row]?.[to.col])) continue;
      const preview = previewSwapOutcome(grid, from, to);
      if (preview.valid) options.push({ ...preview, to, impacts: directImpacts(grid, preview) });
    }
  }
  return { from, options, startedAt };
}

function same(a: GridPos, b: GridPos) {
  return a.row === b.row && a.col === b.col;
}

export function focusedMove(guide: MoveGuide, target: GridPos | null) {
  if (target && !same(guide.from, target)) {
    return guide.options.find(option => same(option.to, target));
  }
  return guide.options.length === 1 ? guide.options[0] : undefined;
}

export function drawMoveGuide(
  ctx: CanvasRenderingContext2D, metrics: BoardMetrics, guide: MoveGuide,
  target: GridPos | null, now: number, reducedMotion: boolean,
) {
  const { from, options } = guide;
  if (!options.length) return;
  const { cellSize: size, originX, originY } = metrics;
  const focus = focusedMove(guide, target);
  const age = Math.max(0, now - guide.startedAt);
  const enter = reducedMotion ? 1 : Math.min(1, age / 0.13);
  const wave = reducedMotion ? 0 : Math.sin(age * 5);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.translate(originX, originY);
  ctx.scale(size, size);

  if (focus) {
    if (focus.blast) {
      // A traveling glint marks the exact extent of each ray, including
      // the licorice that stops it. Never draw through holes or shields.
      for (const p of focus.blast.cells) {
        if (same(p, from) || same(p, focus.to)) continue;
        const d = Math.hypot(p.row - focus.to.row, p.col - focus.to.col);
        const shimmer = reducedMotion ? 0.45 : 0.5 + 0.5 * Math.cos(age * 6 - d * 1.1);
        ctx.globalAlpha = enter * (0.5 + 0.35 * shimmer);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.roundRect(p.col + 0.074, p.row + 0.074, 0.852, 0.852, 0.16);
        ctx.stroke();
      }
    }
    const cells = focus.matchedCells;
    const color = focus.isCombo || focus.spawnPos ? '#ffd34d' : '#38ffd0';
    // Trace only the outside of the resulting shape, so L, T and square
    // matches read as a single group. A little inset keeps nearby tiles clear.
    traceCellOutline(ctx, buildCellOutline(cells, 1), 0, 0, -0.055, 0.2);
    ctx.globalAlpha = enter * 0.7;
    ctx.strokeStyle = '#2e175d';
    ctx.lineWidth = 0.091;
    ctx.stroke();
    ctx.globalAlpha = enter;
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.052 + 0.006 * wave;
    ctx.stroke();
    for (const tile of focus.impacts) {
      if (tile.splashFrom) drawSodaJet(ctx, tile.splashFrom, tile, 1, 1, true);
      drawImpactPips(ctx, tile.col + 0.5, tile.row + 0.15, tile.layers, false, tile.doubleHit ? 2 : 1);
    }
    for (const { pos: { col, row } } of focus.spawns ?? []) {
      ctx.save();
      ctx.translate(col + 0.87, row + 0.13);
      ctx.scale(1 + 0.12 * wave, 1 + 0.12 * wave);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const radius = i % 2 ? 0.058 : 0.158;
        ctx.lineTo(radius * Math.cos(i * Math.PI / 4), radius * Math.sin(i * Math.PI / 4));
      }
      ctx.closePath();
      ctx.lineWidth = 0.056;
      ctx.strokeStyle = '#8b3908';
      ctx.stroke();
      ctx.fillStyle = '#fff6a8';
      ctx.fill();
      ctx.restore();
    }
  }

  for (const option of options) {
    const dx = option.to.col - from.col;
    const dy = option.to.row - from.row;
    const special = option.isCombo || option.spawnPos;
    ctx.save();
    ctx.globalAlpha = enter * (focus && focus !== option ? 0.55 : 1);
    ctx.translate(from.col + 0.5 + dx * 0.5, from.row + 0.5 + dy * 0.5);
    ctx.rotate(Math.atan2(dy, dx));
    const scale = 0.86 + 0.14 * enter + (focus === option ? 0.06 * wave : 0);
    ctx.scale(scale, scale);
    ctx.fillStyle = special ? '#a84c0f' : '#00645d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.033;
    ctx.beginPath();
    ctx.arc(0, 0, 0.165, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = special ? '#ffe679' : '#71ffdf';
    ctx.lineWidth = 0.058;
    ctx.beginPath();
    ctx.moveTo(-0.04, -0.081);
    ctx.lineTo(0.055, 0);
    ctx.lineTo(-0.04, 0.081);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
