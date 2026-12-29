import assert from 'node:assert/strict';
import test from 'node:test';
import { SUGAR_SCATTER_SEC, writeSugarScatter } from './sfxDesigner';
import {
  computeCandySwapSpec,
  computeInvalidSwapSpec,
  computeObstacleShatterTail,
  computeUiFoleySpec,
  computeVictoryFanfareRecipe,
  soundEngine,
} from './sound';

test('UI foley specs stay crisp, distinct, and NaN-safe across all control kinds', () => {
  const click = computeUiFoleySpec('click', 1);
  const sw = computeUiFoleySpec('filter-switch', 1);
  const hover = computeUiFoleySpec('hover', 1, 3);
  const queued = computeUiFoleySpec('swap-queued', 1);
  const wheel = computeUiFoleySpec('wheel-tick', 1, 5);

  assert.ok(click.bodyStartHz > click.bodyEndHz, 'Click body drops crisply on press');
  assert.ok(click.releaseHz > click.bodyStartHz && click.releaseDelaySec > 0);
  assert.ok(sw.releaseHz > sw.bodyStartHz, 'Filter switch snaps upward on second phase');
  assert.ok(hover.bodyGain < click.bodyGain, 'Hover whisper stays quieter than click');
  assert.ok(queued.releaseHz > queued.bodyStartHz);
  assert.ok(wheel.bodyDurationSec < click.bodyDurationSec, 'Wheel tick is ultra-snappy');

  const nanSafe = computeUiFoleySpec('click', Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanSafe.bodyStartHz) && Number.isFinite(nanSafe.snapStartHz));
});

test('candy swap and invalid-swap specs deliver stereo crossing and rubbery recoil', () => {
  const swapCenter = computeCandySwapSpec(0, 1);
  assert.ok(swapCenter.panStart < 0 && swapCenter.panEnd > 0, 'Two candy glides cross stereo field');
  assert.ok(swapCenter.glideLowEndHz > swapCenter.glideLowStartHz);
  assert.ok(swapCenter.glideHighEndHz < swapCenter.glideHighStartHz);
  assert.ok(swapCenter.whooshEndHz > swapCenter.whooshStartHz);

  const swapEdge = computeCandySwapSpec(5, Number.NaN);
  assert.ok(swapEdge.panStart >= -0.82 && swapEdge.panEnd <= 0.82);

  const recoil = computeInvalidSwapSpec(1);
  assert.equal(recoil.length, 2);
  assert.ok(recoil[0].f0 > recoil[0].f1 && recoil[1].f0 > recoil[1].f1);
  assert.ok(recoil[1].f0 < recoil[0].f0, 'Second bounce drops lower playfully');
  assert.ok(recoil[1].offsetSec > recoil[0].offsetSec);
});

test('swap timing follows the drag, direction and remaining animation time', () => {
  const motion = { dx: 1, dy: 0, durationSec: 0.2, progress: 0.2 };
  const right = computeCandySwapSpec(0, 1, motion);
  const left = computeCandySwapSpec(0, 1, { ...motion, dx: -1 });
  assert.equal(left.panStart, -right.panStart);
  assert.equal(left.panEnd, -right.panEnd);
  assert.ok(Math.abs(right.crossingSec - 0.06) < 1e-6);
  assert.ok(Math.abs(right.settleSec - 0.16) < 1e-6);
  assert.ok(right.whooshDurationSec <= right.crossingSec);
  const rejected = computeCandySwapSpec(0, 1, { ...motion, rejected: true });
  assert.equal(rejected.panEnd, 0);
  assert.ok(rejected.settleSec < right.settleSec);
  const down = computeCandySwapSpec(0.4, 1, { dx: 0, dy: 1 });
  assert.equal(down.panStart, down.panEnd);
  assert.ok(down.descending);
  assert.equal(computeCandySwapSpec(0.4, 1, { dx: 0, dy: -1 }).descending, false);
});

test('sugar fragments have a clean attack, smaller bounces and a silent end at device sample rates', () => {
  for (const rate of [22050, 44100, 48000, 96000]) {
    const samples = new Float32Array(Math.ceil(rate * SUGAR_SCATTER_SEC));
    writeSugarScatter(samples, rate);
    const peak = (part: Float32Array) => Math.max(...part.map(Math.abs));
    const attack = peak(samples.subarray(0, Math.floor(rate * 0.02)));
    const tail = peak(samples.subarray(Math.floor(rate * 0.08)));
    assert.equal(samples[0], 0);
    assert.equal(samples.at(-1), 0);
    assert.ok(peak(samples) < 1 && attack > 0.3);
    assert.ok(tail > 0.02 && tail < attack * 0.5);
  }
});

