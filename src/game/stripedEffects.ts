/**
 * Pure, NaN-safe kinematic & visual geometry helpers for Striped Candy effects:
 * - Synchronized board-edge impact prism bloom & inward rebound crescent waves
 * - Pinch-dissolve crystalline twinkle beads along the vanishing razor filament
 * - Unified Striped+Striped cross intersection faceted diamond crest kinematics
 * - Idle striped candy directional axis breathing ripples
 */

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

/** Normalized beam life `u` when twin comet heads reach the board span edges. */
export const STRIPED_COMET_ARRIVAL_U = 0.36;
/** The nose of the comet touches the edge just before its centre arrives. */
export const STRIPED_REBOUND_START_U = 0.29;

export interface StripedEdgeReboundState {
  /** Whether the board-edge impact flare is active on this frame. */
  active: boolean;
  /** Peak impact flash alpha [0..1] right as the comet head strikes the edge. */
  flashAlpha: number;
  /** Perpendicular flare half-span in pixels along the board boundary. */
  wallFlareHalfSpan: number;
  /** Normalized progress [0..1] of the inward-bouncing sonic crescent wave. */
  reboundProgress: number;
  /** Opacity [0..1] of the inward-bouncing sonic crescent wave. */
  reboundAlpha: number;
  /** Inward travel distance in pixels for the rebound crescent. */
  reboundOffsetPx: number;
  /** Starburst prism radius in pixels at the impact point. */
  prismRadius: number;
}

/**
 * Computes the crisp board-edge impact prism flash and inward-rebounding sonic
 * crescent synchronized to comet head arrival (`u ≈ 0.36`, `projProgress >= 0.86`).
 */
export function computeStripedEdgeRebound(
  uRaw: number,
  projProgressRaw: number,
  cellSizeRaw: number,
): StripedEdgeReboundState {
  const u = clamp(finiteOr(uRaw, 0), 0, 1);
  const prog = clamp(finiteOr(projProgressRaw, 0), 0, 1);
  const cellSize = clamp(finiteOr(cellSizeRaw, 56), 16, 160);

  // Trigger as the comet nose kisses the edge (u ≈ 0.30..0.72)
  const triggerU = STRIPED_REBOUND_START_U;
  const endU = 0.72;
  if (prog < 0.86 || u < triggerU || u >= endU) {
    return {
      active: false,
      flashAlpha: 0,
      wallFlareHalfSpan: 0,
      reboundProgress: 0,
      reboundAlpha: 0,
      reboundOffsetPx: 0,
      prismRadius: 0,
    };
  }

  const localT = clamp((u - triggerU) / (endU - triggerU), 0, 1);
  const attack = localT < 0.16 ? localT / 0.16 : 1;
  const decay = localT < 0.16 ? 1 : Math.pow(1 - (localT - 0.16) / 0.84, 1.5);
  const flashAlpha = clamp(attack * decay, 0, 1);

  const reboundEase = 1 - Math.pow(1 - localT, 2.1);
  const reboundAlpha = clamp(Math.sin(localT * Math.PI) * 0.92, 0, 1);
  const wallFlareHalfSpan = cellSize * (0.34 + 0.36 * Math.sin(Math.min(1, localT * 1.45) * Math.PI * 0.5)) * (0.65 + 0.35 * decay);

  return {
    active: flashAlpha > 0.02 || reboundAlpha > 0.02,
    flashAlpha,
    wallFlareHalfSpan,
    reboundProgress: reboundEase,
    reboundAlpha,
    reboundOffsetPx: cellSize * (0.08 + reboundEase * 0.68),
    prismRadius: cellSize * (0.2 + 0.24 * Math.sin(Math.min(1, localT * 1.6) * Math.PI)),
  };
}

export interface StripedDissolveBead {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  rotation: number;
  isBright: boolean;
}

/**
 * Generates deterministic twinkling crystalline snap beads along a vanishing
 * Striped Candy razor core during the pinch-out phase (`snapPhase` in `0.06..0.96`).
 */
