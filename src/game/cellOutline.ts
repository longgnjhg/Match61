import type { GridPos } from './types';

export interface OutlineCorner {
  x: number;
  y: number;
  /** Outward direction of the corner: the sum of its two edges' normals. */
  nx: number;
  ny: number;
  convex: boolean;
}

// Directions run clockwise around the filled side: 0 right, 1 down, 2 left, 3 up.
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

/** Joins the exposed edges of a group of cells into closed loops of corners, one per outer edge or hole. */
export function buildCellOutline(cells: readonly GridPos[], cellSize: number): OutlineCorner[][] {
  const stride = cells.reduce((max, cell) => Math.max(max, cell.col), 0) + 2;
  const filled = new Set(cells.map(({ row, col }) => row * stride + col));
  const has = (row: number, col: number) => row >= 0 && col >= 0 && filled.has(row * stride + col);
  const edgeKey = (row: number, col: number, dir: number) => (row * stride + col) * 4 + dir;
  const edges = new Set<number>();
  for (const { row, col } of cells) {
    if (!has(row - 1, col)) edges.add(edgeKey(row, col, 0));
    if (!has(row, col + 1)) edges.add(edgeKey(row, col + 1, 1));
    if (!has(row + 1, col)) edges.add(edgeKey(row + 1, col + 1, 2));
    if (!has(row, col - 1)) edges.add(edgeKey(row + 1, col, 3));
  }

  const loops: OutlineCorner[][] = [];
  for (const start of edges) {
    const loop: OutlineCorner[] = [];
    let key = start;
    while (edges.delete(key)) {
      const dir = key % 4;
      const vertex = (key - dir) / 4;
      const row = Math.floor(vertex / stride) + DY[dir];
      const col = (vertex % stride) + DX[dir];
      // Turning right first keeps cells that only touch diagonally in separate corners.
      const next = [(dir + 1) % 4, dir, (dir + 3) % 4].find((d) => {
        const candidate = edgeKey(row, col, d);
        return candidate === start || edges.has(candidate);
      });
      if (next === undefined) break;
      if (next !== dir) {
        loop.push({
          x: col * cellSize,
          y: row * cellSize,
          nx: DY[dir] + DY[next],
          ny: -DX[dir] - DX[next],
          convex: next === (dir + 1) % 4,
        });
      }
      key = edgeKey(row, col, next);
    }
    if (loop.length >= 4) loops.push(loop);
  }
  return loops;
}

/** Starts a path along the loops with rounded corners, pushed outward by `outset` (negative goes inward). */
export function traceCellOutline(
  ctx: CanvasRenderingContext2D,
  loops: readonly OutlineCorner[][],
  originX: number,
  originY: number,
  outset: number,
  cornerRadius: number,
): void {
  const px = (p: OutlineCorner) => originX + p.x + p.nx * outset;
  const py = (p: OutlineCorner) => originY + p.y + p.ny * outset;
  ctx.beginPath();
  for (const loop of loops) {
    const last = loop[loop.length - 1];
    ctx.moveTo((px(last) + px(loop[0])) / 2, (py(last) + py(loop[0])) / 2);
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i];
      const next = loop[(i + 1) % loop.length];
      // Concentric corners keep every layer of a frame the same thickness around a bend.
      const radius = Math.max(0, cornerRadius + (p.convex ? outset : -outset));
      ctx.arcTo(px(p), py(p), px(next), py(next), radius);
    }
    ctx.closePath();
  }
}
