// Pure, deterministic sound-effects design engine (zero DOM/AudioContext dependencies).
// Defines world-synced confectionery instrument timbres, full-spectrum physical modal
// obstacle resonators, glossy candy pop & electric-arc recipes, and golden-ratio micro-variation.

import type { ComboKind, ObstacleType, SpecialType, WorldTheme } from './types';

export type MaterialFamily = 'crystal' | 'shell' | 'dense' | 'pillow' | 'gel';

export interface ModalModeSpec {
  readonly ratio: number;
  readonly gain: number;
  readonly decayScale: number;
}

export interface ObstacleModalSpec {
  readonly family: MaterialFamily;
  readonly baseFreqHz: number;
  readonly pitchBend: number;
  readonly durationSec: number;
  readonly modes: readonly [ModalModeSpec, ModalModeSpec, ModalModeSpec];
  readonly noiseStartHz: number;
  readonly noiseEndHz: number;
  readonly noiseQ: number;
  readonly noiseDurationSec: number;
  readonly noiseGain: number;
  readonly crackleGain: number;
  readonly crackleFreqHz: number;
  readonly thumpHz: number;
  readonly thumpGain: number;
  readonly reverb: number;
}

export interface WorldSfxTimbre {
  readonly id: WorldTheme;
  readonly label: string;
  readonly instrumentHint: string;
  readonly harmonicRatio: number;
  readonly harmonicGain: number;
  readonly sparkleRatio: number;
  readonly sparkleGain: number;
  readonly fmModRatio: number;
  readonly fmIndex: number;
  readonly fmDecayScale: number;
  readonly malletKnockGain: number;
  readonly bodyDecayScale: number;
  readonly reverbBoost: number;
  readonly delayBoost: number;
  readonly filterTilt: number;
}

export const WORLD_SFX_TIMBRES: Record<WorldTheme, WorldSfxTimbre> = {
  'sky-caramel': {
    id: 'sky-caramel',
    label: 'Caramel Xylophone',
    instrumentHint: 'Crisp rosewood candy bars & glossy caramel resonance',
    harmonicRatio: 2.0,
    harmonicGain: 0.24,
    sparkleRatio: 4.0,
    sparkleGain: 0.08,
    fmModRatio: 3.0,
    fmIndex: 0.46,
    fmDecayScale: 0.2,
    malletKnockGain: 0.3,
    bodyDecayScale: 0.96,
    reverbBoost: 0.0,
    delayBoost: 0.0,
    filterTilt: 1.0,
  },
  'lotus-honey': {
    id: 'lotus-honey',
    label: 'Honey Kalimba',
    instrumentHint: 'Silky plucked kalimba tines & golden stereo shimmer',
    harmonicRatio: 2.0,
    harmonicGain: 0.26,
    sparkleRatio: 3.0,
    sparkleGain: 0.1,
    fmModRatio: 2.0,
    fmIndex: 0.34,
    fmDecayScale: 0.34,
    malletKnockGain: 0.21,
    bodyDecayScale: 1.14,
    reverbBoost: 0.06,
    delayBoost: 0.06,
    filterTilt: 1.08,
  },
  'frost-berry': {
    id: 'frost-berry',
    label: 'Crystal Glocken',
    instrumentHint: 'Sparkling sugar-glass bells & frosted celesta chimes',
    harmonicRatio: 2.0,
    harmonicGain: 0.3,
    sparkleRatio: 3.98,
    sparkleGain: 0.14,
    fmModRatio: 2.756,
    fmIndex: 0.28,
    fmDecayScale: 0.28,
    malletKnockGain: 0.18,
    bodyDecayScale: 1.1,
    reverbBoost: 0.09,
    delayBoost: 0.09,
    filterTilt: 1.18,
  },
};

export function getWorldSfxTimbre(world: WorldTheme): WorldSfxTimbre {
  return WORLD_SFX_TIMBRES[world] ?? WORLD_SFX_TIMBRES['sky-caramel'];
}

export interface MicroVariation {
  readonly pitchMul: number;
  readonly filterMul: number;
  readonly gainMul: number;
  readonly panOffset: number;
}

const GOLDEN_RATIO_STEP = 0.61803398875;

/**
 * Deterministic golden-ratio micro-variation generator so repeated taps, pops,
 * landings, and obstacle cracks feel alive and organic without harsh jumps.
 */
