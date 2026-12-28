import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCellOutline } from './cellOutline';

const cellsOf = (...rows: string[]) =>
  rows.flatMap((line, row) => [...line].flatMap((ch, col) => (ch === '#' ? [{ row, col }] : [])));

/** Shoelace area of a loop pushed outward: positive for outer edges, negative for holes. */
const area = (loop: ReturnType<typeof buildCellOutline>[number], outset = 0) =>
  loop.reduce((sum, p, i) => {
    const q = loop[(i + 1) % loop.length];
    const [px, py] = [p.x + p.nx * outset, p.y + p.ny * outset];
    const [qx, qy] = [q.x + q.nx * outset, q.y + q.ny * outset];
    return sum + (px * qy - qx * py) / 2;
  }, 0);

test('a cell outline is one closed loop of corners that grows outward', () => {
  const [loop, ...rest] = buildCellOutline(cellsOf('##', '##'), 10);
  assert.equal(rest.length, 0);
  assert.equal(loop.length, 4);
  assert.ok(loop.every((p) => p.convex));
  assert.equal(area(loop), 400);
  assert.equal(area(loop, 1), 22 * 22);
});

test('an L shape has one inner corner', () => {
  const [loop] = buildCellOutline(cellsOf('#.', '##'), 1);
  assert.equal(loop.length, 6);
  assert.equal(loop.filter((p) => !p.convex).length, 1);
  assert.equal(area(loop), 3);
});

test('holes get their own loop, which shrinks as the outline grows', () => {
  const loops = buildCellOutline(cellsOf('###', '#.#', '###'), 10);
  assert.equal(loops.length, 2);
  const hole = loops.find((loop) => area(loop) < 0)!;
  assert.equal(area(hole), -100);
  assert.equal(area(hole, 1), -64);
});

test('cells touching only at a corner keep separate outlines, and no cells give none', () => {
  const loops = buildCellOutline(cellsOf('#.', '.#'), 1);
  assert.deepEqual(loops.map((loop) => loop.length), [4, 4]);
  assert.deepEqual(buildCellOutline([], 1), []);
});
