import assert from 'node:assert/strict';
import test from 'node:test';
import { findJewelSpot, getBoardPalette } from './boardArt';
import { VISUAL_THEMES } from './themes';
import type { WorldTheme } from './types';

const WORLDS: WorldTheme[] = ['sky-caramel', 'lotus-honey', 'frost-berry'];

/** Relative luminance, 0 (black) to 1 (white). */
function luminance(hex: string): number {
  assert.match(hex, /^#[0-9a-f]{6}$/);
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('every theme and world has a dark board that candies and light effects show up on', () => {
  for (const { id } of VISUAL_THEMES) {
    for (const world of WORLDS) {
      const { tray, wellA, wellB, frame, edge } = getBoardPalette(id, world);
      const [light, mid, dark] = frame.map(luminance);
      assert.ok(luminance(tray) < luminance(wellA) && luminance(wellA) < luminance(wellB), `${id}/${world} wells`);
      assert.ok(luminance(wellB) < 0.1, `${id}/${world} wells stay dark`);
      assert.ok(light > mid && mid > dark && dark > luminance(edge), `${id}/${world} frame is lit from above`);
    }
  }
  const [sky, lotus, frost] = WORLDS.map((world) => getBoardPalette('classic', world));
  assert.notDeepEqual(sky, lotus);
  assert.notDeepEqual(lotus, frost);
});

test('the jewel sits on a flat stretch of the top edge, as near the middle as it can', () => {
  assert.deepEqual(findJewelSpot([0, 0, 0, 0]), { x: 2, row: 0 });
  // A dip two squares wide has room for it, a dip of one does not.
  assert.deepEqual(findJewelSpot([0, 0, 0, 1, 1, 0, 0, 0]), { x: 4, row: 1 });
  assert.deepEqual(findJewelSpot([0, 0, 0, 1, 0, 0, 0]), { x: 1.5, row: 0 });
  assert.deepEqual(findJewelSpot([2, 1, 0, 1, 2]), { x: 2.5, row: 0 });
  // Empty columns hold nothing.
  assert.deepEqual(findJewelSpot([0, 0, -1, -1, 3, 3]), { x: 1, row: 0 });
  assert.equal(findJewelSpot([-1, -1]), null);
});