export function computeMicroVariation(
  counter: number,
  amount = 1,
): MicroVariation {
  const safeCount = Number.isFinite(counter) ? Math.abs(Math.floor(counter)) : 0;
  const safeAmt = Number.isFinite(amount) ? Math.max(0, Math.min(2, amount)) : 1;
  const phaseA = (safeCount * GOLDEN_RATIO_STEP) % 1;
  const phaseB = (safeCount * 0.38196601125 + 0.17) % 1;
  const phaseC = (safeCount * 0.75487766624 + 0.53) % 1;
  const waveA = Math.sin(phaseA * Math.PI * 2);
  const waveB = Math.sin(phaseB * Math.PI * 2);
  const waveC = Math.sin(phaseC * Math.PI * 2);

  // Subtle ±16 cents pitch variation, ±7% filter tilt, ±6% gain breath, ±0.06 pan sway
  const cents = waveA * 16 * safeAmt;
  const pitchMul = Math.pow(2, cents / 1200);
  const filterMul = 1 + waveB * 0.07 * safeAmt;
  const gainMul = 1 + waveC * 0.06 * safeAmt;
  const panOffset = waveB * 0.06 * safeAmt;

  return {
    pitchMul: Number(pitchMul.toFixed(5)),
    filterMul: Number(filterMul.toFixed(4)),
    gainMul: Number(gainMul.toFixed(4)),
    panOffset: Number(panOffset.toFixed(4)),
  };
}

export function classifyObstacleMaterial(obstacle?: ObstacleType): MaterialFamily {
  if (
    obstacle === 'ice' ||
    obstacle === 'cage' ||
    obstacle === 'peppermint' ||
    obstacle === 'crystal' ||
    obstacle === 'glaze'
  ) {
    return 'crystal';
  }
  if (obstacle === 'meringue' || obstacle === 'icing') {
    return 'shell';
  }
  if (
    obstacle === 'chocolate' ||
    obstacle === 'nougat' ||
    obstacle === 'truffle'
  ) {
    return 'dense';
  }
  if (obstacle === 'cupcake') {
    return 'pillow';
  }
  if (obstacle === 'soda' || obstacle === 'jam' || obstacle === 'bubblegum') {
    return 'gel';
  }
  return 'shell';
}

/**
 * Computes physical 3-mode resonator + micro-crackle parameters for crisp, distinct
 * tactile obstacle foley across crystal, shell, dense, pillow, and gel confectionery.
 */
export function computeObstacleModalSpec(
  obstacle: ObstacleType | undefined,
  remainingLayers = 0,
  worldScale = 1,
): ObstacleModalSpec {
  const safeScale = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
  const layers = Math.max(0, Math.min(3, Math.round(remainingLayers)));
  const family = classifyObstacleMaterial(obstacle);
  const layerLift = layers === 0 ? 1.15 : layers === 1 ? 1.05 : layers === 2 ? 0.96 : 0.89;
  const shatterBoost = layers === 0 ? 1.2 : 1.0;

  if (family === 'crystal') {
    return {
      family,
      baseFreqHz: Math.min(1180, Math.max(420, 640 * safeScale * layerLift)),
      pitchBend: 1.06,
      durationSec: layers === 0 ? 0.25 : 0.16,
      modes: [
        { ratio: 1.0, gain: 0.115 * shatterBoost, decayScale: 1.0 },
        { ratio: 2.756, gain: 0.062 * shatterBoost, decayScale: 0.72 },
        { ratio: 4.18, gain: 0.032 * shatterBoost, decayScale: 0.44 },
      ],
      noiseStartHz: 5200,
      noiseEndHz: 2200,
      noiseQ: 2.4,
      noiseDurationSec: layers === 0 ? 0.09 : 0.052,
      noiseGain: 0.092 * shatterBoost,
      crackleGain: layers === 0 ? 0.135 : 0.085,
      crackleFreqHz: 4600,
      thumpHz: 185 * safeScale,
      thumpGain: 0.055,
      reverb: layers === 0 ? 0.36 : 0.24,
    };
  }

  if (family === 'dense') {
    return {
      family,
      baseFreqHz: Math.min(460, Math.max(170, 260 * safeScale * layerLift)),
      pitchBend: 0.82,
      durationSec: layers === 0 ? 0.21 : 0.14,
      modes: [
        { ratio: 1.0, gain: 0.155 * shatterBoost, decayScale: 0.84 },
        { ratio: 1.58, gain: 0.072 * shatterBoost, decayScale: 0.54 },
        { ratio: 2.38, gain: 0.035 * shatterBoost, decayScale: 0.32 },
      ],
      noiseStartHz: 2600,
      noiseEndHz: 680,
      noiseQ: 1.85,
      noiseDurationSec: layers === 0 ? 0.085 : 0.05,
      noiseGain: 0.115 * shatterBoost,
      crackleGain: layers === 0 ? 0.125 : 0.08,
      crackleFreqHz: 2400,
      thumpHz: 124 * safeScale,
      thumpGain: 0.145 * shatterBoost,
      reverb: 0.15,
    };
  }

  if (family === 'pillow') {
    return {
      family,
      baseFreqHz: Math.min(500, Math.max(195, 305 * safeScale * layerLift)),
      pitchBend: 1.18,
      durationSec: layers === 0 ? 0.19 : 0.13,
      modes: [
        { ratio: 1.0, gain: 0.125 * shatterBoost, decayScale: 0.82 },
        { ratio: 1.98, gain: 0.045 * shatterBoost, decayScale: 0.48 },
        { ratio: 2.64, gain: 0.02 * shatterBoost, decayScale: 0.28 },
      ],
      noiseStartHz: 1650,
      noiseEndHz: 520,
      noiseQ: 1.05,
      noiseDurationSec: layers === 0 ? 0.095 : 0.062,
      noiseGain: 0.078 * shatterBoost,
      crackleGain: 0.025,
      crackleFreqHz: 1450,
      thumpHz: 138 * safeScale,
      thumpGain: 0.095,
      reverb: 0.18,
    };
  }

  if (family === 'gel') {
    return {
      family,
      baseFreqHz: Math.min(640, Math.max(240, 375 * safeScale * layerLift)),
      pitchBend: 1.42,
      durationSec: layers === 0 ? 0.21 : 0.15,
      modes: [
        { ratio: 1.0, gain: 0.135 * shatterBoost, decayScale: 0.9 },
        { ratio: 1.5, gain: 0.055 * shatterBoost, decayScale: 0.62 },
        { ratio: 2.02, gain: 0.03 * shatterBoost, decayScale: 0.4 },
      ],
      noiseStartHz: 2450,
      noiseEndHz: 1120,
      noiseQ: 2.8,
      noiseDurationSec: layers === 0 ? 0.068 : 0.044,
      noiseGain: 0.08 * shatterBoost,
      crackleGain: layers === 0 ? 0.068 : 0.04,
      crackleFreqHz: 3100,
      thumpHz: 152 * safeScale,
      thumpGain: 0.088,
      reverb: 0.24,
    };
  }

  // 'shell' (meringue / macaron / sorbet / icing / default crisp sugar crust)
  return {
    family,
    baseFreqHz: Math.min(760, Math.max(280, 445 * safeScale * layerLift)),
    pitchBend: 0.92,
    durationSec: layers === 0 ? 0.19 : 0.135,
    modes: [
      { ratio: 1.0, gain: 0.12 * shatterBoost, decayScale: 0.78 },
      { ratio: 2.14, gain: 0.056 * shatterBoost, decayScale: 0.45 },
      { ratio: 3.42, gain: 0.028 * shatterBoost, decayScale: 0.25 },
    ],
    noiseStartHz: 3800,
    noiseEndHz: 1320,
    noiseQ: 2.0,
    noiseDurationSec: layers === 0 ? 0.072 : 0.046,
    noiseGain: 0.105 * shatterBoost,
    crackleGain: layers === 0 ? 0.14 : 0.092,
    crackleFreqHz: 3500,
    thumpHz: 162 * safeScale,
    thumpGain: 0.078,
    reverb: 0.21,
  };
}