test('obstacle shatter tails give each material family a distinct secondary release', () => {
  const families = ['crystal', 'shell', 'dense', 'pillow', 'gel'] as const;
  const kinds = new Set(families.map((fam) => computeObstacleShatterTail(fam, 0, 1).kind));
  assert.equal(kinds.size, 5);

  for (const fam of families) {
    const cracked = computeObstacleShatterTail(fam, 1, 1);
    const shattered = computeObstacleShatterTail(fam, 0, 1);
    assert.ok(shattered.gain > cracked.gain, `${fam} final shatter tail should bloom stronger`);
    assert.ok(Number.isFinite(shattered.freqHz) && shattered.freqHz > 100);
  }
});

test('victory fanfare recipe escalates smoothly with timpani anchors and stereo width', () => {
  const notes = computeVictoryFanfareRecipe(1);
  assert.equal(notes.length, 6);
  for (let i = 1; i < notes.length; i++) {
    assert.ok(notes[i].freqHz > notes[i - 1].freqHz);
    assert.ok(notes[i].offsetSec > notes[i - 1].offsetSec);
  }
  assert.equal(notes[0].timpani, true);
  assert.equal(notes[notes.length - 1].timpani, true);
  assert.equal(notes[notes.length - 1].sparkle, true);
  assert.equal(notes[notes.length - 1].pan, 0);
});

test('redesigned soundEngine voices including playUiPreviewDemo execute safely with mock AudioContext', () => {
  const pans: number[] = [];
  const freqs: number[] = [];
  const starts: number[] = [];
  const scatterStarts: number[] = [];
  let now = 2;
  const makeParam = (initial = 0, onSet?: (v: number) => void) => ({
    value: initial,
    setValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    linearRampToValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    exponentialRampToValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    setTargetAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    cancelScheduledValues() { return this; },
  });
  const makeNode = () => ({ connect() { return this; }, disconnect() {} });

  class FakeCtx {
    state: AudioContextState = 'running';
    get currentTime() { return now; }
    sampleRate = 44100;
    destination = makeNode();
    resume() { return Promise.resolve(); }
    createGain() { return { ...makeNode(), gain: makeParam(1) }; }
    createOscillator() {
      return {
        ...makeNode(), type: 'sine', frequency: makeParam(440, (v) => freqs.push(v)),
        start(time: number) { starts.push(time); }, stop() {},
      };
    }
    createBiquadFilter() {
      return { ...makeNode(), type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), gain: makeParam(0) };
    }
    createStereoPanner() {
      return { ...makeNode(), pan: makeParam(0, (v) => pans.push(v)) };
    }
    createDynamicsCompressor() {
      return {
        ...makeNode(),
        threshold: makeParam(-10),
        knee: makeParam(16),
        ratio: makeParam(4),
        attack: makeParam(0.004),
        release: makeParam(0.14),
      };
    }
    createWaveShaper() { return { ...makeNode(), curve: null, oversample: 'none' }; }
    createConvolver() { return { ...makeNode(), buffer: null }; }
    createDelay() { return { ...makeNode(), delayTime: makeParam(0.2) }; }
    createBuffer(ch: number, len: number, sr: number) {
      const data = Array.from({ length: ch }, () => new Float32Array(len));
      return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: (c: number) => data[c] ?? data[0] };
    }
    createBufferSource() {
      return {
        ...makeNode(),
        buffer: null as AudioBuffer | null,
        start(time: number) {
          if (this.buffer?.length === Math.ceil(SUGAR_SCATTER_SEC * 44100)) scatterStarts.push(time);
        },
        stop() {},
      };
    }
  }

  const g = globalThis as unknown as { window?: Record<string, unknown> };
  const prevWindow = g.window;
  const prevCtx = (soundEngine as unknown as { ctx: unknown }).ctx;
  const prevMuted = soundEngine.isMuted();
  try {
    g.window = { AudioContext: FakeCtx, setTimeout: () => 1, clearTimeout: () => {} };
    (soundEngine as unknown as { ctx: unknown }).ctx = null;
    soundEngine.setMuted(false);

    soundEngine.unlock();
    pans.length = 0;
    // Muting an individual mixer channel must also silence its studio samples.
    for (const [category, preview] of [
      ['ui', () => soundEngine.playUiPreviewDemo()],
      ['matches', () => soundEngine.playCascadePreviewDemo()],
      ['specials', () => soundEngine.playBlastPreviewDemo()],
      ['specials', () => soundEngine.playObstaclePreviewDemo()],
    ] as const) {
      const volume = soundEngine.getSfxCategoryVolume(category);
      try {
        soundEngine.setSfxCategoryVolume(category, 0);
        preview();
        assert.equal(freqs.length, 0, category);
      } finally {
        soundEngine.setSfxCategoryVolume(category, volume);
      }
    }

    soundEngine.playSwap(0, { dx: -1, dy: 0, rejected: true });
    assert.deepEqual(starts, [now, now], 'A rejected swipe has two pitch glides and no landing note');
    assert.deepEqual(pans.slice(0, 3), [0.26, 0, 0]);
    now++;
    pans.length = 0;
    soundEngine.playSwap(0, { dx: 1, dy: 0, durationSec: 0.16 });
    assert.deepEqual(pans.slice(0, 6), [-0.26, 0, 0.26, 0.26, 0, -0.26]);
    assert.ok(starts.includes(now + 0.16), 'The tap lands at the end of the swap');

    now++;
    soundEngine.playMatch(1, 0.2, 3, { pans: [0, 0.2, 0.4], releaseSec: 0.061 });
    assert.deepEqual(scatterStarts, [now + 0.061], 'The shell breaks at the visual release');
    now++;
    soundEngine.playClick();
    soundEngine.playFilterSwitch();
    soundEngine.playCandySelect(2, 7);
    soundEngine.playSwap(0);
    soundEngine.playInvalidSwap(0);
    soundEngine.playWheelTick(3);
    soundEngine.playLowMovesTick(2);
    soundEngine.playSwapQueued(4, 7);
    soundEngine.playObstacleCrack('ice', -0.2, 0);
    soundEngine.playObstacleCrack('soda', 0.2, 0);
    soundEngine.playVictory();
    soundEngine.playUiPreviewDemo();

    assert.ok(freqs.length >= 25, `Expected layered oscillators, got ${freqs.length}`);
    assert.ok(freqs.every((f) => Number.isFinite(f) && f > 0));
    assert.ok(pans.some((p) => p < -0.1) && pans.some((p) => p > 0.1), 'SFX should pan across stereo field');
  } finally {
    (soundEngine as unknown as { ctx: unknown }).ctx = prevCtx;
    soundEngine.setMuted(prevMuted);
    if (prevWindow === undefined) delete g.window;
    else g.window = prevWindow;
  }
});