export function computeStripedDissolveBeads(
  startXRaw: number,
  startYRaw: number,
  tipXRaw: number,
  tipYRaw: number,
  cellSizeRaw: number,
  snapPhaseRaw: number,
  seedRaw: number,
  maxBeadsRaw = 6,
): StripedDissolveBead[] {
  const sx = finiteOr(startXRaw, 0);
  const sy = finiteOr(startYRaw, 0);
  const tx = finiteOr(tipXRaw, sx);
  const ty = finiteOr(tipYRaw, sy);
  const cellSize = clamp(finiteOr(cellSizeRaw, 56), 16, 160);
  const snap = clamp(finiteOr(snapPhaseRaw, 0), 0, 1);
  const seed = finiteOr(seedRaw, 0);
  const maxBeads = clamp(Math.trunc(finiteOr(maxBeadsRaw, 6)), 2, 10);

  if (snap <= 0.05 || snap >= 0.96) return [];

  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.hypot(dx, dy);
  if (len < cellSize * 0.35) return [];

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const count = Math.min(maxBeads, Math.max(2, Math.floor(len / (cellSize * 0.65))));
  const out: StripedDissolveBead[] = [];

  for (let i = 0; i < count; i++) {
    const h = Math.abs(Math.sin(seed * 12.9898 + (i + 1) * 78.233) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(seed * 39.12 + (i + 3) * 27.17) * 19381.23) % 1;
    const tAlong = clamp((i + 0.3 + h * 0.4) / count, 0.08, 0.94);

    // Staggered crystalline flash window per bead
    const startW = h2 * 0.36;
    const localT = clamp((snap - startW) / Math.max(0.2, 0.68 - startW * 0.35), 0, 1);
    if (localT <= 0.02 || localT >= 0.98) continue;

    const bell = Math.sin(localT * Math.PI);
    const driftSide = (i % 2 === 0 ? 1 : -1) * cellSize * (0.04 + localT * 0.14 * (0.5 + h * 0.7));
    const dist = len * tAlong;

    out.push({
      x: sx + ux * dist + px * driftSide,
      y: sy + uy * dist + py * driftSide,
      radius: Math.max(2.2, cellSize * (0.075 + 0.075 * bell) * (i % 2 === 0 ? 1.05 : 0.82)),
      alpha: clamp(bell * (1 - snap * 0.45), 0, 1),
      rotation: (i % 2 === 0 ? 1 : -1) * (localT * Math.PI * 1.15 + h * Math.PI),
      isBright: i % 2 === 0,
    });
  }

  return out;
}

export interface StripedCrossPrismState {
  active: boolean;
  /** Faceted diamond radius in pixels. */
  diamondRadius: number;
  /** Outer counter-spinning crown ring radius in pixels. */
  ringRadius: number;
  /** Opacity [0..1] of the diamond prism body. */
  alpha: number;
  /** Clockwise / counter-clockwise spin angle in radians. */
  rotation: number;
  /** Glint spike length in pixels along the 4 diagonal facets. */
  diagonalSpikeLen: number;
}

/**
 * Pure geometry envelope for the unified Striped+Striped cross intersection
 * octagonal jewel crest (single cohesive centerpiece rather than stacked rings).
 */
export function computeStripedCrossPrism(
  uRaw: number,
  cellSizeRaw: number,
): StripedCrossPrismState {
  const u = clamp(finiteOr(uRaw, 0), 0, 1);
  const cellSize = clamp(finiteOr(cellSizeRaw, 56), 16, 160);
  if (u >= 0.58) {
    return {
      active: false,
      diamondRadius: 0,
      ringRadius: 0,
      alpha: 0,
      rotation: 0,
      diagonalSpikeLen: 0,
    };
  }

  const p = u / 0.58;
  const pop = p < 0.18 ? 0.55 + (1 - Math.pow(1 - p / 0.18, 2.4)) * 0.62 : 1.17 - ((p - 0.18) / 0.82) * 0.35;
  const fade = p < 0.12 ? 0.5 + (p / 0.12) * 0.5 : Math.pow(1 - (p - 0.12) / 0.88, 1.35);

  return {
    active: fade > 0.03,
    diamondRadius: cellSize * 0.36 * pop,
    ringRadius: cellSize * (0.38 + (1 - Math.pow(1 - p, 2.1)) * 0.54),
    alpha: clamp(fade, 0, 1),
    rotation: p * Math.PI * 0.85,
    diagonalSpikeLen: cellSize * (0.48 + 0.22 * Math.sin(p * Math.PI)) * Math.max(0.45, fade),
  };
}

