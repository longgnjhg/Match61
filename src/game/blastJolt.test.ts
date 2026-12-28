import assert from 'node:assert/strict';
import test from 'node:test';
import { BLAST_JOLT_SECONDS, computeBlockShift } from './blastJolt';

const blast = (life: number) => ({ row: 4, col: 4, radius: 1.5, life });

test('a blast knocks blocks away from it, nearer ones harder', () => {
  const near = computeBlockShift([blast(0.09)], 4, 5)!;
  const far = computeBlockShift([blast(0.125)], 4, 6)!;
  assert.ok(near.dx > 0.02 && Math.abs(near.dy) < 1e-9);
  assert.ok(near.dx > far.dx && far.dx > 0);
  assert.ok(computeBlockShift([blast(0.09)], 3, 4)!.dy < 0);
});

test('blocks wait for the blast, settle after it, and ignore distant ones', () => {
  assert.equal(computeBlockShift([blast(-0.1)], 4, 5), null);
  assert.equal(computeBlockShift([blast(BLAST_JOLT_SECONDS + 0.2)], 4, 5), null);
  assert.equal(computeBlockShift([blast(0.1)], 4, 8), null);
  assert.equal(computeBlockShift([], 4, 5), null);
});

test('many blasts at once never throw a block out of its cell', () => {
  for (let life = 0; life < 0.6; life += 0.01) {
    const shift = computeBlockShift(Array.from({ length: 12 }, () => blast(life)), 4, 5);
    if (shift) assert.ok(Math.hypot(shift.dx, shift.dy) <= 0.1301);
  }
});