test('combo foley families and explosion layer specs stay distinct, bounded, and NaN-safe', async () => {
  const { classifyComboFoley, computeExplosionLayerSpec } = await import('./sfxDesigner');
  assert.equal(classifyComboFoley('striped-striped'), 'stripe');
  assert.equal(classifyComboFoley('striped-wrapped'), 'striped-wrapped');
  assert.equal(classifyComboFoley('wrapped-wrapped'), 'wrapped');
  assert.equal(classifyComboFoley('fish-striped'), 'fish');
  assert.equal(classifyComboFoley('fish-wrapped'), 'fish');
  assert.equal(classifyComboFoley('fish-fish'), 'fish');
  assert.equal(classifyComboFoley('color-striped'), 'color-bomb');
  assert.equal(classifyComboFoley('color-color'), 'color-bomb');

  const small = computeExplosionLayerSpec(0.2, 1);
  const normal = computeExplosionLayerSpec(1, 1);
  const big = computeExplosionLayerSpec(5, 1.15);
  const bad = computeExplosionLayerSpec(Number.NaN, -2);

  assert.equal(small.clampedIntensity, 0.7);
  assert.equal(big.clampedIntensity, 1.3);
  assert.equal(bad.clampedIntensity, 1);
  assert.ok(big.boomLevel > normal.boomLevel && normal.boomLevel > small.boomLevel);
  assert.ok(big.crackleGain > normal.crackleGain && normal.crackleGain > small.crackleGain);
  assert.ok(big.shockGain > small.shockGain && big.sparkleGain > small.sparkleGain);
  assert.ok(
    [bad.boomLevel, bad.boomSize, bad.crackleHz, bad.shockStartHz, bad.sparkleHz].every(
      (n) => Number.isFinite(n) && n > 0,
    ),
  );
});

test('mallet tap ranges pitch-track cleanly and cascade milestones escalate smoothly', async () => {
  const { computeCascadeMilestoneSpec, computeMalletTapRange } = await import('./sfxDesigner');
  const low = computeMalletTapRange(220);
  const mid = computeMalletTapRange(440);
  const high = computeMalletTapRange(1320);
  const bad = computeMalletTapRange(Number.NaN);
  assert.ok(low.startHz < mid.startHz && mid.startHz < high.startHz);
  assert.ok(low.endHz < mid.endHz && mid.endHz < high.endHz);
  assert.ok(high.startHz <= 4400 && low.endHz >= 380);
  assert.ok(Number.isFinite(bad.startHz) && Number.isFinite(bad.endHz) && bad.startHz > bad.endHz);

  const c3 = computeCascadeMilestoneSpec(3);
  const c4 = computeCascadeMilestoneSpec(4);
  const c6 = computeCascadeMilestoneSpec(6);
  const c12 = computeCascadeMilestoneSpec(12);
  assert.equal(c3.crackleGain, 0);
  assert.ok(c4.crackleGain > 0 && c4.chorusGain === 0);
  assert.ok(c6.chorusGain > 0 && c6.noteGain > c3.noteGain && c6.boomLevel > c3.boomLevel);
  assert.ok(c12.noteCount >= c6.noteCount && c12.noteCount <= 6 && c12.reverb <= 0.52);
});