export interface StripedIdlePulseState {
  /** Primary outward wave progress [0..1] along the blast axis. */
  waveA: number;
  /** Counter-phased secondary wave progress [0..1] offset by half a cycle. */
  waveB: number;
  /** Opacity [0..1] of waveA chevron ripple. */
  alphaA: number;
  /** Opacity [0..1] of waveB chevron ripple. */
  alphaB: number;
  /** Normalized specular glaze sheen position [-1..1] sweeping across the candy stripes. */
  glazeSweep: number;
  /** Glaze highlight opacity [0..1]. */
  glazeAlpha: number;
}

/**
 * Computes two smooth, staggered outward-breathing directional waves and a
 * traveling satin glaze sweep for idle Striped Candies on the board so their
 * horizontal vs. vertical firing axis reads instantaneously at a glance.
 */
export function computeStripedIdleDirectionPulse(
  timeSecRaw: number,
  phaseSeedRaw: number,
): StripedIdlePulseState {
  const t = finiteOr(timeSecRaw, 0);
  const seed = finiteOr(phaseSeedRaw, 0);

  const cycleA = ((t * 1.15 + seed * 0.17) % 1 + 1) % 1;
  const cycleB = (cycleA + 0.5) % 1;
  const envelope = (p: number) => Math.sin(p * Math.PI) * (1 - p * 0.28);

  // Periodic bright satin sweep across the stripe bands every ~2.4s
  const glazeCycle = ((t * 0.46 + seed * 0.23) % 1 + 1) % 1;
  const glazeWindow = glazeCycle < 0.42 ? glazeCycle / 0.42 : -1;
  const glazeSweep = glazeWindow >= 0 ? glazeWindow * 2 - 1 : -1;
  const glazeAlpha = glazeWindow >= 0 ? Math.sin(glazeWindow * Math.PI) : 0;

  return {
    waveA: cycleA,
    waveB: cycleB,
    alphaA: clamp(envelope(cycleA), 0, 1),
    alphaB: clamp(envelope(cycleB), 0, 1),
    glazeSweep: clamp(glazeSweep, -1, 1),
    glazeAlpha: clamp(glazeAlpha, 0, 1),
  };
}

export interface StripedHelixPoint {
  /** Normalized progress along the arm [0..1]. */
  t: number;
  /** Distance from arm origin in pixels. */
  distPx: number;
  /** Lateral sinusoidal displacement in pixels. */
  offsetPx: number;
  /** Envelope opacity [0..1] for smooth origin/tip fade. */
  alpha: number;
}

export interface StripedHelixMote {
  /** Distance from arm origin in pixels. */
  distPx: number;
  /** Lateral displacement in pixels. */
  offsetPx: number;
  /** Tangent angle in radians relative to arm direction. */
  tangentAngle: number;
  /** Base mote radius in pixels. */
  radius: number;
  /** Opacity [0..1]. */
  alpha: number;
  /** Strand index (0 = primary candy glow, 1 = pearl light). */
  strand: 0 | 1;
}

export interface StripedHelixMotif {
  /** Two counter-phased sinusoidal sugar-silk ribbon polylines along the arm. */
  strands: [StripedHelixPoint[], StripedHelixPoint[]];
  /** Luminous pearl/candy motes drifting along the helix crests. */
  motes: StripedHelixMote[];
}

/**
 * Generates dual counter-phased braided sugar-silk helix ribbon points and
 * orbiting droplet motes trailing behind a striped comet head.
 */
