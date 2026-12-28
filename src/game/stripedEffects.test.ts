import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStripedCrossPrism,
  computeStripedDissolveBeads,
  computeStripedEdgeRebound,
  computeStripedHelixMotifs,
  computeStripedIdleDirectionPulse,
  computeStripedImpactArcs,
  computeStripedLaunchFan,
  computeStripedSlipstreamChevrons,
  STRIPED_COMET_ARRIVAL_U,
} from './stripedEffects';
import { CANDY_PALETTE, GameVfxState, type BoardMetrics } from './renderer';
import { renderRoyalEffects } from './royalEffects';

const METRICS: BoardMetrics = {
  cols: 8,
  rows: 8,
  cellSize: 58,
  originX: 80,
  originY: 80,
  boardWidth: 8 * 58,
  boardHeight: 8 * 58,
};

function makeSpyCtx() {
  let fills = 0;
  let strokes = 0;
  let nanArgs = 0;
  let saveDepth = 0;
  const check = (...args: unknown[]) => {
    for (const a of args) {
      if (typeof a === 'number' && !Number.isFinite(a)) nanArgs++;
    }
  };
  const grad = { addColorStop: (_o: number, _c: string) => {} };
  const ctx = {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#fff',
    strokeStyle: '#fff',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    save: () => { saveDepth++; },
    restore: () => { saveDepth--; },
    translate: (x: number, y: number) => check(x, y),
    rotate: (a: number) => check(a),
    scale: (x: number, y: number) => check(x, y),
    beginPath: () => {},
    closePath: () => {},
    clip: () => {},
    moveTo: (x: number, y: number) => check(x, y),
    lineTo: (x: number, y: number) => check(x, y),
    quadraticCurveTo: (a: number, b: number, c: number, d: number) => check(a, b, c, d),
    bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => check(a, b, c, d, e, f),
    arc: (x: number, y: number, r: number, s: number, e: number) => check(x, y, r, s, e),
    ellipse: (x: number, y: number, rx: number, ry: number, rot: number, s: number, e: number) =>
      check(x, y, rx, ry, rot, s, e),
    rect: (x: number, y: number, w: number, h: number) => check(x, y, w, h),
    roundRect: (x: number, y: number, w: number, h: number, r: number) => check(x, y, w, h, r),
    fillRect: (x: number, y: number, w: number, h: number) => { check(x, y, w, h); fills++; },
    fill: () => { fills++; },
    stroke: () => { strokes++; },
    drawImage: () => { fills++; },
    createLinearGradient: (a: number, b: number, c: number, d: number) => { check(a, b, c, d); return grad; },
    createRadialGradient: (a: number, b: number, c: number, d: number, e: number, f: number) => {
      check(a, b, c, d, e, f);
      return grad;
    },
  } as unknown as CanvasRenderingContext2D;
  return {
    ctx,
    get counts() {
      return { fills, strokes, nanArgs, saveDepth };
    },
  };
}

test('computeStripedEdgeRebound triggers on comet edge arrival and stays bounded and NaN-safe', () => {
  assert.equal(STRIPED_COMET_ARRIVAL_U, 0.36);

  const before = computeStripedEdgeRebound(0.14, 0.55, 58);
  assert.equal(before.active, false);
  assert.equal(before.flashAlpha, 0);

  const hit = computeStripedEdgeRebound(0.36, 1.0, 58);
  assert.equal(hit.active, true);
  assert.ok(hit.flashAlpha > 0.7 && hit.flashAlpha <= 1);
  assert.ok(hit.wallFlareHalfSpan > 20);
  assert.ok(hit.reboundAlpha > 0.25 && hit.reboundOffsetPx > 0);
  assert.ok(hit.prismRadius > 8);

  const late = computeStripedEdgeRebound(0.85, 1.0, 58);
  assert.equal(late.active, false);

  const nanSafe = computeStripedEdgeRebound(Number.NaN, Number.NaN, Number.NaN);
  assert.equal(nanSafe.active, false);
  assert.ok(Number.isFinite(nanSafe.flashAlpha) && Number.isFinite(nanSafe.reboundOffsetPx));
});

