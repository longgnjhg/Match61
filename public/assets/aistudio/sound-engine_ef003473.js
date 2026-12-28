"use strict";
var RoyalCrushSound = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/game/sound.ts
  var sound_exports = {};
  __export(sound_exports, {
    DEFAULT_SFX_CATEGORY_VOLUMES: () => DEFAULT_SFX_CATEGORY_VOLUMES,
    MAX_CONCURRENT_AUDIO_EFFECTS: () => MAX_CONCURRENT_AUDIO_EFFECTS,
    MUSIC_TRACK_THEMES: () => MUSIC_TRACK_THEMES,
    PROGRESS_STORAGE_KEY: () => PROGRESS_STORAGE_KEY,
    SFX_CATEGORY_META: () => SFX_CATEGORY_META,
    SFX_PRIORITY: () => SFX_PRIORITY,
    SOUND_PROFILES: () => SOUND_PROFILES,
    STORYBOOK_SONGS: () => STORYBOOK_SONGS,
    SfxConcurrencyLimiter: () => SfxConcurrencyLimiter,
    WORLD_SFX_TIMBRES: () => WORLD_SFX_TIMBRES,
    boomPitch: () => boomPitch,
    classifyObstacleMaterial: () => classifyObstacleMaterial,
    colToStereoPan: () => colToStereoPan,
    computeAdaptiveMusicMix: () => computeAdaptiveMusicMix,
    computeCandySwapSpec: () => computeCandySwapSpec,
    computeCascadeChordInterval: () => computeCascadeChordInterval,
    computeCascadeHarmonicProfile: () => computeCascadeHarmonicProfile,
    computeComboRecipe: () => computeComboRecipe,
    computeElectricArcRecipe: () => computeElectricArcRecipe,
    computeGlossyPopSpec: () => computeGlossyPopSpec,
    computeHumanizedStepVelocity: () => computeHumanizedStepVelocity,
    computeInvalidSwapSpec: () => computeInvalidSwapSpec,
    computeMatchExpression: () => computeMatchExpression,
    computeMicroVariation: () => computeMicroVariation,
    computeMusicProgressionMeta: () => computeMusicProgressionMeta,
    computeObstacleCrackPitch: () => computeObstacleCrackPitch,
    computeObstacleModalSpec: () => computeObstacleModalSpec,
    computeObstacleShatterTail: () => computeObstacleShatterTail,
    computeSpecialCreateVoicing: () => computeSpecialCreateVoicing,
    computeStarMilestoneChord: () => computeStarMilestoneChord,
    computeStripeSweepSpec: () => computeStripeSweepSpec,
    computeUiFoleySpec: () => computeUiFoleySpec,
    computeVictoryFanfareRecipe: () => computeVictoryFanfareRecipe,
    getSoundProfileConfig: () => getSoundProfileConfig,
    getWorldSfxTimbre: () => getWorldSfxTimbre,
    goalNote: () => goalNote,
    isValidMusicTrackTheme: () => isValidMusicTrackTheme,
    isValidSoundProfile: () => isValidSoundProfile,
    matchArpeggio: () => matchArpeggio,
    matchPhrase: () => matchPhrase,
    musicSection: () => musicSection,
    musicStartsOn: () => musicStartsOn,
    noteHz: () => noteHz,
    outputLevel: () => outputLevel,
    resolveEffectiveMusicTrack: () => resolveEffectiveMusicTrack,
    sfxTrimGain: () => sfxTrimGain,
    shouldPlayClickSwapSfx: () => shouldPlayClickSwapSfx,
    softenNoiseHz: () => softenNoiseHz,
    soundEngine: () => soundEngine,
    warmSaturationCurve: () => warmSaturationCurve
  });

  // src/game/practicalEffects.ts
  var HAMMER_STRIKE_PROGRESS = 0.44;
  var HAMMER_DURATION = 0.48;
  var HAMMER_STRIKE_DELAY = HAMMER_STRIKE_PROGRESS * HAMMER_DURATION;

  // src/game/sfxDesigner.ts
  var WORLD_SFX_TIMBRES = {
    "sky-caramel": {
      id: "sky-caramel",
      label: "Caramel Xylophone",
      instrumentHint: "Crisp rosewood candy bars & glossy caramel resonance",
      harmonicRatio: 2,
      harmonicGain: 0.24,
      sparkleRatio: 4,
      sparkleGain: 0.08,
      fmModRatio: 3,
      fmIndex: 0.46,
      fmDecayScale: 0.2,
      malletKnockGain: 0.3,
      bodyDecayScale: 0.96,
      reverbBoost: 0,
      delayBoost: 0,
      filterTilt: 1
    },
    "lotus-honey": {
      id: "lotus-honey",
      label: "Honey Kalimba",
      instrumentHint: "Silky plucked kalimba tines & golden stereo shimmer",
      harmonicRatio: 2,
      harmonicGain: 0.26,
      sparkleRatio: 3,
      sparkleGain: 0.1,
      fmModRatio: 2,
      fmIndex: 0.34,
      fmDecayScale: 0.34,
      malletKnockGain: 0.21,
      bodyDecayScale: 1.14,
      reverbBoost: 0.06,
      delayBoost: 0.06,
      filterTilt: 1.08
    },
    "frost-berry": {
      id: "frost-berry",
      label: "Crystal Glocken",
      instrumentHint: "Sparkling sugar-glass bells & frosted celesta chimes",
      harmonicRatio: 2,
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
      filterTilt: 1.18
    }
  };
  function getWorldSfxTimbre(world) {
    return WORLD_SFX_TIMBRES[world] ?? WORLD_SFX_TIMBRES["sky-caramel"];
  }
  var GOLDEN_RATIO_STEP = 0.61803398875;
  function computeMicroVariation(counter, amount = 1) {
    const safeCount = Number.isFinite(counter) ? Math.abs(Math.floor(counter)) : 0;
    const safeAmt = Number.isFinite(amount) ? Math.max(0, Math.min(2, amount)) : 1;
    const phaseA = safeCount * GOLDEN_RATIO_STEP % 1;
    const phaseB = (safeCount * 0.38196601125 + 0.17) % 1;
    const phaseC = (safeCount * 0.75487766624 + 0.53) % 1;
    const waveA = Math.sin(phaseA * Math.PI * 2);
    const waveB = Math.sin(phaseB * Math.PI * 2);
    const waveC = Math.sin(phaseC * Math.PI * 2);
    const cents = waveA * 16 * safeAmt;
    const pitchMul = Math.pow(2, cents / 1200);
    const filterMul = 1 + waveB * 0.07 * safeAmt;
    const gainMul = 1 + waveC * 0.06 * safeAmt;
    const panOffset = waveB * 0.06 * safeAmt;
    return {
      pitchMul: Number(pitchMul.toFixed(5)),
      filterMul: Number(filterMul.toFixed(4)),
      gainMul: Number(gainMul.toFixed(4)),
      panOffset: Number(panOffset.toFixed(4))
    };
  }
  function classifyObstacleMaterial(obstacle) {
    if (obstacle === "ice" || obstacle === "cage" || obstacle === "peppermint" || obstacle === "crystal" || obstacle === "glaze") {
      return "crystal";
    }
    if (obstacle === "meringue" || obstacle === "icing") {
      return "shell";
    }
    if (obstacle === "chocolate" || obstacle === "nougat" || obstacle === "truffle") {
      return "dense";
    }
    if (obstacle === "cupcake") {
      return "pillow";
    }
    if (obstacle === "soda" || obstacle === "jam" || obstacle === "bubblegum") {
      return "gel";
    }
    return "shell";
  }
  function computeObstacleModalSpec(obstacle, remainingLayers = 0, worldScale = 1) {
    const safeScale = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
    const layers = Math.max(0, Math.min(3, Math.round(remainingLayers)));
    const family = classifyObstacleMaterial(obstacle);
    const layerLift = layers === 0 ? 1.15 : layers === 1 ? 1.05 : layers === 2 ? 0.96 : 0.89;
    const shatterBoost = layers === 0 ? 1.2 : 1;
    if (family === "crystal") {
      return {
        family,
        baseFreqHz: Math.min(1180, Math.max(420, 640 * safeScale * layerLift)),
        pitchBend: 1.06,
        durationSec: layers === 0 ? 0.25 : 0.16,
        modes: [
          { ratio: 1, gain: 0.115 * shatterBoost, decayScale: 1 },
          { ratio: 2.756, gain: 0.062 * shatterBoost, decayScale: 0.72 },
          { ratio: 4.18, gain: 0.032 * shatterBoost, decayScale: 0.44 }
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
        reverb: layers === 0 ? 0.36 : 0.24
      };
    }
    if (family === "dense") {
      return {
        family,
        baseFreqHz: Math.min(460, Math.max(170, 260 * safeScale * layerLift)),
        pitchBend: 0.82,
        durationSec: layers === 0 ? 0.21 : 0.14,
        modes: [
          { ratio: 1, gain: 0.155 * shatterBoost, decayScale: 0.84 },
          { ratio: 1.58, gain: 0.072 * shatterBoost, decayScale: 0.54 },
          { ratio: 2.38, gain: 0.035 * shatterBoost, decayScale: 0.32 }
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
        reverb: 0.15
      };
    }
    if (family === "pillow") {
      return {
        family,
        baseFreqHz: Math.min(500, Math.max(195, 305 * safeScale * layerLift)),
        pitchBend: 1.18,
        durationSec: layers === 0 ? 0.19 : 0.13,
        modes: [
          { ratio: 1, gain: 0.125 * shatterBoost, decayScale: 0.82 },
          { ratio: 1.98, gain: 0.045 * shatterBoost, decayScale: 0.48 },
          { ratio: 2.64, gain: 0.02 * shatterBoost, decayScale: 0.28 }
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
        reverb: 0.18
      };
    }
    if (family === "gel") {
      return {
        family,
        baseFreqHz: Math.min(640, Math.max(240, 375 * safeScale * layerLift)),
        pitchBend: 1.42,
        durationSec: layers === 0 ? 0.21 : 0.15,
        modes: [
          { ratio: 1, gain: 0.135 * shatterBoost, decayScale: 0.9 },
          { ratio: 1.5, gain: 0.055 * shatterBoost, decayScale: 0.62 },
          { ratio: 2.02, gain: 0.03 * shatterBoost, decayScale: 0.4 }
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
        reverb: 0.24
      };
    }
    return {
      family,
      baseFreqHz: Math.min(760, Math.max(280, 445 * safeScale * layerLift)),
      pitchBend: 0.92,
      durationSec: layers === 0 ? 0.19 : 0.135,
      modes: [
        { ratio: 1, gain: 0.12 * shatterBoost, decayScale: 0.78 },
        { ratio: 2.14, gain: 0.056 * shatterBoost, decayScale: 0.45 },
        { ratio: 3.42, gain: 0.028 * shatterBoost, decayScale: 0.25 }
      ],
      noiseStartHz: 3800,
      noiseEndHz: 1320,
      noiseQ: 2,
      noiseDurationSec: layers === 0 ? 0.072 : 0.046,
      noiseGain: 0.105 * shatterBoost,
      crackleGain: layers === 0 ? 0.14 : 0.092,
      crackleFreqHz: 3500,
      thumpHz: 162 * safeScale,
      thumpGain: 0.078,
      reverb: 0.21
    };
  }
  function computeGlossyPopSpec(freqHz, energy = 1) {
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
      snapGain: Number((0.036 * safeE).toFixed(4))
    };
  }
  function computeElectricArcRecipe(strikeCount = 3, scale = 1) {
    const count = Math.max(2, Math.min(5, Math.round(Number.isFinite(strikeCount) ? strikeCount : 3)));
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
    const pingScale = [587.33, 783.99, 1046.5, 1174.66, 1567.98];
    const strikes = [];
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const pan = Number(((i % 2 === 0 ? -1 : 1) * (0.28 + t * 0.34)).toFixed(3));
      strikes.push({
        offsetSec: Number((i * 0.052).toFixed(4)),
        startHz: Number(((1850 + i * 260) * s).toFixed(1)),
        endHz: Number(((240 + i * 35) * s).toFixed(1)),
        modHz: Number(((420 + i * 95) * s).toFixed(1)),
        crackleHz: Number(Math.min(6800, (3800 + i * 520) * s).toFixed(1)),
        pingHz: Number((pingScale[i % pingScale.length] * s).toFixed(2)),
        pan,
        gain: Number((0.115 - i * 0.012).toFixed(4))
      });
    }
    return strikes;
  }
  function computeStripeSweepSpec(scale = 1) {
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
    return {
      whooshStartHz: Number(Math.min(5600, 3200 * s).toFixed(1)),
      whooshEndHz: Number(Math.max(380, 540 * s).toFixed(1)),
      zipStartHz: Number((1046.5 * s).toFixed(2)),
      zipEndHz: Number((261.63 * s).toFixed(2)),
      shimmerNotesHz: [
        Number((523.25 * s).toFixed(2)),
        Number((783.99 * s).toFixed(2)),
        Number((1046.5 * s).toFixed(2))
      ],
      durationSec: 0.28
    };
  }
  function computeMatchExpression(cascade, clearedCount) {
    const safeCascade = Math.max(1, Math.min(12, Math.round(Number.isFinite(cascade) ? cascade : 1)));
    const safeCount = Math.max(3, Math.min(12, Math.round(Number.isFinite(clearedCount) ? clearedCount : 3)));
    const popCount = Math.max(2, Math.min(4, safeCount));
    const popStaggerSec = safeCascade >= 4 ? 0.021 : 0.026;
    const subWeight = Math.min(0.135, 0.048 + Math.max(0, safeCount - 3) * 0.022 + (safeCascade >= 3 ? 0.015 : 0));
    const delaySend = safeCascade >= 3 ? Math.min(0.24, 0.095 + (safeCascade - 3) * 0.032) : safeCascade >= 2 ? 0.068 : 0;
    const extraVoice = safeCount >= 5 || safeCascade >= 3;
    const shimmerGain = safeCascade >= 2 ? Math.min(0.092, 0.036 + (safeCascade - 2) * 0.012) : 0;
    const reverbSend = Math.min(0.46, 0.18 + (safeCascade - 1) * 0.034);
    const chordLabel = safeCascade >= 5 ? "lydian" : safeCascade >= 4 ? "maj9" : safeCount >= 4 || safeCascade >= 2 ? "add9" : "triad";
    return {
      popCount,
      popStaggerSec,
      subWeight: Number(subWeight.toFixed(4)),
      delaySend: Number(delaySend.toFixed(4)),
      extraVoice,
      shimmerGain: Number(shimmerGain.toFixed(4)),
      reverbSend: Number(reverbSend.toFixed(4)),
      chordLabel
    };
  }
  function computeSpecialCreateVoicing(special, scale = 1) {
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
    if (special === "color-bomb") {
      return {
        notesHz: [293.66 * s, 392 * s, 523.25 * s, 659.25 * s, 783.99 * s, 1046.5 * s],
        staggerSec: 0.036,
        subStartHz: 96 * s,
        subEndHz: 196 * s,
        fmBoost: 1.35,
        durationSec: 0.44
      };
    }
    if (special === "wrapped") {
      return {
        notesHz: [261.63 * s, 392 * s, 523.25 * s, 659.25 * s],
        staggerSec: 0.03,
        subStartHz: 122 * s,
        subEndHz: 68 * s,
        fmBoost: 1.2,
        durationSec: 0.34
      };
    }
    if (special === "fish") {
      return {
        notesHz: [392 * s, 493.88 * s, 587.33 * s, 783.99 * s],
        staggerSec: 0.034,
        subStartHz: 148 * s,
        subEndHz: 262 * s,
        fmBoost: 0.95,
        durationSec: 0.32
      };
    }
    return {
      notesHz: [392 * s, 587.33 * s, 783.99 * s, 987.77 * s],
      staggerSec: 0.026,
      subStartHz: 132 * s,
      subEndHz: 92 * s,
      fmBoost: 1.15,
      durationSec: 0.32
    };
  }
  function computeComboRecipe(combo, scale = 1) {
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
    if (combo === "wrapped-wrapped") {
      return {
        subStartHz: 136 * s,
        subEndHz: 34,
        subGain: 0.23,
        chordHz: [261.63 * s, 392 * s, 523.25 * s, 659.25 * s, 783.99 * s],
        staggerSec: 0.024,
        fmIndex: 0.56,
        burstCutoffHz: 2900
      };
    }
    if (combo === "striped-wrapped" || combo === "striped-striped") {
      return {
        subStartHz: 126 * s,
        subEndHz: 42,
        subGain: 0.195,
        chordHz: [392 * s, 493.88 * s, 587.33 * s, 783.99 * s, 987.77 * s],
        staggerSec: 0.021,
        fmIndex: 0.48,
        burstCutoffHz: 3400
      };
    }
    return {
      subStartHz: 118 * s,
      subEndHz: 48,
      subGain: 0.165,
      chordHz: [440 * s, 523.25 * s, 659.25 * s, 783.99 * s, 987.77 * s],
      staggerSec: 0.027,
      fmIndex: 0.38,
      burstCutoffHz: 3100
    };
  }
  function computeUiFoleySpec(kind, pitchScale = 1, step = 0) {
    const s = Number.isFinite(pitchScale) && pitchScale > 0 ? Math.max(0.75, Math.min(1.35, pitchScale)) : 1;
    const safeStep = Number.isFinite(step) ? Math.abs(Math.floor(step)) : 0;
    if (kind === "filter-switch") {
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
        reverb: 0.12
      };
    }
    if (kind === "hover") {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66];
      const base = scale[safeStep % scale.length];
      return {
        kind,
        bodyStartHz: Number((base * s).toFixed(1)),
        bodyEndHz: Number((base * 1.04 * s).toFixed(1)),
        bodyDurationSec: 0.044,
        bodyGain: 0.026,
        releaseHz: Number((base * 2 * s).toFixed(1)),
        releaseDelaySec: 8e-3,
        releaseGain: 0.012,
        snapStartHz: Number((4200 * s).toFixed(1)),
        snapEndHz: Number((2600 * s).toFixed(1)),
        snapGain: 0.01,
        reverb: 0.16
      };
    }
    if (kind === "swap-queued") {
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
        reverb: 0.18
      };
    }
    if (kind === "wheel-tick") {
      const base = 540 + safeStep % 8 * 32;
      return {
        kind,
        bodyStartHz: Number((base * s).toFixed(1)),
        bodyEndHz: Number((base * 0.68 * s).toFixed(1)),
        bodyDurationSec: 0.028,
        bodyGain: 0.068,
        releaseHz: Number((base * 1.5 * s).toFixed(1)),
        releaseDelaySec: 6e-3,
        releaseGain: 0.018,
        snapStartHz: Number((3600 * s).toFixed(1)),
        snapEndHz: Number((1450 * s).toFixed(1)),
        snapGain: 0.036,
        reverb: 0.08
      };
    }
    return {
      kind: "click",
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
      reverb: 0.08
    };
  }
  function computeCandySwapSpec(pan = 0, pitchScale = 1) {
    const safePan = Number.isFinite(pan) ? Math.max(-0.62, Math.min(0.62, pan)) : 0;
    const s = Number.isFinite(pitchScale) && pitchScale > 0 ? Math.max(0.75, Math.min(1.35, pitchScale)) : 1;
    const spread = 0.2;
    return {
      whooshStartHz: Number((920 * s).toFixed(1)),
      whooshEndHz: Number((2850 * s).toFixed(1)),
      whooshDurationSec: 0.082,
      glideLowStartHz: Number((300 * s).toFixed(1)),
      glideLowEndHz: Number((575 * s).toFixed(1)),
      glideHighStartHz: Number((620 * s).toFixed(1)),
      glideHighEndHz: Number((430 * s).toFixed(1)),
      panStart: Number(Math.max(-0.82, Math.min(0.82, safePan - spread)).toFixed(3)),
      panEnd: Number(Math.max(-0.82, Math.min(0.82, safePan + spread)).toFixed(3)),
      tickHz: Number((740 * s).toFixed(1))
    };
  }
  function computeInvalidSwapSpec(pitchScale = 1) {
    const s = Number.isFinite(pitchScale) && pitchScale > 0 ? Math.max(0.75, Math.min(1.35, pitchScale)) : 1;
    return [
      {
        f0: Number((278 * s).toFixed(1)),
        f1: Number((148 * s).toFixed(1)),
        offsetSec: 0,
        durationSec: 0.082,
        gain: 0.128,
        knockHz: Number((920 * s).toFixed(1))
      },
      {
        f0: Number((218 * s).toFixed(1)),
        f1: Number((112 * s).toFixed(1)),
        offsetSec: 0.072,
        durationSec: 0.105,
        gain: 0.112,
        knockHz: Number((690 * s).toFixed(1))
      }
    ];
  }
  function computeObstacleShatterTail(family, remainingLayers = 0, worldScale = 1) {
    const s = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
    const finalBoost = Math.round(remainingLayers) <= 0 ? 1.25 : 0.85;
    if (family === "crystal") {
      return {
        kind: "shard-tinkle",
        offsetSec: 0.032,
        freqHz: Number(Math.min(3400, 1760 * s).toFixed(1)),
        ratio: 1.498,
        durationSec: 0.13,
        gain: Number((0.038 * finalBoost).toFixed(4))
      };
    }
    if (family === "dense") {
      return {
        kind: "wood-snap",
        offsetSec: 0.022,
        freqHz: Number(Math.min(2400, 1180 * s).toFixed(1)),
        ratio: 0.72,
        durationSec: 0.068,
        gain: Number((0.056 * finalBoost).toFixed(4))
      };
    }
    if (family === "pillow") {
      return {
        kind: "sugar-puff",
        offsetSec: 0.026,
        freqHz: Number(Math.min(1800, 920 * s).toFixed(1)),
        ratio: 0.45,
        durationSec: 0.095,
        gain: Number((0.048 * finalBoost).toFixed(4))
      };
    }
    if (family === "gel") {
      return {
        kind: "gel-wobble",
        offsetSec: 0.036,
        freqHz: Number(Math.min(1400, 520 * s).toFixed(1)),
        ratio: 1.38,
        durationSec: 0.125,
        gain: Number((0.064 * finalBoost).toFixed(4))
      };
    }
    return {
      kind: "flake-double",
      offsetSec: 0.028,
      freqHz: Number(Math.min(4400, 3250 * s).toFixed(1)),
      ratio: 0.74,
      durationSec: 0.055,
      gain: Number((0.062 * finalBoost).toFixed(4))
    };
  }
  function computeVictoryFanfareRecipe(scale = 1) {
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
    const motif = [
      [523.25, 0, 0.34, 0.095, -0.5, true, false],
      [659.25, 0.072, 0.34, 0.096, -0.28, false, false],
      [783.99, 0.144, 0.38, 0.1, -0.06, false, true],
      [1046.5, 0.228, 0.48, 0.11, 0.18, true, true],
      [1318.51, 0.324, 0.56, 0.106, 0.4, false, true],
      [1567.98, 0.42, 0.96, 0.125, 0, true, true]
    ];
    return motif.map(([hz, offsetSec, durationSec, gain, pan, timpani, sparkle]) => ({
      freqHz: Number((hz * s).toFixed(2)),
      offsetSec,
      durationSec,
      gain,
      pan,
      timpani,
      sparkle
    }));
  }

  // src/game/haptics.ts
  var HAPTIC_PATTERNS = {
    swap: 8,
    "invalid-swap": [14, 45, 14],
    "booster-use": 18,
    "special-create": 16,
    laser: 20,
    lightning: 22,
    explosion: 26,
    "color-bomb-detonate": 45,
    "combo-signature": 40,
    "fever-overdrive": [30, 40, 50],
    "boss-hit": 18,
    "boss-attack": [35, 40, 35],
    "target-complete": 24,
    "star-earned": 24,
    victory: [30, 60, 30, 60, 70],
    defeat: [60, 80, 40]
  };
  var MIN_GAP_MS = 90;
  var strengthOf = (pattern) => typeof pattern === "number" ? pattern : pattern.reduce((sum, ms, i) => i % 2 ? sum : sum + ms, 0);
  function canVibrate() {
    return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
  }
  var HapticsEngine = class {
    constructor(vibrate = (pattern) => {
      if (canVibrate() && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern);
    }) {
      this.vibrate = vibrate;
      this.enabled = true;
      this.lastAt = -Infinity;
      this.lastStrength = 0;
    }
    /** Returns whether it buzzed. */
    play(kind, nowMs = performance.now()) {
      const pattern = HAPTIC_PATTERNS[kind];
      if (!this.enabled || pattern === void 0) return false;
      const strength = strengthOf(pattern);
      if (nowMs - this.lastAt < MIN_GAP_MS && strength <= this.lastStrength) return false;
      this.lastAt = nowMs;
      this.lastStrength = strength;
      this.vibrate(typeof pattern === "number" ? pattern : [...pattern]);
      return true;
    }
  };
  var haptics = new HapticsEngine();

  // src/game/sound.ts
  var SOUND_PROFILES = [
    { id: "juicy", label: "Juicy Pop", hint: "Glossy candy pops, crisp sugar-crust crunch & bright harmonic bloom" },
    { id: "crystal", label: "Sugar Crystal", hint: "Sparkling glockenspiel bells, airy shimmer & crisp glass clarity" },
    { id: "cozy", label: "Warm Cozy", hint: "Mellow felt-mallet warmth & softened highs for relaxed late-night play" }
  ];
  function getSoundProfileConfig(profile) {
    if (profile === "crystal") {
      return {
        lowShelfDb: 0.6,
        presenceDb: 2.6,
        highShelfDb: 2.2,
        cutoffHz: 14800,
        sfxCutoffHz: 13200,
        reverbReturn: 0.3,
        delayReturn: 0.2,
        brightness: 1.15,
        sfxPitchScale: 1.08
      };
    }
    if (profile === "cozy") {
      return {
        lowShelfDb: 3.4,
        presenceDb: -0.8,
        highShelfDb: -3.2,
        cutoffHz: 5400,
        sfxCutoffHz: 4600,
        reverbReturn: 0.18,
        delayReturn: 0.08,
        brightness: 0.58,
        sfxPitchScale: 0.92
      };
    }
    return {
      lowShelfDb: 2.2,
      presenceDb: 1.6,
      highShelfDb: 0.6,
      cutoffHz: 11800,
      sfxCutoffHz: 9600,
      reverbReturn: 0.24,
      delayReturn: 0.14,
      brightness: 0.92,
      sfxPitchScale: 1
    };
  }
  var DEFAULT_SFX_CATEGORY_VOLUMES = {
    ui: 1,
    matches: 1,
    specials: 1,
    fanfares: 1
  };
  var SFX_CATEGORY_META = [
    { id: "ui", label: "UI & Swaps", hint: "Glossy taps, candy picks, silky swipes & bead tumbles" },
    { id: "matches", label: "Matches & Pops", hint: "Juicy bubble pops, bright chimes & rising cascades" },
    { id: "specials", label: "Specials & Blasts", hint: "Crisp stripe whooshes, electric arcs, blasts & material foley" },
    { id: "fanfares", label: "Fanfares & Rewards", hint: "Glockenspiel star bursts, fireworks & victory blooms" }
  ];
  var MUSIC_TRACK_THEMES = [
    {
      id: "auto",
      label: "World Sync",
      subtitle: "Follows active world & Rush mode",
      keyBadge: "Auto"
    },
    {
      id: "sky-caramel",
      label: "Sky Caramel",
      subtitle: "Bouncy storybook strings, clarinet & bells",
      keyBadge: "C Maj"
    },
    {
      id: "lotus-honey",
      label: "Lotus Honey",
      subtitle: "Strolling garden flute, harp & strings",
      keyBadge: "D Maj"
    },
    {
      id: "frost-berry",
      label: "Frost Berry",
      subtitle: "Twinkling music box & sleigh bells",
      keyBadge: "Eb Maj"
    },
    {
      id: "candy-rush",
      label: "Candy Rush",
      subtitle: "Upbeat neon synthwave & octave bass",
      keyBadge: "A Min"
    },
    {
      id: "starlight-lofi",
      label: "Starlight Lo-Fi",
      subtitle: "Mellow midnight jazz Rhodes & swing",
      keyBadge: "F Maj"
    }
  ];
  var SFX_KIND_CATEGORY = {
    click: "ui",
    "filter-switch": "ui",
    "level-select": "ui",
    "candy-select": "ui",
    "tile-hover": "ui",
    "candy-land": "ui",
    swap: "ui",
    "invalid-swap": "ui",
    "wheel-tick": "ui",
    "mascot-chirp": "ui",
    "objective-spotlight": "ui",
    "swap-queued": "ui",
    "objective-collect": "matches",
    "combo-preview": "matches",
    match: "matches",
    "drop-collect": "matches",
    "countdown-tick": "matches",
    "cascade-milestone": "matches",
    "low-moves-tick": "matches",
    "booster-arm": "specials",
    "special-create": "specials",
    "obstacle-crack": "specials",
    "combo-signature": "specials",
    laser: "specials",
    lightning: "specials",
    explosion: "specials",
    "color-bomb-charge": "specials",
    "color-bomb-detonate": "specials",
    "fish-launch": "specials",
    "fish-hop": "specials",
    "fish-impact": "specials",
    shuffle: "specials",
    "ufo-swoop": "specials",
    "ufo-beam": "specials",
    "mystery-pop": "specials",
    "booster-use": "specials",
    "fever-ready": "specials",
    "fever-overdrive": "specials",
    "sugar-crush": "fanfares",
    victory: "fanfares",
    defeat: "fanfares",
    reward: "fanfares",
    "star-earned": "fanfares",
    "quest-complete": "fanfares",
    "time-bonus": "fanfares",
    "clutch-time-bonus": "fanfares",
    "rush-wave-up": "fanfares",
    "target-complete": "fanfares",
    "star-unlock": "fanfares",
    "victory-firework": "fanfares",
    "boss-hit": "specials",
    "boss-attack": "specials",
    "bot-turn": "ui"
  };
  var SFX_KIND_TRIM_DB = {
    click: 10,
    "filter-switch": 9,
    "level-select": 1,
    "candy-select": 9,
    "tile-hover": 7,
    "candy-land": 9,
    swap: 6.5,
    "swap-queued": 7,
    "wheel-tick": 14,
    "objective-spotlight": 6,
    "objective-collect": 9,
    "low-moves-tick": 13,
    "countdown-tick": 5,
    "bot-turn": 6,
    "fish-impact": 8,
    "fish-hop": 2,
    "practice-pickup": 5,
    "practice-land": 3,
    "practice-retry": 3,
    "victory-firework": 5,
    match: 2.5,
    laser: 6,
    lightning: 6,
    "cascade-milestone": 3,
    "obstacle-crack": 1.5,
    explosion: -2.5,
    "color-bomb-detonate": -1,
    victory: -4,
    "boss-enrage": -4,
    "boss-attack": -1
  };
  function sfxTrimGain(kind) {
    return Math.pow(10, (SFX_KIND_TRIM_DB[kind] ?? 0) / 20);
  }
  var OUTPUT_DRIVE = 2.7;
  function outputLevel(x) {
    const KNEE = 0.7;
    const a = Math.abs(x) * OUTPUT_DRIVE;
    const y = a <= KNEE ? a : KNEE + (0.98 - KNEE) * Math.tanh((a - KNEE) / (0.98 - KNEE));
    return x < 0 ? -y : y;
  }
  function warmSaturationCurve(drive) {
    const samples = 1025;
    const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
    for (let i = 0; i < samples; i++) {
      const x = i * 2 / (samples - 1) - 1;
      curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
    }
    return curve;
  }
  var AUDIO_PREFS_KEY = "sugar_crest_audio_v1";
  var PROGRESS_STORAGE_KEY = "sugar_crest_progress_v1";
  function musicStartsOn(savedChoice, hasProgress) {
    return typeof savedChoice === "boolean" ? savedChoice : !hasProgress;
  }
  function soundAllowed() {
    return typeof navigator === "undefined" || navigator.userActivation?.hasBeenActive !== false;
  }
  var SFX_NOTE_DROP = 0.5;
  function softenNoiseHz(hz) {
    return hz <= 900 ? hz : Math.sqrt(900 * hz);
  }
  var BLAST_HANDOVER_SECONDS = 0.08;
  var MAX_CONCURRENT_AUDIO_EFFECTS = 3;
  var MAX_OBSTACLE_BURST_LAYERS = 3;
  var VOICE_STEAL_FADE_SECONDS = 0.035;
  var SFX_PRIORITY = {
    AMBIENT: 1,
    UI: 2,
    TICK: 3,
    GAMEPLAY: 4,
    BOOST: 5,
    MATCH: 6,
    MILESTONE: 7,
    BLAST: 8,
    SUPERNOVA: 9,
    FANFARE: 10
  };
  var RING_OUT_FROM = 0.7;
  function heldPriority(slot, nowMs) {
    const ringingOut = nowMs >= slot.startMs + (slot.endMs - slot.startMs) * RING_OUT_FROM;
    return ringingOut && slot.priority < SFX_PRIORITY.FANFARE ? Math.min(slot.priority, SFX_PRIORITY.GAMEPLAY) : slot.priority;
  }
  var SfxConcurrencyLimiter = class {
    constructor(maxConcurrent = MAX_CONCURRENT_AUDIO_EFFECTS) {
      this.slots = [];
      this.nextId = 1;
      this.maxConcurrent = Math.max(1, maxConcurrent);
    }
    prune(nowMs) {
      const len = this.slots.length;
      if (len === 0) return;
      let write = 0;
      for (let read = 0; read < len; read++) {
        if (this.slots[read].endMs > nowMs) {
          if (write !== read) this.slots[write] = this.slots[read];
          write++;
        }
      }
      this.slots.length = write;
    }
    getActiveCount(nowMs) {
      if (nowMs !== void 0) this.prune(nowMs);
      return this.slots.length;
    }
    getActiveSlots(nowMs) {
      if (nowMs !== void 0) this.prune(nowMs);
      return this.slots;
    }
    clear() {
      for (const s of this.slots) {
        s.cancel?.();
      }
      this.slots = [];
    }
    canAcquire(priority, nowMs) {
      this.prune(nowMs);
      if (this.slots.length < this.maxConcurrent) return true;
      for (let i = 0; i < this.slots.length; i++) {
        if (priority > heldPriority(this.slots[i], nowMs)) return true;
      }
      return false;
    }
    acquire(kind, durationMs, priority, nowMs, cancel) {
      this.prune(nowMs);
      const safeDur = Math.max(10, durationMs);
      if (this.slots.length < this.maxConcurrent) {
        const slot2 = {
          id: this.nextId++,
          kind,
          startMs: nowMs,
          endMs: nowMs + safeDur,
          priority,
          cancel
        };
        this.slots.push(slot2);
        return slot2;
      }
      let victimIdx = 0;
      for (let i = 1; i < this.slots.length; i++) {
        const v = this.slots[victimIdx];
        const cur = this.slots[i];
        const vHeld = heldPriority(v, nowMs);
        const curHeld = heldPriority(cur, nowMs);
        if (curHeld < vHeld || curHeld === vHeld && cur.endMs < v.endMs) {
          victimIdx = i;
        }
      }
      const victim = this.slots[victimIdx];
      if (priority <= heldPriority(victim, nowMs)) {
        return null;
      }
      this.slots.splice(victimIdx, 1);
      victim.cancel?.();
      const slot = {
        id: this.nextId++,
        kind,
        startMs: nowMs,
        endMs: nowMs + safeDur,
        priority,
        cancel
      };
      this.slots.push(slot);
      return slot;
    }
  };
  function shouldPlayClickSwapSfx(muted, clickSwapSfxEnabled) {
    return !muted && clickSwapSfxEnabled;
  }
  function clamp01(val) {
    if (!Number.isFinite(val)) return 0;
    return Math.max(0, Math.min(1, val));
  }
  function isValidSoundProfile(val) {
    return val === "juicy" || val === "crystal" || val === "cozy";
  }
  function isValidMusicTrackTheme(val) {
    return val === "auto" || val === "sky-caramel" || val === "lotus-honey" || val === "frost-berry" || val === "candy-rush" || val === "starlight-lofi";
  }
  function resolveEffectiveMusicTrack(trackTheme, worldTheme, rushMode) {
    if (trackTheme !== "auto") return trackTheme;
    if (rushMode) return "candy-rush";
    return worldTheme;
  }
  function colToStereoPan(col, cols = 7) {
    if (cols <= 1) return 0;
    const norm = col / (cols - 1) * 2 - 1;
    return Math.max(-0.62, Math.min(0.62, norm * 0.56));
  }
  var DIATONIC_CASCADE_LADDER = [
    261.63,
    // 0: C4
    293.66,
    // 1: D4
    329.63,
    // 2: E4
    392,
    // 3: G4
    440,
    // 4: A4
    523.25,
    // 5: C5
    587.33,
    // 6: D5
    659.25,
    // 7: E5
    783.99,
    // 8: G5
    880,
    // 9: A5
    1046.5,
    // 10: C6
    1174.66,
    // 11: D6
    1318.51,
    // 12: E6
    1567.98
    // 13: G6
  ];
  function matchArpeggio(cascade, cleared, scale = 1) {
    const last = DIATONIC_CASCADE_LADDER.length - 1;
    const start = 3 + Math.min(6, Math.max(0, Math.round(cascade) - 1));
    const count = cleared >= 5 ? 5 : cleared >= 4 ? 4 : 3;
    const notes = [];
    for (let i = 0; i < count; i++) {
      const step = start + i * 2;
      const hz = step <= last ? DIATONIC_CASCADE_LADDER[step] : DIATONIC_CASCADE_LADDER[step - 5] * 2;
      notes.push(hz * scale);
    }
    return notes;
  }
  function boomPitch(cascade) {
    return Math.pow(matchArpeggio(cascade, 3)[0] / matchArpeggio(1, 3)[0], 0.6);
  }
  function computeCascadeHarmonicProfile(cascade, worldScale = 1) {
    const safeCascade = Math.max(1, Math.round(cascade));
    const safeScale = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
    const idx = Math.min(safeCascade - 1, 10);
    const last = DIATONIC_CASCADE_LADDER.length - 1;
    return {
      rootFreq: DIATONIC_CASCADE_LADDER[idx] * safeScale,
      harmonyFreq: DIATONIC_CASCADE_LADDER[Math.min(last, idx + 2)] * safeScale,
      shimmerFreq: DIATONIC_CASCADE_LADDER[Math.min(last, idx + 4)] * safeScale,
      reverbSend: Math.min(0.48, 0.22 + Math.min(6, safeCascade - 1) * 0.04),
      panSpread: Math.min(0.42, 0.16 + Math.min(5, safeCascade - 1) * 0.045)
    };
  }
  function computeObstacleCrackPitch(obstacle, remainingLayers = 0, worldScale = 1) {
    const safeScale = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
    const layers = Math.max(0, Math.min(3, Math.round(remainingLayers)));
    const layerLift = layers === 0 ? 1.14 : layers === 1 ? 1.05 : layers === 2 ? 0.96 : 0.89;
    const materialTint = obstacle === "ice" || obstacle === "cage" || obstacle === "peppermint" || obstacle === "crystal" || obstacle === "glaze" ? 1.07 : obstacle === "meringue" || obstacle === "icing" ? 1.08 : obstacle === "chocolate" || obstacle === "nougat" || obstacle === "truffle" ? 0.94 : obstacle === "cupcake" ? 0.98 : obstacle === "soda" || obstacle === "jam" || obstacle === "bubblegum" ? 1.04 : 1;
    return Number((safeScale * layerLift * materialTint).toFixed(4));
  }
  function computeCascadeChordInterval(cascade) {
    const safeCascade = Math.max(1, Math.round(cascade));
    if (safeCascade < 4) {
      return { sparkleRatio: 1.5, sparkleGain: 0, airGain: 0, panOffset: 0 };
    }
    const tier = Math.min(6, safeCascade - 4);
    const ratios = [1.5, 1.667, 1.875, 2, 2.25, 2.5, 3];
    return {
      sparkleRatio: ratios[tier],
      sparkleGain: Number((0.032 + tier * 5e-3).toFixed(4)),
      airGain: Number((0.022 + tier * 4e-3).toFixed(4)),
      panOffset: (safeCascade % 2 === 0 ? 1 : -1) * Math.min(0.62, 0.34 + tier * 0.045)
    };
  }
  function computeAdaptiveMusicMix(input) {
    const safeCascade = Number.isFinite(input.cascadeStreak) ? Math.max(0, Math.min(8, input.cascadeStreak)) : 0;
    const safeUrgency = Number.isFinite(input.urgency) ? Math.max(0, Math.min(1, input.urgency)) : 0;
    const track = input.track ?? "sky-caramel";
    const cascadeNorm = Math.min(1, safeCascade / 5);
    const feverBoost = input.feverMode ? 1 : 0;
    const rushBoost = input.rushMode ? 0.35 : 0;
    const tempoMultiplier = Number(
      Math.min(
        1.18,
        1 + feverBoost * 0.085 + safeUrgency * 0.055 + cascadeNorm * 0.028 + (input.rushMode && safeUrgency > 0.5 ? 0.02 : 0)
      ).toFixed(4)
    );
    const trackBaseCutoff = track === "starlight-lofi" ? 2800 : track === "lotus-honey" ? 4400 : track === "frost-berry" ? 5600 : track === "candy-rush" ? 5200 : 4600;
    const filterCutoffHz = Math.round(
      Math.min(
        10800,
        trackBaseCutoff + cascadeNorm * 2200 + feverBoost * 1950 + safeUrgency * 1100 + rushBoost * 800
      )
    );
    const shimmerGain = Number(
      Math.min(1, 0.14 + cascadeNorm * 0.52 + feverBoost * 0.36 + safeUrgency * 0.18).toFixed(3)
    );
    const grooveIntensity = Number(
      Math.min(1, 0.12 + cascadeNorm * 0.35 + feverBoost * 0.45 + safeUrgency * 0.38 + rushBoost).toFixed(3)
    );
    const bassGain = Number(
      Math.min(1.26, 0.96 + feverBoost * 0.14 + safeUrgency * 0.1 + cascadeNorm * 0.06).toFixed(3)
    );
    const delaySendGain = Number(
      Math.min(
        0.34,
        (track === "frost-berry" || track === "lotus-honey" ? 0.18 : 0.12) + cascadeNorm * 0.11 + feverBoost * 0.06
      ).toFixed(3)
    );
    const energyLabel = safeUrgency >= 0.55 ? "Clutch" : input.feverMode || safeCascade >= 4 ? "Hyper" : safeCascade >= 2 || input.rushMode ? "Groove" : "Calm";
    return {
      tempoMultiplier,
      filterCutoffHz,
      shimmerGain,
      grooveIntensity,
      bassGain,
      delaySendGain,
      energyLabel
    };
  }
  function computeHumanizedStepVelocity(step, phraseLift = 0) {
    const safeStep = Number.isFinite(step) ? Math.abs(Math.floor(step)) : 0;
    const stepInBar = safeStep % 16;
    const bar = Math.floor(safeStep / 16) % 8;
    const lift = Number.isFinite(phraseLift) ? Math.max(-0.15, Math.min(0.2, phraseLift)) : 0;
    let base = 0.94;
    if (stepInBar === 0) base = 1.1;
    else if (stepInBar === 8) base = 1.04;
    else if (stepInBar === 4 || stepInBar === 12) base = 0.97;
    else if (stepInBar % 2 === 1) base = 0.8;
    const sectionArc = bar >= 4 ? bar === 6 ? 0.06 : 0.03 : bar === 3 ? 0.03 : 0;
    return Number(Math.max(0.65, Math.min(1.18, base + sectionArc + lift)).toFixed(3));
  }
  var TRACK_CHORD_NAMES = {
    "sky-caramel": ["C6", "Dm7", "Em7", "G7", "F6", "C/G", "D9", "G13"],
    "lotus-honey": ["D6", "G6", "F#m7", "Em7", "Gadd9", "D/A", "E9", "D6/9"],
    "frost-berry": ["Eb6", "Ab6", "Ebadd9", "Cm7", "Cm", "Abmaj7", "Fm7", "Eb/Bb"],
    "candy-rush": ["Am9", "G6", "Fmaj7", "G9", "Fmaj7", "G6", "Em7", "E7sus4"],
    "starlight-lofi": ["Fmaj7", "Em7", "Dm9", "Cmaj7", "Bbmaj7", "Am7", "Gm9", "C13"]
  };
  function computeMusicProgressionMeta(track, rawBar) {
    const safeBar = Number.isFinite(rawBar) ? (Math.floor(rawBar) % 8 + 8) % 8 : 0;
    const chords = TRACK_CHORD_NAMES[track] ?? TRACK_CHORD_NAMES["sky-caramel"];
    const section = safeBar < 4 ? "A" : "B";
    return {
      track,
      bar: safeBar,
      section,
      chordName: chords[safeBar],
      sectionLift: section === "B" ? 1 : 0
    };
  }
  function matchPhrase(cascade, cleared) {
    if (cascade >= 3 || cleared >= 8) return [0, 2, 3, -1, 2, 1, 0];
    if (cascade >= 2 || cleared >= 4) return [0, 1, -1, 2];
    return [2, -1, 1];
  }
  var GOAL_LINES = {
    "sky-caramel": [[2, 0], [6, 2], [9, 1], [12, 3], [14, 2]],
    "lotus-honey": [[3, 1], [5, 2], [8, 3], [11, 2], [14, 0]],
    "frost-berry": [[1, 3], [4, 2], [7, 1], [10, 2], [13, 0]],
    "candy-rush": [[2, 0], [5, 0], [6, 2], [10, 1], [13, 3], [14, 2]],
    "starlight-lofi": [[3, 2], [7, 1], [11, 0], [14, 3]]
  };
  function goalNote(track, step, progress) {
    if (!(progress > 0)) return null;
    const line = GOAL_LINES[track];
    const index = line.findIndex(([beat]) => beat === step % 16);
    if (index < 0 || progress < 0.35 && index > 1 || progress < 0.7 && index > 2) return null;
    const degree = line[index][1];
    const answer = step % 32 >= 16;
    return {
      degree: answer ? 3 - degree : degree,
      pan: (answer ? -1 : 1) * (0.36 - 0.14 * index),
      gain: 0.016 + 9e-3 * Math.min(1, progress),
      length: track === "candy-rush" ? 1.35 : index === line.length - 1 ? 3 : 2.2
    };
  }
  var TRACK_LEVEL = {
    "sky-caramel": 1,
    "lotus-honey": 1,
    "frost-berry": 1.05,
    "candy-rush": 1.35,
    "starlight-lofi": 1.35
  };
  var MUSIC_LEAD_DROP = 0.5;
  var TRACK_SWING = {
    "sky-caramel": 0.2,
    "lotus-honey": 0.16,
    "frost-berry": 0,
    "candy-rush": 0,
    "starlight-lofi": 0.12
  };
  var MUSIC_SECTIONS = [
    { melody: 1, counter: 0, shimmer: 0, groove: 0 },
    { melody: 1, counter: 0, shimmer: 0.36, groove: 0.4 },
    { melody: 0, counter: 1, shimmer: 0, groove: 0 },
    { melody: 0.9, counter: 0.6, shimmer: 0.12, groove: 0.26 }
  ];
  function musicSection(round) {
    const safe = Number.isFinite(round) ? Math.abs(Math.floor(round)) : 0;
    return MUSIC_SECTIONS[safe % MUSIC_SECTIONS.length];
  }
  var NOTE_STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteHz(name) {
    if (name === ".") return 0;
    const sharp = name[1] === "#" ? 1 : 0;
    const octave = Number(name.slice(1 + sharp));
    return 440 * Math.pow(2, (NOTE_STEPS[name[0]] + sharp - 9) / 12 + octave - 4);
  }
  var notesHz = (line) => line.trim().split(/\s+/).map(noteHz);
  var CHORDS = {
    C: "C3 G2 C4 E4 G4 A4",
    "C/G": "G2 C3 C4 E4 G4 A4",
    Em7: "E3 B2 B3 D4 E4 G4",
    E7: "E3 B2 B3 D4 E4 G#4",
    A7: "A2 E3 A3 C#4 E4 G4",
    Am7: "A2 E3 A3 C4 E4 G4",
    Dm7: "D3 A2 A3 C4 D4 F4",
    D7: "D3 A2 A3 C4 D4 F#4",
    F: "F2 C3 A3 C4 D4 F4",
    Fm6: "F2 C3 G#3 C4 D4 F4",
    "F#dim": "F#2 C3 A3 C4 D#4 F#4",
    G7: "G2 D3 B3 D4 F4 G4"
  };
  var chordLine = (line) => line.trim().split(/\s+/).map((name) => {
    const hz = notesHz(CHORDS[name]);
    return { bass: hz.slice(0, 2), notes: hz.slice(2) };
  });
  var STORYBOOK_SONGS = {
    // A skipping march through the candy kingdom
    "sky-caramel": {
      tune: notesHz(`
      G4 . C5 E5 . C5 G5 .    A5 . G5 E5 . C#5 E5 .
      F5 . D5 F5 . A5 F5 .    E5 D5 B4 G4 . . . .
      G5 . E5 G5 . B5 G5 .    A5 G#5 A5 C#6 . A5 . .
      B5 . A5 G5 . F5 D5 .    C5 . E5 . C5 . . .
      A5 . C6 A5 . F5 A5 .    C6 . A5 D#5 . F#5 A5 .
      G5 . E5 G5 . C6 G5 .    E5 . G5 . A5 . C#6 .
      D6 . C6 A5 . F#5 A5 .   E5 . F#5 . A5 . . .
      G5 . B5 D6 . B5 F5 .    E5 . D5 . B4 . G4 .
    `),
      chords: chordLine("C A7 Dm7 G7 Em7 A7 G7 C F F#dim C/G A7 D7 D7 G7 G7"),
      leads: ["strings", "clarinet"],
      sleighBells: false
    },
    // A lazy stroll round the honey garden
    "lotus-honey": {
      tune: notesHz(`
      E5 . . G5 . . A5 .      G5 . E5 . C5 . . .
      F5 . . A5 . . C6 .      B5 . A5 . G5 . . .
      G5 . . B5 . . D6 .      C#6 . A5 . E5 . G5 .
      F5 . E5 . D5 . F5 .     D5 . . . G4 . . .
      A5 . C6 . D6 . C6 .     G#5 . C6 . D6 . C6 .
      G5 . E5 . G5 . C6 .     A5 . . G5 . . E5 .
      F#5 . A5 . C6 . A5 .    B5 . G5 . F5 . D5 .
      E5 . G5 . A5 . G5 .     F5 . D5 . B4 . G4 .
    `),
      chords: chordLine("C Am7 F G7 Em7 A7 Dm7 G7 F Fm6 C/G A7 D7 G7 C G7"),
      leads: ["flute", "harp"],
      sleighBells: false
    },
    // A sleigh ride through the frosting
    "frost-berry": {
      tune: notesHz(`
      C6 . G5 E5 G5 . C6 .    A5 . E5 C5 E5 . A5 .
      A5 . F5 C5 F5 . A5 .    B5 . G5 D5 F5 . G5 .
      E5 G5 C6 . B5 . G5 .    G#5 . B5 . D6 . B5 .
      C6 . A5 . E5 . A5 .     G5 . F5 . D5 . . .
      E5 . A5 C6 B5 . A5 .    G#5 . B5 D6 C6 . B5 .
      C6 . A5 . F5 . A5 .     G5 . E5 . C5 . . .
      F5 . A5 D6 C6 . A5 .    B5 . D6 . B5 . G5 .
      C6 . G5 E5 G5 . C6 .    B5 . G5 . F5 . D5 .
    `),
      chords: chordLine("C Am7 F G7 C E7 Am7 G7 Am7 E7 F C Dm7 G7 C/G G7"),
      leads: ["music-box", "strings"],
      sleighBells: true
    }
  };
  var COUNTER_LINE = [
    [[0, 2], [6, 3], [10, 1]],
    [[0, 3], [4, 2], [8, 0]]
  ];
  var SoundEngine = class {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxBus = null;
      this.sfxToneFilter = null;
      this.punchBus = null;
      this.musicBus = null;
      this.musicFilter = null;
      this.musicDuckGain = null;
      this.reverbSend = null;
      this.reverbReturn = null;
      this.delaySend = null;
      this.delayReturn = null;
      this.warmLowShelf = null;
      this.presenceFilter = null;
      this.smoothHighShelf = null;
      this.profileFilter = null;
      this.noiseBuffer = null;
      this.crackleBuffer = null;
      this.muted = false;
      this.musicEnabled = false;
      this.clickSwapSfxEnabled = true;
      this.musicPaused = true;
      this.musicAudition = false;
      this.feverMode = false;
      this.rushMode = false;
      this.cascadeStreak = 0;
      this.musicUrgency = 0;
      this.cascadeDecayTimer = null;
      this.worldTheme = "sky-caramel";
      this.sfxVolume = 0.88;
      this.musicVolume = 0.52;
      this.profile = "juicy";
      this.musicTrackTheme = "auto";
      this.sfxCategoryVolumes = { ...DEFAULT_SFX_CATEGORY_VOLUMES };
      // Sample-accurate 128-step lookahead music scheduler state
      this.musicTimer = null;
      this.musicStep = 0;
      /** Times round the 8 bars, which picks the section. */
      this.musicRound = 0;
      this.levelledTrack = null;
      this.goalProgress = 0;
      this.phrase = null;
      this.nextStepTime = 0;
      // Tactile SFX throttling, golden-ratio micro-variation & pitch-chain state
      this.lastComboPreviewMs = 0;
      this.lastObjTickMs = 0;
      this.objTickChain = 0;
      this.sfxVariationCounter = 0;
      this.sfxLimiter = new SfxConcurrencyLimiter(MAX_CONCURRENT_AUDIO_EFFECTS);
      this.lastHoverSoundMs = 0;
      this.lastLandSoundMs = 0;
      // --- Signature Diatonic Confectionery Match & Cascade Engine ---
      this.lastBlastAt = -1;
      this.matchBoom = null;
      this.loadPreferences();
    }
    setGoalProgress(progress) {
      this.goalProgress = clamp01(progress);
    }
    loadPreferences() {
      if (typeof window === "undefined") return;
      try {
        if (typeof localStorage === "undefined") return;
        const raw = localStorage.getItem(AUDIO_PREFS_KEY);
        if (!raw) {
          this.musicEnabled = musicStartsOn(void 0, localStorage.getItem(PROGRESS_STORAGE_KEY) !== null);
          this.savePreferences();
          return;
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed.sfxVolume === "number") this.sfxVolume = clamp01(parsed.sfxVolume);
        if (typeof parsed.musicVolume === "number") this.musicVolume = clamp01(parsed.musicVolume);
        if (typeof parsed.muted === "boolean") this.muted = parsed.muted;
        this.musicEnabled = musicStartsOn(parsed.musicEnabled, true);
        if (typeof parsed.clickSwapSfxEnabled === "boolean") {
          this.clickSwapSfxEnabled = parsed.clickSwapSfxEnabled;
        }
        if (isValidSoundProfile(parsed.profile)) this.profile = parsed.profile;
        if (isValidMusicTrackTheme(parsed.musicTrackTheme)) {
          this.musicTrackTheme = parsed.musicTrackTheme;
        }
        if (parsed.sfxCategoryVolumes && typeof parsed.sfxCategoryVolumes === "object") {
          const cats = parsed.sfxCategoryVolumes;
          if (typeof cats.ui === "number") this.sfxCategoryVolumes.ui = clamp01(cats.ui);
          if (typeof cats.matches === "number") this.sfxCategoryVolumes.matches = clamp01(cats.matches);
          if (typeof cats.specials === "number") this.sfxCategoryVolumes.specials = clamp01(cats.specials);
          if (typeof cats.fanfares === "number") this.sfxCategoryVolumes.fanfares = clamp01(cats.fanfares);
        }
      } catch {
      }
    }
    savePreferences() {
      if (typeof window === "undefined") return;
      try {
        if (typeof localStorage === "undefined") return;
        const data = {
          sfxVolume: Math.round(this.sfxVolume * 100) / 100,
          musicVolume: Math.round(this.musicVolume * 100) / 100,
          muted: this.muted,
          musicEnabled: this.musicEnabled,
          clickSwapSfxEnabled: this.clickSwapSfxEnabled,
          profile: this.profile,
          musicTrackTheme: this.musicTrackTheme,
          sfxCategoryVolumes: {
            ui: Math.round(this.sfxCategoryVolumes.ui * 100) / 100,
            matches: Math.round(this.sfxCategoryVolumes.matches * 100) / 100,
            specials: Math.round(this.sfxCategoryVolumes.specials * 100) / 100,
            fanfares: Math.round(this.sfxCategoryVolumes.fanfares * 100) / 100
          }
        };
        localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(data));
      } catch {
      }
    }
    getWorldScaleRatio() {
      if (this.worldTheme === "lotus-honey") return 1.12246;
      if (this.worldTheme === "frost-berry") return 1.18921;
      return 1;
    }
    getSfxPitchScale() {
      return this.getProfileConfig().sfxPitchScale;
    }
    getSfxScale() {
      return this.getWorldScaleRatio() * this.getSfxPitchScale();
    }
    /** Scale for the melodic notes of an effect; `getSfxScale` stays for basses and thumps, which are low already. */
    getSfxNoteScale() {
      return this.getSfxScale() * SFX_NOTE_DROP;
    }
    getProfileConfig() {
      return getSoundProfileConfig(this.profile);
    }
    applyProfileToGraph() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const cfg = this.getProfileConfig();
      if (this.sfxToneFilter) {
        this.sfxToneFilter.frequency.setTargetAtTime(cfg.sfxCutoffHz, now, 0.04);
      }
      if (this.warmLowShelf) {
        this.warmLowShelf.gain.setTargetAtTime(cfg.lowShelfDb, now, 0.04);
      }
      if (this.presenceFilter) {
        this.presenceFilter.gain.setTargetAtTime(cfg.presenceDb, now, 0.04);
      }
      if (this.smoothHighShelf) {
        this.smoothHighShelf.gain.setTargetAtTime(cfg.highShelfDb, now, 0.04);
      }
      if (this.profileFilter) {
        this.profileFilter.frequency.setTargetAtTime(cfg.cutoffHz, now, 0.05);
      }
      if (this.reverbReturn) {
        this.reverbReturn.gain.setTargetAtTime(cfg.reverbReturn, now, 0.05);
      }
      if (this.delayReturn) {
        this.delayReturn.gain.setTargetAtTime(cfg.delayReturn, now, 0.05);
      }
      this.applyAdaptiveMusicFilter();
    }
    applyAdaptiveMusicFilter() {
      if (!this.ctx || !this.musicFilter) return;
      const now = this.ctx.currentTime;
      const mix = this.getAdaptiveMusicMix();
      const cfg = this.getProfileConfig();
      const targetHz = this.musicPaused && !this.musicAudition ? Math.min(1150, mix.filterCutoffHz) : Math.min(cfg.cutoffHz, mix.filterCutoffHz);
      this.musicFilter.frequency.setTargetAtTime(Math.max(420, targetHz), now, 0.14);
    }
    createVelvetImpulse(ctx) {
      const rate = ctx.sampleRate;
      const duration = 0.96;
      const length = Math.floor(rate * duration);
      const impulse = ctx.createBuffer(2, length, rate);
      const earlyTaps = [
        [0.011, 0.24, -1],
        [0.019, 0.19, 1],
        [0.029, 0.14, -1],
        [0.043, 0.1, 1]
      ];
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        let lp2 = 0;
        let seed = ch === 0 ? 13379 : 48271;
        const rand = () => {
          seed = seed * 1664525 + 1013904223 >>> 0;
          return seed / 4294967296 * 2 - 1;
        };
        const preDelay = Math.floor(rate * (ch === 0 ? 8e-3 : 0.012));
        for (let i = 0; i < length; i++) {
          if (i < preDelay) {
            data[i] = 0;
            continue;
          }
          const t = (i - preDelay) / (length - preDelay);
          const attack = Math.min(1, (i - preDelay) / (rate * 0.012));
          const decay = Math.pow(1 - t, 2.85) * attack;
          const white = rand();
          const alpha = 0.48 - t * 0.28;
          lp += alpha * (white - lp);
          lp2 += alpha * 0.86 * (lp - lp2);
          data[i] = lp2 * decay * 0.82;
        }
        for (const [sec, amp, polarity] of earlyTaps) {
          const idx = Math.floor(rate * (sec + (ch === 1 ? 28e-4 : 0)));
          if (idx > 0 && idx < length - 2) {
            const val = amp * (ch === 0 ? polarity : -polarity);
            data[idx] += val;
            data[idx + 1] += val * 0.42;
          }
        }
      }
      return impulse;
    }
    ensureContext() {
      if (this.muted || typeof window === "undefined") return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {
        });
      }
      if (!this.masterGain || !this.sfxBus || !this.punchBus || !this.musicBus || !this.musicDuckGain) {
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const cfg = this.getProfileConfig();
        const warmLowShelf = ctx.createBiquadFilter();
        warmLowShelf.type = "lowshelf";
        warmLowShelf.frequency.setValueAtTime(125, now);
        warmLowShelf.gain.setValueAtTime(cfg.lowShelfDb, now);
        const mudDipFilter = ctx.createBiquadFilter();
        mudDipFilter.type = "peaking";
        mudDipFilter.frequency.setValueAtTime(290, now);
        mudDipFilter.Q.setValueAtTime(1.1, now);
        mudDipFilter.gain.setValueAtTime(-1.5, now);
        const presenceFilter = ctx.createBiquadFilter();
        presenceFilter.type = "peaking";
        presenceFilter.frequency.setValueAtTime(3200, now);
        presenceFilter.Q.setValueAtTime(0.85, now);
        presenceFilter.gain.setValueAtTime(cfg.presenceDb, now);
        const smoothHighShelf = ctx.createBiquadFilter();
        smoothHighShelf.type = "highshelf";
        smoothHighShelf.frequency.setValueAtTime(7600, now);
        smoothHighShelf.gain.setValueAtTime(cfg.highShelfDb, now);
        const profileFilter = ctx.createBiquadFilter();
        profileFilter.type = "lowpass";
        profileFilter.frequency.setValueAtTime(cfg.cutoffHz, now);
        profileFilter.Q.setValueAtTime(0.55, now);
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-10, now);
        compressor.knee.setValueAtTime(16, now);
        compressor.ratio.setValueAtTime(4, now);
        compressor.attack.setValueAtTime(4e-3, now);
        compressor.release.setValueAtTime(0.14, now);
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(this.muted ? 1e-4 : 0.9, now);
        const sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(this.sfxVolume, now);
        const punchBus = ctx.createGain();
        punchBus.gain.setValueAtTime(1, now);
        if (typeof ctx.createWaveShaper === "function") {
          try {
            const shaper = ctx.createWaveShaper();
            shaper.curve = warmSaturationCurve(1.55);
            shaper.oversample = "2x";
            punchBus.connect(shaper);
            shaper.connect(sfxBus);
          } catch {
            punchBus.connect(sfxBus);
          }
        } else {
          punchBus.connect(sfxBus);
        }
        const musicBus = ctx.createGain();
        musicBus.gain.setValueAtTime(this.getMusicLevel(), now);
        const musicFilter = ctx.createBiquadFilter();
        musicFilter.type = "lowpass";
        musicFilter.Q.setValueAtTime(0.65, now);
        musicFilter.frequency.setValueAtTime(this.getAdaptiveMusicMix().filterCutoffHz, now);
        const musicDuckGain = ctx.createGain();
        musicDuckGain.gain.setValueAtTime(1, now);
        let reverbSend = null;
        let reverbNode = null;
        let reverbReturn = null;
        if (typeof ctx.createConvolver === "function") {
          try {
            reverbSend = ctx.createGain();
            reverbSend.gain.setValueAtTime(1, now);
            reverbNode = ctx.createConvolver();
            reverbNode.buffer = this.createVelvetImpulse(ctx);
            reverbReturn = ctx.createGain();
            reverbReturn.gain.setValueAtTime(cfg.reverbReturn, now);
            reverbSend.connect(reverbNode);
            reverbNode.connect(reverbReturn);
            reverbReturn.connect(warmLowShelf);
          } catch {
            reverbSend = null;
            reverbNode = null;
            reverbReturn = null;
          }
        }
        let delaySend = null;
        let delayReturn = null;
        if (typeof ctx.createDelay === "function") {
          try {
            delaySend = ctx.createGain();
            delaySend.gain.setValueAtTime(1, now);
            const delayL = ctx.createDelay(0.6);
            const delayR = ctx.createDelay(0.6);
            delayL.delayTime.setValueAtTime(0.185, now);
            delayR.delayTime.setValueAtTime(0.278, now);
            const dampL = ctx.createBiquadFilter();
            dampL.type = "lowpass";
            dampL.frequency.setValueAtTime(5200, now);
            const dampR = ctx.createBiquadFilter();
            dampR.type = "lowpass";
            dampR.frequency.setValueAtTime(4100, now);
            const fbL = ctx.createGain();
            const fbR = ctx.createGain();
            fbL.gain.setValueAtTime(0.24, now);
            fbR.gain.setValueAtTime(0.22, now);
            delayReturn = ctx.createGain();
            delayReturn.gain.setValueAtTime(cfg.delayReturn, now);
            delaySend.connect(delayL);
            delayL.connect(dampL);
            dampL.connect(fbL);
            fbL.connect(delayR);
            delayR.connect(dampR);
            dampR.connect(fbR);
            fbR.connect(delayL);
            if (typeof ctx.createStereoPanner === "function") {
              const panL = ctx.createStereoPanner();
              const panR = ctx.createStereoPanner();
              panL.pan.setValueAtTime(-0.58, now);
              panR.pan.setValueAtTime(0.58, now);
              dampL.connect(panL);
              dampR.connect(panR);
              panL.connect(delayReturn);
              panR.connect(delayReturn);
            } else {
              dampL.connect(delayReturn);
              dampR.connect(delayReturn);
            }
            delayReturn.connect(warmLowShelf);
          } catch {
            delaySend = null;
            delayReturn = null;
          }
        }
        const sfxToneFilter = ctx.createBiquadFilter();
        sfxToneFilter.type = "lowpass";
        sfxToneFilter.frequency.setValueAtTime(cfg.sfxCutoffHz, now);
        sfxToneFilter.Q.setValueAtTime(0.65, now);
        const sfxBodyShelf = ctx.createBiquadFilter();
        sfxBodyShelf.type = "lowshelf";
        sfxBodyShelf.frequency.setValueAtTime(260, now);
        sfxBodyShelf.gain.setValueAtTime(1, now);
        const sfxTopShelf = ctx.createBiquadFilter();
        sfxTopShelf.type = "highshelf";
        sfxTopShelf.frequency.setValueAtTime(2200, now);
        sfxTopShelf.gain.setValueAtTime(-6, now);
        sfxBus.connect(sfxToneFilter);
        sfxToneFilter.connect(sfxBodyShelf);
        sfxBodyShelf.connect(sfxTopShelf);
        sfxTopShelf.connect(warmLowShelf);
        const musicTopShelf = ctx.createBiquadFilter();
        musicTopShelf.type = "highshelf";
        musicTopShelf.frequency.setValueAtTime(2200, now);
        musicTopShelf.gain.setValueAtTime(-4, now);
        musicBus.connect(musicTopShelf);
        musicTopShelf.connect(musicFilter);
        musicFilter.connect(musicDuckGain);
        musicDuckGain.connect(warmLowShelf);
        warmLowShelf.connect(mudDipFilter);
        mudDipFilter.connect(presenceFilter);
        presenceFilter.connect(smoothHighShelf);
        smoothHighShelf.connect(profileFilter);
        profileFilter.connect(compressor);
        compressor.connect(masterGain);
        const output = ctx.createWaveShaper();
        const outputCurve = new Float32Array(new ArrayBuffer(4097 * Float32Array.BYTES_PER_ELEMENT));
        for (let i = 0; i < outputCurve.length; i++) outputCurve[i] = outputLevel(i / 2048 - 1);
        output.curve = outputCurve;
        output.oversample = "2x";
        masterGain.connect(output);
        output.connect(ctx.destination);
        this.warmLowShelf = warmLowShelf;
        this.presenceFilter = presenceFilter;
        this.smoothHighShelf = smoothHighShelf;
        this.profileFilter = profileFilter;
        this.masterGain = masterGain;
        this.sfxBus = sfxBus;
        this.sfxToneFilter = sfxToneFilter;
        this.punchBus = punchBus;
        this.musicBus = musicBus;
        this.musicFilter = musicFilter;
        this.musicDuckGain = musicDuckGain;
        this.reverbSend = reverbSend;
        this.reverbReturn = reverbReturn;
        this.delaySend = delaySend;
        this.delayReturn = delayReturn;
      }
      return {
        ctx: this.ctx,
        sfx: this.sfxBus,
        punch: this.punchBus,
        music: this.musicBus,
        reverb: this.reverbSend
      };
    }
    beginSfxEffect(kind, durationMs, priority, explicitCategory) {
      haptics.play(kind);
      const category = explicitCategory ?? SFX_KIND_CATEGORY[kind] ?? "matches";
      const catVol = this.sfxCategoryVolumes[category] ?? 1;
      if (catVol <= 1e-3 || this.sfxVolume <= 1e-3) return null;
      const audio = this.ensureContext();
      if (!audio) return null;
      const { ctx, sfx, punch, reverb } = audio;
      const voiceGain = catVol * sfxTrimGain(kind);
      const now = ctx.currentTime;
      const nowMs = now * 1e3;
      if (!this.sfxLimiter.canAcquire(priority, nowMs)) {
        return null;
      }
      const sfxVoice = ctx.createGain();
      sfxVoice.gain.setValueAtTime(voiceGain, now);
      sfxVoice.connect(sfx);
      const punchVoice = ctx.createGain();
      punchVoice.gain.setValueAtTime(voiceGain, now);
      punchVoice.connect(punch);
      let reverbVoice = null;
      if (reverb) {
        reverbVoice = ctx.createGain();
        reverbVoice.gain.setValueAtTime(voiceGain, now);
        reverbVoice.connect(reverb);
      }
      let delayVoice = null;
      if (this.delaySend) {
        delayVoice = ctx.createGain();
        delayVoice.gain.setValueAtTime(voiceGain, now);
        delayVoice.connect(this.delaySend);
      }
      let disconnected = false;
      const disconnectVoice = () => {
        if (disconnected) return;
        disconnected = true;
        try {
          sfxVoice.disconnect();
          punchVoice.disconnect();
          reverbVoice?.disconnect();
          delayVoice?.disconnect();
        } catch {
        }
      };
      const cancelVoice = () => {
        try {
          const t = ctx.currentTime;
          sfxVoice.gain.cancelScheduledValues(t);
          sfxVoice.gain.setValueAtTime(sfxVoice.gain.value, t);
          sfxVoice.gain.linearRampToValueAtTime(1e-4, t + VOICE_STEAL_FADE_SECONDS);
          punchVoice.gain.cancelScheduledValues(t);
          punchVoice.gain.setValueAtTime(punchVoice.gain.value, t);
          punchVoice.gain.linearRampToValueAtTime(1e-4, t + VOICE_STEAL_FADE_SECONDS);
          if (reverbVoice) {
            reverbVoice.gain.cancelScheduledValues(t);
            reverbVoice.gain.setValueAtTime(reverbVoice.gain.value, t);
            reverbVoice.gain.linearRampToValueAtTime(1e-4, t + VOICE_STEAL_FADE_SECONDS);
          }
          if (delayVoice) {
            delayVoice.gain.cancelScheduledValues(t);
            delayVoice.gain.setValueAtTime(delayVoice.gain.value, t);
            delayVoice.gain.linearRampToValueAtTime(1e-4, t + VOICE_STEAL_FADE_SECONDS);
          }
        } catch {
        }
        if (typeof window !== "undefined") {
          window.setTimeout(disconnectVoice, VOICE_STEAL_FADE_SECONDS * 1e3 + 20);
        } else {
          disconnectVoice();
        }
      };
      const slot = this.sfxLimiter.acquire(kind, durationMs, priority, nowMs, cancelVoice);
      if (!slot) {
        disconnectVoice();
        return null;
      }
      if (typeof window !== "undefined") {
        window.setTimeout(disconnectVoice, Math.max(120, durationMs) + 520);
      }
      return {
        ctx,
        sfx: sfxVoice,
        punch: punchVoice,
        reverb: reverbVoice
      };
    }
    getActiveSfxCount() {
      if (!this.ctx || this.muted) {
        return this.sfxLimiter.getActiveCount();
      }
      return this.sfxLimiter.getActiveCount(this.ctx.currentTime * 1e3);
    }
    routeToBus(ctx, node, bus, pan = 0, reverbAmt = 0, reverbBus = null, busScale = 1, delayAmt = 0) {
      let targetNode = node;
      if (Math.abs(pan) > 0.01 && typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
        node.connect(panner);
        targetNode = panner;
      }
      targetNode.connect(bus);
      if (reverbAmt > 5e-3 && reverbBus && busScale > 1e-3) {
        const wet = ctx.createGain();
        wet.gain.setValueAtTime(reverbAmt * busScale, ctx.currentTime);
        targetNode.connect(wet);
        wet.connect(reverbBus);
      }
      if (delayAmt > 5e-3 && this.delaySend && busScale > 1e-3) {
        const dWet = ctx.createGain();
        dWet.gain.setValueAtTime(Math.min(0.45, delayAmt) * busScale, ctx.currentTime);
        targetNode.connect(dWet);
        dWet.connect(this.delaySend);
      }
    }
    duckMusic(amount = 0.62, holdSec = 0.22, releaseSec = 0.45) {
      if (!this.ctx || !this.musicDuckGain || !this.musicEnabled) return;
      const now = this.ctx.currentTime;
      const g = this.musicDuckGain.gain;
      const level = Math.max(0.28, Math.min(1, amount, g.value));
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(level, now + 0.03);
      g.setValueAtTime(level, now + 0.03 + holdSec);
      g.linearRampToValueAtTime(1, now + 0.03 + holdSec + releaseSec);
    }
    getNoiseBuffer(ctx) {
      if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
        return this.noiseBuffer;
      }
      const len = Math.floor(ctx.sampleRate * 1);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.992 * b0 + white * 0.05;
        b1 = 0.96 * b1 + white * 0.14;
        data[i] = Math.max(-1, Math.min(1, white * 0.72 + b0 * 0.65 + b1 * 0.35));
      }
      this.noiseBuffer = buffer;
      return buffer;
    }
    /**
     * Sparse high-crest micro-impulse buffer for hyper-tactile sugar-shell crunch,
     * ice-shard crackle, candy foil crinkle, firework sparkles, and electric arc zaps.
     */
    getCrackleBuffer(ctx) {
      if (this.crackleBuffer && this.crackleBuffer.sampleRate === ctx.sampleRate) {
        return this.crackleBuffer;
      }
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 918273645;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      let last = 0;
      for (let i = 0; i < len; i++) {
        const r = rand();
        const impulse = r > 0.965 ? (rand() * 2 - 1) * 1 : (rand() * 2 - 1) * 0.08;
        const hp = impulse - last * 0.68;
        last = impulse;
        data[i] = Math.max(-1, Math.min(1, hp));
      }
      this.crackleBuffer = buffer;
      return buffer;
    }
    /** Starts noise from a random point, so repeated pops and cracks are never the same recording. */
    startNoise(src, startTime) {
      src.loop = true;
      src.start(startTime, Math.random() * (src.buffer?.duration ?? 0));
    }
    playCrackleBurst(ctx, out, startTime, duration, centerHz, q, peakGain, pan = 0, reverbAmt = 0.18, reverbBus = null, busScale = this.sfxVolume) {
      const src = ctx.createBufferSource();
      src.buffer = this.getCrackleBuffer(ctx);
      const center = out === this.musicBus ? centerHz : softenNoiseHz(centerHz);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(q, startTime);
      filter.frequency.setValueAtTime(Math.max(300, Math.min(9e3, center)), startTime);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(240, Math.min(7200, center * 0.62)),
        startTime + duration
      );
      const gain = ctx.createGain();
      gain.gain.value = 1e-4;
      gain.gain.setValueAtTime(1e-4, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(6e-3, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
      src.connect(filter);
      filter.connect(gain);
      this.routeToBus(ctx, gain, out, pan, reverbAmt, reverbBus, busScale);
      this.startNoise(src, startTime);
      src.stop(startTime + duration + 0.02);
    }
    playFilteredNoise(ctx, out, startTime, duration, filterType, freqStart, freqEnd, q, peakGain, pan = 0, reverbAmt = 0, reverbBus = null, busScale = this.sfxVolume) {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const soften = out === this.musicBus ? (hz) => hz : softenNoiseHz;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(q, startTime);
      filter.frequency.setValueAtTime(Math.max(40, soften(freqStart)), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, soften(freqEnd)), startTime + duration);
      const gain = ctx.createGain();
      gain.gain.value = 1e-4;
      gain.gain.setValueAtTime(1e-4, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(8e-3, duration * 0.22));
      gain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
      src.connect(filter);
      filter.connect(gain);
      this.routeToBus(ctx, gain, out, pan, reverbAmt, reverbBus, busScale);
      this.startNoise(src, startTime);
      src.stop(startTime + duration + 0.025);
    }
    /**
     * Glossy confectionery candy bubble pop: rapid upward resonant pitch scoop + crystalline 2nd harmonic ping
     * + crisp micro-air snap + subtle warm body anchor so every pop feels juicy and unmistakable.
     */
    playBubblePop(ctx, bus, reverbBus, freq, startTime, peakGain, pan = 0, reverb = 0.14) {
      const v = this.nextVariation(0.75);
      const spec = computeGlossyPopSpec(freq * v.pitchMul, Math.max(0.65, Math.min(1.35, peakGain / 0.1)));
      const dur = spec.durationSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(spec.startHz, startTime);
      osc.frequency.exponentialRampToValueAtTime(spec.peakHz, startTime + Math.min(0.026, dur * 0.45));
      gain.gain.setValueAtTime(1e-4, startTime);
      gain.gain.linearRampToValueAtTime(peakGain * 1.12 * v.gainMul, startTime + 4e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, startTime + dur);
      osc.connect(gain);
      this.routeToBus(ctx, gain, bus, pan, reverb, reverbBus, this.sfxVolume);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.015);
      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = "sine";
      ping.frequency.setValueAtTime(spec.harmonicHz, startTime + 2e-3);
      pingGain.gain.setValueAtTime(1e-4, startTime + 2e-3);
      pingGain.gain.linearRampToValueAtTime(peakGain * 0.24 * this.getProfileConfig().brightness, startTime + 6e-3);
      pingGain.gain.exponentialRampToValueAtTime(1e-4, startTime + dur * 0.72);
      ping.connect(pingGain);
      this.routeToBus(ctx, pingGain, bus, Math.max(-0.8, Math.min(0.8, pan * 1.1)), reverb * 0.85, reverbBus, this.sfxVolume);
      ping.start(startTime + 2e-3);
      ping.stop(startTime + dur + 0.012);
      this.playFilteredNoise(
        ctx,
        bus,
        startTime,
        0.011,
        "bandpass",
        spec.snapStartHz * v.filterMul,
        spec.snapEndHz,
        2.6,
        peakGain * 0.34,
        pan,
        reverb * 0.4,
        reverbBus,
        this.sfxVolume
      );
    }
    /**
     * Bright acoustic xylophone / crystalline music-box chime:
     * Pure sine fundamental + crisp felt/wood mallet click + airy harmonic overtone.
     */
    playAcousticChime(ctx, bus, reverbBus, freq, startTime, duration, peakGain, options) {
      const pan = options?.pan ?? 0;
      const reverb = options?.reverb ?? 0.22;
      const delay = options?.delay ?? 0;
      const profileBright = this.getProfileConfig().brightness;
      const brightness = (options?.brightness ?? 1) * profileBright;
      const busScale = options?.busScale ?? this.sfxVolume;
      const fund = ctx.createOscillator();
      const fundGain = ctx.createGain();
      fund.type = "sine";
      fund.frequency.setValueAtTime(Math.max(55, freq), startTime);
      if (options?.pitchBend) {
        fund.frequency.exponentialRampToValueAtTime(
          Math.max(48, Math.min(4800, freq * options.pitchBend)),
          startTime + Math.min(0.068, duration * 0.42)
        );
      }
      fundGain.gain.setValueAtTime(1e-4, startTime);
      fundGain.gain.linearRampToValueAtTime(peakGain * 1.08, startTime + 4e-3);
      fundGain.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
      fund.connect(fundGain);
      this.routeToBus(ctx, fundGain, bus, pan, reverb, reverbBus, busScale, delay);
      fund.start(startTime);
      fund.stop(startTime + duration + 0.024);
      if (options?.subWarmth && freq >= 180 && freq <= 1200) {
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(freq * 0.5, startTime);
        const subDur = duration * 0.65;
        subGain.gain.setValueAtTime(1e-4, startTime);
        subGain.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 6e-3);
        subGain.gain.exponentialRampToValueAtTime(1e-4, startTime + subDur);
        sub.connect(subGain);
        this.routeToBus(ctx, subGain, bus, pan * 0.35, reverb * 0.35, reverbBus, busScale, 0);
        sub.start(startTime);
        sub.stop(startTime + subDur + 0.02);
      }
      if (options?.woodKnock !== false) {
        this.playFilteredNoise(
          ctx,
          bus,
          startTime,
          0.011,
          "bandpass",
          Math.min(4600, Math.max(900, freq * 2.4)),
          Math.min(2800, Math.max(550, freq * 1.4)),
          2.9,
          peakGain * 0.28,
          pan,
          reverb * 0.25,
          reverbBus,
          busScale
        );
      }
      if (brightness > 0.24 && freq * 2 < 5200) {
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        over.type = "sine";
        over.frequency.setValueAtTime(freq * 2.0015, startTime);
        const overDur = duration * 0.52;
        overGain.gain.setValueAtTime(1e-4, startTime);
        overGain.gain.linearRampToValueAtTime(peakGain * 0.24 * Math.min(1.15, brightness), startTime + 4e-3);
        overGain.gain.exponentialRampToValueAtTime(1e-4, startTime + overDur);
        over.connect(overGain);
        this.routeToBus(ctx, overGain, bus, -pan * 0.3, reverb * 0.9, reverbBus, busScale, delay * 0.55);
        over.start(startTime);
        over.stop(startTime + overDur + 0.02);
      }
    }
    /**
     * Round, woody marimba bar: a warm fundamental, the bar's own overtone two octaves up that dies
     * away at once, and a soft mallet tap.
     */
    playMarimba(ctx, bus, reverbBus, freq, startTime, duration, peakGain, pan = 0, reverb = 0.2, delay = 0, busScale = this.sfxVolume) {
      const v = this.nextVariation(0.4);
      const f = freq * v.pitchMul;
      const safePan = Math.max(-0.75, Math.min(0.75, pan));
      const bright = this.getProfileConfig().brightness;
      const low = bus !== this.musicBus && f < 420;
      const partials = [
        [1, 1, duration],
        ...low ? [[2, 0.55, duration * 0.8]] : [],
        [3.93, 0.3 * bright, Math.min(0.09, duration * 0.4)],
        [9.6, 0.09 * bright, 0.028]
      ];
      for (const [ratio, level, length] of partials) {
        if (f * ratio > 9e3) continue;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f * ratio, startTime);
        gain.gain.setValueAtTime(1e-4, startTime);
        gain.gain.linearRampToValueAtTime(peakGain * level * v.gainMul, startTime + 3e-3);
        gain.gain.exponentialRampToValueAtTime(1e-4, startTime + length);
        osc.connect(gain);
        this.routeToBus(ctx, gain, bus, safePan, reverb, reverbBus, busScale, delay);
        osc.start(startTime);
        osc.stop(startTime + length + 0.02);
      }
      this.playFilteredNoise(ctx, bus, startTime, 0.014, "bandpass", 1500, 700, 1.4, peakGain * 0.3, safePan, reverb * 0.3, reverbBus, busScale);
    }
    /** Soft bass note under a run of notes, so a bright moment also has some weight. */
    playBassNote(ctx, punch, reverb, freq, time, duration = 0.32, level = 0.075) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(level, time + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + duration);
      osc.connect(gain);
      this.routeToBus(ctx, gain, punch, 0, 0.12, reverb, this.sfxVolume);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
    /** A celebration note: marimba in front, with the world's bell ringing on behind it. */
    playFanfareNote(ctx, bus, reverbBus, freq, startTime, duration, peakGain, options = {}) {
      this.playMarimba(ctx, bus, reverbBus, freq, startTime, duration * 0.8, peakGain * 0.95, options.pan, options.reverb, options.delay);
      this.playFmMallet(ctx, bus, reverbBus, freq, startTime, duration, peakGain * 0.42, { ...options, woodKnock: false });
    }
    /** Plucked string for the soundtrack: a bright snap that closes down to a round, short note. */
    playPluck(ctx, music, reverb, freq, time, duration, peakGain, pan) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, time);
      filter.type = "lowpass";
      filter.Q.setValueAtTime(0.8, time);
      filter.frequency.setValueAtTime(Math.min(4200, freq * 7), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(130, freq * 1.3), time + duration * 0.5);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peakGain, time + 4e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + duration);
      osc.connect(filter);
      filter.connect(gain);
      this.routeToBus(ctx, gain, music, pan, 0.3, reverb, this.musicVolume);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
    /** Clarinet (hollow) or flute (pure, with a breath) for the soundtrack; vibrato grows on held notes. */
    playWoodwind(ctx, music, reverb, voice, freq, time, duration, peakGain, pan) {
      const osc = ctx.createOscillator();
      const vibrato = ctx.createOscillator();
      const depth = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = voice === "flute" ? "triangle" : "square";
      osc.frequency.setValueAtTime(freq * 0.985, time);
      osc.frequency.linearRampToValueAtTime(freq, time + 0.03);
      vibrato.frequency.setValueAtTime(5.4, time);
      depth.gain.setValueAtTime(0, time);
      depth.gain.linearRampToValueAtTime(freq * 6e-3, time + Math.max(0.12, duration * 0.8));
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(2600, freq * 2.6), time);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peakGain, time + 0.022);
      gain.gain.setValueAtTime(peakGain, time + duration * 0.6);
      gain.gain.linearRampToValueAtTime(1e-4, time + duration);
      vibrato.connect(depth);
      depth.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(gain);
      this.routeToBus(ctx, gain, music, pan, 0.36, reverb, this.musicVolume);
      osc.start(time);
      vibrato.start(time);
      if (voice === "flute") {
        this.playFilteredNoise(ctx, music, time, 0.07, "bandpass", freq * 2, freq * 2, 2, peakGain * 0.3, pan, 0.3, reverb, this.musicVolume);
      }
      osc.stop(time + duration + 0.02);
      vibrato.stop(time + duration + 0.02);
    }
    nextVariation(amount = 1) {
      this.sfxVariationCounter = (this.sfxVariationCounter + 1) % 4096;
      return computeMicroVariation(this.sfxVariationCounter, amount);
    }
    getActiveWorldTimbre() {
      return getWorldSfxTimbre(this.worldTheme);
    }
    /**
     * World-timbre-aware 2-operator FM confectionery mallet / kalimba / glockenspiel synthesizer.
     * Morphs cleanly between Caramel Xylophone (sky-caramel), Honey Kalimba (lotus-honey),
     * and Crystal Glocken (frost-berry) with sparkling upper partials and organic micro-variation.
     */
    playFmMallet(ctx, bus, reverbBus, freq, startTime, duration, peakGain, options) {
      const timbre = this.getActiveWorldTimbre();
      const v = this.nextVariation(options?.variationAmt ?? 0.7);
      const f = Math.max(65, Math.min(2800, freq * v.pitchMul));
      const pan = Math.max(-0.82, Math.min(0.82, (options?.pan ?? 0) + v.panOffset * 0.6));
      const reverb = Math.min(0.56, (options?.reverb ?? 0.22) + timbre.reverbBoost);
      const delay = Math.min(0.36, (options?.delay ?? 0) + (options?.delay ? timbre.delayBoost : 0));
      const profileBright = this.getProfileConfig().brightness;
      const brightness = (options?.brightness ?? 1) * profileBright * timbre.filterTilt;
      const busScale = options?.busScale ?? this.sfxVolume;
      const dur = Math.max(0.036, duration * timbre.bodyDecayScale);
      const gainScaled = peakGain * v.gainMul;
      const carrier = ctx.createOscillator();
      const carrierGain = ctx.createGain();
      carrier.type = "sine";
      carrier.frequency.setValueAtTime(f, startTime);
      if (options?.pitchBend) {
        carrier.frequency.exponentialRampToValueAtTime(
          Math.max(55, Math.min(3600, f * options.pitchBend)),
          startTime + Math.min(0.068, dur * 0.42)
        );
      }
      const modIndex = timbre.fmIndex * (options?.fmBoost ?? 1) * Math.min(1.3, brightness);
      const rawModRatio = f > 1200 ? Math.min(1.5, timbre.fmModRatio) : f > 760 ? Math.min(2, timbre.fmModRatio) : timbre.fmModRatio;
      const modFreq = Math.min(3800, f * rawModRatio);
      if (modIndex > 0.05 && modFreq >= 90) {
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        mod.type = "sine";
        mod.frequency.setValueAtTime(modFreq, startTime);
        const fmPeak = Math.min(620, f * modIndex);
        modGain.gain.setValueAtTime(fmPeak, startTime);
        modGain.gain.exponentialRampToValueAtTime(0.6, startTime + Math.max(0.016, dur * timbre.fmDecayScale));
        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        mod.start(startTime);
        mod.stop(startTime + dur * 0.58 + 0.025);
      }
      carrierGain.gain.setValueAtTime(1e-4, startTime);
      carrierGain.gain.linearRampToValueAtTime(gainScaled * 1.08, startTime + 4e-3);
      carrierGain.gain.exponentialRampToValueAtTime(1e-4, startTime + dur);
      carrier.connect(carrierGain);
      this.routeToBus(ctx, carrierGain, bus, pan, reverb, reverbBus, busScale, delay);
      carrier.start(startTime);
      carrier.stop(startTime + dur + 0.028);
      const sparkleHz = f * timbre.sparkleRatio;
      if (brightness > 0.45 && sparkleHz < 5600 && timbre.sparkleGain > 0.01) {
        const sp = ctx.createOscillator();
        const spGain = ctx.createGain();
        sp.type = "sine";
        sp.frequency.setValueAtTime(sparkleHz, startTime);
        const spDur = dur * 0.34;
        spGain.gain.setValueAtTime(1e-4, startTime);
        spGain.gain.linearRampToValueAtTime(gainScaled * timbre.sparkleGain * Math.min(1.25, brightness), startTime + 3e-3);
        spGain.gain.exponentialRampToValueAtTime(1e-4, startTime + spDur);
        sp.connect(spGain);
        this.routeToBus(ctx, spGain, bus, -pan * 0.35, reverb * 0.95, reverbBus, busScale, delay * 0.65);
        sp.start(startTime);
        sp.stop(startTime + spDur + 0.02);
      }
      if (options?.subWarmth && f >= 200 && f <= 900) {
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(Math.max(55, f * 0.5), startTime);
        const subDur = dur * 0.62;
        subGain.gain.setValueAtTime(1e-4, startTime);
        subGain.gain.linearRampToValueAtTime(gainScaled * 0.22, startTime + 6e-3);
        subGain.gain.exponentialRampToValueAtTime(1e-4, startTime + subDur);
        sub.connect(subGain);
        this.routeToBus(ctx, subGain, bus, pan * 0.35, reverb * 0.3, reverbBus, busScale, 0);
        sub.start(startTime);
        sub.stop(startTime + subDur + 0.02);
      }
      if (options?.woodKnock !== false) {
        this.playFilteredNoise(
          ctx,
          bus,
          startTime,
          0.011,
          "bandpass",
          Math.min(4800, Math.max(900, f * 2.4 * v.filterMul)),
          Math.min(2800, Math.max(580, f * 1.45)),
          2.7,
          gainScaled * timbre.malletKnockGain,
          pan,
          reverb * 0.24,
          reverbBus,
          busScale
        );
      }
    }
    /**
     * Physical 3-mode resonator bank + micro-crackle burst for hyper-tactile obstacle foley
     * (sparkling ice/crystal, flaky sugar shell, snappy chocolate/caramel, soft pillow, bouncy gel).
     */
    playModalResonator(ctx, sfxBus, punchBus, reverbBus, obstacle, remainingLayers, pan, startTime) {
      const spec = computeObstacleModalSpec(obstacle, remainingLayers, this.getSfxScale());
      const v = this.nextVariation(1);
      const glassy = spec.family === "crystal" || spec.family === "shell";
      const baseHz = Math.max(120, Math.min(1480, spec.baseFreqHz * v.pitchMul * (glassy ? SFX_NOTE_DROP : 1)));
      this.playFilteredNoise(
        ctx,
        spec.family === "dense" || spec.family === "crystal" ? punchBus : sfxBus,
        startTime,
        spec.noiseDurationSec,
        spec.family === "pillow" ? "lowpass" : "bandpass",
        spec.noiseStartHz * v.filterMul,
        spec.noiseEndHz,
        spec.noiseQ,
        spec.noiseGain * v.gainMul,
        pan,
        spec.reverb * 0.72,
        reverbBus,
        this.sfxVolume
      );
      if (spec.crackleGain > 0.025) {
        this.playCrackleBurst(
          ctx,
          sfxBus,
          startTime,
          spec.noiseDurationSec * 1.15,
          spec.crackleFreqHz * v.filterMul,
          spec.family === "crystal" ? 2.2 : 1.7,
          spec.crackleGain * v.gainMul,
          pan,
          spec.reverb * 0.8,
          reverbBus,
          this.sfxVolume
        );
      }
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(Math.max(58, spec.thumpHz * v.pitchMul), startTime);
      thump.frequency.exponentialRampToValueAtTime(
        Math.max(44, spec.thumpHz * 0.52),
        startTime + Math.min(0.1, spec.durationSec * 0.62)
      );
      thumpGain.gain.setValueAtTime(1e-4, startTime);
      thumpGain.gain.linearRampToValueAtTime(spec.thumpGain * (glassy ? 1.35 : 1) * v.gainMul, startTime + 4e-3);
      thumpGain.gain.exponentialRampToValueAtTime(1e-4, startTime + spec.durationSec * 0.74);
      thump.connect(thumpGain);
      this.routeToBus(ctx, thumpGain, punchBus, pan * 0.4, spec.reverb * 0.25, reverbBus, this.sfxVolume);
      thump.start(startTime);
      thump.stop(startTime + spec.durationSec * 0.78 + 0.02);
      spec.modes.forEach((mode, idx) => {
        const mFreq = baseHz * mode.ratio;
        if (mFreq > 4800) return;
        const mDur = Math.max(0.04, spec.durationSec * mode.decayScale);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 && spec.family === "dense" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(mFreq, startTime);
        if (idx === 0) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(60, Math.min(3600, mFreq * spec.pitchBend)),
            startTime + Math.min(0.085, mDur * 0.58)
          );
        }
        gain.gain.setValueAtTime(1e-4, startTime);
        gain.gain.linearRampToValueAtTime(mode.gain * v.gainMul, startTime + 3e-3 + idx * 2e-3);
        gain.gain.exponentialRampToValueAtTime(1e-4, startTime + mDur);
        osc.connect(gain);
        this.routeToBus(
          ctx,
          gain,
          sfxBus,
          Math.max(-0.78, Math.min(0.78, pan + (idx - 1) * 0.16)),
          spec.reverb * (idx === 0 ? 0.8 : 1.08),
          reverbBus,
          this.sfxVolume
        );
        osc.start(startTime);
        osc.stop(startTime + mDur + 0.02);
      });
      const tail = computeObstacleShatterTail(spec.family, remainingLayers, this.getSfxScale());
      const tTail = startTime + tail.offsetSec;
      if (tail.kind === "shard-tinkle") {
        this.playAcousticChime(ctx, sfxBus, reverbBus, tail.freqHz * SFX_NOTE_DROP * v.pitchMul, tTail, tail.durationSec, tail.gain, {
          pan: Math.max(-0.8, Math.min(0.8, pan + 0.22)),
          reverb: 0.42,
          brightness: 1.2,
          woodKnock: false
        });
        this.playAcousticChime(ctx, sfxBus, reverbBus, tail.freqHz * SFX_NOTE_DROP * tail.ratio, tTail + 0.022, tail.durationSec * 0.85, tail.gain * 0.72, {
          pan: Math.max(-0.8, Math.min(0.8, pan - 0.22)),
          reverb: 0.46,
          brightness: 1.22,
          woodKnock: false
        });
      } else if (tail.kind === "flake-double") {
        this.playCrackleBurst(ctx, sfxBus, tTail, tail.durationSec, tail.freqHz * v.filterMul, 2.1, tail.gain, pan, 0.22, reverbBus, this.sfxVolume);
      } else if (tail.kind === "wood-snap") {
        this.playFilteredNoise(ctx, punchBus, tTail, tail.durationSec, "bandpass", tail.freqHz, tail.freqHz * tail.ratio, 2.4, tail.gain, pan, 0.14, reverbBus, this.sfxVolume);
      } else if (tail.kind === "sugar-puff") {
        this.playFilteredNoise(ctx, sfxBus, tTail, tail.durationSec, "lowpass", tail.freqHz, tail.freqHz * tail.ratio, 0.9, tail.gain, pan, 0.22, reverbBus, this.sfxVolume);
      } else {
        const wob = ctx.createOscillator();
        const wobGain = ctx.createGain();
        wob.type = "sine";
        wob.frequency.setValueAtTime(tail.freqHz * v.pitchMul, tTail);
        wob.frequency.exponentialRampToValueAtTime(Math.min(1800, tail.freqHz * tail.ratio), tTail + tail.durationSec * 0.45);
        wob.frequency.exponentialRampToValueAtTime(tail.freqHz * 0.86, tTail + tail.durationSec);
        wobGain.gain.setValueAtTime(1e-4, tTail);
        wobGain.gain.linearRampToValueAtTime(tail.gain, tTail + 8e-3);
        wobGain.gain.exponentialRampToValueAtTime(1e-4, tTail + tail.durationSec);
        wob.connect(wobGain);
        this.routeToBus(ctx, wobGain, sfxBus, pan, 0.24, reverbBus, this.sfxVolume);
        wob.start(tTail);
        wob.stop(tTail + tail.durationSec + 0.02);
      }
    }
    /**
     * Dedicated multi-strike electric arc synthesizer for jumping neon lightning bolts:
     * high-voltage crackle bursts + FM buzz zaps + crisp crystalline impact pings.
     */
    playElectricArc(ctx, sfxBus, punchBus, reverbBus, scale, startTime, strikeCount = 3) {
      const strikes = computeElectricArcRecipe(strikeCount, scale);
      strikes.forEach((strike) => {
        const t = startTime + strike.offsetSec;
        this.playCrackleBurst(
          ctx,
          sfxBus,
          t,
          0.095,
          strike.crackleHz,
          2.1,
          strike.gain * 1.05,
          strike.pan,
          0.3,
          reverbBus,
          this.sfxVolume
        );
        const carrier = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        const bp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        carrier.type = "sawtooth";
        carrier.frequency.setValueAtTime(strike.startHz, t);
        carrier.frequency.exponentialRampToValueAtTime(Math.max(120, strike.endHz), t + 0.075);
        mod.type = "square";
        mod.frequency.setValueAtTime(strike.modHz, t);
        modGain.gain.setValueAtTime(strike.startHz * 0.38, t);
        modGain.gain.exponentialRampToValueAtTime(14, t + 0.07);
        bp.type = "bandpass";
        bp.Q.setValueAtTime(1.8, t);
        bp.frequency.setValueAtTime(Math.min(5200, strike.startHz * 1.4), t);
        bp.frequency.exponentialRampToValueAtTime(680, t + 0.085);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(strike.gain * 0.72, t + 4e-3);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.095);
        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(bp);
        bp.connect(gain);
        this.routeToBus(ctx, gain, punchBus, strike.pan, 0.28, reverbBus, this.sfxVolume, 0.14);
        carrier.start(t);
        mod.start(t);
        carrier.stop(t + 0.11);
        mod.stop(t + 0.11);
        this.playFmMallet(ctx, sfxBus, reverbBus, strike.pingHz, t + 0.01, 0.19, strike.gain * 0.56, {
          pan: strike.pan,
          reverb: 0.36,
          delay: 0.14,
          brightness: 1.05,
          woodKnock: false,
          pitchBend: 1.06
        });
      });
    }
    /**
     * Lush stereo detuned warm pad bloom used beneath fanfares, Fever Overdrive & Color Bomb climaxes.
     */
    playStereoChorusPad(ctx, bus, reverbBus, chordHz, startTime, duration, peakGain) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.setValueAtTime(0.7, startTime);
      filter.frequency.setValueAtTime(720, startTime);
      filter.frequency.linearRampToValueAtTime(2200, startTime + duration * 0.42);
      filter.frequency.exponentialRampToValueAtTime(620, startTime + duration);
      const masterEnv = ctx.createGain();
      masterEnv.gain.setValueAtTime(1e-4, startTime);
      masterEnv.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.14, duration * 0.26));
      masterEnv.gain.exponentialRampToValueAtTime(1e-4, startTime + duration);
      filter.connect(masterEnv);
      this.routeToBus(ctx, masterEnv, bus, 0, 0.46, reverbBus, this.sfxVolume, 0.16);
      chordHz.forEach((rawHz, idx) => {
        const hz = Math.max(65, Math.min(1320, rawHz));
        const panSpread = chordHz.length > 1 ? (idx / (chordHz.length - 1) * 2 - 1) * 0.38 : 0;
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(hz * (idx % 2 === 0 ? 0.9982 : 1.0018), startTime);
        if (typeof ctx.createStereoPanner === "function") {
          const p = ctx.createStereoPanner();
          p.pan.setValueAtTime(panSpread, startTime);
          osc.connect(p);
          p.connect(filter);
        } else {
          osc.connect(filter);
        }
        osc.start(startTime);
        osc.stop(startTime + duration + 0.04);
      });
    }
    // --- Public Controls, Profiles & Persistence ---
    setMuted(muted) {
      this.muted = muted;
      if (muted) {
        this.sfxLimiter.clear();
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(muted ? 1e-4 : 0.9, now, 0.02);
      }
      this.savePreferences();
      this.syncMusicLoop();
    }
    isMuted() {
      return this.muted;
    }
    /** Call from a tap or key press: iPhones only let sound start from inside one. */
    unlock() {
      if (this.musicEnabled && !this.musicPaused) this.ensureContext();
    }
    setMusicEnabled(enabled) {
      this.musicEnabled = enabled;
      this.savePreferences();
      this.syncMusicLoop();
    }
    isMusicEnabled() {
      return this.musicEnabled;
    }
    setClickSwapSfxEnabled(enabled) {
      this.clickSwapSfxEnabled = Boolean(enabled);
      this.savePreferences();
    }
    isClickSwapSfxEnabled() {
      return this.clickSwapSfxEnabled;
    }
    canPlayClickSwapSfx() {
      return shouldPlayClickSwapSfx(this.muted, this.clickSwapSfxEnabled);
    }
    setSfxVolume(vol) {
      this.sfxVolume = clamp01(vol);
      if (this.ctx && this.sfxBus) {
        this.sfxBus.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.02);
      }
      this.savePreferences();
    }
    getSfxVolume() {
      return this.sfxVolume;
    }
    setMusicVolume(vol) {
      this.musicVolume = clamp01(vol);
      if (this.ctx && this.musicBus) {
        this.musicBus.gain.setTargetAtTime(this.getMusicLevel(), this.ctx.currentTime, 0.03);
      }
      this.savePreferences();
    }
    getMusicVolume() {
      return this.musicVolume;
    }
    getSfxCategoryVolume(category) {
      return this.sfxCategoryVolumes[category] ?? 1;
    }
    getSfxCategoryVolumes() {
      return { ...this.sfxCategoryVolumes };
    }
    setSfxCategoryVolume(category, vol) {
      this.sfxCategoryVolumes[category] = clamp01(vol);
      this.savePreferences();
    }
    playCategorySample(category) {
      if (this.muted) return;
      if (category === "ui") {
        this.playSwap(0);
      } else if (category === "matches") {
        this.playMatch(3, 0, 4);
      } else if (category === "specials") {
        this.playLaser(0);
      } else {
        this.playStarUnlock(2);
      }
    }
    setSoundProfile(profile) {
      if (!isValidSoundProfile(profile)) return;
      this.profile = profile;
      this.applyProfileToGraph();
      this.savePreferences();
    }
    getSoundProfile() {
      return this.profile;
    }
    setMusicTrackTheme(theme) {
      if (!isValidMusicTrackTheme(theme)) return;
      if (this.musicTrackTheme === theme) return;
      this.musicTrackTheme = theme;
      this.musicStep = 0;
      this.musicRound = 0;
      this.savePreferences();
      this.syncMusicLoop();
    }
    getMusicTrackTheme() {
      return this.musicTrackTheme;
    }
    getResolvedMusicTrack() {
      return resolveEffectiveMusicTrack(this.musicTrackTheme, this.worldTheme, this.rushMode);
    }
    resetAudioSettings() {
      this.sfxVolume = 0.88;
      this.musicVolume = 0.52;
      this.muted = false;
      this.clickSwapSfxEnabled = true;
      this.profile = "juicy";
      this.musicTrackTheme = "auto";
      this.sfxCategoryVolumes = { ...DEFAULT_SFX_CATEGORY_VOLUMES };
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain?.gain.setTargetAtTime(0.9, now, 0.02);
        this.sfxBus?.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
        this.musicBus?.gain.setTargetAtTime(this.getMusicLevel(), now, 0.03);
      }
      this.applyProfileToGraph();
      this.musicStep = 0;
      this.musicRound = 0;
      this.savePreferences();
      this.syncMusicLoop();
    }
    setMusicPaused(paused) {
      if (this.musicPaused === paused) return;
      this.musicPaused = paused;
      this.applyAdaptiveMusicFilter();
      this.syncMusicLoop();
    }
    setMusicAudition(audition) {
      if (this.musicAudition === audition) return;
      this.musicAudition = audition;
      this.applyAdaptiveMusicFilter();
      this.syncMusicLoop();
    }
    setFeverMode(hot) {
      if (this.feverMode === hot) return;
      this.feverMode = hot;
      this.applyAdaptiveMusicFilter();
    }
    setRushMode(rush) {
      if (this.rushMode === rush) return;
      this.rushMode = rush;
      this.musicStep = 0;
      this.musicRound = 0;
      this.applyAdaptiveMusicFilter();
    }
    setWorldTheme(world) {
      this.worldTheme = world;
      this.applyAdaptiveMusicFilter();
    }
    /**
     * Updates live musical energy from gameplay state (cascade chains & low-moves / clutch urgency).
     */
    setMusicIntensity(opts) {
      let changed = false;
      if (typeof opts.cascadeStreak === "number") {
        const nextCascade = Number.isFinite(opts.cascadeStreak) ? Math.max(0, Math.min(8, Math.round(opts.cascadeStreak))) : 0;
        if (nextCascade !== this.cascadeStreak) {
          this.cascadeStreak = nextCascade;
          changed = true;
        }
      }
      if (typeof opts.urgency === "number") {
        const nextUrgency = clamp01(opts.urgency);
        if (Math.abs(nextUrgency - this.musicUrgency) >= 0.02) {
          this.musicUrgency = nextUrgency;
          changed = true;
        }
      }
      if (changed) {
        this.applyAdaptiveMusicFilter();
      }
    }
    /**
     * Momentarily swells the adaptive soundtrack brightness and shimmer in lockstep with match cascades,
     * then gracefully glides back down after the combo finishes.
     */
    pulseCascadeEnergy(cascade) {
      const safe = Number.isFinite(cascade) ? Math.max(1, Math.min(8, Math.round(cascade))) : 1;
      this.cascadeStreak = Math.max(this.cascadeStreak, safe);
      this.applyAdaptiveMusicFilter();
      if (typeof window !== "undefined") {
        if (this.cascadeDecayTimer !== null) {
          window.clearTimeout(this.cascadeDecayTimer);
        }
        this.cascadeDecayTimer = window.setTimeout(() => {
          this.cascadeDecayTimer = null;
          this.cascadeStreak = Math.max(0, this.cascadeStreak - 2);
          this.applyAdaptiveMusicFilter();
          if (this.cascadeStreak > 0) {
            this.cascadeDecayTimer = window.setTimeout(() => {
              this.cascadeDecayTimer = null;
              this.cascadeStreak = 0;
              this.applyAdaptiveMusicFilter();
            }, 1800);
          }
        }, 2200);
      }
    }
    getAdaptiveMusicMix() {
      return computeAdaptiveMusicMix({
        feverMode: this.feverMode,
        rushMode: this.rushMode,
        cascadeStreak: this.cascadeStreak,
        urgency: this.musicUrgency,
        track: this.getResolvedMusicTrack()
      });
    }
    // --- Sample-Accurate 8-Bar (128-Step) Humanized Adaptive Soundtrack ---
    clearMusicTimer() {
      if (this.musicTimer !== null && typeof window !== "undefined") {
        window.clearInterval(this.musicTimer);
      }
      this.musicTimer = null;
    }
    getMusicLevel() {
      return this.musicVolume * TRACK_LEVEL[this.getResolvedMusicTrack()];
    }
    getStepSeconds() {
      const track = this.getResolvedMusicTrack();
      const baseStep = track === "candy-rush" ? 0.214 : track === "lotus-honey" ? 0.25 : track === "frost-berry" ? 0.206 : track === "starlight-lofi" ? 0.304 : 0.22;
      const mix = this.getAdaptiveMusicMix();
      return Number((baseStep / mix.tempoMultiplier).toFixed(4));
    }
    syncMusicLoop() {
      this.clearMusicTimer();
      this.phrase = null;
      const shouldPlay = this.musicEnabled && !this.muted && (!this.musicPaused || this.musicAudition) && typeof window !== "undefined";
      if (this.ctx && this.musicBus) {
        this.musicBus.gain.setTargetAtTime(shouldPlay ? this.getMusicLevel() : 0, this.ctx.currentTime, shouldPlay ? 0.12 : 0.07);
      }
      if (!shouldPlay) return;
      const audio = soundAllowed() ? this.ensureContext() : null;
      if (audio) {
        this.nextStepTime = audio.ctx.currentTime + 0.04;
        this.applyAdaptiveMusicFilter();
      }
      this.scheduleMusicAhead();
      this.musicTimer = window.setInterval(() => {
        this.scheduleMusicAhead();
      }, 26);
    }
    scheduleMusicAhead() {
      if (!this.musicEnabled || this.muted || this.musicPaused && !this.musicAudition) return;
      if (!soundAllowed()) return;
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx } = audio;
      if (this.nextStepTime < ctx.currentTime - 0.16) {
        this.nextStepTime = ctx.currentTime + 0.03;
      }
      const track = this.getResolvedMusicTrack();
      if (track !== this.levelledTrack) {
        this.levelledTrack = track;
        this.musicBus?.gain.setTargetAtTime(this.getMusicLevel(), ctx.currentTime, 0.12);
      }
      const swingAmount = TRACK_SWING[track];
      const lookaheadSec = 0.12;
      let safety = 0;
      while (this.nextStepTime < ctx.currentTime + lookaheadSec && safety < 6) {
        const stepDur = this.getStepSeconds();
        const swingOffset = this.musicStep % 2 === 1 ? stepDur * swingAmount : 0;
        this.scheduleMusicStep(this.musicStep, this.nextStepTime + swingOffset, stepDur);
        this.musicStep = (this.musicStep + 1) % 128;
        if (this.musicStep === 0) this.musicRound++;
        this.nextStepTime += stepDur;
        safety++;
      }
    }
    // Sample against the current bar on every note, even when a cascade
    // crosses a chord change. A new clear replaces the previous phrase.
    playPhraseStep(ctx, music, reverb, chord, scale, time, stepDur) {
      const phrase = this.phrase;
      this.playCounterLine(ctx, music, reverb, chord, scale, time, stepDur);
      if (!phrase) {
        if (this.musicAudition || this.musicVolume <= 0 || this.goalProgress <= 0) return;
        const note = goalNote(this.getResolvedMusicTrack(), this.musicStep, this.goalProgress);
        if (!note) return;
        const freq = chord[note.degree] * scale;
        this.playAcousticChime(
          ctx,
          music,
          reverb,
          freq < 140 ? freq * 2 : freq,
          time,
          stepDur * note.length,
          note.gain,
          {
            busScale: this.musicVolume,
            pan: note.pan,
            reverb: 0.34,
            delay: 0.12,
            woodKnock: false,
            subWarmth: false,
            brightness: 0.9
          }
        );
        return;
      }
      const degree = phrase.notes[phrase.index++];
      const end = phrase.index === phrase.notes.length;
      if (end) this.phrase = null;
      if (degree < 0) return;
      const tone = chord[degree] * scale;
      const progress = (phrase.index - 1) / (phrase.notes.length - 1);
      this.playFmMallet(
        ctx,
        music,
        reverb,
        tone < 212 ? tone * 2 : tone,
        time,
        stepDur * (end ? 2.1 : 1.15),
        end ? 0.029 : 0.037,
        {
          busScale: this.musicVolume,
          pan: phrase.pan * (1 - progress * 1.5),
          reverb: 0.3,
          delay: end ? 0.13 : 0,
          brightness: 0.76,
          fmBoost: 0.65,
          woodKnock: false,
          variationAmt: 0.08
        }
      );
    }
    /** Chord tones only, so it fits whatever the tune is doing. Gives way to the answer to a match. */
    playCounterLine(ctx, music, reverb, chord, scale, time, stepDur) {
      const { counter } = musicSection(this.musicRound);
      if (counter <= 0 || this.phrase) return;
      const bar = Math.floor(this.musicStep / 16);
      const note = COUNTER_LINE[bar % 2].find(([beat]) => beat === this.musicStep % 16);
      if (!note) return;
      this.playFmMallet(ctx, music, reverb, chord[note[1]] * scale * 2 * MUSIC_LEAD_DROP, time, stepDur * 5, 0.041 * counter, {
        busScale: this.musicVolume,
        pan: note[1] % 2 === 0 ? -0.22 : 0.22,
        reverb: 0.42,
        delay: 0.14,
        brightness: 0.7,
        fmBoost: 0.55,
        woodKnock: false,
        variationAmt: 0.06
      });
    }
    scheduleMusicStep(step, time, stepDur) {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, music, reverb } = audio;
      const track = this.getResolvedMusicTrack();
      const section = musicSection(this.musicRound);
      const live = this.getAdaptiveMusicMix();
      const mix = {
        ...live,
        shimmerGain: Math.min(1, live.shimmerGain + section.shimmer),
        grooveIntensity: Math.min(1, live.grooveIntensity + section.groove)
      };
      if (track === "candy-rush") {
        this.scheduleRushStep(ctx, music, reverb, step, time, stepDur, mix);
        return;
      }
      if (track === "starlight-lofi") {
        this.scheduleLofiStep(ctx, music, reverb, step, time, stepDur, mix);
        return;
      }
      this.scheduleStorybookStep(STORYBOOK_SONGS[track], ctx, music, reverb, step, time, stepDur, mix);
    }
    playWarmRhodesPad(ctx, music, reverb, chord, worldScale, time, padDur, mix) {
      const activeMix = mix ?? this.getAdaptiveMusicMix();
      const padCutoff = Math.min(2100, 780 + activeMix.shimmerGain * 640);
      chord.forEach((f, idx) => {
        const baseF = f * worldScale;
        const spreadPan = (idx - (chord.length - 1) * 0.5) * 0.26;
        [-2e-3, 2e-3].forEach((detuneRatio, pairIdx) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = pairIdx === 0 ? "sine" : "triangle";
          osc.frequency.setValueAtTime(baseF * (1 + detuneRatio), time);
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(padCutoff, time);
          filter.frequency.exponentialRampToValueAtTime(410, time + padDur);
          gain.gain.setValueAtTime(1e-4, time);
          gain.gain.linearRampToValueAtTime(pairIdx === 0 ? 0.0145 : 72e-4, time + 0.14);
          gain.gain.exponentialRampToValueAtTime(1e-4, time + padDur);
          osc.connect(filter);
          filter.connect(gain);
          this.routeToBus(
            ctx,
            gain,
            music,
            Math.max(-0.72, Math.min(0.72, spreadPan + (pairIdx === 0 ? -0.1 : 0.1))),
            0.46,
            reverb,
            this.musicVolume
          );
          osc.start(time);
          osc.stop(time + padDur + 0.06);
        });
        if (idx >= chord.length - 2 && baseF * 3 < 4600) {
          const tine = ctx.createOscillator();
          const tineGain = ctx.createGain();
          tine.type = "sine";
          tine.frequency.setValueAtTime(baseF * 3, time + idx * 8e-3);
          tineGain.gain.setValueAtTime(1e-4, time + idx * 8e-3);
          tineGain.gain.linearRampToValueAtTime(55e-4 + activeMix.shimmerGain * 3e-3, time + idx * 8e-3 + 8e-3);
          tineGain.gain.exponentialRampToValueAtTime(1e-4, time + idx * 8e-3 + 0.16);
          tine.connect(tineGain);
          this.routeToBus(ctx, tineGain, music, spreadPan, 0.42, reverb, this.musicVolume, 0.12);
          tine.start(time + idx * 8e-3);
          tine.stop(time + idx * 8e-3 + 0.18);
        }
      });
    }
    /** The world songs: bass and strings trade beats under a tune that two instruments share. */
    scheduleStorybookStep(song, ctx, music, reverb, step, time, stepDur, mix) {
      const key = this.getWorldScaleRatio();
      const measure = Math.floor(step / 8) % 16;
      const beat = step % 8;
      const chord = song.chords[measure];
      const { melody } = musicSection(this.musicRound);
      const lead = song.leads[measure < 8 ? 0 : 1];
      this.playPhraseStep(ctx, music, reverb, chord.notes, key, time, stepDur);
      const note = melody > 0 ? song.tune[step % 128] * MUSIC_LEAD_DROP * key : 0;
      const velocity = computeHumanizedStepVelocity(step, mix.shimmerGain * 0.08) * melody * 1.2;
      if (note > 0) {
        let rests = 0;
        while (rests < 3 && song.tune[(step + rests + 1) % 128] === 0) rests++;
        const held = stepDur * (rests + 0.85);
        if (lead === "clarinet" || lead === "flute") {
          this.playWoodwind(ctx, music, reverb, lead, note, time, held, (lead === "flute" ? 0.036 : 0.021) * velocity, -0.12);
        } else if (lead === "strings") {
          this.playPluck(ctx, music, reverb, note, time, 0.24, 0.036 * velocity, -0.12);
        } else {
          const box = lead === "music-box";
          this.playAcousticChime(ctx, music, reverb, note, time, box ? 0.5 : 0.7, 0.04 * velocity, {
            pan: -0.12,
            reverb: 0.42,
            delay: mix.delaySendGain * 0.5,
            brightness: box ? 1.3 : 0.7,
            woodKnock: false,
            busScale: this.musicVolume
          });
        }
        const marimba = lead === "strings" ? 0.038 : 0.016;
        this.playMarimba(ctx, music, reverb, note, time, 0.24, marimba * velocity, 0.12, 0.3, 0, this.musicVolume);
        if (beat === 0 || mix.shimmerGain >= 0.4 && beat % 2 === 0) {
          this.playAcousticChime(ctx, music, reverb, note * 2, time, 0.5, 0.013 + mix.shimmerGain * 8e-3, {
            pan: 0.3,
            reverb: 0.5,
            delay: mix.delaySendGain,
            brightness: 0.9,
            woodKnock: false,
            busScale: this.musicVolume
          });
        }
      }
      if (beat === 0 || beat === 4) {
        const hz = chord.bass[beat === 0 ? 0 : 1] * key;
        this.playPluck(ctx, music, reverb, hz, time, 0.34, 0.07 * mix.bassGain, 0);
        const body = ctx.createOscillator();
        const bodyGain = ctx.createGain();
        body.type = "triangle";
        body.frequency.setValueAtTime(hz, time);
        bodyGain.gain.setValueAtTime(1e-4, time);
        bodyGain.gain.linearRampToValueAtTime(0.06 * mix.bassGain, time + 0.012);
        bodyGain.gain.exponentialRampToValueAtTime(1e-4, time + stepDur * 1.7);
        body.connect(bodyGain);
        this.routeToBus(ctx, bodyGain, music, 0, 0.05, reverb, this.musicVolume);
        body.start(time);
        body.stop(time + stepDur * 1.8);
      }
      if (beat === 2 || beat === 6) {
        chord.notes.slice(1).forEach((hz, i) => {
          this.playPluck(ctx, music, reverb, hz * key, time + i * 5e-3, 0.15, 0.017, -0.34 + i * 0.3);
        });
        this.playFilteredNoise(ctx, music, time, 0.05, "bandpass", 2e3, 1300, 0.8, 8e-3 + mix.grooveIntensity * 0.01, 0.2, 0.1, reverb, this.musicVolume);
      }
      if (song.sleighBells && beat % 2 === 0) {
        const level = beat === 0 ? 0.02 : 0.012;
        this.playFilteredNoise(ctx, music, time, 0.09, "bandpass", 3e3, 2600, 4, level * 0.7, 0.28, 0.2, reverb, this.musicVolume);
        this.playFilteredNoise(ctx, music, time + 0.03, 0.07, "bandpass", 2300, 2e3, 4, level * 0.4, 0.28, 0.2, reverb, this.musicVolume);
      }
      if (mix.grooveIntensity >= 0.36 && (beat === 3 || beat === 7)) {
        this.playMarimba(ctx, music, reverb, beat === 3 ? 523.25 : 392, time, 0.035, 0.02, 0.36, 0.16, 0, this.musicVolume);
      }
      if (mix.grooveIntensity >= 0.5 && (beat === 0 || beat === 4)) {
        const drum = ctx.createOscillator();
        const drumGain = ctx.createGain();
        drum.type = "sine";
        drum.frequency.setValueAtTime(116, time);
        drum.frequency.exponentialRampToValueAtTime(48, time + 0.09);
        drumGain.gain.setValueAtTime(1e-4, time);
        drumGain.gain.linearRampToValueAtTime(0.064 * mix.bassGain, time + 5e-3);
        drumGain.gain.exponentialRampToValueAtTime(1e-4, time + 0.12);
        drum.connect(drumGain);
        this.routeToBus(ctx, drumGain, music, 0, 0, null, this.musicVolume);
        drum.start(time);
        drum.stop(time + 0.13);
      }
      if (measure === 15) {
        const notes = chord.notes;
        const hz = notes[beat % 4] * (beat < 4 ? 2 : 4) * MUSIC_LEAD_DROP * key;
        this.playAcousticChime(ctx, music, reverb, hz, time, 0.5, 0.013 + beat * 1e-3, {
          pan: -0.4 + beat * 0.11,
          reverb: 0.48,
          delay: 0.1,
          brightness: 0.8,
          woodKnock: false,
          busScale: this.musicVolume
        });
      }
    }
    scheduleRushStep(ctx, music, reverb, step, time, stepDur, mix) {
      const bar = Math.floor(step / 16) % 8;
      const stepInBar = step % 16;
      const padChords = [
        [220, 261.63, 329.63, 392],
        // 0: Am7
        [196, 246.94, 293.66, 329.63],
        // 1: G6
        [174.61, 220, 261.63, 329.63],
        // 2: Fmaj7
        [196, 246.94, 293.66, 440],
        // 3: G9
        [174.61, 220, 261.63, 329.63],
        // 4: Fmaj7 (B-lift)
        [196, 246.94, 329.63, 392],
        // 5: G6
        [164.81, 196, 246.94, 329.63],
        // 6: Em7
        [164.81, 220, 246.94, 329.63]
        // 7: E7sus4
      ];
      this.playPhraseStep(ctx, music, reverb, padChords[bar], 1, time, stepDur);
      const arpPatterns = [
        [440, 523.25, 659.25, 880, 659.25, 523.25, 880, 1046.5],
        [392, 493.88, 587.33, 783.99, 587.33, 493.88, 783.99, 987.77],
        [349.23, 440, 523.25, 698.46, 523.25, 440, 698.46, 880],
        [392, 493.88, 659.25, 783.99, 659.25, 783.99, 987.77, 1046.5],
        [523.25, 659.25, 783.99, 1046.5, 880, 659.25, 1046.5, 1318.51],
        [493.88, 587.33, 783.99, 987.77, 783.99, 587.33, 987.77, 1174.66],
        [493.88, 659.25, 783.99, 987.77, 783.99, 659.25, 987.77, 1318.51],
        [440, 587.33, 659.25, 987.77, 880, 783.99, 987.77, 1046.5]
      ];
      const bassRoots = [110, 98, 87.31, 98, 87.31, 98, 82.41, 82.41];
      if (stepInBar === 0) {
        this.playWarmRhodesPad(ctx, music, reverb, padChords[bar], 1, time, stepDur * 14.8, mix);
      }
      const velocity = computeHumanizedStepVelocity(step, mix.shimmerGain * 0.08);
      const melody = Math.max(0.4, musicSection(this.musicRound).melody);
      const arpNote = arpPatterns[bar][stepInBar % 8] * MUSIC_LEAD_DROP;
      const lead = ctx.createOscillator();
      const lFilter = ctx.createBiquadFilter();
      const lGain = ctx.createGain();
      lead.type = "sawtooth";
      lead.frequency.setValueAtTime(arpNote, time);
      lFilter.type = "lowpass";
      lFilter.Q.setValueAtTime(2.3, time);
      lFilter.frequency.setValueAtTime(1100 + mix.shimmerGain * 800, time);
      lFilter.frequency.exponentialRampToValueAtTime(520, time + stepDur * 0.85);
      lGain.gain.setValueAtTime(1e-4, time);
      lGain.gain.linearRampToValueAtTime(0.03 * velocity * melody, time + 6e-3);
      lGain.gain.exponentialRampToValueAtTime(1e-4, time + stepDur * 0.9);
      lead.connect(lFilter);
      lFilter.connect(lGain);
      this.routeToBus(
        ctx,
        lGain,
        music,
        Math.sin(step * 0.78) * 0.4,
        0.26,
        reverb,
        this.musicVolume,
        mix.delaySendGain * 0.9
      );
      lead.start(time);
      lead.stop(time + stepDur + 0.02);
      if ((bar >= 4 || mix.shimmerGain >= 0.55) && (stepInBar === 0 || stepInBar === 6 || stepInBar === 12)) {
        const heroNote = arpPatterns[bar][stepInBar === 0 ? 7 : stepInBar === 6 ? 3 : 5];
        this.playAcousticChime(ctx, music, reverb, heroNote * MUSIC_LEAD_DROP, time, stepDur * 1.9, 0.022 + mix.shimmerGain * 0.01, {
          pan: stepInBar === 6 ? -0.42 : 0.42,
          reverb: 0.4,
          delay: mix.delaySendGain,
          brightness: 1.15,
          woodKnock: false,
          busScale: this.musicVolume
        });
      }
      const bassFreq = bassRoots[bar] * (stepInBar % 2 === 1 ? 2 : 1);
      const bOsc = ctx.createOscillator();
      const bFilter = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bOsc.type = "sawtooth";
      bOsc.frequency.setValueAtTime(bassFreq, time);
      bFilter.type = "lowpass";
      bFilter.frequency.setValueAtTime(440 + mix.grooveIntensity * 220, time);
      bFilter.frequency.exponentialRampToValueAtTime(165, time + stepDur * 0.8);
      bGain.gain.setValueAtTime(1e-4, time);
      bGain.gain.linearRampToValueAtTime(0.044 * mix.bassGain, time + 6e-3);
      bGain.gain.exponentialRampToValueAtTime(1e-4, time + stepDur * 0.85);
      bOsc.connect(bFilter);
      bFilter.connect(bGain);
      this.routeToBus(ctx, bGain, music, 0, 0, null, this.musicVolume);
      bOsc.start(time);
      bOsc.stop(time + stepDur + 0.02);
      if (stepInBar % 4 === 0) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        kick.type = "sine";
        kick.frequency.setValueAtTime(142, time);
        kick.frequency.exponentialRampToValueAtTime(42, time + 0.095);
        kGain.gain.setValueAtTime(1e-4, time);
        kGain.gain.linearRampToValueAtTime(0.098 * mix.bassGain, time + 4e-3);
        kGain.gain.exponentialRampToValueAtTime(1e-4, time + 0.12);
        kick.connect(kGain);
        this.routeToBus(ctx, kGain, music, 0, 0, null, this.musicVolume);
        kick.start(time);
        kick.stop(time + 0.13);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        this.playFilteredNoise(
          ctx,
          music,
          time,
          0.085,
          "bandpass",
          1750,
          880,
          1.1,
          0.036 + mix.grooveIntensity * 0.01,
          0,
          0.22,
          reverb,
          this.musicVolume
        );
      }
      if (stepInBar % 2 === 1 || mix.energyLabel === "Clutch" && stepInBar % 2 === 0) {
        this.playFilteredNoise(
          ctx,
          music,
          time,
          0.026,
          "bandpass",
          3e3,
          2400,
          1.2,
          stepInBar % 2 === 1 ? 0.016 : 9e-3,
          stepInBar % 4 === 1 ? -0.3 : 0.3,
          0.08,
          reverb,
          this.musicVolume
        );
      }
    }
    scheduleLofiStep(ctx, music, reverb, step, time, stepDur, mix) {
      const bar = Math.floor(step / 16) % 8;
      const stepInBar = step % 16;
      const padChords = [
        [174.61, 220, 261.63, 329.63],
        // 0: Fmaj7
        [164.81, 196, 246.94, 293.66],
        // 1: Em7
        [146.83, 174.61, 220, 329.63],
        // 2: Dm9
        [130.81, 164.81, 196, 246.94],
        // 3: Cmaj7
        [233.08, 293.66, 349.23, 440],
        // 4: Bbmaj7
        [220, 261.63, 329.63, 392],
        // 5: Am7
        [196, 233.08, 293.66, 349.23],
        // 6: Gm9
        [130.81, 196, 233.08, 293.66]
        // 7: C13
      ];
      this.playPhraseStep(ctx, music, reverb, padChords[bar], 1, time, stepDur);
      if (stepInBar === 0 || stepInBar === 10) {
        const dur = stepInBar === 0 ? stepDur * 9.5 : stepDur * 5.2;
        this.playWarmRhodesPad(ctx, music, reverb, padChords[bar], 1, time, dur, mix);
      }
      const chillLead = [
        [440, 0, 523.25, 0, 659.25, 0, 523.25, 440],
        [392, 0, 493.88, 0, 587.33, 0, 493.88, 392],
        [349.23, 0, 440, 0, 523.25, 0, 440, 329.63],
        [329.63, 0, 392, 0, 493.88, 0, 392, 329.63],
        [587.33, 0, 698.46, 0, 880, 0, 698.46, 587.33],
        [523.25, 0, 659.25, 0, 783.99, 0, 659.25, 523.25],
        [587.33, 0, 698.46, 0, 783.99, 0, 698.46, 523.25],
        [523.25, 0, 587.33, 0, 659.25, 0, 523.25, 440]
      ];
      const velocity = computeHumanizedStepVelocity(step, mix.shimmerGain * 0.05);
      const { melody } = musicSection(this.musicRound);
      const leadHz = melody > 0 ? chillLead[bar][Math.floor(stepInBar / 2) % 8] * MUSIC_LEAD_DROP : 0;
      if (stepInBar % 2 === 0 && leadHz > 0) {
        this.playAcousticChime(ctx, music, reverb, leadHz, time, stepDur * 1.9, (0.031 + mix.shimmerGain * 8e-3) * velocity * melody, {
          pan: -0.2 + step % 4 * 0.13,
          reverb: 0.36,
          delay: mix.delaySendGain * 0.8,
          brightness: 0.56 + mix.shimmerGain * 0.25,
          woodKnock: true,
          busScale: this.musicVolume
        });
      }
      const lofiBass = [87.31, 82.41, 73.42, 65.41, 116.54, 110, 98, 130.81];
      if (stepInBar === 0 || stepInBar === 10) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = "sine";
        bOsc.frequency.setValueAtTime(stepInBar === 10 ? lofiBass[bar] * 1.5 : lofiBass[bar], time);
        bGain.gain.setValueAtTime(1e-4, time);
        bGain.gain.linearRampToValueAtTime(0.052 * mix.bassGain, time + 0.018);
        bGain.gain.exponentialRampToValueAtTime(1e-4, time + stepDur * 3.4);
        bOsc.connect(bGain);
        this.routeToBus(ctx, bGain, music, 0, 0, null, this.musicVolume);
        bOsc.start(time);
        bOsc.stop(time + stepDur * 3.6);
      }
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        kick.type = "sine";
        kick.frequency.setValueAtTime(92, time);
        kick.frequency.exponentialRampToValueAtTime(38, time + 0.11);
        kGain.gain.setValueAtTime(1e-4, time);
        kGain.gain.linearRampToValueAtTime(0.056 * mix.bassGain, time + 8e-3);
        kGain.gain.exponentialRampToValueAtTime(1e-4, time + 0.13);
        kick.connect(kGain);
        this.routeToBus(ctx, kGain, music, 0, 0, null, this.musicVolume);
        kick.start(time);
        kick.stop(time + 0.14);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        this.playFilteredNoise(
          ctx,
          music,
          time,
          0.068,
          "bandpass",
          1220,
          620,
          0.9,
          0.022 + mix.grooveIntensity * 8e-3,
          0.06,
          0.18,
          reverb,
          this.musicVolume
        );
      }
      if (stepInBar % 2 === 1) {
        this.playFilteredNoise(
          ctx,
          music,
          time,
          0.022,
          "bandpass",
          2400,
          1900,
          1.4,
          7e-3 + mix.grooveIntensity * 6e-3,
          stepInBar % 4 === 1 ? -0.18 : 0.18,
          0.1,
          reverb,
          this.musicVolume
        );
      }
    }
    // --- Tactile Confectionery UI & Micro-Interaction SFX ---
    playClick() {
      if (!this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect("click", 84, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const v = this.nextVariation(0.75);
      const spec = computeUiFoleySpec("click", this.getSfxPitchScale() * v.pitchMul);
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(spec.bodyStartHz, now);
      body.frequency.exponentialRampToValueAtTime(Math.max(120, spec.bodyEndHz), now + spec.bodyDurationSec);
      bodyGain.gain.setValueAtTime(1e-4, now);
      bodyGain.gain.linearRampToValueAtTime(spec.bodyGain * v.gainMul, now + 25e-4);
      bodyGain.gain.exponentialRampToValueAtTime(1e-4, now + spec.bodyDurationSec + 0.012);
      body.connect(bodyGain);
      this.routeToBus(ctx, bodyGain, sfx, v.panOffset * 0.4, spec.reverb, reverb, this.sfxVolume);
      body.start(now);
      body.stop(now + spec.bodyDurationSec + 0.025);
      this.playFilteredNoise(
        ctx,
        sfx,
        now,
        0.013,
        "bandpass",
        spec.snapStartHz * v.filterMul,
        spec.snapEndHz,
        2.6,
        spec.snapGain * v.gainMul,
        v.panOffset * 0.4,
        spec.reverb * 0.5,
        reverb
      );
      this.playMarimba(ctx, sfx, reverb, 523.25 * this.getSfxNoteScale(), now, 0.07, 0.05, v.panOffset * 0.4, 0.1);
      this.playAcousticChime(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.036, spec.releaseGain, {
        pan: v.panOffset * 0.5,
        reverb: spec.reverb * 1.1,
        brightness: 0.92,
        woodKnock: false,
        pitchBend: 1.05
      });
    }
    playFilterSwitch() {
      if (!this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect("filter-switch", 92, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const v = this.nextVariation(0.55);
      const spec = computeUiFoleySpec("filter-switch", this.getSfxScale() * v.pitchMul);
      const tap = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tap.type = "sine";
      tap.frequency.setValueAtTime(spec.bodyStartHz, now);
      tap.frequency.exponentialRampToValueAtTime(Math.max(140, spec.bodyEndHz), now + spec.bodyDurationSec);
      tapGain.gain.setValueAtTime(1e-4, now);
      tapGain.gain.linearRampToValueAtTime(spec.bodyGain, now + 25e-4);
      tapGain.gain.exponentialRampToValueAtTime(1e-4, now + spec.bodyDurationSec);
      tap.connect(tapGain);
      this.routeToBus(ctx, tapGain, sfx, -0.09, spec.reverb, reverb, this.sfxVolume);
      tap.start(now);
      tap.stop(now + spec.bodyDurationSec + 0.015);
      this.playFilteredNoise(ctx, sfx, now, 0.011, "bandpass", spec.snapStartHz * v.filterMul, spec.snapEndHz, 3, spec.snapGain, -0.08, 0.08, reverb);
      this.playFmMallet(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.056, spec.releaseGain, {
        pan: 0.1,
        reverb: spec.reverb * 1.2,
        brightness: 1.02,
        woodKnock: false,
        pitchBend: 1.09,
        fmBoost: 0.72
      });
    }
    playLevelSelect() {
      if (!this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect("level-select", 300, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 130.81 * this.getSfxScale(), now, 0.3);
      [523.25, 659.25, 783.99, 1174.66].forEach((hz, idx) => {
        this.playFmMallet(ctx, sfx, reverb, hz * scale, now + idx * 0.042, idx === 3 ? 0.28 : 0.19, idx === 3 ? 0.072 : 0.082, {
          pan: (idx - 1.5) * 0.18,
          reverb: 0.28 + idx * 0.03,
          delay: idx >= 2 ? 0.12 : 0,
          brightness: 0.98 + idx * 0.04,
          woodKnock: idx === 0,
          fmBoost: idx === 3 ? 0.78 : 0.92
        });
      });
    }
    playCandySelect(col = 3, cols = 7) {
      if (!this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect("candy-select", 86, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const pan = colToStereoPan(col, cols);
      const scale = this.getSfxNoteScale();
      const colNotes = [293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
      const baseFreq = colNotes[Math.max(0, Math.min(colNotes.length - 1, Math.round(col)))] * scale;
      this.playMarimba(ctx, sfx, reverb, baseFreq * 2, now, 0.1, 0.085, pan, 0.12);
      this.playBubblePop(ctx, sfx, reverb, baseFreq, now, 0.06, pan, 0.1);
    }
    playTileHover(col = 3, cols = 7, isSpecialPreview = false) {
      if (!this.clickSwapSfxEnabled) return;
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (nowMs - this.lastHoverSoundMs < 65) return;
      this.lastHoverSoundMs = nowMs;
      const audio = this.beginSfxEffect("tile-hover", 68, SFX_PRIORITY.AMBIENT);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const pan = colToStereoPan(col, cols);
      const spec = computeUiFoleySpec("hover", this.getSfxScale(), Math.max(0, Math.round(col)));
      this.playAcousticChime(ctx, sfx, reverb, spec.bodyStartHz * SFX_NOTE_DROP, now, spec.bodyDurationSec, isSpecialPreview ? 0.05 : spec.bodyGain, {
        pan,
        reverb: spec.reverb,
        brightness: isSpecialPreview ? 1.16 : 0.85,
        pitchBend: isSpecialPreview ? 1.09 : 1.04,
        woodKnock: false
      });
      if (isSpecialPreview) {
        this.playAcousticChime(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.06, 0.022, {
          pan,
          reverb: 0.24,
          brightness: 1.15,
          woodKnock: false
        });
      }
    }
    /** Soft wooden patter as candies drop into place; one tap at most per few frames, never over anything else. */
    playCandyLand(col = 3, cols = 7, impact = 0.6) {
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (nowMs - this.lastLandSoundMs < 45) return;
      this.lastLandSoundMs = nowMs;
      const audio = this.beginSfxEffect("candy-land", 60, SFX_PRIORITY.AMBIENT);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const step = Math.max(0, Math.min(4, Math.round(col) % 5));
      const level = 0.022 + 0.026 * Math.max(0, Math.min(1, impact));
      this.playMarimba(ctx, sfx, reverb, DIATONIC_CASCADE_LADDER[step] * this.getSfxScale(), ctx.currentTime, 0.055, level, colToStereoPan(col, cols), 0.08);
    }
    playObjectiveCollect(pan = 0) {
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (nowMs - this.lastObjTickMs < 52) return;
      if (nowMs - this.lastObjTickMs > 550) {
        this.objTickChain = 0;
      } else {
        this.objTickChain = Math.min(7, this.objTickChain + 1);
      }
      this.lastObjTickMs = nowMs;
      const audio = this.beginSfxEffect("objective-collect", 175, SFX_PRIORITY.AMBIENT);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const freq = DIATONIC_CASCADE_LADDER[Math.min(11, 5 + this.objTickChain)] * scale;
      this.playAcousticChime(ctx, sfx, reverb, freq, now, 0.16, 0.062, {
        pan,
        reverb: 0.34,
        delay: 0.08,
        brightness: 1.05,
        woodKnock: false,
        pitchBend: 1.03
      });
      if (this.objTickChain >= 2) {
        const fifthFreq = DIATONIC_CASCADE_LADDER[Math.min(DIATONIC_CASCADE_LADDER.length - 1, 7 + this.objTickChain)] * scale;
        this.playAcousticChime(ctx, sfx, reverb, fifthFreq, now + 0.016, 0.18, 0.036, {
          pan: -pan * 0.45,
          reverb: 0.4,
          brightness: 1.12,
          woodKnock: false
        });
      }
    }
    playComboPreview() {
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (nowMs - this.lastComboPreviewMs < 260) return;
      this.lastComboPreviewMs = nowMs;
      const audio = this.beginSfxEffect("combo-preview", 230, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + i * 0.028, 0.16, 0.048, {
          pan: (i - 1) * 0.24,
          reverb: 0.32,
          brightness: 1.05,
          woodKnock: false
        });
      });
    }
    playBoosterArm() {
      const audio = this.beginSfxEffect("booster-arm", 260, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.2);
      [392, 587.33, 783.99].forEach((freq, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + idx * 0.036, 0.18, 0.084, {
          pan: (idx - 1) * 0.24,
          reverb: 0.26,
          brightness: 1.04,
          pitchBend: 1.04
        });
      });
    }
    playSwap(pan = 0) {
      if (!this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect("swap", 128, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const v = this.nextVariation(0.75);
      const spec = computeCandySwapSpec(pan, this.getSfxPitchScale() * v.pitchMul);
      const low = ctx.createOscillator();
      const lowGain = ctx.createGain();
      low.type = "sine";
      low.frequency.setValueAtTime(spec.glideLowStartHz, now);
      low.frequency.exponentialRampToValueAtTime(spec.glideLowEndHz, now + 0.07);
      lowGain.gain.setValueAtTime(1e-4, now);
      lowGain.gain.linearRampToValueAtTime(0.06 * v.gainMul, now + 7e-3);
      lowGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.092);
      low.connect(lowGain);
      this.routeToBus(ctx, lowGain, sfx, spec.panStart, 0.14, reverb, this.sfxVolume);
      low.start(now);
      low.stop(now + 0.108);
      const high = ctx.createOscillator();
      const highGain = ctx.createGain();
      high.type = "sine";
      high.frequency.setValueAtTime(spec.glideHighStartHz, now + 8e-3);
      high.frequency.exponentialRampToValueAtTime(spec.glideHighEndHz, now + 0.072);
      highGain.gain.setValueAtTime(1e-4, now + 8e-3);
      highGain.gain.linearRampToValueAtTime(0.036 * v.gainMul, now + 0.016);
      highGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.088);
      high.connect(highGain);
      this.routeToBus(ctx, highGain, sfx, spec.panEnd, 0.16, reverb, this.sfxVolume);
      high.start(now + 8e-3);
      high.stop(now + 0.102);
      this.playFilteredNoise(ctx, sfx, now, spec.whooshDurationSec, "bandpass", 900 * v.filterMul, 3400, 1.3, 0.085 * v.gainMul, pan, 0.14, reverb);
      this.playMarimba(ctx, sfx, reverb, 659.25 * this.getSfxNoteScale(), now + 0.06, 0.075, 0.06, pan, 0.14);
    }
    playInvalidSwap(pan = 0) {
      if (!this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect("invalid-swap", 210, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const v = this.nextVariation(0.6);
      const bounces = computeInvalidSwapSpec(this.getSfxPitchScale() * v.pitchMul);
      const scale = this.getSfxScale();
      this.playMarimba(ctx, sfx, reverb, 329.63 * scale, now + bounces[0].offsetSec, 0.11, 0.08, pan, 0.08);
      this.playMarimba(ctx, sfx, reverb, 261.63 * scale, now + bounces[1].offsetSec, 0.14, 0.08, pan, 0.08);
      bounces.forEach((b) => {
        const t = now + b.offsetSec;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(Math.max(85, b.f0), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(62, b.f1), t + b.durationSec * 0.8);
        filter.type = "lowpass";
        filter.Q.setValueAtTime(1.5, t);
        filter.frequency.setValueAtTime(720 * v.filterMul, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(b.gain * 0.6 * v.gainMul, t + 5e-3);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + b.durationSec);
        osc.connect(filter);
        filter.connect(gain);
        this.routeToBus(ctx, gain, punch, pan, 0.08, reverb, this.sfxVolume);
        osc.start(t);
        osc.stop(t + b.durationSec + 0.02);
        this.playFilteredNoise(ctx, sfx, t, 0.015, "bandpass", b.knockHz * v.filterMul, b.knockHz * 0.58, 2.4, 0.03 * v.gainMul, pan, 0.06, reverb);
      });
    }
    /**
     * A blast set off by a match takes over its boom, so the two do not blur; the match keeps its notes.
     * Returns how loud the blast may be: less when another has just gone off, so they do not pile up.
     */
    claimBoom(now) {
      const shared = this.lastBlastAt >= 0 && now - this.lastBlastAt < BLAST_HANDOVER_SECONDS;
      this.lastBlastAt = now;
      if (this.matchBoom && now - this.matchBoom.at < BLAST_HANDOVER_SECONDS) {
        const { gain } = this.matchBoom.gain;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(1, now);
        gain.linearRampToValueAtTime(1e-4, now + 0.012);
      }
      this.matchBoom = null;
      return shared ? 0.6 : 1;
    }
    playMatch(cascade, pan = 0, clearedCount = 3) {
      this.pulseCascadeEnergy(cascade);
      if (this.musicTimer !== null && !this.musicAudition && this.musicVolume > 0) {
        this.phrase = { notes: matchPhrase(cascade, clearedCount), index: 0, pan };
      }
      const audio = this.beginSfxEffect("match", 380, SFX_PRIORITY.MATCH);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      if (now - this.lastBlastAt >= BLAST_HANDOVER_SECONDS || this.lastBlastAt < 0) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1, now);
        gain.connect(sfx);
        this.matchBoom = { at: now, gain };
        this.playBoom(ctx, gain, null, now, pan, {
          level: 0.07,
          size: 0.94 + 0.08 * Math.min(5, clearedCount - 2),
          pitch: boomPitch(cascade)
        });
      }
      const run = matchArpeggio(cascade, clearedCount, scale);
      run.forEach((hz, i) => {
        const top = i === run.length - 1;
        const t = now + 0.012 + i * 0.042;
        const side = pan + (i - (run.length - 1) * 0.5) * 0.24;
        this.playCandyPop(ctx, sfx, reverb, t, hz * 2, 0.1, side);
        this.playFmMallet(ctx, sfx, reverb, hz, t + 0.02, top ? 0.36 : 0.2, top ? 0.08 : 0.055, {
          pan: side,
          reverb: 0.24,
          delay: top && cascade > 1 ? 0.14 : 0,
          brightness: 1,
          woodKnock: false,
          variationAmt: 0.3
        });
      });
    }
    playSpecialCreate(special = "striped-h", pan = 0) {
      const audio = this.beginSfxEffect("special-create", 480, SFX_PRIORITY.MATCH);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const voicing = computeSpecialCreateVoicing(special, scale);
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(Math.max(58, voicing.subStartHz), now);
      sub.frequency.exponentialRampToValueAtTime(Math.max(46, voicing.subEndHz), now + 0.2);
      subG.gain.setValueAtTime(1e-4, now);
      subG.gain.linearRampToValueAtTime(special === "wrapped" ? 0.18 : 0.135, now + 0.01);
      subG.gain.exponentialRampToValueAtTime(1e-4, now + 0.27);
      sub.connect(subG);
      this.routeToBus(ctx, subG, punch, special === "color-bomb" ? 0 : pan * 0.5, 0.12, reverb, this.sfxVolume);
      sub.start(now);
      sub.stop(now + 0.3);
      if (special === "wrapped") {
        this.playCrackleBurst(ctx, sfx, now, 0.11, 3800, 1.8, 0.11, pan, 0.24, reverb);
      } else if (special === "fish") {
        this.playBubblePop(ctx, sfx, reverb, 415 * scale, now, 0.1, pan - 0.18, 0.2);
        this.playBubblePop(ctx, sfx, reverb, 620 * scale, now + 0.042, 0.095, pan + 0.18, 0.22);
      } else if (special === "striped-h" || special === "striped-v") {
        this.playFilteredNoise(ctx, sfx, now, 0.12, "bandpass", 1400, 4200, 1.8, 0.068, pan, 0.24, reverb);
      } else if (special === "color-bomb") {
        this.playCrackleBurst(ctx, sfx, now, 0.15, 5200, 2.2, 0.072, 0, 0.38, reverb);
        this.playStereoChorusPad(ctx, sfx, reverb, [261.63 * scale, 392 * scale, 523.25 * scale], now, 0.46, 0.056);
      }
      voicing.notesHz.forEach((freq, i) => {
        const spread = voicing.notesHz.length > 1 ? (i / (voicing.notesHz.length - 1) * 2 - 1) * 0.52 : 0;
        this.playMarimba(ctx, sfx, reverb, freq, now + 0.05 + i * voicing.staggerSec * 1.3, voicing.durationSec, 0.08, pan * 0.4 + spread, 0.36, 0.1);
      });
      const top = voicing.notesHz[voicing.notesHz.length - 1];
      this.playFmMallet(ctx, sfx, reverb, top, now + 0.05 + voicing.notesHz.length * voicing.staggerSec * 1.3, 0.42, 0.075, {
        pan: pan * 0.4,
        reverb: 0.46,
        delay: 0.2,
        brightness: 1.15,
        woodKnock: false,
        fmBoost: voicing.fmBoost
      });
    }
    // --- Distinct Physical Material Obstacle Foley Voices ---
    playObstacleCrack(obstacle, pan = 0, remainingLayers = 0) {
      const audio = this.beginSfxEffect("obstacle-crack", 240, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      this.playModalResonator(ctx, sfx, punch, reverb, obstacle, remainingLayers, pan, ctx.currentTime);
    }
    /**
     * Plays up to MAX_OBSTACLE_BURST_LAYERS staggered material-accurate obstacle cracks when multiple blockers shatter at once.
     */
    playObstacleBurst(hits, cols = 7) {
      if (hits.length === 0) return;
      const audio = this.beginSfxEffect("obstacle-crack", 270, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const seen = /* @__PURE__ */ new Set();
      for (const hit of hits) {
        const key = hit.obstacle + ":" + Math.round(hit.col / 2) + ":" + (hit.remainingLayers === 0);
        if (seen.has(key)) continue;
        const pan = colToStereoPan(hit.col, cols);
        this.playModalResonator(
          ctx,
          sfx,
          punch,
          reverb,
          hit.obstacle,
          hit.remainingLayers ?? 0,
          pan,
          ctx.currentTime + seen.size * 0.044
        );
        seen.add(key);
        if (seen.size >= MAX_OBSTACLE_BURST_LAYERS) break;
      }
    }
    // --- High-Impact Special, Combo, Stripe, Lightning & Blast Audio ---
    playComboSignature(combo, pan = 0) {
      const audio = this.beginSfxEffect("combo-signature", 490, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      this.claimBoom(now);
      const scale = this.getSfxScale();
      const recipe = computeComboRecipe(combo, scale);
      this.duckMusic(0.56, 0.24, 0.45);
      this.playBoom(ctx, sfx, reverb, now, pan, { level: 0.14, size: 1.4 });
      this.playBoom(ctx, sfx, reverb, now + 0.13, -pan, { level: 0.1, size: 1.5, pitch: 1.25 });
      if (combo === "fish-striped" || combo === "fish-wrapped" || combo === "fish-fish") {
        this.playBubblePop(ctx, sfx, reverb, 480 * scale, now, 0.1, pan, 0.2);
      }
      recipe.chordHz.forEach((hz, i) => {
        this.playFmMallet(ctx, sfx, reverb, hz * SFX_NOTE_DROP, now + i * recipe.staggerSec, 0.36, 0.07, {
          pan: Math.max(-0.74, Math.min(0.74, pan * 0.4 + (i - 2) * 0.24)),
          reverb: 0.42,
          delay: 0.15,
          brightness: 1.08,
          fmBoost: recipe.fmIndex * 1.9
        });
      });
    }
    playDropCollect() {
      const audio = this.beginSfxEffect("drop-collect", 540, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.4);
      this.duckMusic(0.62, 0.24, 0.4);
      this.playStereoChorusPad(ctx, sfx, reverb, [392 * scale, 587.33 * scale], now, 0.48, 0.04);
      [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((freq, i) => {
        this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + i * 0.042, 0.38, 0.092, {
          pan: (i - 2.5) * 0.2,
          reverb: 0.44,
          delay: 0.16,
          brightness: 1.08
        });
      });
    }
    playPortalWarp(pan = 0) {
      const audio = this.beginSfxEffect("portal-warp", 260, SFX_PRIORITY.MATCH);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      [523.25, 783.99, 1046.5].forEach((freq, i) => {
        this.playFmMallet(ctx, sfx, reverb, freq * scale, now + i * 0.032, 0.22, 0.055, {
          pan,
          reverb: 0.52,
          delay: 0.14,
          brightness: 1.24
        });
      });
    }
    /** One candy bursting: a round blip that scoops up to its note, with a sugary crunch on the front. */
    playCandyPop(ctx, sfx, reverb, time, hz, level, pan) {
      const v = this.nextVariation(0.5);
      [[1, 1, 0.13], [2, 0.4, 0.07]].forEach(([ratio, share, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(hz * ratio * 0.5 * v.pitchMul, time);
        osc.frequency.exponentialRampToValueAtTime(hz * ratio, time + 0.034);
        gain.gain.setValueAtTime(1e-4, time);
        gain.gain.linearRampToValueAtTime(level * share * v.gainMul, time + 5e-3);
        gain.gain.exponentialRampToValueAtTime(1e-4, time + dur);
        osc.connect(gain);
        this.routeToBus(ctx, gain, sfx, pan, 0.12, reverb, this.sfxVolume);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      });
      this.playCrackleBurst(ctx, sfx, time, 0.05, 1500 * v.filterMul, 1.1, level * 0.8, pan, 0.08, reverb);
    }
    /**
     * A small crowd going "wow": three voices whose mouths open from "oo" to "ah" as they slide up to
     * their notes. Sung low, so it sits under the chimes.
     */
    playWow(ctx, sfx, reverb, time, rootHz, level, length = 0.55) {
      const mouth = ctx.createGain();
      mouth.gain.setValueAtTime(1e-4, time);
      mouth.gain.linearRampToValueAtTime(level, time + 0.07);
      mouth.gain.setValueAtTime(level, time + length * 0.45);
      mouth.gain.exponentialRampToValueAtTime(1e-4, time + length);
      [[320, 740, 1], [800, 1150, 0.6], [2250, 2500, 0.1]].forEach(([oo, ah, share]) => {
        const formant = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        formant.type = "bandpass";
        formant.Q.setValueAtTime(5, time);
        formant.frequency.setValueAtTime(oo, time);
        formant.frequency.exponentialRampToValueAtTime(ah, time + length * 0.42);
        gain.gain.setValueAtTime(share, time);
        mouth.connect(formant);
        formant.connect(gain);
        this.routeToBus(ctx, gain, sfx, 0, 0.34, reverb, this.sfxVolume);
      });
      [1, 1.25, 1.5].forEach((ratio, i) => {
        [-1, 1].forEach((side) => {
          const voice = ctx.createOscillator();
          voice.type = "sawtooth";
          const hz = rootHz * ratio * (1 + side * (3e-3 + i * 12e-4));
          voice.frequency.setValueAtTime(hz * 0.84, time);
          voice.frequency.exponentialRampToValueAtTime(hz, time + 0.12);
          voice.connect(mouth);
          voice.start(time + i * 8e-3);
          voice.stop(time + length + 0.02);
        });
      });
    }
    /** A slice of air, two rockets leaving for opposite sides, and a falling zip. `size` stretches it. */
    playStripeRush(ctx, sfx, punch, reverb, time, pan, { level = 1, size = 1, pitch = 1 } = {}) {
      const v = this.nextVariation(0.7);
      const sweep = computeStripeSweepSpec(this.getSfxNoteScale() * pitch);
      const loud = level * v.gainMul;
      this.playFilteredNoise(
        ctx,
        sfx,
        time,
        0.21 * size,
        "bandpass",
        sweep.whooshStartHz * v.filterMul,
        sweep.whooshEndHz,
        1.8,
        0.115 * loud,
        pan,
        0.28,
        reverb
      );
      [-0.6, 0.6].forEach((side, i) => {
        const t = time + i * 0.012;
        this.playFilteredNoise(ctx, sfx, t, 0.12 * size, "bandpass", 300, 1500, 0.9, 0.1 * loud, pan * 0.4 + side * 0.4, 0.2, reverb);
        this.playFilteredNoise(ctx, sfx, t + 0.08 * size, 0.34 * size, "bandpass", 1500, 260, 0.8, 0.13 * loud, pan * 0.3 + side, 0.34, reverb);
      });
      const fall = time + 0.22 * size;
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      carrier.type = "sine";
      carrier.frequency.setValueAtTime(sweep.zipStartHz * v.pitchMul, time);
      carrier.frequency.exponentialRampToValueAtTime(sweep.zipEndHz, fall);
      mod.type = "sine";
      mod.frequency.setValueAtTime(Math.min(3400, sweep.zipStartHz * 2), time);
      mod.frequency.exponentialRampToValueAtTime(sweep.zipEndHz * 1.5, fall);
      modGain.gain.setValueAtTime(280, time);
      modGain.gain.exponentialRampToValueAtTime(16, time + 0.2 * size);
      filter.type = "bandpass";
      filter.Q.setValueAtTime(1.4, time);
      filter.frequency.setValueAtTime(1200 * v.filterMul, time);
      filter.frequency.exponentialRampToValueAtTime(300, time + 0.24 * size);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(0.155 * loud, time + 7e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.25 * size);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(filter);
      filter.connect(gain);
      this.routeToBus(ctx, gain, punch, pan, 0.28, reverb, this.sfxVolume, 0.12);
      carrier.start(time);
      mod.start(time);
      carrier.stop(time + 0.28 * size);
      mod.stop(time + 0.28 * size);
    }
    /** The opposite of a rush: air that rises in level and pitch, and stops where the hit lands. */
    playSwell(ctx, sfx, reverb, time, duration, topHz, peak, pan) {
      const src = ctx.createBufferSource();
      const band = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;
      band.type = "bandpass";
      band.Q.setValueAtTime(1.1, time);
      band.frequency.setValueAtTime(260, time);
      band.frequency.exponentialRampToValueAtTime(topHz, time + duration);
      gain.gain.value = 1e-4;
      gain.gain.setValueAtTime(peak * 0.08, time);
      gain.gain.exponentialRampToValueAtTime(peak, time + duration);
      gain.gain.linearRampToValueAtTime(1e-4, time + duration + 0.03);
      src.connect(band);
      band.connect(gain);
      this.routeToBus(ctx, gain, sfx, pan, 0.2, reverb, this.sfxVolume);
      this.startNoise(src, time);
      src.stop(time + duration + 0.05);
    }
    /**
     * The boom that matches, chains and blasts are made of: a deep tone falling from 114 to 36 Hz that fades
     * fast, inside a dark puff of noise. `size` stretches it, `pitch` lifts all of it.
     */
    playBoom(ctx, sfx, reverb, time, pan, { level = 0.2, size = 1, pitch = 1 } = {}) {
      const v = this.nextVariation(0.4);
      const end = time + 0.27 * size;
      const peak = level * v.gainMul;
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      tone.type = "sine";
      tone.frequency.setValueAtTime(114 * pitch * v.pitchMul, time);
      tone.frequency.exponentialRampToValueAtTime(36 * pitch, time + 0.18 * size);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 2e-3);
      gain.gain.setValueAtTime(peak, time + 0.014 * size);
      gain.gain.exponentialRampToValueAtTime(1e-4, end);
      tone.connect(gain);
      this.routeToBus(ctx, gain, sfx, pan * 0.4, 0.03, reverb, this.sfxVolume);
      tone.start(time);
      tone.stop(end + 0.02);
      const overtones = ctx.createOscillator();
      const band = ctx.createBiquadFilter();
      const overGain = ctx.createGain();
      overtones.type = "sawtooth";
      overtones.frequency.setValueAtTime(114 * pitch * v.pitchMul, time);
      overtones.frequency.exponentialRampToValueAtTime(44 * pitch, time + 0.18 * size);
      band.type = "bandpass";
      band.Q.setValueAtTime(0.8, time);
      band.frequency.setValueAtTime(620, time);
      band.frequency.exponentialRampToValueAtTime(380, end);
      overGain.gain.setValueAtTime(1e-4, time);
      overGain.gain.linearRampToValueAtTime(peak * 1.1, time + 3e-3);
      overGain.gain.exponentialRampToValueAtTime(1e-4, end);
      overtones.connect(band);
      band.connect(overGain);
      this.routeToBus(ctx, overGain, sfx, pan, 0.05, reverb, this.sfxVolume);
      overtones.start(time);
      overtones.stop(end + 0.02);
      this.playFilteredNoise(ctx, sfx, time, 0.2 * size, "lowpass", 1100 * pitch, 650, 0.6, peak * 2.6, pan, 0.06, reverb);
    }
    playLaser(pan = 0) {
      const audio = this.beginSfxEffect("laser", 340, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const share = this.claimBoom(now);
      this.playStripeRush(ctx, sfx, punch, reverb, now, pan, { level: 0.75 * share, size: 1.1 });
      this.playBoom(ctx, sfx, reverb, now, pan - 0.45, { level: 0.07 * share, size: 1.15, pitch: 1.12 });
      this.playBoom(ctx, sfx, reverb, now + 0.06, pan + 0.45, { level: 0.06 * share, size: 1.25 });
    }
    /** Three quick booms jumping from side to side, each deeper than the last. */
    playLightning() {
      const audio = this.beginSfxEffect("lightning", 380, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      this.claimBoom(now);
      this.playElectricArc(ctx, sfx, punch, reverb, this.getSfxNoteScale(), now, 3);
      [1.7, 1.35, 1].forEach((pitch, i) => {
        this.playBoom(ctx, sfx, reverb, now + i * 0.07, [-0.5, 0.5, 0][i], { level: 0.05 + i * 8e-3, size: 0.65 + i * 0.2, pitch });
      });
    }
    /** A round blast: one big boom. */
    playExplosion(pan = 0, intensity = 1) {
      const audio = this.beginSfxEffect("explosion", 410, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const share = this.claimBoom(now);
      const scale = Math.max(0.7, Math.min(1.3, intensity)) * share;
      this.duckMusic(0.68, 0.1, 0.35);
      this.playBoom(ctx, sfx, reverb, now, pan, { level: 0.21 * scale, size: 1.45 });
      [523.25, 392, 440, 329.63].forEach((hz, i) => {
        this.playCandyPop(ctx, sfx, reverb, now + 0.09 + i * 0.048, hz * this.getSfxScale(), (0.1 - i * 0.017) * scale, pan + [-0.4, 0.35, -0.15, 0.5][i]);
      });
    }
    playColorBombCharge(duration = 0.5) {
      const total = Math.max(0.35, duration);
      const audio = this.beginSfxEffect("color-bomb-charge", Math.round(total * 1e3) + 80, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.duckMusic(0.4, total, 0.6);
      this.playElectricArc(ctx, sfx, punch, reverb, scale, now, 2);
      const freqs = [293.66, 392, 493.88, 587.33, 783.99, 987.77];
      const step = Math.min(0.052, total * 0.5 / freqs.length);
      freqs.forEach((f, i) => {
        this.playFanfareNote(ctx, sfx, reverb, f * scale, now + i * step, 0.3, 0.068, {
          pan: (i / (freqs.length - 1) * 2 - 1) * 0.58,
          reverb: 0.44,
          delay: 0.14,
          brightness: 1.04,
          pitchBend: 1.08
        });
      });
      for (const side of [-0.7, 0.7]) this.playSwell(ctx, sfx, reverb, now, total, 1500, 0.36, side);
      const swellStart = now + Math.min(0.1, total * 0.2);
      const swellEnd = now + total;
      [-0.36, 0.36].forEach((spread, idx) => {
        const swell = ctx.createOscillator();
        const swellFilter = ctx.createBiquadFilter();
        const swellGain = ctx.createGain();
        swell.type = "sawtooth";
        swell.frequency.setValueAtTime((idx === 0 ? 130.81 : 131.9) * scale, swellStart);
        swell.frequency.exponentialRampToValueAtTime((idx === 0 ? 392 : 395.2) * scale, swellEnd);
        swellFilter.type = "lowpass";
        swellFilter.Q.setValueAtTime(2.8, swellStart);
        swellFilter.frequency.setValueAtTime(340, swellStart);
        swellFilter.frequency.exponentialRampToValueAtTime(1700, swellEnd);
        swellGain.gain.setValueAtTime(1e-4, swellStart);
        swellGain.gain.exponentialRampToValueAtTime(0.13, Math.max(swellStart + 0.02, swellEnd - 0.03));
        swellGain.gain.exponentialRampToValueAtTime(1e-4, swellEnd + 0.04);
        swell.connect(swellFilter);
        swellFilter.connect(swellGain);
        this.routeToBus(ctx, swellGain, sfx, spread, 0.38, reverb, this.sfxVolume);
        swell.start(swellStart);
        swell.stop(swellEnd + 0.06);
      });
    }
    playColorBombDetonate() {
      const audio = this.beginSfxEffect("color-bomb-detonate", 600, SFX_PRIORITY.SUPERNOVA);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      this.claimBoom(now);
      const scale = this.getSfxNoteScale();
      this.duckMusic(0.36, 0.4, 0.72);
      this.playBoom(ctx, sfx, reverb, now, 0, { level: 0.18, size: 1.9 });
      this.playBoom(ctx, sfx, reverb, now + 0.2, 0, { level: 0.11, size: 2.4, pitch: 0.9 });
      this.playStereoChorusPad(ctx, sfx, reverb, [261.63 * scale, 392 * scale, 523.25 * scale, 659.25 * scale], now + 0.03, 0.62, 0.04);
      this.playWow(ctx, sfx, reverb, now + 0.16, 196 * this.getSfxScale(), 0.11, 0.85);
      const waterfall = [392, 493.88, 587.33, 783.99, 880, 987.77, 1174.66, 1567.98];
      waterfall.forEach((f, idx) => {
        const t = now + idx * 0.034;
        this.playFanfareNote(ctx, sfx, reverb, f * scale, t, 0.4, 0.05, {
          pan: (idx / (waterfall.length - 1) * 2 - 1) * 0.72,
          reverb: 0.5,
          delay: 0.22,
          brightness: 1.12,
          woodKnock: false
        });
      });
    }
    playFishLaunch(pan = 0) {
      const audio = this.beginSfxEffect("fish-launch", 270, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const pitchScale = this.getSfxPitchScale() * 0.7;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(280 * pitchScale, now);
      osc.frequency.exponentialRampToValueAtTime(760 * pitchScale, now + 0.13);
      osc.frequency.exponentialRampToValueAtTime(520 * pitchScale, now + 0.23);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.125, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.24);
      osc.connect(gain);
      this.routeToBus(ctx, gain, sfx, pan, 0.22, reverb, this.sfxVolume);
      osc.start(now);
      osc.stop(now + 0.26);
      [0, 0.062, 0.124].forEach((offset, idx) => {
        this.playBubblePop(
          ctx,
          sfx,
          reverb,
          (idx === 0 ? 420 : idx === 1 ? 580 : 780) * pitchScale,
          now + offset,
          0.095,
          Math.max(-0.65, Math.min(0.65, pan + (idx - 1) * 0.22)),
          0.22
        );
      });
      this.playStripeRush(ctx, sfx, punch, reverb, now, pan, { level: 1.3, size: 0.7, pitch: 1.25 });
    }
    playFishHop(pan = 0) {
      const audio = this.beginSfxEffect("fish-hop", 180, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const pitchScale = this.getSfxPitchScale() * 0.7;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340 * pitchScale, now);
      osc.frequency.exponentialRampToValueAtTime(840 * pitchScale, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(620 * pitchScale, now + 0.17);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.18);
      osc.connect(gain);
      this.routeToBus(ctx, gain, sfx, pan, 0.18, reverb, this.sfxVolume);
      osc.start(now);
      osc.stop(now + 0.19);
      this.playBubblePop(ctx, sfx, reverb, 520 * pitchScale, now, 0.088, pan, 0.2);
      this.playBubblePop(ctx, sfx, reverb, 740 * pitchScale, now + 0.044, 0.078, pan, 0.18);
    }
    playFishImpact(pan = 0) {
      const audio = this.beginSfxEffect("fish-impact", 160, SFX_PRIORITY.GAMEPLAY);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const pitchScale = this.getSfxPitchScale() * 0.7;
      this.playBubblePop(ctx, sfx, reverb, 640 * pitchScale, now, 0.12, pan, 0.24);
      this.playFilteredNoise(ctx, sfx, now, 0.13, "bandpass", 2600, 920, 1.7, 0.085, pan, 0.24, reverb);
    }
    playShuffle() {
      const audio = this.beginSfxEffect("shuffle", 360, SFX_PRIORITY.MATCH);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const notes = [329.63, 392, 440, 493.88, 523.25, 587.33, 659.25, 783.99];
      notes.forEach((n, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, n * scale, now + idx * 0.026, 0.15, 0.068, {
          pan: (idx / (notes.length - 1) * 2 - 1) * 0.58,
          reverb: 0.26,
          brightness: 0.96
        });
      });
    }
    // --- Celebratory Fanfares, Fireworks, Rewards & Arcade Cues ---
    playSugarCrush() {
      const audio = this.beginSfxEffect("sugar-crush", 640, SFX_PRIORITY.FANFARE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.45);
      this.duckMusic(0.5, 0.42, 0.55);
      this.playWow(ctx, sfx, reverb, now + 0.1, 196 * this.getSfxScale(), 0.16, 1);
      this.playCrackleBurst(ctx, sfx, now, 0.16, 4800, 2, 0.075, 0, 0.36, reverb);
      const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((n, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, n * scale, now + idx * 0.044, 0.4, 0.092, {
          pan: (idx / (notes.length - 1) * 2 - 1) * 0.58,
          reverb: 0.44,
          delay: 0.2,
          brightness: 1.1
        });
      });
    }
    playVictory() {
      const audio = this.beginSfxEffect("victory", 1240, SFX_PRIORITY.FANFARE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const fanfare = computeVictoryFanfareRecipe(scale);
      this.duckMusic(0.28, 0.88, 0.82);
      this.playStereoChorusPad(
        ctx,
        sfx,
        reverb,
        [261.63 * scale, 329.63 * scale, 392 * scale, 587.33 * scale],
        now + 0.1,
        1.12,
        0.07
      );
      fanfare.forEach((note, idx) => {
        const t = now + note.offsetSec;
        const isFinal = idx === fanfare.length - 1;
        this.playFanfareNote(ctx, sfx, reverb, note.freqHz * SFX_NOTE_DROP, t, note.durationSec, note.gain, {
          pan: note.pan,
          reverb: isFinal ? 0.52 : 0.44,
          delay: isFinal ? 0.28 : note.sparkle ? 0.16 : 0.08,
          brightness: isFinal ? 1.18 : 1.08,
          fmBoost: isFinal ? 1.18 : 0.96
        });
        if (note.timpani) {
          const bOsc = ctx.createOscillator();
          const bGain = ctx.createGain();
          bOsc.type = "triangle";
          bOsc.frequency.setValueAtTime(Math.max(62, note.freqHz * 0.125), t);
          bOsc.frequency.exponentialRampToValueAtTime(Math.max(48, note.freqHz * 0.095), t + (isFinal ? 0.45 : 0.24));
          bGain.gain.setValueAtTime(1e-4, t);
          bGain.gain.linearRampToValueAtTime(isFinal ? 0.135 : 0.105, t + 0.012);
          bGain.gain.exponentialRampToValueAtTime(1e-4, t + (isFinal ? 0.78 : 0.34));
          bOsc.connect(bGain);
          this.routeToBus(ctx, bGain, punch, 0, 0.14, reverb, this.sfxVolume);
          bOsc.start(t);
          bOsc.stop(t + (isFinal ? 0.82 : 0.38));
        }
        if (note.sparkle && isFinal) {
          this.playAcousticChime(ctx, sfx, reverb, note.freqHz, t + 0.03, 0.74, 0.048, {
            pan: 0.32,
            reverb: 0.56,
            delay: 0.26,
            brightness: 1.24,
            woodKnock: false
          });
        }
      });
      this.playCrackleBurst(ctx, sfx, now + 0.4, 0.26, 5200, 1.9, 0.082, 0, 0.48, reverb);
    }
    playDefeat() {
      const audio = this.beginSfxEffect("defeat", 680, SFX_PRIORITY.FANFARE);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const pitchScale = this.getSfxPitchScale();
      this.duckMusic(0.42, 0.5, 0.52);
      this.playStereoChorusPad(ctx, sfx, reverb, [220 * pitchScale, 261.63 * pitchScale, 329.63 * pitchScale], now + 0.04, 0.64, 0.042);
      const notes = [440, 392, 349.23, 261.63];
      notes.forEach((n, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, n * pitchScale, now + idx * 0.12, 0.42, 0.088, {
          pan: (1.5 - idx) * 0.16,
          reverb: 0.36,
          brightness: 0.62,
          pitchBend: 0.96,
          fmBoost: 0.58
        });
      });
    }
    playReward() {
      const audio = this.beginSfxEffect("reward", 480, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.36);
      const notes = [392, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((n, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, n * scale, now + idx * 0.05, 0.36, 0.094, {
          pan: (idx / (notes.length - 1) * 2 - 1) * 0.48,
          reverb: 0.42,
          delay: 0.15,
          brightness: 1.08
        });
      });
    }
    playFeverOverdrive() {
      const audio = this.beginSfxEffect("fever-overdrive", 560, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.45);
      this.duckMusic(0.5, 0.38, 0.52);
      this.playStereoChorusPad(ctx, sfx, reverb, [293.66 * scale, 392 * scale, 587.33 * scale], now + 0.03, 0.56, 0.056);
      const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((freq, i) => {
        this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + i * 0.034, 0.42, 0.088, {
          pan: (i / (notes.length - 1) * 2 - 1) * 0.58,
          reverb: 0.48,
          delay: 0.18,
          brightness: 1.14,
          fmBoost: 1.1
        });
      });
      this.playFilteredNoise(ctx, sfx, now, 0.22, "bandpass", 1800, 5200, 1.4, 0.058, 0, 0.36, reverb);
    }
    playStarEarned(starNum) {
      const audio = this.beginSfxEffect("star-earned", 500, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, (starNum >= 3 ? 130.81 : 98) * this.getSfxScale(), now, 0.36);
      const chord = starNum >= 3 ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : starNum === 2 ? [440, 587.33, 783.99, 987.77] : [392, 493.88, 587.33];
      this.playStereoChorusPad(ctx, sfx, reverb, chord.slice(0, 3).map((hz) => hz * scale), now + 0.02, 0.48, 0.042);
      chord.forEach((freq, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + idx * 0.042, 0.38, 0.092, {
          pan: (idx / Math.max(1, chord.length - 1) * 2 - 1) * 0.44,
          reverb: 0.44,
          delay: 0.18,
          brightness: 1.1
        });
      });
    }
    playWheelTick(pitchStep = 0) {
      const audio = this.beginSfxEffect("wheel-tick", 56, SFX_PRIORITY.AMBIENT);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const spec = computeUiFoleySpec("wheel-tick", this.getSfxPitchScale(), pitchStep);
      const pan = (pitchStep % 2 === 0 ? -1 : 1) * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(spec.bodyStartHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(160, spec.bodyEndHz), now + spec.bodyDurationSec);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(spec.bodyGain, now + 2e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + spec.bodyDurationSec + 8e-3);
      osc.connect(gain);
      this.routeToBus(ctx, gain, sfx, pan, spec.reverb, reverb, this.sfxVolume);
      osc.start(now);
      osc.stop(now + spec.bodyDurationSec + 0.018);
      this.playFilteredNoise(ctx, sfx, now, 0.01, "bandpass", spec.snapStartHz, spec.snapEndHz, 3.1, spec.snapGain, pan, 0.05, reverb);
    }
    playQuestComplete() {
      const audio = this.beginSfxEffect("quest-complete", 450, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.36);
      const notes = [392, 493.88, 587.33, 783.99, 1174.66];
      notes.forEach((freq, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + idx * 0.046, 0.36, 0.09, {
          pan: (idx - 2) * 0.22,
          reverb: 0.42,
          delay: 0.14,
          brightness: 1.08
        });
      });
    }
    playCountdownTick(secondsLeft) {
      const audio = this.beginSfxEffect("countdown-tick", 110, SFX_PRIORITY.TICK);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const urgent = secondsLeft <= 3;
      const pitchScale = this.getSfxPitchScale();
      const baseFreq = (urgent ? 783.99 : 587.33) * pitchScale * SFX_NOTE_DROP;
      this.playAcousticChime(ctx, sfx, reverb, baseFreq, now, 0.088, urgent ? 0.105 : 0.074, {
        reverb: 0.18,
        brightness: urgent ? 1.08 : 0.88,
        pitchBend: urgent ? 1.08 : 0.94
      });
      if (urgent) {
        const pulse = ctx.createOscillator();
        const pGain = ctx.createGain();
        pulse.type = "sine";
        pulse.frequency.setValueAtTime(145, now);
        pulse.frequency.exponentialRampToValueAtTime(72, now + 0.07);
        pGain.gain.setValueAtTime(1e-4, now);
        pGain.gain.linearRampToValueAtTime(0.078, now + 5e-3);
        pGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.085);
        pulse.connect(pGain);
        this.routeToBus(ctx, pGain, punch, 0, 0.05, reverb, this.sfxVolume);
        pulse.start(now);
        pulse.stop(now + 0.095);
      }
    }
    playTimeBonus() {
      const audio = this.beginSfxEffect("time-bonus", 260, SFX_PRIORITY.BOOST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.24);
      [587.33, 783.99, 987.77].forEach((freq, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + idx * 0.036, 0.24, 0.078, {
          pan: (idx - 1) * 0.26,
          reverb: 0.34,
          brightness: 1.06
        });
      });
    }
    playClutchTimeBonus() {
      const audio = this.beginSfxEffect("clutch-time-bonus", 320, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 110 * this.getSfxScale(), now, 0.26);
      [659.25, 880, 1046.5, 1318.51].forEach((freq, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + idx * 0.032, 0.26, 0.082, {
          pan: (idx - 1.5) * 0.22,
          reverb: 0.38,
          delay: 0.14,
          brightness: 1.12,
          woodKnock: false
        });
      });
    }
    playWaveAdvance(wave) {
      const audio = this.beginSfxEffect("rush-wave-up", 420, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const pitchLift = Math.pow(2, Math.min(5, Math.max(0, wave - 2)) / 12);
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * pitchLift * this.getSfxScale(), now, 0.34);
      [392, 493.88, 587.33, 783.99, 987.77].forEach((freq, idx) => {
        this.playFmMallet(
          ctx,
          sfx,
          reverb,
          freq * pitchLift * scale,
          now + idx * 0.042,
          0.3,
          0.08,
          {
            pan: (idx - 2) * 0.18,
            reverb: 0.42,
            delay: 0.14,
            brightness: 1.08,
            woodKnock: false
          }
        );
      });
    }
    playUfoSwoop() {
      const audio = this.beginSfxEffect("ufo-swoop", 850, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const pitchScale = this.getSfxPitchScale() * 0.6;
      this.duckMusic(0.6, 0.68, 0.42);
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320 * pitchScale, now);
      osc.frequency.exponentialRampToValueAtTime(780 * pitchScale, now + 0.36);
      osc.frequency.exponentialRampToValueAtTime(420 * pitchScale, now + 0.78);
      harm.type = "sine";
      harm.frequency.setValueAtTime(640 * pitchScale, now);
      harm.frequency.exponentialRampToValueAtTime(1560 * pitchScale, now + 0.36);
      harm.frequency.exponentialRampToValueAtTime(840 * pitchScale, now + 0.78);
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(10.5, now);
      lfoGain.gain.setValueAtTime(20, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfoGain.connect(harm.frequency);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.82);
      harmGain.gain.setValueAtTime(1e-4, now);
      harmGain.gain.linearRampToValueAtTime(0.032, now + 0.08);
      harmGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.82);
      osc.connect(gain);
      harm.connect(harmGain);
      if (typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(-0.68, now);
        panner.pan.linearRampToValueAtTime(0.68, now + 0.8);
        gain.connect(panner);
        harmGain.connect(panner);
        panner.connect(sfx);
        if (reverb) {
          const wet = ctx.createGain();
          wet.gain.setValueAtTime(0.32 * this.sfxVolume, now);
          panner.connect(wet);
          wet.connect(reverb);
        }
      } else {
        gain.connect(sfx);
        harmGain.connect(sfx);
      }
      osc.start(now);
      harm.start(now);
      lfo.start(now);
      osc.stop(now + 0.85);
      harm.stop(now + 0.85);
      lfo.stop(now + 0.85);
    }
    playUfoBeam(pan = 0) {
      const audio = this.beginSfxEffect("ufo-beam", 240, SFX_PRIORITY.BOOST);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      [493.88, 659.25, 880].forEach((freq, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + idx * 0.026, 0.2, 0.072, {
          pan,
          reverb: 0.34,
          brightness: 1.08,
          pitchBend: 1.08,
          woodKnock: false
        });
      });
    }
    playMysteryPop(pan = 0) {
      const audio = this.beginSfxEffect("mystery-pop", 380, SFX_PRIORITY.MATCH);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBubblePop(ctx, sfx, reverb, 520 * scale, now, 0.11, pan, 0.22);
      this.playCrackleBurst(ctx, sfx, now + 0.01, 0.09, 4400, 2, 0.078, pan, 0.28, reverb);
      const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
      notes.forEach((freq, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + 0.014 + idx * 0.028, 0.28, 0.078, {
          pan: Math.max(-0.68, Math.min(0.68, pan + (idx - 2.5) * 0.16)),
          reverb: 0.42,
          brightness: 1.08,
          woodKnock: false
        });
      });
    }
    playMascotChirp(mascotIdx = 0) {
      const audio = this.beginSfxEffect("mascot-chirp", 220, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const baseList = [440, 392, 523.25, 587.33];
      const base = baseList[Math.abs(mascotIdx) % baseList.length] * scale;
      [base, base * 1.25, base * 1.5].forEach((freq, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, freq, now + idx * 0.036, 0.14, 0.07, {
          pan: (idx - 1) * 0.2,
          reverb: 0.26,
          brightness: 1,
          pitchBend: 1.07,
          woodKnock: false
        });
      });
    }
    /**
     * Sparkling stereo glockenspiel-harp flourish on high chain cascades (3x+).
     */
    playCascadeMilestone(cascade, pan = 0) {
      if (cascade < 3) return;
      this.pulseCascadeEnergy(cascade);
      const audio = this.beginSfxEffect("cascade-milestone", 420, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBoom(ctx, sfx, reverb, now + 0.14, -pan * 0.5, {
        level: 0.045,
        size: Math.min(1.5, 0.9 + cascade * 0.08),
        pitch: boomPitch(cascade + 1)
      });
      if (cascade >= 4) {
        const root = DIATONIC_CASCADE_LADDER[Math.min(4, cascade - 4)] * 0.75 * this.getSfxScale();
        this.playWow(ctx, sfx, reverb, now + 0.12, root, 0.065 + 8e-3 * Math.min(4, cascade - 4), Math.min(0.8, 0.44 + cascade * 0.04));
      }
      const startIdx = Math.min(5, Math.max(0, cascade - 2));
      const count = Math.min(5, 2 + Math.floor(cascade / 2));
      for (let i = 0; i < count; i++) {
        const freq = DIATONIC_CASCADE_LADDER[Math.min(DIATONIC_CASCADE_LADDER.length - 1, startIdx + i * 2)] * scale;
        const spread = count > 1 ? (i / (count - 1) * 2 - 1) * 0.55 : 0;
        this.playFmMallet(ctx, sfx, reverb, freq * 2, now + 0.16 + i * 0.045, 0.3, 0.045, {
          pan: pan * 0.4 + spread,
          reverb: 0.44,
          delay: 0.2,
          brightness: 1.12,
          woodKnock: false
        });
      }
    }
    /**
     * Tailored tactile material foley when activating each of the shop boosters.
     */
    playBoosterUse(boosterId, pan = 0) {
      if (boosterId === "candy-ufo" || boosterId === "candyUfo") {
        this.playUfoSwoop();
        return;
      }
      const audio = this.beginSfxEffect("booster-use", 460, SFX_PRIORITY.MATCH);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      if (boosterId === "lollipop" || boosterId === "hammer") {
        const hit = now + HAMMER_STRIKE_DELAY;
        this.playSwell(ctx, sfx, reverb, now, HAMMER_STRIKE_DELAY, 1100, 0.3, pan);
        this.playBoom(ctx, sfx, reverb, hit, pan, { level: 0.13, size: 0.8 });
        this.playMarimba(ctx, sfx, reverb, 392 * scale, hit, 0.14, 0.08, pan, 0.16);
        this.playCrackleBurst(ctx, sfx, hit + 4e-3, 0.12, 3900, 1.9, 0.12, pan, 0.22, reverb);
        return;
      }
      if (boosterId === "striped-brush" || boosterId === "stripeBrush") {
        this.playFilteredNoise(ctx, sfx, now, 0.17, "bandpass", 1400, 4400, 1.7, 0.076, pan, 0.24, reverb);
        [523.25, 783.99, 987.77].forEach((f, idx) => {
          this.playFmMallet(ctx, sfx, reverb, f * scale, now + idx * 0.03, 0.22, 0.07, {
            pan: Math.max(-0.6, Math.min(0.6, pan + (idx - 1) * 0.2)),
            reverb: 0.32,
            brightness: 1.08
          });
        });
        return;
      }
      if (boosterId === "free-swap") {
        this.playFilteredNoise(ctx, sfx, now, 0.11, "bandpass", 1800, 3800, 2, 0.044, pan, 0.22, reverb);
        [440, 659.25].forEach((f, idx) => {
          this.playAcousticChime(ctx, sfx, reverb, f * scale, now + idx * 0.038, 0.18, 0.074, {
            pan: idx === 0 ? -0.25 : 0.25,
            reverb: 0.3,
            brightness: 1.06,
            pitchBend: 1.09,
            woodKnock: false
          });
        });
        return;
      }
      [392, 587.33, 783.99, 1174.66].forEach((f, idx) => {
        this.playFmMallet(ctx, sfx, reverb, f * scale, now + idx * 0.034, 0.3, 0.078, {
          pan: (idx / 3 * 2 - 1) * 0.45,
          reverb: 0.4,
          brightness: 1.08
        });
      });
    }
    playTargetComplete() {
      const audio = this.beginSfxEffect("target-complete", 420, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 130.81 * this.getSfxScale(), now, 0.34);
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.playFanfareNote(ctx, sfx, reverb, f * scale, now + idx * 0.042, 0.36, 0.088, {
          pan: (idx / (notes.length - 1) * 2 - 1) * 0.42,
          reverb: 0.44,
          delay: 0.16,
          brightness: 1.1,
          woodKnock: false
        });
      });
    }
    playStarUnlock(starCount) {
      const audio = this.beginSfxEffect("star-unlock", 360, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 130.81 * this.getSfxScale(), now, 0.34);
      const chord = computeStarMilestoneChord(starCount);
      chord.notesHz.forEach((hz, idx) => {
        const spread = chord.notesHz.length > 1 ? (idx / (chord.notesHz.length - 1) * 2 - 1) * 0.44 : 0;
        this.playFanfareNote(ctx, sfx, reverb, hz * scale, now + idx * 0.04, 0.34, chord.gain, {
          pan: spread,
          reverb: 0.44,
          delay: 0.16,
          brightness: chord.brightness,
          woodKnock: false
        });
      });
    }
    playObjectiveSpotlight() {
      const audio = this.beginSfxEffect("objective-spotlight", 140, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playAcousticChime(ctx, sfx, reverb, 587.33 * scale, now, 0.15, 0.062, {
        pan: -0.1,
        reverb: 0.28,
        brightness: 1,
        woodKnock: false
      });
      this.playAcousticChime(ctx, sfx, reverb, 880 * scale, now + 0.034, 0.19, 0.058, {
        pan: 0.1,
        reverb: 0.34,
        brightness: 1.08,
        woodKnock: false
      });
    }
    playLowMovesTick(movesLeft) {
      if (movesLeft <= 0 || movesLeft > 5) return;
      const audio = this.beginSfxEffect("low-moves-tick", 155, SFX_PRIORITY.TICK);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const urgency = (6 - movesLeft) / 5;
      const baseHz = (420 + urgency * 160) * scale;
      const thump = ctx.createOscillator();
      const tGain = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(118 + urgency * 28, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.085);
      tGain.gain.setValueAtTime(1e-4, now);
      tGain.gain.linearRampToValueAtTime(0.042 + urgency * 0.026, now + 4e-3);
      tGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.095);
      thump.connect(tGain);
      this.routeToBus(ctx, tGain, punch, 0, 0.05, reverb, this.sfxVolume);
      thump.start(now);
      thump.stop(now + 0.105);
      this.playAcousticChime(ctx, sfx, reverb, baseHz, now, 0.1, 0.048 + urgency * 0.02, {
        pan: 0,
        reverb: 0.18,
        brightness: 0.88 + urgency * 0.22,
        woodKnock: true
      });
    }
    /**
     * Celebratory firework pop + crackle shower + golden glockenspiel sparkle burst.
     */
    playVictoryFireworkBurst(intensityRaw = 1, panRaw = 0) {
      const audio = this.beginSfxEffect("victory-firework", 155, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const intensity = Number.isFinite(intensityRaw) ? Math.max(0.5, Math.min(1.5, intensityRaw)) : 1;
      const pan = Number.isFinite(panRaw) ? Math.max(-0.75, Math.min(0.75, panRaw)) : 0;
      this.playBubblePop(ctx, sfx, reverb, 240 * scale, now, 0.074 * intensity, pan, 0.36);
      this.playCrackleBurst(ctx, sfx, now + 0.015, 0.13, 5200, 1.8, 0.068 * intensity, pan, 0.44, reverb);
      const sparkleNotes = [659.25, 783.99, 987.77, 1318.51];
      sparkleNotes.forEach((hz, idx) => {
        const jitterPan = Math.max(-0.85, Math.min(0.85, pan + (idx - 1.5) * 0.15));
        this.playAcousticChime(
          ctx,
          sfx,
          reverb,
          hz * scale,
          now + 0.022 + idx * 0.032,
          0.24,
          (0.038 - idx * 4e-3) * intensity,
          {
            pan: jitterPan,
            reverb: 0.52,
            brightness: 1.12,
            woodKnock: false
          }
        );
      });
    }
    playFeverReady() {
      const audio = this.beginSfxEffect("fever-ready", 380, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.32);
      const notes = [493.88, 587.33, 783.99, 987.77, 1174.66];
      notes.forEach((hz, idx) => {
        const pan = (idx / (notes.length - 1) * 2 - 1) * 0.45;
        this.playFanfareNote(ctx, sfx, reverb, hz * scale, now + idx * 0.036, 0.32, 0.076, {
          pan,
          reverb: 0.44,
          delay: 0.15,
          brightness: 1.1,
          woodKnock: idx === 0
        });
      });
    }
    playSwapQueued(col = 3, cols = 7) {
      const audio = this.beginSfxEffect("swap-queued", 115, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const spec = computeUiFoleySpec("swap-queued", this.getSfxScale());
      const pan = colToStereoPan(col, cols);
      this.playFmMallet(ctx, sfx, reverb, spec.bodyStartHz * SFX_NOTE_DROP, now, spec.bodyDurationSec + 0.028, spec.bodyGain, {
        pan,
        reverb: spec.reverb,
        brightness: 0.96,
        woodKnock: true,
        fmBoost: 0.72
      });
      this.playFmMallet(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.095, spec.releaseGain, {
        pan,
        reverb: spec.reverb + 0.05,
        brightness: 1.06,
        woodKnock: false,
        fmBoost: 0.78
      });
    }
    // Sound only follows player input. The looping glove demonstration stays silent.
    playPracticeCue(cue, pan, targetPan = pan) {
      const landed = cue === "land";
      if (!landed && !this.clickSwapSfxEnabled) return;
      const audio = this.beginSfxEffect(
        `practice-${cue}`,
        landed ? 340 : cue === "retry" ? 300 : 160,
        landed ? SFX_PRIORITY.MATCH : SFX_PRIORITY.GAMEPLAY,
        landed ? "matches" : "ui"
      );
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const noteScale = this.getSfxNoteScale();
      if (cue === "retry") {
        this.playAcousticChime(ctx, sfx, reverb, 329.63 * scale, now, 0.14, 0.075, {
          pan,
          brightness: 0.72,
          reverb: 0.1,
          woodKnock: true
        });
        this.playAcousticChime(ctx, sfx, reverb, 261.63 * scale, now + 0.095, 0.2, 0.072, {
          pan: targetPan,
          brightness: 0.84,
          reverb: 0.14
        });
        return;
      }
      this.playBubblePop(ctx, sfx, reverb, (landed ? 523.25 : 392) * noteScale, now, 0.09, pan, 0.12);
      this.playAcousticChime(
        ctx,
        sfx,
        reverb,
        (landed ? 784 : 523.25) * noteScale,
        now + 0.026,
        landed ? 0.31 : 0.13,
        landed ? 0.085 : 0.055,
        {
          pan,
          brightness: 1.04,
          reverb: landed ? 0.28 : 0.12,
          woodKnock: landed
        }
      );
    }
    playPracticeStepComplete(final = false) {
      const audio = this.beginSfxEffect(
        "practice-step",
        final ? 900 : 460,
        SFX_PRIORITY.MILESTONE,
        "fanfares"
      );
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const notes = final ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [392, 523.25, 659.25];
      notes.forEach((hz, idx) => {
        const resolve = final && idx === notes.length - 1;
        const start = now + idx * 0.078 + (resolve ? 0.055 : 0);
        const pan = resolve ? 0 : (idx / (notes.length - 1) - 0.5) * 0.72;
        this.playAcousticChime(ctx, sfx, reverb, hz * scale, start, resolve ? 0.52 : 0.3, 0.078, {
          pan,
          reverb: 0.34,
          brightness: 1.04,
          woodKnock: idx === 0
        });
        if (resolve) {
          this.playAcousticChime(ctx, sfx, reverb, 261.63 * this.getSfxScale(), start, 0.5, 0.068, {
            pan,
            brightness: 0.78,
            subWarmth: true
          });
        }
      });
    }
    /**
     * Plays a crisp tactile UI & swap showcase (button tap -> candy pick -> stereo swap -> bubble pop -> landing thud).
     */
    playUiPreviewDemo() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("ui-demo", 560, SFX_PRIORITY.UI);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const click = computeUiFoleySpec("click", this.getSfxPitchScale());
      const swap = computeCandySwapSpec(0, this.getSfxPitchScale());
      this.playFilteredNoise(ctx, sfx, now, 0.013, "bandpass", click.snapStartHz, click.snapEndHz, 2.6, click.snapGain, -0.35, 0.06, reverb);
      this.playAcousticChime(ctx, sfx, reverb, click.bodyStartHz, now, 0.045, click.bodyGain, {
        pan: -0.35,
        reverb: 0.1,
        brightness: 0.94,
        pitchBend: 0.72,
        woodKnock: false
      });
      this.playBubblePop(ctx, sfx, reverb, 440 * scale, now + 0.1, 0.095, -0.18, 0.14);
      this.playFilteredNoise(ctx, sfx, now + 0.2, swap.whooshDurationSec, "bandpass", swap.whooshStartHz, swap.whooshEndHz, 1.55, 0.056, 0, 0.18, reverb);
      const glide = ctx.createOscillator();
      const glideG = ctx.createGain();
      glide.type = "sine";
      glide.frequency.setValueAtTime(swap.glideLowStartHz, now + 0.2);
      glide.frequency.exponentialRampToValueAtTime(swap.glideLowEndHz, now + 0.27);
      glideG.gain.setValueAtTime(1e-4, now + 0.2);
      glideG.gain.linearRampToValueAtTime(0.09, now + 0.208);
      glideG.gain.exponentialRampToValueAtTime(1e-4, now + 0.295);
      glide.connect(glideG);
      this.routeToBus(ctx, glideG, sfx, 0.05, 0.14, reverb, this.sfxVolume);
      glide.start(now + 0.2);
      glide.stop(now + 0.31);
      this.playBubblePop(ctx, sfx, reverb, 587.33 * scale, now + 0.33, 0.088, 0.28, 0.16);
      this.playAcousticChime(ctx, sfx, reverb, 783.99 * scale, now + 0.36, 0.14, 0.048, {
        pan: 0.32,
        reverb: 0.24,
        brightness: 1.05,
        woodKnock: true
      });
    }
    /**
     * Plays an escalating 4-step world-timbre match-cascade showcase so players in the Audio Studio
     * can instantly audition their active Sound Profile, World Timbre, SFX mix, and stereo delay depth.
     */
    playCascadePreviewDemo() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("cascade-demo", 820, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      this.pulseCascadeEnergy(4);
      [1, 2, 3, 4].forEach((cascade, idx) => {
        const t = now + idx * 0.145;
        const pan = (idx / 3 * 2 - 1) * 0.52;
        const harmonic = computeCascadeHarmonicProfile(cascade, scale);
        this.playBoom(ctx, sfx, reverb, t, pan, { level: 0.09, pitch: boomPitch(cascade) });
        this.playCandyPop(ctx, sfx, reverb, t + 0.01, harmonic.rootFreq * 2, 0.13, pan);
        this.playFmMallet(ctx, sfx, reverb, harmonic.rootFreq, t + 0.014, 0.3, 0.102, {
          pan,
          reverb: harmonic.reverbSend,
          delay: idx >= 1 ? 0.14 + idx * 0.04 : 0,
          brightness: 0.94 + idx * 0.06,
          fmBoost: 0.95 + idx * 0.1
        });
        if (idx >= 2) {
          this.playFmMallet(ctx, sfx, reverb, harmonic.shimmerFreq, t + 0.04, 0.38, 0.062, {
            pan: -pan * 0.65,
            reverb: 0.48,
            delay: 0.22,
            brightness: 1.12,
            woodKnock: false
          });
        }
      });
    }
    /**
     * Plays a crisp 3-material obstacle foley sampler (sparkling ice -> snappy chocolate -> bouncy jelly).
     */
    playObstaclePreviewDemo() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("obstacle-demo", 680, SFX_PRIORITY.MILESTONE);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      this.playModalResonator(ctx, sfx, punch, reverb, "ice", 0, -0.35, now);
      this.playModalResonator(ctx, sfx, punch, reverb, "chocolate", 1, 0, now + 0.18);
      this.playModalResonator(ctx, sfx, punch, reverb, "soda", 0, 0.35, now + 0.36);
    }
    /**
     * Plays a punchy 2-stage special blast showcase (striped blast, then a wrapped candy explosion).
     */
    playBlastPreviewDemo() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("blast-demo", 560, SFX_PRIORITY.BLAST);
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      this.playStripeRush(ctx, sfx, punch, reverb, now, 0, { level: 1.4, size: 1.1 });
      this.playBoom(ctx, sfx, reverb, now, -0.45, { level: 0.14, size: 1.15, pitch: 1.12 });
      this.playBoom(ctx, sfx, reverb, now + 0.06, 0.45, { level: 0.12, size: 1.25 });
      this.playBoom(ctx, sfx, reverb, now + 0.3, 0, { level: 0.16, size: 1.45 });
    }
    /** Punchy thud + crystalline crack when player matches damage the Licorice King Boss. */
    playBossHit(heavy = false) {
      if (this.muted) return;
      const audio = this.beginSfxEffect("boss-hit", heavy ? 110 : 75, heavy ? SFX_PRIORITY.BLAST : SFX_PRIORITY.MATCH, "specials");
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime((heavy ? 210 : 175) * scale, now);
      osc.frequency.exponentialRampToValueAtTime(52 * scale, now + (heavy ? 0.22 : 0.14));
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.16, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + (heavy ? 0.24 : 0.16));
      osc.connect(gain);
      this.routeToBus(ctx, gain, punch, 0, 0.12, reverb, this.sfxVolume);
      osc.start(now);
      osc.stop(now + 0.26);
      this.playCrackleBurst(ctx, sfx, now + 0.01, heavy ? 0.12 : 0.08, 3200, 1.5, heavy ? 0.12 : 0.08, 0, 0.22, reverb);
    }
    /** Menacing low licorice-rumble + metallic cage snap when Licorice King casts Licorice Curse. */
    playBossAttack() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("boss-attack", 240, SFX_PRIORITY.BLAST, "specials");
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sawtooth";
      sub.frequency.setValueAtTime(145 * scale, now);
      sub.frequency.exponentialRampToValueAtTime(42 * scale, now + 0.34);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(520, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 0.34);
      subGain.gain.setValueAtTime(1e-4, now);
      subGain.gain.linearRampToValueAtTime(0.22, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.36);
      sub.connect(lp);
      lp.connect(subGain);
      this.routeToBus(ctx, subGain, punch, 0, 0.26, reverb, this.sfxVolume);
      sub.start(now);
      sub.stop(now + 0.38);
      this.playCrackleBurst(ctx, sfx, now + 0.09, 0.14, 2100, 2.2, 0.14, -0.25, 0.25, reverb);
      this.playCrackleBurst(ctx, sfx, now + 0.17, 0.12, 2600, 2.4, 0.12, 0.25, 0.25, reverb);
    }
    /** Playful dual-chirp mechanical synth cue signaling Gummi Bot's turn in VS Duel mode. */
    playBotTurn() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("bot-turn", 160, SFX_PRIORITY.UI, "ui");
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      [440, 587.33].forEach((hz, idx) => {
        const start = now + idx * 0.075;
        this.playAcousticChime(ctx, sfx, reverb, hz * scale, start, 0.14, 0.065, {
          pan: idx === 0 ? -0.18 : 0.18,
          reverb: 0.18,
          brightness: 1.08
        });
      });
    }
    /** Dramatic low brass swell + dissonant crystal chord when Licorice King enters Enraged Phase. */
    playBossEnrage() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("boss-enrage", 420, SFX_PRIORITY.FANFARE, "fanfares");
      if (!audio) return;
      const { ctx, sfx, punch, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxScale();
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sawtooth";
      sub.frequency.setValueAtTime(98 * scale, now);
      sub.frequency.exponentialRampToValueAtTime(146.83 * scale, now + 0.18);
      sub.frequency.exponentialRampToValueAtTime(65.4 * scale, now + 0.56);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(680, now);
      lp.frequency.exponentialRampToValueAtTime(210, now + 0.56);
      subGain.gain.setValueAtTime(1e-4, now);
      subGain.gain.linearRampToValueAtTime(0.24, now + 0.04);
      subGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.58);
      sub.connect(lp);
      lp.connect(subGain);
      this.routeToBus(ctx, subGain, punch, 0, 0.34, reverb, this.sfxVolume);
      sub.start(now);
      sub.stop(now + 0.6);
      [311.13, 466.16, 622.25].forEach((hz, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, hz * scale, now + 0.05 + idx * 0.06, 0.32, 0.075, {
          pan: (idx - 1) * 0.24,
          reverb: 0.36,
          brightness: 1.25
        });
      });
    }
    /** Airy pentatonic harp glissando for serene free shuffles in Zen Sugar Garden. */
    playZenShuffle() {
      if (this.muted) return;
      const audio = this.beginSfxEffect("zen-shuffle", 260, SFX_PRIORITY.UI, "ui");
      if (!audio) return;
      const { ctx, sfx, reverb } = audio;
      const now = ctx.currentTime;
      const scale = this.getSfxNoteScale();
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      pentatonic.forEach((hz, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, hz * scale, now + idx * 0.042, 0.26, 0.055, {
          pan: -0.3 + idx * 0.12,
          reverb: 0.42,
          brightness: 0.92
        });
      });
    }
  };
  function computeStarMilestoneChord(starCount) {
    if (starCount === 1) {
      return {
        starCount: 1,
        notesHz: [523.25, 659.25, 783.99],
        brightness: 0.94,
        gain: 0.076
      };
    }
    if (starCount === 2) {
      return {
        starCount: 2,
        notesHz: [587.33, 783.99, 987.77, 1174.66],
        brightness: 1.06,
        gain: 0.084
      };
    }
    return {
      starCount: 3,
      notesHz: [659.25, 783.99, 987.77, 1174.66, 1567.98],
      brightness: 1.18,
      gain: 0.094
    };
  }
  var soundEngine = new SoundEngine();
  return __toCommonJS(sound_exports);
})();