export interface GlossyPopSpec {
  readonly startHz: number;
  readonly peakHz: number;
  readonly harmonicHz: number;
  readonly snapStartHz: number;
  readonly snapEndHz: number;
  readonly durationSec: number;
  readonly bodyGain: number;
  readonly snapGain: number;
}

/**
 * Pure recipe for glossy, tactile candy-pop transients with upward resonant pitch scoop
 * and crisp micro-air snap tuned for clear playback on both headphones and small speakers.
 */
export function computeGlossyPopSpec(freqHz: number, energy = 1): GlossyPopSpec {
  const safeF = Number.isFinite(freqHz) ? Math.max(140, Math.min(1850, freqHz)) : 440;
  const safeE = Number.isFinite(energy) ? Math.max(0.5, Math.min(1.5, energy)) : 1;
  return {
    startHz: Number((safeF * 0.72).toFixed(2)),
    peakHz: Number(Math.min(2800, safeF * (1.36 + (safeE - 0.5) * 0.14)).toFixed(2)),
    harmonicHz: Number(Math.min(4200, safeF * 2.005).toFixed(2)),
    snapStartHz: Number(Math.min(5800, Math.max(2200, safeF * 4.4)).toFixed(1)),
    snapEndHz: Number(Math.min(3400, Math.max(1200, safeF * 2.3)).toFixed(1)),
    durationSec: Number((0.056 + (1.5 - safeE) * 0.01).toFixed(4)),
    bodyGain: Number((0.105 * safeE).toFixed(4)),
    snapGain: Number((0.036 * safeE).toFixed(4)),
  };
}

export const SUGAR_SCATTER_SEC = 0.14;

/** A shell splitting into grains. Two short resonances per impact, then quieter, more widely spaced bounces. */
export function writeSugarScatter(samples: Float32Array, sampleRate: number): void {
  samples.fill(0);
  const hits = [
    // onset in ms, resonance in Hz, relative strength
    [0, 1380, 0.84], [2, 2590, 0.53], [5, 1870, 0.64], [9, 2910, 0.47],
    [16, 1650, 0.51], [22, 2470, 0.35], [33, 2130, 0.43], [47, 1820, 0.29],
    [65, 2640, 0.24], [88, 2290, 0.18], [116, 2760, 0.12],
  ];
  for (const [ms, hz, strength] of hits) {
    const start = Math.round(sampleRate * ms / 1000);
    const end = Math.min(samples.length, start + Math.ceil(0.018 * sampleRate));
    for (let i = start; i < end; i++) {
      const t = (i - start) / sampleRate;
      const phase = 2 * Math.PI * hz * t;
      const envelope = Math.min(1, t / 0.0004) * Math.exp(-360 * t);
      samples[i] += strength * envelope * (0.66 * Math.sin(phase) + 0.34 * Math.sin(phase * 1.61));
    }
  }
}