test('computeStripedDissolveBeads and computeStripedCrossPrism produce finite bounded geometry', () => {
  // No beads before pinch-dissolve
  assert.deepEqual(computeStripedDissolveBeads(100, 100, 400, 100, 58, 0, 1.2, 6), []);
  // Active pinch-dissolve produces crisp twinkling beads
  const beads = computeStripedDissolveBeads(100, 100, 400, 100, 58, 0.45, 1.2, 6);
  assert.ok(beads.length >= 2 && beads.length <= 6);
  for (const b of beads) {
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y));
    assert.ok(b.x >= 95 && b.x <= 405);
    assert.ok(b.radius >= 2 && b.alpha > 0 && b.alpha <= 1);
  }
  const nanBeads = computeStripedDissolveBeads(Number.NaN, 0, 300, 0, Number.NaN, 0.4, Number.NaN, 6);
  assert.ok(nanBeads.every((b) => Number.isFinite(b.x) && Number.isFinite(b.y)));

  // Cross prism peaks cleanly and extinguishes cleanly
  const prismPeak = computeStripedCrossPrism(0.14, 58);
  assert.equal(prismPeak.active, true);
  assert.ok(prismPeak.diamondRadius > 16 && prismPeak.alpha > 0.7);
  assert.ok(prismPeak.diagonalSpikeLen > 20);
  const prismDone = computeStripedCrossPrism(0.75, 58);
  assert.equal(prismDone.active, false);
  const prismNan = computeStripedCrossPrism(Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(prismNan.diamondRadius) && Number.isFinite(prismNan.alpha));
});

test('computeStripedIdleDirectionPulse produces counter-phased waves and glaze sweep', () => {
  const s = computeStripedIdleDirectionPulse(0.4, 0);
  assert.ok(s.waveA >= 0 && s.waveA < 1);
  assert.ok(s.waveB >= 0 && s.waveB < 1);
  assert.ok(Math.abs(((s.waveB - s.waveA + 1) % 1) - 0.5) < 1e-6);
  assert.ok(s.alphaA >= 0 && s.alphaA <= 1 && s.alphaB >= 0 && s.alphaB <= 1);
  assert.ok(s.glazeSweep >= -1 && s.glazeSweep <= 1 && s.glazeAlpha >= 0 && s.glazeAlpha <= 1);

  const nanPulse = computeStripedIdleDirectionPulse(Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanPulse.waveA) && Number.isFinite(nanPulse.glazeAlpha));
});

test('upgraded renderRoyalEffects striped pass renders cleanly across all phases with zero overlay leakage', () => {
  // Single H, Single V, and H+V Cross across launch, mid-flight, edge-rebound, and pinch-dissolve
  const scenarios: Array<Array<{ type: 'laser-h' | 'laser-v'; row: number; col: number; color: 'red' | 'blue' | 'yellow' }>> = [
    [{ type: 'laser-h', row: 3, col: 3, color: 'blue' }],
    [{ type: 'laser-v', row: 4, col: 4, color: 'yellow' }],
    [
      { type: 'laser-h', row: 3, col: 3, color: 'red' },
      { type: 'laser-v', row: 3, col: 3, color: 'blue' },
    ],
  ];

  for (const effects of scenarios) {
    for (const dt of [0.05, 0.16, 0.27, 0.44]) {
      const vfx = new GameVfxState();
      vfx.particleLevel = 'full';
      vfx.ingestEffects(effects, METRICS, METRICS.cellSize);
      vfx.step(dt, METRICS);

      const stripedSpy = makeSpyCtx();
      renderRoyalEffects(stripedSpy.ctx, vfx, METRICS, CANDY_PALETTE, 'striped');
      assert.equal(stripedSpy.counts.nanArgs, 0, 'striped pass must never pass NaN args');
      assert.equal(stripedSpy.counts.saveDepth, 0, 'striped pass must keep save/restore balanced');
      assert.ok(stripedSpy.counts.fills > 0 && stripedSpy.counts.strokes > 0);

      const overlaySpy = makeSpyCtx();
      renderRoyalEffects(overlaySpy.ctx, vfx, METRICS, CANDY_PALETTE, 'overlay');
      assert.equal(overlaySpy.counts.fills, 0, 'striped effects must stay behind items (0 overlay fills)');
      assert.equal(overlaySpy.counts.strokes, 0, 'striped effects must stay behind items (0 overlay strokes)');
      assert.equal(overlaySpy.counts.saveDepth, 0);
    }
  }
});

