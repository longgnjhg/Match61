import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { SPELLS, spellAlpha, spellForBlast, spellFrame, spellReady, type SpellId } from './spells';
import { applyParticleTuning } from './particleTuning';
import { GameVfxState } from './renderer';

const IDS = Object.keys(SPELLS) as SpellId[];
const METRICS = { originX: 0, originY: 0, cellSize: 50, boardWidth: 400, boardHeight: 400, rows: 8, cols: 8 };
const file = (id: SpellId) => new URL(`../../public/assets/exported-images/spells/${id}.webp`, import.meta.url);

const blast = (setup?: (vfx: GameVfxState) => void, radius = 1.7) => {
  const vfx = new GameVfxState();
  setup?.(vfx);
  vfx.ingestEffects([{ type: 'explosion', row: 4, col: 4, color: 'red', radius }], METRICS, 0);
  return vfx;
};
const rings = (vfx: GameVfxState) => vfx.particles.filter((p) => p.active && p.kind === 'shockwave-ring').length;

afterEach(() => applyParticleTuning({}));

test('a blast keeps its plain look until the pictures arrive', () => {
  const vfx = blast();
  assert.equal(vfx.spells.length, 0);
  assert.ok(rings(vfx) > 0);
  assert.ok(!vfx.explosionBlooms[0].spell);
});

test('with the pictures loaded', async (t) => {
  const g = globalThis as { Image?: unknown };
  const had = g.Image;
  class LoadedImage {
    naturalWidth = 1;
    onload?: () => void;
    set src(_: string) { this.onload?.(); }
  }
  g.Image = LoadedImage;
  // The first look asks for a sheet, and the next one finds it
  for (const id of IDS) spellReady(id);
  assert.ok(IDS.every(spellReady));

  await t.test('a blast is a spell in its candy colour, in place of the plain ring', () => {
    const vfx = blast();
    assert.deepEqual(vfx.spells.map(({ id, tint }) => [id, tint]), [['burst', '#ff4d6d']]);
    assert.equal(rings(vfx), 0);
    assert.ok(vfx.explosionBlooms[0].spell);
    for (let i = 0; i < 90; i++) vfx.step(1 / 60, METRICS);
    assert.equal(vfx.spells.length, 0);
  });

  await t.test('players who want fewer effects keep the plain look', () => {
    assert.equal(blast((vfx) => { vfx.reducedMotion = true; }).spells.length, 0);
    assert.equal(blast((vfx) => { vfx.particleLevel = 'off'; }).spells.length, 0);
  });

  await t.test('a storm of blasts stays limited', () => {
    const vfx = new GameVfxState();
    for (let i = 0; i < 12; i++) {
      vfx.ingestEffects(
        Array.from({ length: 8 }, (_, col) => ({ type: 'clear' as const, row: i % 8, col, color: 'blue' as const })), METRICS, 0);
    }
    assert.ok(vfx.spells.length > 0 && vfx.spells.length <= 14);
  });

  await t.test('the Particle Studio can change them', () => {
    applyParticleTuning({ spell: { size: 2, tint: '#00ff00' } });
    const [spell] = blast().spells;
    assert.equal(spell.radius, 50 * 1.7 * 2);
    assert.equal(spell.tint, '#00ff00');
  });
  g.Image = had;
});

test('larger blasts use larger spells', () => {
  assert.deepEqual([0.9, 1.28, 1.7, 2.8].map(spellForBlast), ['petal', 'petal', 'burst', 'quake']);
});

test('a spell plays every frame once and is gone at the end', () => {
  for (const id of IDS) {
    const { frames } = SPELLS[id];
    const played = Array.from({ length: 200 }, (_, i) => spellFrame(id, i / 200));
    assert.equal(new Set(played).size, frames);
    assert.equal(spellFrame(id, 1), frames - 1);
  }
  assert.equal(spellAlpha(0.2), 1);
  assert.ok(spellAlpha(0.6) < 0.6);
  assert.ok(spellAlpha(0.98) < 0.05);
  assert.equal(spellAlpha(1), 0);
});

test('every sheet is there, in the size the game expects', () => {
  for (const id of IDS) {
    assert.ok(existsSync(file(id)), id);
    const data = readFileSync(file(id));
    assert.equal(data.toString('ascii', 12, 16), 'VP8X');
    const { px, frames } = SPELLS[id];
    assert.equal(data.readUIntLE(24, 3) + 1, px * 6);
    assert.equal(data.readUIntLE(27, 3) + 1, px * Math.ceil(frames / 6));
  }
});