export interface ElectricArcStrikeSpec {
  readonly offsetSec: number;
  readonly startHz: number;
  readonly endHz: number;
  readonly modHz: number;
  readonly crackleHz: number;
  readonly pingHz: number;
  readonly pan: number;
  readonly gain: number;
}

/**
 * Pure multi-strike electric arc specification for jumping neon lightning bolts,
 * crafting staggered stereo zaps, FM buzz impulses, and crisp arc-impact chimes.
 */
export function computeElectricArcRecipe(
  strikeCount = 3,
  scale = 1,
): readonly ElectricArcStrikeSpec[] {
  const count = Math.max(2, Math.min(5, Math.round(Number.isFinite(strikeCount) ? strikeCount : 3)));
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const pingScale = [587.33, 783.99, 1046.5, 1174.66, 1567.98];
  const strikes: ElectricArcStrikeSpec[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const pan = Number((((i % 2 === 0 ? -1 : 1) * (0.28 + t * 0.34))).toFixed(3));
    strikes.push({
      offsetSec: Number((i * 0.052).toFixed(4)),
      startHz: Number(((1850 + i * 260) * s).toFixed(1)),
      endHz: Number(((240 + i * 35) * s).toFixed(1)),
      modHz: Number(((420 + i * 95) * s).toFixed(1)),
      crackleHz: Number(Math.min(6800, (3800 + i * 520) * s).toFixed(1)),
      pingHz: Number((pingScale[i % pingScale.length] * s).toFixed(2)),
      pan,
      gain: Number((0.115 - i * 0.012).toFixed(4)),
    });
  }
  return strikes;
}

export interface StripeSweepSpec {
  readonly whooshStartHz: number;
  readonly whooshEndHz: number;
  readonly zipStartHz: number;
  readonly zipEndHz: number;
  readonly shimmerNotesHz: readonly number[];
  readonly durationSec: number;
}

/**
 * Pure aerodynamic slice + crystalline shimmer recipe for Striped Candy lasers.
 */
export function computeStripeSweepSpec(scale = 1): StripeSweepSpec {
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  return {
    whooshStartHz: Number(Math.min(5600, 3200 * s).toFixed(1)),
    whooshEndHz: Number(Math.max(380, 540 * s).toFixed(1)),
    zipStartHz: Number((1046.5 * s).toFixed(2)),
    zipEndHz: Number((261.63 * s).toFixed(2)),
    shimmerNotesHz: [
      Number((523.25 * s).toFixed(2)),
      Number((783.99 * s).toFixed(2)),
      Number((1046.5 * s).toFixed(2)),
    ],
    durationSec: 0.28,
  };
}

export interface MatchExpressionRecipe {
  readonly popCount: number;
  readonly popStaggerSec: number;
  readonly subWeight: number;
  readonly delaySend: number;
  readonly extraVoice: boolean;
  readonly shimmerGain: number;
  readonly reverbSend: number;
  readonly chordLabel: 'triad' | 'add9' | 'maj9' | 'lydian';
}

export function computeMatchExpression(
  cascade: number,
  clearedCount: number,
): MatchExpressionRecipe {
  const safeCascade = Math.max(1, Math.min(12, Math.round(Number.isFinite(cascade) ? cascade : 1)));
  const safeCount = Math.max(3, Math.min(12, Math.round(Number.isFinite(clearedCount) ? clearedCount : 3)));
  const popCount = Math.max(2, Math.min(4, safeCount));
  const popStaggerSec = safeCascade >= 4 ? 0.021 : 0.026;
  const subWeight = Math.min(0.135, 0.048 + Math.max(0, safeCount - 3) * 0.022 + (safeCascade >= 3 ? 0.015 : 0));
  const delaySend = safeCascade >= 3 ? Math.min(0.24, 0.095 + (safeCascade - 3) * 0.032) : safeCascade >= 2 ? 0.068 : 0;
  const extraVoice = safeCount >= 5 || safeCascade >= 3;
  const shimmerGain = safeCascade >= 2 ? Math.min(0.092, 0.036 + (safeCascade - 2) * 0.012) : 0;
  const reverbSend = Math.min(0.46, 0.18 + (safeCascade - 1) * 0.034);
  const chordLabel: MatchExpressionRecipe['chordLabel'] =
    safeCascade >= 5 ? 'lydian' : safeCascade >= 4 ? 'maj9' : safeCount >= 4 || safeCascade >= 2 ? 'add9' : 'triad';

  return {
    popCount,
    popStaggerSec,
    subWeight: Number(subWeight.toFixed(4)),
    delaySend: Number(delaySend.toFixed(4)),
    extraVoice,
    shimmerGain: Number(shimmerGain.toFixed(4)),
    reverbSend: Number(reverbSend.toFixed(4)),
    chordLabel,
  };
}