test('computeStripedHelixMotifs produces counter-phased braided strands and NaN-safe motes', () => {
  const emptyShort = computeStripedHelixMotifs(8, 58, 0.2, 0.5, 1.3, 6);
  assert.deepEqual(emptyShort.strands, [[], []]);
  assert.deepEqual(emptyShort.motes, []);

  const motif = computeStripedHelixMotifs(260, 58, 0.22, 0.35, 2.7, 6);
  assert.ok(motif.strands[0].length >= 6);
  assert.equal(motif.strands[0].length, motif.strands[1].length);
  // Counter-phased symmetry
  for (let i = 0; i < motif.strands[0].length; i++) {
    const a = motif.strands[0][i];
    const b = motif.strands[1][i];
    assert.ok(Math.abs(a.offsetPx + b.offsetPx) < 1e-6);
    assert.ok(Number.isFinite(a.distPx) && Number.isFinite(a.offsetPx) && a.alpha >= 0 && a.alpha <= 1);
  }
  assert.ok(motif.motes.length >= 2 && motif.motes.length <= 6);
  for (const m of motif.motes) {
    assert.ok(Number.isFinite(m.distPx) && Number.isFinite(m.offsetPx) && Number.isFinite(m.tangentAngle));
    assert.ok(m.radius >= 2 && m.alpha > 0 && m.alpha <= 1);
  }

  const late = computeStripedHelixMotifs(260, 58, 0.92, 0.5, 1.0, 6);
  assert.deepEqual(late.strands, [[], []]);
  const nanMotif = computeStripedHelixMotifs(Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.deepEqual(nanMotif.motes, []);
});

test('computeStripedSlipstreamChevrons and computeStripedImpactArcs stay bounded and NaN-safe', () => {
  const chevs = computeStripedSlipstreamChevrons(280, 58, 0.2, 0.4, 3.1, 5);
  assert.ok(chevs.length >= 2 && chevs.length <= 5);
  for (const c of chevs) {
    assert.ok(Number.isFinite(c.distPx) && c.halfSpan > 0 && c.sweep > 0 && c.thickness >= 1);
    assert.ok(c.alpha > 0 && c.alpha <= 1);
  }
  assert.deepEqual(computeStripedSlipstreamChevrons(280, 58, 0.9, 0.4, 3.1, 5), []);

  assert.deepEqual(computeStripedImpactArcs(0.15, 0.5, 58, 1.2, 8), []);
  const arcs = computeStripedImpactArcs(0.38, 1.0, 58, 1.2, 8);
  assert.equal(arcs.length, 8);
  const shardCount = arcs.filter((a) => a.kind === 'shard').length;
  const moteCount = arcs.filter((a) => a.kind === 'mote').length;
  assert.equal(shardCount, 4);
  assert.equal(moteCount, 4);
  for (const a of arcs) {
    assert.ok(Number.isFinite(a.inwardPx) && Number.isFinite(a.lateralPx));
    assert.ok(a.inwardPx >= 0 && a.radius >= 2 && a.alpha > 0 && a.alpha <= 1);
  }
  assert.deepEqual(computeStripedImpactArcs(Number.NaN, Number.NaN, Number.NaN, Number.NaN, 8), []);
});

test('computeStripedLaunchFan and GameVfxState striped emitters emit diverse candy-tinted pairs', () => {
  const fullFan = computeStripedLaunchFan(58, true);
  const lowFan = computeStripedLaunchFan(58, false);
  assert.ok(fullFan.length > lowFan.length);
  assert.ok(fullFan.some((s) => s.kind === 'confetti-ribbon'));
  assert.ok(fullFan.some((s) => s.kind === 'sugar-crystal'));
  assert.ok(fullFan.some((s) => s.kind === 'glow-ember'));
  assert.ok(fullFan.some((s) => s.kind === 'lightning-spark'));

  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  vfx.ingestEffects([{ type: 'laser-h', row: 3, col: 3, color: 'blue' }], METRICS, METRICS.cellSize);
  vfx.step(0.24, METRICS);
  const active = vfx.particles.filter((p) => p.active);
  assert.ok(active.length >= 16, 'expected rich multi-tier launch + wake burst');
  assert.ok(
    active.every((p) => p.color.toLowerCase() !== '#ffe183'),
    'striped wake particles must harmonize with candy palette instead of hardcoded yellow',
  );
  const kinds = new Set(active.map((p) => p.kind));
  assert.ok(kinds.has('confetti-ribbon') && kinds.has('sugar-crystal'));
});

