import assert from 'node:assert/strict';
import test from 'node:test';

test('the game still loads, with working sound settings, when the browser blocks site data', async () => {
  Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    },
  });
  const { soundEngine } = await import('./sound');
  const before = soundEngine.isMuted();
  soundEngine.setMuted(!before);
  assert.equal(soundEngine.isMuted(), !before);
});

test('the punch bus passes silence through as silence', async () => {
  const { warmSaturationCurve } = await import('./sound');
  const curve = warmSaturationCurve(1.55);
  assert.equal(curve.length % 2, 1);
  assert.equal(curve[(curve.length - 1) / 2], 0);
  assert.equal(curve[0], -1);
  assert.equal(curve[curve.length - 1], 1);
});

test('every step of the finale keeps its laser, blast and rising note', async () => {
  const { SfxConcurrencyLimiter, SFX_PRIORITY } = await import('./sound');
  const limiter = new SfxConcurrencyLimiter(3);
  for (let step = 0; step < 8; step++) {
    const now = step * 330;
    assert.ok(limiter.acquire('laser', 340, SFX_PRIORITY.MILESTONE, now), `laser ${step}`);
    assert.ok(limiter.acquire('explosion', 410, SFX_PRIORITY.BLAST, now), `explosion ${step}`);
    assert.ok(limiter.acquire('match', 380, SFX_PRIORITY.MATCH, now), `match ${step}`);
    assert.equal(limiter.getActiveCount(now), 3);
  }
});

test('a fanfare keeps its slot until it ends', async () => {
  const { SfxConcurrencyLimiter, SFX_PRIORITY } = await import('./sound');
  const limiter = new SfxConcurrencyLimiter(1);
  assert.ok(limiter.acquire('victory', 1000, SFX_PRIORITY.FANFARE, 0));
  assert.equal(limiter.acquire('explosion', 400, SFX_PRIORITY.BLAST, 950), null);
  assert.ok(limiter.acquire('explosion', 400, SFX_PRIORITY.BLAST, 1001));
});

test('a chain climbs step by step and bigger matches run on higher', async () => {
  const { matchArpeggio } = await import('./sound');
  for (let cascade = 1; cascade < 7; cascade++) {
    assert.ok(matchArpeggio(cascade + 1, 3)[0] > matchArpeggio(cascade, 3)[0]);
  }
  for (const cascade of [1, 4, 7, 20]) {
    const run = matchArpeggio(cascade, 6);
    assert.equal(run.length, 5);
    for (let i = 1; i < run.length; i++) assert.ok(run[i] > run[i - 1], `cascade ${cascade}`);
    assert.ok(run[4] < 4000);
  }
});

test('every world song is whole, in range, and lands on its chords', async () => {
  const { STORYBOOK_SONGS, noteHz } = await import('./sound');
  assert.ok(Math.abs(noteHz('A4') - 440) < 1e-9 && Math.abs(noteHz('C#5') - 554.37) < 0.01);
  const pitch = (hz: number) => Math.round(12 * Math.log2(hz / 440) + 120) % 12;
  for (const [world, song] of Object.entries(STORYBOOK_SONGS)) {
    assert.equal(song.tune.length, 128, world);
    assert.equal(song.chords.length, 16, world);
    assert.ok(song.tune.every((hz) => hz === 0 || (hz > 380 && hz < 1200)), world);
    song.chords.forEach((chord, measure) => {
      assert.equal(chord.bass.length, 2);
      assert.equal(chord.notes.length, 4);
      const first = pitch(song.tune[measure * 8]);
      const near = chord.notes.map(pitch);
      // Colour notes a second above the chord are fine; anything else on the downbeat is a wrong note
      assert.ok(near.includes(first) || near.includes((first + 10) % 12), `${world} measure ${measure + 1}`);
    });
  }
});

test('effect noise is pulled out of the treble without reordering bright and dull', async () => {
  const { softenNoiseHz } = await import('./sound');
  assert.equal(softenNoiseHz(240), 240);
  assert.equal(softenNoiseHz(900), 900);
  const bright = [1500, 3200, 5200, 9000].map(softenNoiseHz);
  assert.ok(bright.every((hz, i) => hz < 3000 && (i === 0 || hz > bright[i - 1])));
});

