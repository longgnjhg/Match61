import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeGraphicsSettings, applyGraphicsPreset } from './graphics';
import { HapticsEngine } from './haptics';

test('haptics buzz for events, but never pile up', () => {
  const calls: Array<number | number[]> = [];
  const engine = new HapticsEngine((pattern) => calls.push(pattern));
  assert.equal(engine.play('swap', 0), true);
  assert.equal(engine.play('swap', 30), false, 'too soon');
  assert.equal(engine.play('explosion', 40), true, 'a stronger one gets through');
  assert.equal(engine.play('laser', 60), false, 'a weaker one does not');
  assert.equal(engine.play('swap', 200), true);
  assert.equal(engine.play('tile-hover', 900), false, 'small things stay silent');
  engine.enabled = false;
  assert.equal(engine.play('victory', 2000), false);
  assert.deepEqual(calls, [8, 26, 8]);
});

test('the vibration setting is on by default, survives saving, and is kept by presets', () => {
  assert.equal(sanitizeGraphicsSettings({}).haptics, true);
  assert.equal(sanitizeGraphicsSettings({ haptics: false }).haptics, false);
  const off = sanitizeGraphicsSettings({ haptics: false });
  assert.equal(applyGraphicsPreset('low', off.colorblindSymbols, off.haptics).haptics, false);
});