export function computeStripedHelixMotifs(
  armLengthRaw: number,
  cellSizeRaw: number,
  uRaw: number,
  timeSecRaw: number,
  seedRaw: number,
  maxMotesRaw = 6,
): StripedHelixMotif {
  const len = Math.max(0, finiteOr(armLengthRaw, 0));
  const cellSize = clamp(finiteOr(cellSizeRaw, 56), 16, 160);
  const u = clamp(finiteOr(uRaw, 0), 0, 1);
  const timeSec = finiteOr(timeSecRaw, 0);
  const seed = finiteOr(seedRaw, 0);
  const maxMotes = clamp(Math.trunc(finiteOr(maxMotesRaw, 6)), 0, 12);

  if (len < cellSize * 0.25 || u >= 0.86) {
    return { strands: [[], []], motes: [] };
  }

  const waveFade = u < 0.1 ? u / 0.1 : Math.pow(1 - Math.max(0, (u - 0.1) / 0.76), 1.15);
  const ampBase = cellSize * (0.16 + 0.045 * Math.sin(u * Math.PI)) * clamp(1 - u * 0.5, 0.28, 1);
  const wavelength = Math.max(cellSize * 1.68, 54);
  const phaseScroll = timeSec * 11.5 + seed * 0.73;
  const samples = clamp(Math.round(len / (cellSize * 0.34)) + 2, 6, 22);

  const strandA: StripedHelixPoint[] = [];
  const strandB: StripedHelixPoint[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const distPx = t * len;
    const env = Math.sin(t * Math.PI);
    const edgeTaper = Math.min(1, t * 4.5) * Math.min(1, (1 - t) * 4.2);
    const amp = ampBase * (0.35 + 0.65 * Math.sqrt(env));
    const phase = (distPx / wavelength) * Math.PI * 2 - phaseScroll;
    const offset = Math.sin(phase) * amp;
    const alpha = clamp(waveFade * edgeTaper, 0, 1);
    strandA.push({ t, distPx, offsetPx: offset, alpha });
    strandB.push({ t, distPx, offsetPx: -offset, alpha });
  }

  const motes: StripedHelixMote[] = [];
  if (maxMotes > 0) {
    for (let i = 0; i < maxMotes; i++) {
      const hash = Math.abs(Math.sin(seed * 19.31 + (i + 1) * 61.73) * 18493.2) % 1;
      const speed = 1.65 + (i % 3) * 0.38;
      const t = (((timeSec * speed + hash + i / maxMotes) % 1) + 1) % 1;
      const distPx = t * len;
      const strand: 0 | 1 = i % 2 === 0 ? 0 : 1;
      const sign = strand === 0 ? 1 : -1;
      const env = Math.sin(t * Math.PI);
      const amp = ampBase * (0.35 + 0.65 * Math.sqrt(env));
      const phase = (distPx / wavelength) * Math.PI * 2 - phaseScroll;
      const offsetPx = sign * Math.sin(phase) * amp;
      const dOffset = sign * Math.cos(phase) * amp * ((Math.PI * 2) / wavelength);
      const tangentAngle = Math.atan2(dOffset, 1);
      const moteAlpha = clamp(waveFade * Math.sin(t * Math.PI) * (0.72 + 0.28 * hash), 0, 1);
      if (moteAlpha <= 0.04) continue;
      motes.push({
        distPx,
        offsetPx,
        tangentAngle,
        radius: Math.max(2.0, cellSize * (0.048 + 0.03 * hash) * (0.7 + 0.3 * Math.sin(t * Math.PI))),
        alpha: moteAlpha,
        strand,
      });
    }
  }

  return { strands: [strandA, strandB], motes };
}

export interface StripedSlipstreamChevron {
  distPx: number;
  halfSpan: number;
  sweep: number;
  thickness: number;
  alpha: number;
  isBright: boolean;
}

/**
 * Generates staggered aerodynamic V-chevron slipstream glints racing outward
 * along a striped arm, replacing uniform linear streak dashes.
 */
