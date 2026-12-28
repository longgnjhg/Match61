/**
 * Pure deterministic visual-effect curves and geometry helpers for high-craft
 * 2D canvas effects: 3D candy-wedge tumble, jewel tile caustics, adjacent
 * special-candy resonance arcs, fish splash droplet arcs, living atmospheric
 * backdrop motes, and cascade/fever atmosphere escalation.
 */

const TAU = Math.PI * 2;

const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export interface WedgeTumblePose {
  /** Horizontal foreshortening scale from 3D flip tumble (0.34..1.0). */
  scaleX: number;
  /** Vertical foreshortening scale (0.72..1.0). */
  scaleY: number;
  /** Specular crystal glint strength as the fractured facet catches the light (0..1). */
  edgeGlintAlpha: number;
  /** Glossy syrup droplet flash right after rupture (0..1). */
  syrupFlashAlpha: number;
}

/**
 * Computes a tactile 3D card-tumble pose for a shattered candy wedge so each
 * shard tilts, catches a specular sugar-crystal highlight, and gleams on burst.
 */
export function computeWedgeTumblePose(
  life: number,
  maxLife: number,
  rot: number,
  index: number,
): WedgeTumblePose {
  if (!(maxLife > 0) || life < 0 || life >= maxLife) {
    return { scaleX: 1, scaleY: 1, edgeGlintAlpha: 0, syrupFlashAlpha: 0 };
  }
  const u = clamp01(life / maxLife);
  const left = 1 - u;
  const flipPhase = life * (8.5 + (index % 3) * 2.1) + index * 1.15 + rot * 0.45;
  const flipCos = Math.cos(flipPhase);
  const flipSin = Math.sin(flipPhase * 0.72 + index * 0.6);

  // Never collapse to 0px; keep readable crystal thickness while clearly tumbling in 3D
  const scaleX = 0.38 + Math.abs(flipCos) * 0.62;
  const scaleY = 0.76 + Math.abs(flipSin) * 0.24;

  // Sharp specular flash whenever the fractured face crosses the specular grazing angle
  const grazing = Math.max(0, 1 - Math.abs(flipCos) * 2.4);
  const edgeGlintAlpha = clamp01(grazing * left * 1.25);

  // Juicy early syrup sheen that peaks right as the candy ruptures
  const syrupFlashAlpha = u < 0.42 ? Math.pow(1 - u / 0.42, 1.45) : 0;

  return { scaleX, scaleY, edgeGlintAlpha, syrupFlashAlpha };
}

export interface TileCausticState {
  /** Expanding inner luminous caustic ring radius as a fraction of tile dimension. */
  ringRadiusRatio: number;
  /** Opacity of the inner crystal refraction ring (0..1). */
  ringAlpha: number;
  /** Soft center radial backlight bloom opacity (0..1). */
  causticBloomAlpha: number;
  /** Secondary counter-corner crystal star opacity (0..1). */
  secondaryTwinkleAlpha: number;
  /** Rotation in radians for the crystal star glints. */
  twinkleRotation: number;
}

/**
 * Enriches cleared-tile impact flashes with a crystal caustic ripple & twin star glints,
 * strictly bounded by the tile flash opacity envelope.
 */
export function computeTileCausticRipple(uRaw: number, opacityRaw: number): TileCausticState {
  const u = clamp01(Number.isFinite(uRaw) ? uRaw : 0);
  const opacity = clamp01(Number.isFinite(opacityRaw) ? opacityRaw : 0);
  if (opacity <= 0.001 || u >= 1) {
    return {
      ringRadiusRatio: 0.18,
      ringAlpha: 0,
      causticBloomAlpha: 0,
      secondaryTwinkleAlpha: 0,
      twinkleRotation: 0,
    };
  }

  const easeOut = 1 - Math.pow(1 - u, 2.3);
  const ringRadiusRatio = 0.16 + easeOut * 0.34;
  const ringEnvelope = u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 1.55);
  const ringAlpha = clamp01(ringEnvelope * opacity * 0.92);

  const causticBloomAlpha = clamp01(Math.pow(1 - u, 1.75) * opacity * 0.85);

  let secondaryTwinkleAlpha = 0;
  if (u >= 0.14 && u <= 0.68) {
    secondaryTwinkleAlpha = clamp01(Math.sin(((u - 0.14) / 0.54) * Math.PI) * opacity * 0.84);
  }

  return {
    ringRadiusRatio,
    ringAlpha,
    causticBloomAlpha,
    secondaryTwinkleAlpha,
    twinkleRotation: u * 1.15,
  };
}

