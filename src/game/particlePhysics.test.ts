import assert from 'node:assert/strict';
import test from 'node:test';
import {
  candyTrailOffset,
  computeBubbleLifeState,
  computeCrystalGlintState,
  computeDropletMotionState,
  computeEmberTurbulence,
  computePetalFlutterState,
  computeRibbonFlutterState,
  computeSparkleTwinkle,
} from './particlePhysics';
import { GameVfxState } from './renderer';
import { renderRoyalParticles } from './royalEffects';

test('candy trails rewind the flight and start over at a bounce', () => {
  const start = candyTrailOffset(120, -90, 800, 0.95, 0);
  assert.equal(Math.hypot(start.x, start.y), 0);
  // Without drag the path is a parabola, including at its apex.
  const apex = candyTrailOffset(100, 0, 800, 1, 0.05);
  assert.equal(apex.x, -5);
  assert.ok(Math.abs(apex.y - 1) < 1e-8);
  const drag = candyTrailOffset(100, 0, 800, 0.95, 0.05);
  assert.ok(drag.x < apex.x && drag.y > apex.y);
  assert.deepEqual(candyTrailOffset(100, 0, 800, 0.95, 1), candyTrailOffset(100, 0, 800, 0.95, 0.085));
});

test('computeBubbleLifeState wobbles organically in flight and triggers a crisp pop-ring burst at end of life', () => {
  const mid = computeBubbleLifeState(0.4, 0.22, 1.3);
  assert.equal(mid.isPopping, false);
  assert.equal(mid.bodyAlphaScale, 1);
  assert.equal(mid.popAlpha, 0);
  assert.ok(mid.wobbleX > 0.85 && mid.wobbleX < 1.15);

  const popMid = computeBubbleLifeState(0.93, 0.55, 1.3);
  assert.equal(popMid.isPopping, true);
  assert.ok(popMid.popAlpha > 0.5);
  assert.ok(popMid.popRingScale > 1.2);
  assert.ok(popMid.bodyAlphaScale < 0.2);

  const popEnd = computeBubbleLifeState(1, 0.6, 1.3);
  assert.equal(popEnd.isPopping, true);
  assert.ok(popEnd.popAlpha < 0.05);
});

test('computeRibbonFlutterState produces bounded 3D twist, S-wave flutter, and foil sheen', () => {
  for (let i = 0; i < 20; i++) {
    const r = computeRibbonFlutterState(i * 0.04, i * 0.3, 1.1);
    assert.ok(r.flipScaleY >= 0.24 && r.flipScaleY <= 1);
    assert.ok(r.waveAmp >= -1 && r.waveAmp <= 1);
    assert.ok(r.sheenAlpha >= 0 && r.sheenAlpha <= 1);
  }
  const nanSafe = computeRibbonFlutterState(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(Number.isFinite(nanSafe.flipScaleY) && nanSafe.flipScaleY >= 0.24);
  assert.ok(Number.isFinite(nanSafe.sheenAlpha));
});

test('computeDropletMotionState stretches with velocity and emits bounded bounce splats', () => {
  const slow = computeDropletMotionState(10, 10, undefined, 0.9);
  const fast = computeDropletMotionState(300, -180, undefined, 0.9);
  assert.ok(fast.elongation > slow.elongation, 'faster droplets must elongate further');
  assert.equal(slow.hasBounceSplat, false);

  const bounced = computeDropletMotionState(80, -120, 0.05, 0.7);
  assert.equal(bounced.hasBounceSplat, true);
  assert.ok(bounced.splatAlpha > 0.2 && bounced.splatAlpha <= 1);
  assert.ok(bounced.splatProgress > 0 && bounced.splatProgress < 1);

  const expired = computeDropletMotionState(80, -120, 0.4, 0.7);
  assert.equal(expired.hasBounceSplat, false);
  assert.equal(expired.splatAlpha, 0);

  const nanSafe = computeDropletMotionState(Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanSafe.elongation) && nanSafe.elongation >= 1);
  assert.equal(nanSafe.hasBounceSplat, false);
});