export function computeStripedSlipstreamChevrons(
  armLengthRaw: number,
  cellSizeRaw: number,
  uRaw: number,
  timeSecRaw: number,
  seedRaw: number,
  maxCountRaw = 5,
): StripedSlipstreamChevron[] {
  const len = Math.max(0, finiteOr(armLengthRaw, 0));
  const cellSize = clamp(finiteOr(cellSizeRaw, 56), 16, 160);
  const u = clamp(finiteOr(uRaw, 0), 0, 1);
  const timeSec = finiteOr(timeSecRaw, 0);
  const seed = finiteOr(seedRaw, 0);
  const maxCount = clamp(Math.trunc(finiteOr(maxCountRaw, 5)), 0, 8);

  if (len < cellSize * 0.45 || u >= 0.8 || maxCount === 0) return [];

  const envFade = u < 0.08 ? u / 0.08 : Math.pow(1 - Math.max(0, (u - 0.08) / 0.72), 1.15);
  const out: StripedSlipstreamChevron[] = [];

  for (let i = 0; i < maxCount; i++) {
    const h = Math.abs(Math.sin(seed * 13.7 + (i + 2) * 41.3) * 9723.1) % 1;
    const rate = 2.0 + (i % 2) * 0.55;
    const t = (((timeSec * rate + i / maxCount + h * 0.25) % 1) + 1) % 1;
    const bell = Math.sin(t * Math.PI);
    const alpha = clamp(bell * envFade * (i % 2 === 0 ? 0.92 : 0.68), 0, 1);
    if (alpha <= 0.04) continue;
    const distPx = t * len;
    const pinch = clamp(1 - u * 0.55, 0.3, 1);
    out.push({
      distPx,
      halfSpan: cellSize * (0.2 + 0.14 * (1 - t * 0.35)) * pinch,
      sweep: cellSize * (0.14 + 0.08 * h) * pinch,
      thickness: Math.max(1.1, cellSize * (i % 2 === 0 ? 0.036 : 0.024) * pinch),
      alpha,
      isBright: i % 2 === 0,
    });
  }

  return out;
}

export interface StripedImpactArcParticle {
  /** Inward travel distance along the arm normal from the wall edge (positive = back toward board center). */
  inwardPx: number;
  /** Perpendicular spread along the board wall in pixels. */
  lateralPx: number;
  /** Travel direction angle relative to the inward wall normal. */
  angle: number;
  /** Trail streak length in pixels. */
  trailLen: number;
  /** Head radius in pixels. */
  radius: number;
  /** Opacity [0..1]. */
  alpha: number;
  /** Visual shape discriminator so wall splash mixes diamond shards and glowing droplets. */
  kind: 'shard' | 'mote';
}

/**
 * Generates fanned ricochet droplets and faceted micro-shards rebounding off
 * a board edge when the striped comet arrives (`STRIPED_REBOUND_START_U..0.78`).
 */