export interface SpecialPairResonance {
  active: boolean;
  /** Overall magnetic bridge intensity (0..1). */
  alpha: number;
  /** Lateral wave bend as a fraction of cell size (-0.12..0.12). */
  bendRatio: number;
  /** Pulse scale for the midpoint synergy crystal star (0.6..1.25). */
  starScale: number;
  /** Spin angle for the midpoint synergy diamond. */
  starRotation: number;
  /** Normalized progress of the traveling spark bead between the two candies (0..1). */
  beadProgress: number;
}

/**
 * Computes a gentle, unmistakable magnetic energy shimmer between two adjacent
 * special candies to spotlight combo opportunities without visual noise.
 */
export function computeSpecialPairResonance(
  timeSec: number,
  phaseSeed: number,
  isColorBombPair = false,
): SpecialPairResonance {
  if (!Number.isFinite(timeSec)) {
    return { active: false, alpha: 0, bendRatio: 0, starScale: 0.7, starRotation: 0, beadProgress: 0.5 };
  }
  const seed = Number.isFinite(phaseSeed) ? phaseSeed : 0;
  const wave = 0.5 + 0.5 * Math.sin(timeSec * (isColorBombPair ? 5.2 : 3.8) + seed * 1.7);
  const baseAlpha = isColorBombPair ? 0.58 : 0.42;
  const alpha = clamp01(baseAlpha + wave * (isColorBombPair ? 0.34 : 0.28));
  const bendRatio = Math.sin(timeSec * 6.4 + seed * 2.3) * (isColorBombPair ? 0.11 : 0.075);
  const starScale = 0.72 + wave * (isColorBombPair ? 0.5 : 0.36);
  const starRotation = timeSec * (isColorBombPair ? 3.2 : 2.1) + seed;
  const beadProgress = 0.5 + 0.36 * Math.sin(timeSec * 4.2 + seed * 1.9);

  return {
    active: alpha > 0.05,
    alpha,
    bendRatio,
    starScale,
    starRotation,
    beadProgress,
  };
}

export interface FishSplashDroplet {
  /** Offset from splash center in cell-size units. */
  dxRatio: number;
  dyRatio: number;
  /** Droplet radius in cell-size units. */
  radiusRatio: number;
  /** Opacity (0..1). */
  alpha: number;
  /** Alternates crisp white highlight vs aqua/candy tint. */
  isHighlight: boolean;
}

/**
 * Computes ballistic iridescent splash droplets for Jelly Fish bounces & splashdowns.
 */
export function computeFishSplashDroplets(
  progressRaw: number,
  seedRaw: number,
  countRaw = 6,
): FishSplashDroplet[] {
  const t = clamp01(Number.isFinite(progressRaw) ? progressRaw : 0);
  if (t <= 0.005 || t >= 0.995) return [];
  const seed = Number.isFinite(seedRaw) ? seedRaw : 0;
  const count = Math.max(2, Math.min(10, Math.trunc(countRaw)));
  const fade = Math.pow(1 - t, 1.35);
  const out: FishSplashDroplet[] = [];

  for (let i = 0; i < count; i++) {
    const frac = (i + 0.5) / count;
    // Fan outward horizontally & upward in a crown splash arc
    const spread = (frac - 0.5) * 2; // -1..1
    const jitter = Math.sin(seed * 13.7 + i * 4.1) * 0.16;
    const vx = (spread * 0.72 + jitter) * 0.9;
    const vy = -(0.52 + (1 - Math.abs(spread)) * 0.42 + Math.cos(seed * 7.3 + i * 2.9) * 0.1);
    const gravity = 2.35;
    const dxRatio = vx * t;
    const dyRatio = vy * t + 0.5 * gravity * t * t;
    const radiusRatio = (0.042 + (i % 3) * 0.014) * (1 - t * 0.45);
    out.push({
      dxRatio,
      dyRatio,
      radiusRatio,
      alpha: clamp01(fade * (0.78 + (i % 2) * 0.2)),
      isHighlight: i % 2 === 0,
    });
  }
  return out;
}