export interface SpecialCreateVoicing {
  readonly notesHz: readonly number[];
  readonly staggerSec: number;
  readonly subStartHz: number;
  readonly subEndHz: number;
  readonly fmBoost: number;
  readonly durationSec: number;
}

export function computeSpecialCreateVoicing(
  special: SpecialType,
  scale = 1,
): SpecialCreateVoicing {
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  if (special === 'color-bomb') {
    return {
      notesHz: [293.66 * s, 392.0 * s, 523.25 * s, 659.25 * s, 783.99 * s, 1046.5 * s],
      staggerSec: 0.036,
      subStartHz: 96 * s,
      subEndHz: 196 * s,
      fmBoost: 1.35,
      durationSec: 0.44,
    };
  }
  if (special === 'wrapped') {
    return {
      notesHz: [261.63 * s, 392.0 * s, 523.25 * s, 659.25 * s],
      staggerSec: 0.03,
      subStartHz: 122 * s,
      subEndHz: 68 * s,
      fmBoost: 1.2,
      durationSec: 0.34,
    };
  }
  if (special === 'fish') {
    return {
      notesHz: [392.0 * s, 493.88 * s, 587.33 * s, 783.99 * s],
      staggerSec: 0.034,
      subStartHz: 148 * s,
      subEndHz: 262 * s,
      fmBoost: 0.95,
      durationSec: 0.32,
    };
  }
  // striped-h / striped-v
  return {
    notesHz: [392.0 * s, 587.33 * s, 783.99 * s, 987.77 * s],
    staggerSec: 0.026,
    subStartHz: 132 * s,
    subEndHz: 92 * s,
    fmBoost: 1.15,
    durationSec: 0.32,
  };
}

export interface ComboRecipe {
  readonly subStartHz: number;
  readonly subEndHz: number;
  readonly subGain: number;
  readonly chordHz: readonly number[];
  readonly staggerSec: number;
  readonly fmIndex: number;
  readonly burstCutoffHz: number;
}

export function computeComboRecipe(combo: ComboKind, scale = 1): ComboRecipe {
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  if (combo === 'wrapped-wrapped') {
    return {
      subStartHz: 136 * s,
      subEndHz: 34,
      subGain: 0.23,
      chordHz: [261.63 * s, 392.0 * s, 523.25 * s, 659.25 * s, 783.99 * s],
      staggerSec: 0.024,
      fmIndex: 0.56,
      burstCutoffHz: 2900,
    };
  }
  if (combo === 'striped-wrapped' || combo === 'striped-striped') {
    return {
      subStartHz: 126 * s,
      subEndHz: 42,
      subGain: 0.195,
      chordHz: [392.0 * s, 493.88 * s, 587.33 * s, 783.99 * s, 987.77 * s],
      staggerSec: 0.021,
      fmIndex: 0.48,
      burstCutoffHz: 3400,
    };
  }
  return {
    subStartHz: 118 * s,
    subEndHz: 48,
    subGain: 0.165,
    chordHz: [440.0 * s, 523.25 * s, 659.25 * s, 783.99 * s, 987.77 * s],
    staggerSec: 0.027,
    fmIndex: 0.38,
    burstCutoffHz: 3100,
  };
}

export type UiFoleyKind = 'click' | 'filter-switch' | 'hover' | 'swap-queued' | 'wheel-tick';

export interface UiFoleySpec {
  readonly kind: UiFoleyKind;
  readonly bodyStartHz: number;
  readonly bodyEndHz: number;
  readonly bodyDurationSec: number;
  readonly bodyGain: number;
  readonly releaseHz: number;
  readonly releaseDelaySec: number;
  readonly releaseGain: number;
  readonly snapStartHz: number;
  readonly snapEndHz: number;
  readonly snapGain: number;
  readonly reverb: number;
}

/**
 * Pure tactile confectionery button & control foley specs.
 * Replaces generic single-tone blips with crisp press-body + woody snap + airy release cues.
 */