test('the boom of a match climbs with the chain and then holds', async () => {
  const { boomPitch } = await import('./sound');
  const chain = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(boomPitch);
  assert.equal(chain[0], 1);
  for (let i = 1; i < 7; i++) assert.ok(chain[i] > chain[i - 1]);
  assert.equal(chain[8], chain[6]);
  assert.ok(chain[8] < 1.8, 'long chains still boom');
});

test('striped blasts and the blast preview include the stripe rush sweep and dual booms', async () => {
  const { soundEngine } = await import('./sound');
  let bufferSources = 0;
  let oscillators = 0;
  const pans: number[] = [];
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
    currentTime = 5;
    sampleRate = 44100;
    destination = makeNode();
    resume() { return Promise.resolve(); }
    createGain() { return { ...makeNode(), gain: makeParam(1) }; }
    createOscillator() {
      oscillators++;
      return { ...makeNode(), type: 'sine', frequency: makeParam(440), start() {}, stop() {} };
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
      bufferSources++;
      return { ...makeNode(), buffer: null, loop: false, start() {}, stop() {} };
    }
  }

  const prevWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prevCtx = (soundEngine as unknown as { ctx: unknown }).ctx;
  const prevMuted = soundEngine.isMuted();
  try {
    Object.defineProperty(globalThis, 'window', {
      value: { AudioContext: FakeCtx, setTimeout: () => 1, clearTimeout: () => {} },
      configurable: true,
      writable: true,
    });
    (soundEngine as unknown as { ctx: unknown }).ctx = null;
    soundEngine.setMuted(false);

    soundEngine.playLaser(0);
    // 5 noise sweeps from playStripeRush + 2 from the stereo booms; 2 FM oscs + 4 boom oscs
    assert.ok(bufferSources >= 7, `expected stripe rush + boom noise layers, got ${bufferSources}`);
    assert.ok(oscillators >= 6, `expected FM zip + boom oscillators, got ${oscillators}`);
    assert.ok(pans.some((p) => p < -0.3) && pans.some((p) => p > 0.3));

    bufferSources = 0;
    oscillators = 0;
    soundEngine.playBlastPreviewDemo();
    assert.ok(bufferSources >= 8, `expected blast demo stripe rush + 3 boom noise layers, got ${bufferSources}`);
    assert.ok(oscillators >= 8, `expected blast demo FM zip + 3 boom oscillators, got ${oscillators}`);
  } finally {
    (soundEngine as unknown as { ctx: unknown }).ctx = prevCtx;
    soundEngine.setMuted(prevMuted);
    if (prevWindowDesc === undefined) delete (globalThis as Record<string, unknown>).window;
    else Object.defineProperty(globalThis, 'window', prevWindowDesc);
  }
});