export interface AmbientSunbeamState {
  /** Normalized horizontal anchor (0..1). */
  xNorm: number;
  /** Beam half-width as a fraction of viewport width. */
  widthNorm: number;
  /** Gentle sway offset in normalized width units. */
  swayNorm: number;
  /** Soft atmospheric alpha (0..0.22). */
  alpha: number;
}

/**
 * Computes soft peripheral sunlit shimmer beams for living candy-kingdom skies.
 */
export function computeAmbientSunbeamState(timeSec: number, index: number): AmbientSunbeamState {
  const t = Number.isFinite(timeSec) ? timeSec : 0;
  const idx = Math.max(0, Math.trunc(index));
  const anchors = [0.12, 0.86, 0.24, 0.76];
  const xNorm = anchors[idx % anchors.length];
  const phase = idx * 1.9 + 0.4;
  const breathe = 0.5 + 0.5 * Math.sin(t * (0.45 + (idx % 3) * 0.12) + phase);
  return {
    xNorm,
    widthNorm: 0.085 + (idx % 2) * 0.04,
    swayNorm: Math.sin(t * 0.32 + phase) * 0.032,
    alpha: 0.045 + breathe * 0.075,
  };
}

export interface CascadeAtmosphereState {
  /** Normalized atmospheric excitement energy (0..1). */
  energy: number;
  /** Warm golden/prismatic backdrop halo alpha behind the playfield (0..0.34). */
  haloAlpha: number;
  /** Radial breathing pulse scale (0.94..1.08). */
  pulseScale: number;
  /** Hue shift in degrees for prismatic fever sheen. */
  prismHue: number;
}

/**
 * Computes subtle atmospheric glow behind the playfield that escalates during
 * 2x+ cascades and Fever mode without cluttering the board border.
 */
export function computeCascadeAtmosphereEnergy(
  cascadeRaw: number,
  feverMode: boolean,
  timeSec: number,
): CascadeAtmosphereState {
  const cascade = Number.isFinite(cascadeRaw) ? Math.max(0, cascadeRaw) : 0;
  const t = Number.isFinite(timeSec) ? timeSec : 0;
  const cascadeEnergy = cascade >= 2 ? clamp01((cascade - 1) / 4) : 0;
  const feverEnergy = feverMode ? 0.78 : 0;
  const energy = Math.max(cascadeEnergy, feverEnergy);
  if (energy <= 0.01) {
    return { energy: 0, haloAlpha: 0, pulseScale: 1, prismHue: 45 };
  }
  const breath = 0.5 + 0.5 * Math.sin(t * (feverMode ? 4.2 : 3.2));
  const haloAlpha = clamp01(energy * (0.14 + breath * 0.14));
  const pulseScale = 0.96 + breath * 0.09 * energy;
  const prismHue = (((t * 48) % 360) + 360) % 360;
  return { energy, haloAlpha, pulseScale, prismHue };
}

/**
 * Helper for symmetric chromatic dispersion ring offsets (in radians/ratios) on
 * big special explosions and Color Bomb supernovas.
 */
export function computeChromaticDispersionRings(progressRaw: number): {
  innerRatio: number;
  outerRatio: number;
  alpha: number;
  rotation: number;
} {
  const u = clamp01(Number.isFinite(progressRaw) ? progressRaw : 0);
  if (u <= 0 || u >= 1) {
    return { innerRatio: 0.2, outerRatio: 0.24, alpha: 0, rotation: 0 };
  }
  const ease = 1 - Math.pow(1 - u, 2.5);
  const spread = 0.055 * (1 - u * 0.45);
  const innerRatio = 0.22 + ease * 0.82;
  const outerRatio = innerRatio + spread;
  const fade = u < 0.1 ? u / 0.1 : Math.pow(1 - (u - 0.1) / 0.9, 1.5);
  return {
    innerRatio,
    outerRatio,
    alpha: clamp01(fade * 0.82),
    rotation: u * TAU * 0.35,
  };
}