export function computeUiFoleySpec(
  kind: UiFoleyKind,
  pitchScale = 1,
  step = 0,
): UiFoleySpec {
  const s = Number.isFinite(pitchScale) && pitchScale > 0 ? Math.max(0.75, Math.min(1.35, pitchScale)) : 1;
  const safeStep = Number.isFinite(step) ? Math.abs(Math.floor(step)) : 0;

  if (kind === 'filter-switch') {
    return {
      kind,
      bodyStartHz: Number((520 * s).toFixed(1)),
      bodyEndHz: Number((440 * s).toFixed(1)),
      bodyDurationSec: 0.036,
      bodyGain: 0.058,
      releaseHz: Number((783.99 * s).toFixed(1)),
      releaseDelaySec: 0.024,
      releaseGain: 0.052,
      snapStartHz: Number((3100 * s).toFixed(1)),
      snapEndHz: Number((1650 * s).toFixed(1)),
      snapGain: 0.028,
      reverb: 0.12,
    };
  }

  if (kind === 'hover') {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
    const base = scale[safeStep % scale.length];
    return {
      kind,
      bodyStartHz: Number((base * s).toFixed(1)),
      bodyEndHz: Number((base * 1.04 * s).toFixed(1)),
      bodyDurationSec: 0.044,
      bodyGain: 0.026,
      releaseHz: Number((base * 2.0 * s).toFixed(1)),
      releaseDelaySec: 0.008,
      releaseGain: 0.012,
      snapStartHz: Number((4200 * s).toFixed(1)),
      snapEndHz: Number((2600 * s).toFixed(1)),
      snapGain: 0.01,
      reverb: 0.16,
    };
  }

  if (kind === 'swap-queued') {
    return {
      kind,
      bodyStartHz: Number((523.25 * s).toFixed(1)),
      bodyEndHz: Number((554.37 * s).toFixed(1)),
      bodyDurationSec: 0.052,
      bodyGain: 0.048,
      releaseHz: Number((783.99 * s).toFixed(1)),
      releaseDelaySec: 0.026,
      releaseGain: 0.046,
      snapStartHz: Number((2900 * s).toFixed(1)),
      snapEndHz: Number((1600 * s).toFixed(1)),
      snapGain: 0.022,
      reverb: 0.18,
    };
  }

  if (kind === 'wheel-tick') {
    const base = 540 + (safeStep % 8) * 32;
    return {
      kind,
      bodyStartHz: Number((base * s).toFixed(1)),
      bodyEndHz: Number((base * 0.68 * s).toFixed(1)),
      bodyDurationSec: 0.028,
      bodyGain: 0.068,
      releaseHz: Number((base * 1.5 * s).toFixed(1)),
      releaseDelaySec: 0.006,
      releaseGain: 0.018,
      snapStartHz: Number((3600 * s).toFixed(1)),
      snapEndHz: Number((1450 * s).toFixed(1)),
      snapGain: 0.036,
      reverb: 0.08,
    };
  }

  // 'click': crisp glossy candy-button press + warm wooden snap + airy lift release
  return {
    kind: 'click',
    bodyStartHz: Number((620 * s).toFixed(1)),
    bodyEndHz: Number((360 * s).toFixed(1)),
    bodyDurationSec: 0.038,
    bodyGain: 0.072,
    releaseHz: Number((932.33 * s).toFixed(1)),
    releaseDelaySec: 0.018,
    releaseGain: 0.032,
    snapStartHz: Number((2850 * s).toFixed(1)),
    snapEndHz: Number((1380 * s).toFixed(1)),
    snapGain: 0.036,
    reverb: 0.08,
  };
}

export interface SwapMotion {
  readonly dx: number;
  readonly dy: number;
  readonly durationSec?: number;
  readonly progress?: number;
  readonly rejected?: boolean;
}

export interface CandySwapSpec {
  readonly center: number;
  readonly crossingSec: number;
  readonly settleSec: number;
  readonly descending: boolean;
  readonly whooshStartHz: number;
  readonly whooshEndHz: number;
  readonly whooshDurationSec: number;
  readonly glideLowStartHz: number;
  readonly glideLowEndHz: number;
  readonly glideHighStartHz: number;
  readonly glideHighEndHz: number;
  readonly panStart: number;
  readonly panEnd: number;
  readonly tickHz: number;
}

/**
 * Pure stereo-crossing velvet swipe + dual candy flick spec for tile swaps.
 */
export function computeCandySwapSpec(pan = 0, pitchScale = 1, motion?: SwapMotion): CandySwapSpec {
  const safePan = Number.isFinite(pan) ? Math.max(-0.62, Math.min(0.62, pan)) : 0;
  const s = Number.isFinite(pitchScale) && pitchScale > 0 ? Math.max(0.75, Math.min(1.35, pitchScale)) : 1;
  const { durationSec = 0.2, progress: initial = 0 } = motion ?? {};
  const duration = Number.isFinite(durationSec) ? Math.max(0.12, Math.min(0.25, durationSec)) : 0.2;
  const progress = Number.isFinite(initial) ? Math.max(0, Math.min(0.22, initial)) : 0;
  const crossingSec = (0.5 - progress) * duration;
  const spread = motion?.dx === 0 ? 0 : (motion && motion.dx < 0 ? -0.26 : 0.26);
  return {
    center: safePan,
    crossingSec,
    // A rejected pair stops at the collision. Its recoil has a separate cue.
    settleSec: motion?.rejected ? crossingSec + 0.018 : (1 - progress) * duration,
    descending: motion?.dx === 0 && motion.dy > 0,
    whooshStartHz: Number((920 * s).toFixed(1)),
    whooshEndHz: Number((2850 * s).toFixed(1)),
    whooshDurationSec: Math.min(0.082, crossingSec),
    glideLowStartHz: Number((300 * s).toFixed(1)),
    glideLowEndHz: Number((575 * s).toFixed(1)),
    glideHighStartHz: Number((620 * s).toFixed(1)),
    glideHighEndHz: Number((430 * s).toFixed(1)),
    panStart: Number(Math.max(-0.82, Math.min(0.82, safePan - spread * (1 - 2 * progress))).toFixed(3)),
    panEnd: Number(Math.max(-0.82, Math.min(0.82, safePan + (motion?.rejected ? 0 : spread))).toFixed(3)),
    tickHz: Number((740 * s).toFixed(1)),
  };
}