test('upgraded match, lightning, explosion, combo, color bomb, shuffle, and UFO effects layer foley and per-voice delay', async () => {
  const { soundEngine } = await import('./sound');
  let bufferSources = 0;
  let oscillators = 0;
  let delaysConnected = 0;
  const pans: number[] = [];
  const makeParam = (initial = 0, onSet?: (v: number) => void) => ({
    value: initial,
    setValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    linearRampToValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    exponentialRampToValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    setTargetAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    cancelScheduledValues() { return this; },
  });
  const makeNode = (tag?: string) => {
    const node = {
      tag,
      connectedFrom: 0,
      connect(target?: { tag?: string; connectedFrom?: number }) {
        if (target) {
          target.connectedFrom = (target.connectedFrom ?? 0) + 1;
          if (tag === 'gain' && target.tag === 'gain') delaysConnected++;
        }
        return target ?? this;
      },
      disconnect() {},
    };
    return node;
  };

  let activeCtx: FakeCtx | null = null;
  class FakeCtx {
    state: AudioContextState = 'running';
    currentTime = 10;
    sampleRate = 44100;
    destination = makeNode('dest');
    constructor() {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      activeCtx = this;
    }
    resume() { return Promise.resolve(); }
    createGain() { return { ...makeNode('gain'), gain: makeParam(1) }; }
    createOscillator() {
      oscillators++;
      return { ...makeNode('osc'), type: 'sine', frequency: makeParam(440), start() {}, stop() {} };
    }
    createBiquadFilter() {
      return { ...makeNode('filter'), type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), gain: makeParam(0) };
    }
    createStereoPanner() {
      return { ...makeNode('pan'), pan: makeParam(0, (v) => pans.push(v)) };
    }
    createDynamicsCompressor() {
      return {
        ...makeNode('comp'),
        threshold: makeParam(-10),
        knee: makeParam(16),
        ratio: makeParam(4),
        attack: makeParam(0.004),
        release: makeParam(0.14),
      };
    }
    createWaveShaper() { return { ...makeNode('shaper'), curve: null, oversample: 'none' }; }
    createConvolver() { return { ...makeNode('reverb'), buffer: null }; }
    createDelay() { return { ...makeNode('delay-send'), delayTime: makeParam(0.2) }; }
    createBuffer(ch: number, len: number, sr: number) {
      const data = Array.from({ length: ch }, () => new Float32Array(len));
      return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: (c: number) => data[c] ?? data[0] };
    }
    createBufferSource() {
      bufferSources++;
      return { ...makeNode('src'), buffer: null, loop: false, start() {}, stop() {} };
    }
  }

  const prevWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prevCtx = (soundEngine as unknown as { ctx: unknown }).ctx;
  const prevMuted = soundEngine.isMuted();
  const prevDelay = (soundEngine as unknown as { delaySend: unknown }).delaySend;
  const advance = () => { if (activeCtx) activeCtx.currentTime += 1; };
  try {
    Object.defineProperty(globalThis, 'window', {
      value: { AudioContext: FakeCtx, setTimeout: () => 1, clearTimeout: () => {} },
      configurable: true,
      writable: true,
    });
    (soundEngine as unknown as { ctx: unknown }).ctx = null;
    soundEngine.setMuted(false);

    // Match 4x cascade clears 5 candies: boom + candy bubble pops + climbing run + sparkle crackle + shimmer
    soundEngine.playMatch(4, 0.1, 5);
    assert.ok(bufferSources >= 4, `expected match pop/crackle noise layers, got ${bufferSources}`);
    assert.ok(oscillators >= 10, `expected layered match oscillators, got ${oscillators}`);

    // Lightning: 3 electric arcs (crackle + FM zap + chime) over 3 stereo descending booms
    advance();
    bufferSources = 0;
    oscillators = 0;
    soundEngine.playLightning();
    assert.ok(bufferSources >= 6, `expected lightning crackle + boom noise layers, got ${bufferSources}`);
    assert.ok(oscillators >= 12, `expected lightning FM arc + boom oscillators, got ${oscillators}`);

    // Explosion: boom + foil crackle + shockwave burst + sparkle chime
    advance();
    bufferSources = 0;
    oscillators = 0;
    soundEngine.playExplosion(0.15, 1.1);
    assert.ok(bufferSources >= 3, `expected explosion noise/crackle layers, got ${bufferSources}`);
    assert.ok(oscillators >= 3, `expected explosion boom + sparkle oscillators, got ${oscillators}`);

    // Combo signatures
    advance();
    bufferSources = 0;
    oscillators = 0;
    soundEngine.playComboSignature('striped-wrapped', -0.2);
    assert.ok(bufferSources >= 6, `expected striped-wrapped rush + crackle + booms, got ${bufferSources}`);
    assert.ok(oscillators >= 8, `expected striped-wrapped chord + rush + boom oscs, got ${oscillators}`);

    // Color bomb detonate: dual booms + starburst crackle + electric arc + chorus pad + waterfall
    advance();
    bufferSources = 0;
    oscillators = 0;
    soundEngine.playColorBombDetonate();
    assert.ok(bufferSources >= 5, `expected color bomb starburst + arc + boom noise, got ${bufferSources}`);
    assert.ok(oscillators >= 15, `expected color bomb pad + waterfall + arc + boom oscs, got ${oscillators}`);

    // Shuffle + UFO swoop/beam
    advance();
    bufferSources = 0;
    soundEngine.playShuffle();
    assert.ok(bufferSources >= 2, `expected shuffle tumble noise sweeps, got ${bufferSources}`);
    advance();
    bufferSources = 0;
    soundEngine.playUfoSwoop();
    soundEngine.playUfoBeam(0.2);
    assert.ok(bufferSources >= 4, `expected UFO air whoosh + beam crackle layers, got ${bufferSources}`);

    // Confirm delaySend only receives per-voice delayVoice nodes (8 effects fired), never bypassed dWet sends
    const delaySendNode = (soundEngine as unknown as { delaySend: { connectedFrom: number } }).delaySend;
    assert.equal(delaySendNode.connectedFrom, 8, `expected only per-voice delayVoice connections into delaySend, got ${delaySendNode.connectedFrom}`);
    assert.ok(delaysConnected >= 8, 'expected wet delay sends to connect into per-voice delayVoice nodes');
    assert.ok(pans.some((p) => p < -0.3) && pans.some((p) => p > 0.3));
  } finally {
    (soundEngine as unknown as { ctx: unknown }).ctx = prevCtx;
    (soundEngine as unknown as { delaySend: unknown }).delaySend = prevDelay;
    soundEngine.setMuted(prevMuted);
    if (prevWindowDesc === undefined) delete (globalThis as Record<string, unknown>).window;
    else Object.defineProperty(globalThis, 'window', prevWindowDesc);
  }
});

