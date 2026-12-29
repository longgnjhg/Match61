import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { buildScene, PARTICLE_SCENES, playScene, type ParticleSceneId } from './particleScenes';
import { applyParticleTuning, parseParticleTuning, sanitizeParticleTuning, SHIPPED_TUNING } from './particleTuning';
import { GameVfxState } from './renderer';

const METRICS = { originX: 10, originY: 10, cellSize: 50, boardWidth: 300, boardHeight: 300, rows: 6, cols: 6 };

afterEach(() => applyParticleTuning({}));

const throwStar = () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  vfx.spawnParticle(0, 0, 100, -50, 10, '#ff0000', 1, 'star-burst', { gravity: 200, keepAll: true });
  return vfx.particles.filter((p) => p.active);
};

test('a tuned particle takes on every setting, and others stay as designed', () => {
  const [plain] = throwStar();
  applyParticleTuning({ 'star-burst': { size: 2, speed: 0.5, life: 3, gravity: -1, spin: 0, opacity: 0.5, tint: '#00ff00' } });
  const [star] = throwStar();
  assert.equal(star.size, plain.size * 2);
  assert.deepEqual([star.vx, star.vy, star.maxLife, star.gravity, Math.abs(star.vRot)], [50, -25, 3, -200, 0]);
  assert.equal(star.color, '#00ff00');
  assert.equal(star.alpha, plain.alpha * 0.5);
  applyParticleTuning({ bubble: { size: 2 } });
  assert.equal(throwStar()[0].size, plain.size);
});

test('amount removes or multiplies a particle', () => {
  assert.equal(throwStar().length, 1);
  applyParticleTuning({ 'star-burst': { amount: 0 } });
  assert.equal(throwStar().length, 0);
  applyParticleTuning({ 'star-burst': { amount: 3 } });
  assert.equal(throwStar().length, 3);
});

test('a code keeps only settings that make sense', () => {
  assert.deepEqual(
    sanitizeParticleTuning({
      bubble: { size: 99, speed: 'fast', life: Number.NaN, spin: 1, tint: 'url(x)' },
      lightning: { size: 0.5, tint: '#ffffff', gravity: 2 },
      nonsense: { size: 2 },
      crumb: null,
    }),
    { bubble: { size: 3 }, lightning: { size: 0.5 } },
  );
  assert.equal(parseParticleTuning('hello'), null);
  assert.equal(parseParticleTuning('[1]'), null);
  assert.deepEqual(parseParticleTuning('{"crumb":{"amount":0}}'), { crumb: { amount: 0 } });
});

test('the look every player gets is a valid code', () => {
  assert.deepEqual(sanitizeParticleTuning(SHIPPED_TUNING), SHIPPED_TUNING);
});

test('every preview scene sets something off', () => {
  for (const scene of Object.keys(PARTICLE_SCENES) as ParticleSceneId[]) {
    const vfx = new GameVfxState();
    vfx.particleLevel = 'full';
    playScene(scene, buildScene(scene), vfx, METRICS);
    assert.ok(vfx.activeParticleCount + vfx.shatter.wedges.length > 0, scene);
  }
});