export interface InvalidSwapBounce {
  readonly f0: number;
  readonly f1: number;
  readonly offsetSec: number;
  readonly durationSec: number;
  readonly gain: number;
  readonly knockHz: number;
}

/**
 * Playful rubbery candy recoil double-bop for rejected swaps.
 */
export function computeInvalidSwapSpec(pitchScale = 1): readonly [InvalidSwapBounce, InvalidSwapBounce] {
  const s = Number.isFinite(pitchScale) && pitchScale > 0 ? Math.max(0.75, Math.min(1.35, pitchScale)) : 1;
  return [
    {
      f0: Number((278 * s).toFixed(1)),
      f1: Number((148 * s).toFixed(1)),
      offsetSec: 0,
      durationSec: 0.082,
      gain: 0.128,
      knockHz: Number((920 * s).toFixed(1)),
    },
    {
      f0: Number((218 * s).toFixed(1)),
      f1: Number((112 * s).toFixed(1)),
      offsetSec: 0.072,
      durationSec: 0.105,
      gain: 0.112,
      knockHz: Number((690 * s).toFixed(1)),
    },
  ];
}

export interface ObstacleShatterTailSpec {
  readonly kind: 'shard-tinkle' | 'flake-double' | 'wood-snap' | 'sugar-puff' | 'gel-wobble';
  readonly offsetSec: number;
  readonly freqHz: number;
  readonly ratio: number;
  readonly durationSec: number;
  readonly gain: number;
}

/**
 * Secondary tactile release cue fired when a blocker cracks or fully shatters,
 * giving each material family unmistakable physical foley identity.
 */
export function computeObstacleShatterTail(
  family: MaterialFamily,
  remainingLayers = 0,
  worldScale = 1,
): ObstacleShatterTailSpec {
  const s = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
  const finalBoost = Math.round(remainingLayers) <= 0 ? 1.25 : 0.85;
  if (family === 'crystal') {
    return {
      kind: 'shard-tinkle',
      offsetSec: 0.032,
      freqHz: Number(Math.min(3400, 1760 * s).toFixed(1)),
      ratio: 1.498,
      durationSec: 0.13,
      gain: Number((0.038 * finalBoost).toFixed(4)),
    };
  }
  if (family === 'dense') {
    return {
      kind: 'wood-snap',
      offsetSec: 0.022,
      freqHz: Number(Math.min(2400, 1180 * s).toFixed(1)),
      ratio: 0.72,
      durationSec: 0.068,
      gain: Number((0.056 * finalBoost).toFixed(4)),
    };
  }
  if (family === 'pillow') {
    return {
      kind: 'sugar-puff',
      offsetSec: 0.026,
      freqHz: Number(Math.min(1800, 920 * s).toFixed(1)),
      ratio: 0.45,
      durationSec: 0.095,
      gain: Number((0.048 * finalBoost).toFixed(4)),
    };
  }
  if (family === 'gel') {
    return {
      kind: 'gel-wobble',
      offsetSec: 0.036,
      freqHz: Number(Math.min(1400, 520 * s).toFixed(1)),
      ratio: 1.38,
      durationSec: 0.125,
      gain: Number((0.064 * finalBoost).toFixed(4)),
    };
  }
  return {
    kind: 'flake-double',
    offsetSec: 0.028,
    freqHz: Number(Math.min(4400, 3250 * s).toFixed(1)),
    ratio: 0.74,
    durationSec: 0.055,
    gain: Number((0.062 * finalBoost).toFixed(4)),
  };
}

export interface VictoryFanfareNote {
  readonly freqHz: number;
  readonly offsetSec: number;
  readonly durationSec: number;
  readonly gain: number;
  readonly pan: number;
  readonly timpani: boolean;
  readonly sparkle: boolean;
}

/**
 * Pure royal confectionery victory fanfare voicing with punchy timpani accents,
 * ascending major-9th glockenspiel anthem, and wide stereo crown resolution.
 */
export function computeVictoryFanfareRecipe(scale = 1): readonly VictoryFanfareNote[] {
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const motif: Array<[number, number, number, number, number, boolean, boolean]> = [
    [523.25, 0.0, 0.34, 0.095, -0.5, true, false],
    [659.25, 0.072, 0.34, 0.096, -0.28, false, false],
    [783.99, 0.144, 0.38, 0.1, -0.06, false, true],
    [1046.5, 0.228, 0.48, 0.11, 0.18, true, true],
    [1318.51, 0.324, 0.56, 0.106, 0.4, false, true],
    [1567.98, 0.42, 0.96, 0.125, 0.0, true, true],
  ];
  return motif.map(([hz, offsetSec, durationSec, gain, pan, timpani, sparkle]) => ({
    freqHz: Number((hz * s).toFixed(2)),
    offsetSec,
    durationSec,
    gain,
    pan,
    timpani,
    sparkle,
  }));
}

