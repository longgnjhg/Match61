import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { assumeSpells, MAX_SPELL_PARTICLES, spellForBlast, SpellField, STRIDE, type SpellId } from './spells';
import { applyParticleTuning } from './particleTuning';
import { GameVfxState } from './renderer';

const METRICS = { originX: 0, originY: 0, cellSize: 50, boardWidth: 400, boardHeight: 400, rows: 8, cols: 8 };
const IDS: SpellId[] = ['burst', 'quake', 'nova', 'bloom', 'pop', 'gather', 'launch', 'laser', 'strike', 'crush', 'splinter', 'flake'];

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

test('a blast throws drops of candy, and every one of them is gone within a second', () => {
  for (const id of ['burst', 'quake', 'nova', 'bloom', 'pop', 'crush'] as const) {
    const field = new SpellField();
    field.cast(id, 0, 0, 50, '#ff4d6d');
    let drops = 0;
    for (let i = 0; i < field.count; i++) {
      const at = i * STRIDE;
      if (field.data[at + 11] !== 3) continue;
      drops++;
      assert.ok(field.data[at + 7] > 0, 'drops fall');
      assert.ok(field.data[at + 8] + field.data[at + 9] < 1);
    }
    assert.ok(drops >= 4, id);
  }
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
    field.cast(id, 100, 100, 80, id === 'nova' ? 'rainbow' : '#ff4d6d', { reach: 200 });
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

test('a striped candy fires a laser each way, to the last tile of its row or column', () => {
  for (const [type, across] of [['laser-h', 4], ['laser-v', 5]] as const) {
    const vfx = new GameVfxState();
    vfx.ingestEffects([{ type, row: 4, col: 2, color: 'blue' }], METRICS, 0);
    Object.assign(vfx.lasers[0], { minIdx: 1, maxIdx: 6 });
    for (let i = 0; i < 6; i++) vfx.step(1 / 60, METRICS);
    const arms = Array.from({ length: vfx.underSpells.count }, (_, k) => vfx.underSpells.data.subarray(k * STRIDE, (k + 1) * STRIDE)).filter((p) => p[11] === 10);
    assert.equal(arms.length, 2, type);
    const middle = type === 'laser-h' ? 125 : 225;
    const ends = arms.map((p) => Math.round(middle + Math.sign(p[across]) * p[10]));
    assert.ok(Math.abs(ends[0] - 50) <= 6 && Math.abs(ends[1] - 350) <= 6, `${type} ${ends}`);
    assert.equal(flying(vfx, 'lightning-bolt'), 0);
    assert.equal(vfx.spells.count, 0, 'nothing of it covers the candies');
    for (const p of arms) assert.equal(Math.floor(p[15] / 16), 128, 'half opacity');
  }
});

test('the plain beam stays where spells cannot be drawn', () => {
  assumeSpells(false);
  const vfx = new GameVfxState();
  vfx.ingestEffects([{ type: 'laser-h', row: 4, col: 4, color: 'blue' }], METRICS, 0);
  assert.equal(vfx.lasers[0].spell, undefined);
  assert.ok(flying(vfx, 'shockwave-ring') > 0);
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