export function computeStripedImpactArcs(
  uRaw: number,
  projProgressRaw: number,
  cellSizeRaw: number,
  seedRaw: number,
  maxCountRaw = 8,
): StripedImpactArcParticle[] {
  const u = clamp(finiteOr(uRaw, 0), 0, 1);
  const prog = clamp(finiteOr(projProgressRaw, 0), 0, 1);
  const cellSize = clamp(finiteOr(cellSizeRaw, 56), 16, 160);
  const seed = finiteOr(seedRaw, 0);
  const maxCount = clamp(Math.trunc(finiteOr(maxCountRaw, 8)), 0, 12);

  const startU = STRIPED_REBOUND_START_U;
  const endU = 0.78;
  if (prog < 0.86 || u < startU || u >= endU || maxCount === 0) return [];

  const localT = clamp((u - startU) / (endU - startU), 0, 1);
  const ease = 1 - Math.pow(1 - localT, 2.3);
  const fade = Math.pow(1 - localT, 1.35) * Math.min(1, localT * 7.5);
  if (fade <= 0.03) return [];

  const out: StripedImpactArcParticle[] = [];
  for (let i = 0; i < maxCount; i++) {
    const spreadFrac = maxCount === 1 ? 0 : (i / (maxCount - 1)) * 2 - 1;
    const h = Math.abs(Math.sin(seed * 23.17 + (i + 1) * 53.91) * 29431.7) % 1;
    const angle = spreadFrac * 1.18 + (h - 0.5) * 0.18;
    const speed = cellSize * (0.72 + 0.68 * (0.4 + 0.6 * h));
    const dist = ease * speed;
    const inwardPx = Math.cos(angle) * dist;
    const lateralPx = Math.sin(angle) * dist;
    const alpha = clamp(fade * (0.68 + 0.32 * h), 0, 1);
    out.push({
      inwardPx,
      lateralPx,
      angle,
      trailLen: Math.max(2, cellSize * (0.12 + 0.18 * (1 - localT)) * (0.6 + 0.5 * h)),
      radius: Math.max(2.0, cellSize * (0.048 + 0.032 * h) * (1 - localT * 0.42)),
      alpha,
      kind: i % 2 === 0 ? 'shard' : 'mote',
    });
  }

  return out;
}

export interface StripedLaunchParticleSpec {
  /** Velocity along primary blast axis (signed per pair side in emitter). */
  alongSpeed: number;
  /** Velocity perpendicular to primary blast axis. */
  perpSpeed: number;
  /** Particle base size in pixels. */
  size: number;
  /** Lifetime in seconds. */
  life: number;
  /** Spawn delay in seconds. */
  delay: number;
  /** Gravity factor relative to cellSize. */
  gravityFactor: number;
  /** Drag damping per frame. */
  drag: number;
  /** Color slot picked from candy palette in emitter. */
  colorRole: 'glow' | 'light' | 'main' | 'pearl';
  /** Particle kind compatible with GameVfxState. */
  kind: 'lightning-spark' | 'sugar-crystal' | 'confetti-ribbon' | 'glow-ember' | 'star-burst';
}

/**
 * Pure multi-tier symmetric origin burst choreography for a launching striped candy.
 * Every entry represents a balanced +/- axis pair so both arms stay symmetrical.
 */
export function computeStripedLaunchFan(
  cellSizeRaw: number,
  full: boolean,
): StripedLaunchParticleSpec[] {
  const cell = clamp(finiteOr(cellSizeRaw, 56), 16, 160);
  const tier: StripedLaunchParticleSpec[] = [
    // High-speed inner needle darts slicing out immediately behind the comet head
    {
      alongSpeed: cell * 8.4,
      perpSpeed: cell * 1.15,
      size: cell * 0.115,
      life: 0.34,
      delay: 0,
      gravityFactor: 0.3,
      drag: 0.91,
      colorRole: 'pearl',
      kind: 'lightning-spark',
    },
    // Mid-speed faceted sugar crystal shards fanning off the launch rim
    {
      alongSpeed: cell * 6.2,
      perpSpeed: cell * -2.2,
      size: cell * 0.125,
      life: 0.42,
      delay: 0.01,
      gravityFactor: 1.15,
      drag: 0.92,
      colorRole: 'light',
      kind: 'sugar-crystal',
    },
  ];

  if (full) {
    tier.push(
      // Curled candy-foil ribbon streamers sweeping wide with air drag
      {
        alongSpeed: cell * 5.1,
        perpSpeed: cell * 2.8,
        size: cell * 0.13,
        life: 0.46,
        delay: 0.018,
        gravityFactor: 2.0,
        drag: 0.91,
        colorRole: 'glow',
        kind: 'confetti-ribbon',
      },
      {
        alongSpeed: cell * 7.1,
        perpSpeed: cell * -0.9,
        size: cell * 0.105,
        life: 0.38,
        delay: 0.008,
        gravityFactor: 0.5,
        drag: 0.925,
        colorRole: 'glow',
        kind: 'glow-ember',
      },
    );
  }

  return tier;
}

