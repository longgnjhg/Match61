import assert from 'node:assert/strict';
import test from 'node:test';
import { collectBoardLights, lightLevel, MAX_BOARD_LIGHTS, rimLightAt, type LightSources } from './boardLight';
import { computeBoardMetrics, GameVfxState } from './renderer';

const board = computeBoardMetrics(390, 844, 8, 8);
const cell = board.cellSize;
const none: LightSources = { juiceSplashes: [], explosionBlooms: [], lasers: [], colorBombNovas: [] };
const blast = (x: number, y: number) => ({ x, y, radius: cell * 1.6, color: '#ff4d6d', life: 0.08, maxLife: 0.58 });

test('light is dark before an effect starts and once it has ended', () => {
  assert.equal(lightLevel(-0.2, 0.5), 0);
  assert.equal(lightLevel(0, 0.5), 0);
  assert.equal(lightLevel(0.5, 0.5), 0);
  assert.equal(lightLevel(NaN, 0.5), 0);
  assert.ok(lightLevel(0.06, 0.5) > 0.95);
  assert.ok(lightLevel(0.4, 0.5) < lightLevel(0.2, 0.5));
});

test('a beam lights its own line, and a crowd of effects stays within the limit', () => {
  const flat = { orientation: 'h' as const, row: 3, col: 4, color: '#38bdf8', life: 0.1, maxLife: 0.56 };
  const [h] = collectBoardLights({ ...none, lasers: [flat] }, board);
  const [v] = collectBoardLights({ ...none, lasers: [{ ...flat, orientation: 'v' }] }, board);
  assert.ok(h.rx > h.ry && v.ry > v.rx);

  const crowd = Array.from({ length: 80 }, (_, i) => blast(i, i));
  const nova = { x: 9, y: 9, maxRadius: cell * 9, life: 0.1, maxLife: 0.6 };
  const lights = collectBoardLights({ ...none, explosionBlooms: crowd, colorBombNovas: [nova] }, board);
  assert.equal(lights.length, MAX_BOARD_LIGHTS);
  assert.ok(lights.some((l) => l.x === 9 && l.rx > cell * 5), 'the bomb keeps its light');
});

test('candies are lit on the side that faces the light, and not when out of reach', () => {
  const lights = collectBoardLights({ ...none, explosionBlooms: [blast(200, 200)] }, board);
  const right = rimLightAt(lights, 200 + cell * 1.4, 200, cell);
  const below = rimLightAt(lights, 200, 200 + cell * 1.4, cell);
  assert.ok(right && Math.abs(Math.cos(right.angle) + 1) < 1e-6);
  assert.ok(below && Math.abs(Math.sin(below.angle) + 1) < 1e-6);
  assert.equal(rimLightAt(lights, 200, 200, cell), null, 'the middle of the blast faces no side');
  assert.equal(rimLightAt(lights, 200 + cell * 12, 200, cell), null);
});

test('the board goes dark again after a real blast', () => {
  const vfx = new GameVfxState();
  vfx.ingestEffects(
    [{ type: 'explosion', row: 3, col: 3, radius: 1.6, color: 'red' }, { type: 'clear', row: 3, col: 3, color: 'red' }],
    board,
    0,
  );
  let brightest = 0;
  for (let t = 0; t < 2; t += 1 / 60) {
    vfx.step(1 / 60, board);
    for (const l of collectBoardLights(vfx, board)) brightest = Math.max(brightest, l.power);
  }
  assert.ok(brightest > 0.8);
  assert.equal(collectBoardLights(vfx, board).length, 0);
});