test('computeCrystalGlintState flashes sharpest at grazing facet angles and stays NaN-safe', () => {
  // Choose a rotation where cos(rotation * 1.65) is near 0 (grazing angle) vs near 1 (flat)
  const grazingRot = (Math.PI * 0.5) / 1.65;
  const grazing = computeCrystalGlintState(grazingRot, 0.85, 0);
  const flat = computeCrystalGlintState(0, 0.85, 0);
  assert.ok(grazing.glintAlpha > 0.7, `expected strong grazing glint, got ${grazing.glintAlpha}`);
  assert.equal(flat.glintAlpha, 0);
  assert.ok(grazing.facetScaleX >= 0.55 && flat.facetScaleX <= 1);

  const nanSafe = computeCrystalGlintState(Number.NaN, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanSafe.facetScaleX) && Number.isFinite(nanSafe.glintAlpha));
});

test('computePetalFlutterState, computeEmberTurbulence, and computeSparkleTwinkle return bounded finite modulation', () => {
  const petal = computePetalFlutterState(0.25, 1.2, 2.5);
  assert.ok(petal.tiltScaleY >= 0.44 && petal.tiltScaleY <= 1);
  assert.ok(petal.shimmerAlpha >= 0 && petal.shimmerAlpha <= 1);

  const ember = computeEmberTurbulence(1.4, 0.3, 4);
  assert.ok(Math.abs(ember.driftX) <= 38 && Math.abs(ember.driftY) <= 13);
  assert.ok(ember.corePulse >= 0.72 && ember.corePulse <= 1.26);

  const twinkle = computeSparkleTwinkle(2.1, 3.7, 0.65);
  assert.ok(twinkle.twinkle >= 0.5 && twinkle.twinkle <= 1);
  assert.ok(twinkle.spikeScale >= 0.8 && twinkle.spikeScale <= 1.27);
  assert.ok(Number.isFinite(twinkle.crossAngle));

  const nanEmber = computeEmberTurbulence(Number.NaN, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanEmber.driftX) && Number.isFinite(nanEmber.corePulse));
});

test('renderRoyalParticles renders all 12 particle kinds cleanly with balanced canvas stack and valid alpha', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  const kinds = [
    'jelly-droplet',
    'sugar-crystal',
    'candy-shard',
    'star-burst',
    'confetti-ribbon',
    'petal-spark',
    'lightning-bolt',
    'shockwave-ring',
    'glow-ember',
    'lightning-spark',
    'bubble',
    'crumb',
  ] as const;

  for (let i = 0; i < kinds.length; i++) {
    vfx.spawnParticle(
      120 + i * 24,
      180,
      180 - i * 20,
      -120 + i * 15,
      8,
      '#ff4d6d',
      0.6,
      kinds[i],
      { secondaryColor: '#fff1f2', keepAll: true },
    );
  }

  // Trigger a bounce on the jelly-droplet and candy-shard to test bounce splash & flash branches
  for (const p of vfx.particles) {
    if (p.active && (p.kind === 'jelly-droplet' || p.kind === 'candy-shard')) {
      p.lastBounceLife = 0.12;
    }
  }

  let depth = 0;
  let fills = 0;
  let strokes = 0;
  const grad = { addColorStop() {} };
  const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get(obj, key: string) {
      if (key in obj) return obj[key];
      if (key === 'createRadialGradient' || key === 'createLinearGradient') {
        return (...args: number[]) => {
          args.forEach((v) => assert.ok(Number.isFinite(v), `${key} got ${v}`));
          return grad;
        };
      }
      return (...args: number[]) => {
        args.forEach((v) => {
          if (typeof v === 'number') assert.ok(Number.isFinite(v), `${key} got ${v}`);
        });
        if (key === 'save') depth++;
        if (key === 'restore') depth--;
        if (key === 'fill' || key === 'fillRect') fills++;
        if (key === 'stroke') strokes++;
        if (key === 'arc') assert.ok(args[2] >= 0, `arc negative radius ${args[2]}`);
        if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, `ellipse negative radii`);
      };
    },
    set(obj, key: string, value) {
      if (key === 'globalAlpha') {
        assert.ok(typeof value === 'number' && value >= 0 && value <= 1, `alpha out of bounds: ${value}`);
      }
      obj[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  // Step through early, mid (post-bounce), and end-of-life (bubble pop burst)
  for (const dt of [0.15, 0.22, 0.18]) {
    vfx.step(dt);
    renderRoyalParticles(ctx, vfx);
    assert.equal(depth, 0, 'Canvas save/restore stack must remain balanced');
  }
  assert.ok(fills > 30, `Expected rich particle fill draw calls, got ${fills}`);
  assert.ok(strokes > 0, 'Rings and bubbles are stroked');
});
