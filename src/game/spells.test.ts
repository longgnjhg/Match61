import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { assumeSpells, MAX_SPELL_PARTICLES, spellForBlast, SpellField, STRIDE, type SpellId } from './spells';
import { applyParticleTuning } from './particleTuning';
import { GameVfxState } from './renderer';

const METRICS = { originX: 0, originY: 0, cellSize: 50, boardWidth: 400, boardHeight: 400, rows: 8, cols: 8 };
const IDS: SpellId[] = ['burst', 'quake', 'nova', 'bloom', 'pop', 'gather', 'lance', 'strike', 'crush', 'splinter', 'flake'];

const blast = (setup?: (vfx: GameVfxState) => void) => {
  const vfx = new GameVfxState();
  setup?.(vfx);
  vfx.ingestEffects([{ type: 'explosion', row: 4, col: 4, color: 'red', radius: 1.7 }], METRICS, 0);
  return vfx;
};
const flying = (vfx: GameVfxState, kind: string) => vfx.particles.filter((p) => p.active && p.kind === kind).length;

beforeEach(() => assumeSpells(true));
afterEach(() => {
  assumeSpells(null);
  applyParticleTuning({});
});

test('a blast is a spell in place of the plain ring, and clears fast', () => {
  const vfx = blast();
  assert.ok(vfx.spells.count > 25);
  assert.equal(flying(vfx, 'shockwave-ring'), 0);
  for (let i = 0; i < 90; i++) vfx.step(1 / 60, METRICS);
  assert.ok(!vfx.spells.active);
});

test('the plain look stays where spells cannot be drawn, or are not wanted', () => {
  assert.equal(blast((vfx) => { vfx.reducedMotion = true; }).spells.count, 0);
  assert.equal(blast((vfx) => { vfx.particleLevel = 'off'; }).spells.count, 0);
  assumeSpells(false);
  const vfx = blast();
  assert.equal(vfx.spells.count, 0);
  assert.ok(flying(vfx, 'shockwave-ring') > 0);
});

test('every spell throws sound particles and then ends', () => {
  for (const id of IDS) {
    const field = new SpellField();
    field.cast(id, 100, 100, 80, id === 'nova' ? 'rainbow' : '#ff4d6d');
    assert.ok(field.data.subarray(0, field.count * STRIDE).every(Number.isFinite), id);
    for (let i = 0; i < field.count; i++) assert.notEqual(field.data[i * STRIDE + 6], 0, 'the shader divides by drag');
    let seconds = 0;
    while (field.active) {
      field.step(1 / 60);
      seconds += 1 / 60;
      assert.ok(seconds < 1.2, id);
    }
  }
});

test('streamers arrive at the middle just as the blast goes off', () => {
  const field = new SpellField();
  field.cast('gather', 0, 0, 100, '#ff4d6d');
  for (let i = 0; i < field.count; i++) {
    const [, , x, , vx, , drag, , , life] = field.data.subarray(i * STRIDE);
    assert.ok(Math.abs(x + vx * (1 - Math.exp(-drag * life)) / drag) < 0.1);
  }
});

test('a wind-up starts once, however often it is asked for', () => {
  const vfx = new GameVfxState();
  assert.ok(vfx.chargeSpell(1, 1, 75, 75, 80, '#ff4d6d'));
  const { count } = vfx.spells;
  assert.ok(vfx.chargeSpell(1, 1, 75, 75, 80, '#ff4d6d'));
  assert.equal(vfx.spells.count, count);
});

test('a storm of blasts stays within the room there is', () => {
  const field = new SpellField();
  for (let i = 0; i < 120; i++) field.cast('quake', 0, 0, 100, '#ff4d6d');
  assert.equal(field.count, MAX_SPELL_PARTICLES);
});

test('a striped beam sheds crystals to both sides of its path, whichever way it runs', () => {
  for (const [type, across] of [['laser-h', 5], ['laser-v', 4]] as const) {
    const vfx = new GameVfxState();
    vfx.ingestEffects([{ type, row: 4, col: 4, color: 'blue' }], METRICS, 0);
    let most = 0;
    let sides = new Set<number>();
    for (let i = 0; i < 30; i++) {
      vfx.step(1 / 60, METRICS);
      if (vfx.spells.count <= most) continue;
      most = vfx.spells.count;
      sides = new Set(Array.from({ length: most }, (_, k) => Math.sign(vfx.spells.data[k * STRIDE + across])));
    }
    assert.ok(most > 10, `${type} ${most}`);
    assert.ok(sides.has(1) && sides.has(-1));
  }
});

test('blockers break into their own kind of pieces', () => {
  const shapesOf = (obstacle: 'ice' | 'icing') => {
    const vfx = new GameVfxState();
    vfx.spawnObstacleDebris(3, 3, obstacle, METRICS);
    return new Set(Array.from({ length: vfx.spells.count }, (_, k) => vfx.spells.data[k * STRIDE + 11]));
  };
  assert.ok(shapesOf('ice').has(8) && !shapesOf('ice').has(6));
  assert.ok(shapesOf('icing').has(6) && !shapesOf('icing').has(8));
});

test('larger blasts use larger spells', () => {
  assert.deepEqual([0.9, 1.28, 1.7, 2.8].map(spellForBlast), ['bloom', 'bloom', 'burst', 'quake']);
});

test('the Particle Studio can change them', () => {
  const plain = blast().spells.count;
  applyParticleTuning({ spell: { amount: 2, tint: '#00ff00' } });
  const { spells } = blast();
  assert.ok(spells.count > plain * 1.4);
  assert.deepEqual([...spells.data.subarray(20, 23)], [0, 1, 0]);
});
