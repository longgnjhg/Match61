import assert from 'node:assert/strict';
import test from 'node:test';
import { drawFlourish, MAX_FLOURISHES, type Flourish, type FlourishKind } from './flourishes';
import { GameVfxState } from './renderer';

const metrics = { originX: 40, originY: 40, cellSize: 60, boardWidth: 420, boardHeight: 420, rows: 7, cols: 7 };

/** Counts filled shapes, and fails on a coordinate that is not finite or a transform left behind. */
function spy() {
  const seen = { fills: 0, depth: 0 };
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (obj, key: string) => key in obj ? obj[key] : (...args: number[]) => {
      args.forEach((v) => assert.ok(Number.isFinite(v), `${key} got ${v}`));
      if (key === 'fill') seen.fills++;
      if (key === 'save') seen.depth++;
      if (key === 'restore') seen.depth--;
    },
    set: (obj, key: string, value) => {
      if (key === 'globalAlpha') assert.ok(value >= 0 && value <= 1, `alpha ${value}`);
      obj[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, seen };
}

test('every flourish stays finite from start to finish, and draws less on lighter settings', () => {
  for (const kind of ['burst', 'fountain', 'swirl', 'fuse', 'dart', 'splash'] satisfies FlourishKind[]) {
    for (const count of [1, 7, 14]) {
      const f: Flourish = { kind, x: 100, y: 100, r: 120, colors: ['#f43f5e', '#38bdf8'], count, life: 0, maxLife: 1 };
      let full = 0;
      let reduced = 0;
      for (let step = 0; step < 20; step++) {
        f.life = step / 20;
        for (const level of [true, false]) {
          const { ctx, seen } = spy();
          drawFlourish(ctx, f, level);
          assert.equal(seen.depth, 0);
          if (level) full += seen.fills;
          else reduced += seen.fills;
        }
      }
      assert.ok(full > 0, `${kind} draws something`);
      if (count === 14) assert.ok(reduced < full * 0.75, `${kind} is lighter when reduced`);
      for (const life of [-0.1, 1, Number.NaN]) {
        const { ctx, seen } = spy();
        drawFlourish(ctx, { ...f, life }, true);
        assert.equal(seen.fills, 0, `${kind} is hidden at ${life}`);
      }
    }
  }
});

test('flourishes are capped, finish on their own, and respect the particle and motion settings', () => {
  const vfx = new GameVfxState();
  for (let i = 0; i < MAX_FLOURISHES + 5; i++) vfx.spawnSpecialBirthBurst(3, 3, 'red', 'striped-h', metrics);
  assert.equal(vfx.flourishes.length, MAX_FLOURISHES);
  for (let t = 0; t < 2; t += 1 / 60) vfx.step(1 / 60, metrics);
  assert.equal(vfx.flourishes.length, 0);

  for (const reducedMotion of [false, true]) {
    const still = new GameVfxState();
    still.particleLevel = reducedMotion ? 'full' : 'off';
    still.reducedMotion = reducedMotion;
    still.spawnDragonRescuePlume(6, 3, metrics);
    still.spawnBoardShuffleVortex(240, 240, 200);
    assert.equal(still.flourishes.length, 0);
  }
});

test('victory confetti climbs from both sides and falls back across the screen', () => {
  const vfx = new GameVfxState();
  vfx.spawnVictoryConfetti(400, 800);
  const ribbons = vfx.particles.filter((p) => p.active && p.kind === 'confetti-ribbon');
  assert.ok(ribbons.some((p) => p.x < 200) && ribbons.some((p) => p.x > 200));
  const start = ribbons[0].y;
  let top = start;
  for (let t = 0; t < 1; t += 1 / 60) {
    vfx.step(1 / 60);
    top = Math.min(top, ...ribbons.map((p) => p.y));
  }
  assert.ok(top < start - 250, `Rose to ${top} from ${start}`);
  assert.ok(ribbons.some((p) => p.vy > 0));

  const off = new GameVfxState();
  off.particleLevel = 'off';
  off.spawnVictoryConfetti(400, 800);
  assert.equal(off.activeParticleCount, 0);
});