test('portal warp, fish impact, cascade milestone, boosters, fireworks, boss, bot, and zen SFX layer cleanly', async () => {
  const { soundEngine } = await import('./sound');
  let bufferSources = 0;
  let oscillators = 0;
  const pans: number[] = [];
  const makeParam = (initial = 0, onSet?: (v: number) => void) => ({
    value: initial,
    setValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    linearRampToValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    exponentialRampToValueAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    setTargetAtTime(v: number) { this.value = v; onSet?.(v); return this; },
    cancelScheduledValues() { return this; },
  });
  const makeNode = () => ({ connect(t?: unknown) { return t ?? this; }, disconnect() {} });
  let activeCtx: FakeCtx | null = null;
  class FakeCtx {
    state: AudioContextState = 'running';
    currentTime = 20;
    sampleRate = 44100;
    destination = makeNode();
    constructor() {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      activeCtx = this;
    }
    resume() { return Promise.resolve(); }
    createGain() { return { ...makeNode(), gain: makeParam(1) }; }
    createOscillator() {
      oscillators++;
      return { ...makeNode(), type: 'sine', frequency: makeParam(440), start() {}, stop() {} };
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
      bufferSources++;
      return { ...makeNode(), buffer: null, loop: false, start() {}, stop() {} };
    }
  }

  const prevWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prevCtx = (soundEngine as unknown as { ctx: unknown }).ctx;
  const prevMuted = soundEngine.isMuted();
  const advance = () => { if (activeCtx) activeCtx.currentTime += 1; };
  try {
    Object.defineProperty(globalThis, 'window', {
      value: { AudioContext: FakeCtx, setTimeout: () => 1, clearTimeout: () => {} },
      configurable: true,
      writable: true,
    });
    (soundEngine as unknown as { ctx: unknown }).ctx = null;
    soundEngine.setMuted(false);

    soundEngine.playPortalWarp(0.1);
    assert.ok(bufferSources >= 2 && oscillators >= 4, `portal warp expected vortex + chimes, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playFishImpact(-0.2);
    assert.ok(bufferSources >= 3 && oscillators >= 3, `fish impact expected splash + crackle + ping, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playCascadeMilestone(6, 0.2);
    assert.ok(bufferSources >= 2 && oscillators >= 10, `cascade 6x expected crackle + chorus + run, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playBoosterUse('striped-brush', 0);
    assert.ok(bufferSources >= 6 && oscillators >= 5, `striped-brush expected glaze swish + micro-stripe rush, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playBoosterUse('free-swap', 0.1);
    assert.ok(bufferSources >= 3 && oscillators >= 5, `free-swap expected swoosh + twin bubble pops + chimes, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playVictoryFireworkBurst(1.1, 0.25);
    assert.ok(bufferSources >= 3 && oscillators >= 6, `firework expected fizz + pop + crackle + chimes, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playFeverReady();
    assert.ok(bufferSources >= 2 && oscillators >= 6, `fever ready expected energy sweep + fanfare, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playBossHit(true);
    assert.ok(bufferSources >= 2 && oscillators >= 4, `heavy boss hit expected thud + ring + boom, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playBossAttack();
    assert.ok(bufferSources >= 3 && oscillators >= 2, `boss attack expected dark whoosh + chain snaps, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playBossEnrage();
    assert.ok(bufferSources >= 1 && oscillators >= 5, `boss enrage expected detuned brass + roar + chord, got ${bufferSources}/${oscillators}`);

    advance(); bufferSources = 0; oscillators = 0;
    soundEngine.playBotTurn();
    soundEngine.playZenShuffle();
    assert.ok(bufferSources >= 2 && oscillators >= 8, `bot turn + zen shuffle expected click + wind breeze + chimes, got ${bufferSources}/${oscillators}`);
    assert.ok(pans.some((p) => p < -0.25) && pans.some((p) => p > 0.25));
  } finally {
    (soundEngine as unknown as { ctx: unknown }).ctx = prevCtx;
    soundEngine.setMuted(prevMuted);
    if (prevWindowDesc === undefined) delete (globalThis as Record<string, unknown>).window;
    else Object.defineProperty(globalThis, 'window', prevWindowDesc);
  }
});




test('a busy move keeps four sounds, taps step aside, and a crack may take over a fading one', async () => {
  const { SfxConcurrencyLimiter, SFX_PRIORITY } = await import('./sound');
  const limiter = new SfxConcurrencyLimiter();
  const cut: string[] = [];
  const play = (kind: string, ms: number, priority: number) =>
    limiter.acquire(kind, ms, priority, 0, () => cut.push(kind));
  // A cascade in a boss fight, as the game plays it
  assert.ok(play('boss-hit', 95, SFX_PRIORITY.MATCH));
  assert.ok(play('match', 380, SFX_PRIORITY.MATCH));
  assert.ok(play('cascade-milestone', 480, SFX_PRIORITY.MILESTONE));
  assert.equal(play('candy-select', 86, SFX_PRIORITY.UI), null);
  assert.ok(play('special-create', 480, SFX_PRIORITY.MATCH));
  assert.equal(limiter.getActiveCount(0), 4);
  assert.equal(play('obstacle-crack', 270, SFX_PRIORITY.GAMEPLAY), null);
  assert.deepEqual(cut, []);
  // By now only the boss hit's tail is left to lose
  assert.ok(limiter.acquire('obstacle-crack', 270, SFX_PRIORITY.GAMEPLAY, 80));
  assert.deepEqual(cut, ['boss-hit']);
});

test('sound comes back after a phone call, and one event asked for twice plays once', async () => {
  const { soundEngine } = await import('./sound');
  const engine = new (soundEngine.constructor as new () => typeof soundEngine)();
  const param = () => new Proxy({ value: 0 }, { get: (t, k) => (k === 'value' ? t.value : () => undefined) });
  const node = (): object => new Proxy({}, {
    get: (_, k) => (k === 'connect' || k === 'disconnect' || k === 'start' || k === 'stop' ? () => undefined : param()),
    set: () => true,
  });
  let resumed = 0;
  const ctx = new Proxy({ state: 'interrupted', currentTime: 1, sampleRate: 8000 } as Record<string, unknown>, {
    get: (t, k: string) => {
      if (k in t) return t[k];
      if (k === 'resume') return () => { resumed++; t.state = 'running'; return Promise.resolve(); };
      if (k === 'createBuffer') return (_c: number, len: number) => ({ sampleRate: 8000, duration: len / 8000, getChannelData: () => new Float32Array(len) });
      return node;
    },
  });
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    value: { AudioContext: function () { return ctx; }, setTimeout: () => 1, clearTimeout: () => {} },
    configurable: true,
  });
  try {
    engine.setMuted(false);
    engine.playTimeBonus();
    engine.playTimeBonus();
    assert.equal(resumed, 1);
    assert.equal(engine.getActiveSfxCount(), 1);
    ctx.currentTime = 1.1;
    engine.playTimeBonus();
    assert.equal(engine.getActiveSfxCount(), 2);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else delete (globalThis as Record<string, unknown>).window;
  }
});
