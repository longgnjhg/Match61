import assert from 'node:assert/strict';
import test from 'node:test';
import { findSmartBestMove } from './bot';
import { applyGravityAndRefill, createBoard, findMatches, isSolidBarrier, resolveMatches } from './engine';
import { fallLength, FallPlan, fallPose, type FallPose } from './fallMotion';
import { getLevelById } from './levels';
import type { GridCell } from './types';

function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays a level, handing over the board and the planned drop after every match. */
function playDrops(levelId: number, moves: number, onDrop: (grid: GridCell[][], plan: FallPlan) => void): void {
  const level = getLevelById(levelId);
  const rng = seeded(levelId);
  const grid = createBoard(level, rng);
  const progress: Record<string, number> = {};
  for (let i = 0; i < moves; i++) {
    const move = findSmartBestMove(grid, level.objectives, progress);
    if (!move) return;
    const a = grid[move.from.row][move.from.col];
    const b = grid[move.to.row][move.to.col];
    if (a.candy?.special !== 'none' || b.candy?.special !== 'none') continue;
    [a.candy, b.candy] = [b.candy, a.candy];
    Object.assign(a.candy, move.from);
    Object.assign(b.candy, move.to);
    for (let matches = findMatches(grid, [move.from, move.to]); matches.length > 0; matches = findMatches(grid)) {
      resolveMatches(grid, matches, level.objectives, progress, 1, 1, rng);
      const plan = new FallPlan();
      applyGravityAndRefill(grid, level, rng, level.objectives, progress, undefined, undefined, plan);
      plan.schedule();
      onDrop(grid, plan);
    }
  }
}

test('falling candies go around blockers, never overlap and always arrive', () => {
  let slides = 0;
  let warps = 0;
  for (const levelId of [9, 16, 19, 29, 38, 45, 57, 73, 100]) {
    playDrops(levelId, 8, (grid, plan) => {
      const cells = new Map(grid.flat().flatMap((cell) => (cell.candy ? [[cell.candy.id, cell] as const] : [])));
      for (const [id, { nodes }] of plan.routes) {
        const cell = cells.get(id);
        assert.deepEqual([nodes.at(-1)?.y, nodes.at(-1)?.x], [cell?.row, cell?.col], `level ${levelId}: wrong cell`);
        if (nodes.some((node, i) => i > 0 && !node.warp && node.x !== nodes[i - 1].x)) slides++;
        if (nodes.some((node) => node.warp)) warps++;
        for (const { x, y } of nodes) {
          assert.ok(!isSolidBarrier(grid[y]?.[x]), `level ${levelId}: a route crosses the blocker at ${y},${x}`);
        }
      }
      let seconds = 0;
      while (plan.falling) {
        plan.step(1 / 60);
        seconds += 1 / 60;
        assert.ok(seconds < 1.2, `level ${levelId}: still falling after ${seconds}s`);
        const shown: FallPose[] = [...plan.routes.values()].map(fallPose).filter((pose) => pose.scale > 0.6);
        for (let i = 0; i < shown.length; i++) {
          for (let j = i + 1; j < shown.length; j++) {
            const gap = Math.hypot(shown[i].x - shown[j].x, shown[i].y - shown[j].y);
            assert.ok(gap > 0.5, `level ${levelId}: candies ${gap.toFixed(2)} cells apart`);
          }
        }
      }
    });
  }
  assert.ok(slides > 20 && warps > 0, `${slides} slides and ${warps} portals seen`);
});

test('clearing a row under a gap refills both the portal exits and the tiles between them', () => {
  for (const id of [9, 19, 28]) {
    const level = getLevelById(id);
    const rng = seeded(id);
    const grid = createBoard(level, rng);
    const transfers = level.portals!.map(({ from, to }) => ({
      candyId: grid[from.row][from.col].candy!.id, to,
    }));
    const row = grid[transfers[0].to.row];
    const cleared = row.filter(cell => cell.candy);
    for (const cell of cleared) cell.candy = null;
    applyGravityAndRefill(grid, level, rng);
    for (const { candyId, to } of transfers) {
      assert.equal(grid[to.row][to.col].candy?.id, candyId, level.name);
    }
    for (const cell of cleared) assert.ok(cell.candy, `${level.name} column ${cell.col} stayed empty`);
  }
});

test('a column waits for the match to burst, then lets go from the bottom up', () => {
  const plan = new FallPlan();
  plan.move(1, 2, 0, 5, 0);
  plan.move(2, 1, 0, 4, 0);
  plan.move(3, 0, 0, 3, 0);
  plan.schedule();
  const routes = [1, 2, 3].map((id) => plan.routes.get(id)!);
  plan.step(0.05);
  assert.deepEqual(routes.map((route) => route.distance), [0, 0, 0]);
  const landed: number[] = [];
  for (let time = 0; plan.falling && time < 2; time += 0.005) {
    plan.step(0.005);
    routes.forEach((route, i) => {
      if (route.impact !== null && landed[i] === undefined) landed[i] = time;
    });
  }
  assert.ok(landed[0] < landed[1] && landed[1] < landed[2], `landed at ${landed}`);
});

test('a drop looks the same at 30 and 120 frames a second', () => {
  const drop = (fps: number) => {
    const plan = new FallPlan();
    plan.move(1, 0, 0, 4, 0);
    plan.move(1, 4, 0, 5, 1);
    plan.schedule();
    for (let frame = 0; frame < fps * 0.2; frame++) plan.step(1 / fps);
    return fallPose(plan.routes.get(1)!);
  };
  const slow = drop(30);
  const fast = drop(120);
  assert.ok(Math.abs(slow.y - fast.y) < 0.02 && Math.abs(slow.x - fast.x) < 0.02, `${slow.y} and ${fast.y}`);
});

test('a candy sinks into one portal and rises from the other', () => {
  const plan = new FallPlan();
  plan.move(1, 2, 0, 3, 0);
  plan.move(1, 3, 0, 6, 4, true);
  plan.schedule(0, 0);
  const route = plan.routes.get(1)!;
  assert.equal(fallLength(route), 2);
  const seen: FallPose[] = [];
  while (plan.falling) {
    plan.step(1 / 240);
    seen.push(fallPose(route));
  }
  assert.ok(seen.every(({ x, scale }) => x === 0 || x === 4 || scale < 0.1), 'it never crosses the board');
  assert.ok(Math.min(...seen.map(({ scale }) => scale)) < 0.1);
  assert.deepEqual(seen.at(-1), { x: 4, y: 6, scale: 1, lean: 0 });
});