export type ComboFoleyFamily = 'stripe' | 'wrapped' | 'striped-wrapped' | 'color-bomb' | 'fish';

/**
 * Classifies a special-candy combination into its signature foley layer family.
 */
export function classifyComboFoley(combo: ComboKind): ComboFoleyFamily {
  if (combo === 'fish-striped' || combo === 'fish-wrapped' || combo === 'fish-fish') {
    return 'fish';
  }
  if (combo === 'wrapped-wrapped') return 'wrapped';
  if (combo === 'striped-wrapped') return 'striped-wrapped';
  if (combo === 'striped-striped') return 'stripe';
  return 'color-bomb';
}

export interface ExplosionLayerSpec {
  readonly clampedIntensity: number;
  readonly boomLevel: number;
  readonly boomSize: number;
  readonly crackleHz: number;
  readonly crackleGain: number;
  readonly crackleDurationSec: number;
  readonly shockStartHz: number;
  readonly shockEndHz: number;
  readonly shockGain: number;
  readonly sparkleHz: number;
  readonly sparkleGain: number;
}

/**
 * Pure multi-layer explosion foley recipe combining deep boom, candy-foil crackle,
 * bandpass shockwave air punch, and optional upper crystalline debris shimmer.
 */
export function computeExplosionLayerSpec(intensity = 1, scale = 1): ExplosionLayerSpec {
  const safeIntensity = Number.isFinite(intensity) ? Math.max(0.7, Math.min(1.3, intensity)) : 1;
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  return {
    clampedIntensity: Number(safeIntensity.toFixed(3)),
    boomLevel: Number((0.21 * safeIntensity).toFixed(4)),
    boomSize: Number((1.35 + safeIntensity * 0.14).toFixed(3)),
    crackleHz: Number(Math.min(5800, 3200 * s).toFixed(1)),
    crackleGain: Number((0.115 * safeIntensity).toFixed(4)),
    crackleDurationSec: Number((0.14 + safeIntensity * 0.045).toFixed(4)),
    shockStartHz: Number(Math.min(4600, 2200 * s).toFixed(1)),
    shockEndHz: Number(Math.max(180, 280 * s).toFixed(1)),
    shockGain: Number((0.105 * safeIntensity).toFixed(4)),
    sparkleHz: Number(Math.min(2600, 1046.5 * s).toFixed(2)),
    sparkleGain: Number((safeIntensity >= 0.95 ? 0.036 * safeIntensity : 0.02).toFixed(4)),
  };
}

export interface MalletTapRange {
  readonly startHz: number;
  readonly endHz: number;
}

/**
 * Pitch-tracks wooden mallet attack noise so low bars stay warm and resonant
 * while high bars sound crisp and glassy.
 */
export function computeMalletTapRange(freqHz: number): MalletTapRange {
  const safeF = Number.isFinite(freqHz) ? Math.max(80, Math.min(4000, freqHz)) : 440;
  return {
    startHz: Number(Math.min(4400, Math.max(760, safeF * 2.35)).toFixed(1)),
    endHz: Number(Math.min(2600, Math.max(380, safeF * 1.15)).toFixed(1)),
  };
}

export interface CascadeMilestoneSpec {
  readonly noteCount: number;
  readonly noteGain: number;
  readonly boomLevel: number;
  readonly boomSize: number;
  readonly crackleGain: number;
  readonly chorusGain: number;
  readonly reverb: number;
  readonly delay: number;
}

/**
 * Pure escalating flourish recipe for chain cascades 3x+, building excitement
 * with brighter sparkles, wider stereo tails, and a lush chorus bloom at 5x+.
 */
export function computeCascadeMilestoneSpec(cascade: number): CascadeMilestoneSpec {
  const safe = Number.isFinite(cascade) ? Math.max(3, Math.min(12, Math.round(cascade))) : 3;
  const lift = Math.min(1, (safe - 3) / 6);
  return {
    noteCount: Math.min(6, 3 + Math.floor((safe - 1) / 2)),
    noteGain: Number((0.048 + lift * 0.022).toFixed(4)),
    boomLevel: Number((0.048 + lift * 0.028).toFixed(4)),
    boomSize: Number(Math.min(1.6, 0.95 + safe * 0.08).toFixed(3)),
    crackleGain: Number((safe >= 4 ? 0.042 + lift * 0.036 : 0).toFixed(4)),
    chorusGain: Number((safe >= 5 ? 0.032 + lift * 0.024 : 0).toFixed(4)),
    reverb: Number((0.42 + lift * 0.1).toFixed(3)),
    delay: Number((0.18 + lift * 0.08).toFixed(3)),
  };
}



