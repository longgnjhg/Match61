import type { CandyColor, ObstacleType, SpecialType } from './types';
import { STRIPED_COMET_ARRIVAL_U } from './stripedEffects';

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

export interface BounceSquashState {
  scaleX: number;
  scaleY: number;
  active: boolean;
}

/**
 * Computes a brief elastic impact squash right after a droplet/shard bounces off the board floor or rails.
 */
export function computeFloorBounceSquash(timeSinceBounceRaw: number): BounceSquashState {
  const t = Number.isFinite(timeSinceBounceRaw) ? timeSinceBounceRaw : -1;
  if (t < 0 || t >= 0.16) {
    return { scaleX: 1, scaleY: 1, active: false };
  }
  const u = clamp(t / 0.16, 0, 1);
  const wave = Math.sin(u * Math.PI * 1.5) * Math.pow(1 - u, 1.4);
  const scaleX = clamp(1 + wave * 0.34, 0.78, 1.38);
  const scaleY = clamp(1 / scaleX, 0.72, 1.28);
  return { scaleX, scaleY, active: true };
}

/** Progress through the hammer animation at which the head meets the candy. */
export const HAMMER_STRIKE_PROGRESS = 0.44;
export const HAMMER_DURATION = 0.48;
/** Seconds from the tap to contact: the board and the smash effects wait this long. */
export const HAMMER_STRIKE_DELAY = HAMMER_STRIKE_PROGRESS * HAMMER_DURATION;

export interface HammerPracticalState {
  /** Whether the curved swing motion-smear arc should be drawn. */
  showSwingArc: boolean;
  arcStartAngle: number;
  arcEndAngle: number;
  arcAlpha: number;
  /** Normalized impact flash envelope peaking right as the hammer strikes the candy. */
  impactFlash: number;
  /** Expanding ground shockwave radius ratio at the strike zone. */
  craterRingScale: number;
  craterRingAlpha: number;
}

/**
 * Pure animation envelope for the Lollipop Hammer's practical swing-smear arc and impact crater flash,
 * synced precisely to the 0.32..0.52 downward smash phase.
 */
export function computeHammerPracticalState(uRaw: number): HammerPracticalState {
  const u = clamp(uRaw, 0, 1);
  const showSwingArc = u >= 0.3 && u <= 0.58;
  const arcU = showSwingArc ? clamp((u - 0.3) / 0.28, 0, 1) : 0;
  const arcAlpha = showSwingArc ? Math.sin(arcU * Math.PI) * 0.84 : 0;
  const arcStartAngle = -1.25 + arcU * 0.35;
  const arcEndAngle = 0.55 - (1 - arcU) * 0.75;

  const impactStart = HAMMER_STRIKE_PROGRESS;
  const impactDur = 0.34;
  const impU = u >= impactStart ? clamp((u - impactStart) / impactDur, 0, 1) : -1;
  const impactFlash = impU >= 0 && impU < 0.6 ? Math.pow(1 - impU / 0.6, 1.6) : 0;
  const craterRingScale = impU >= 0 ? 0.22 + (1 - Math.pow(1 - impU, 2.3)) * 0.88 : 0;
  const craterRingAlpha = impU >= 0 ? Math.pow(1 - impU, 1.45) * 0.92 : 0;

  return {
    showSwingArc,
    arcStartAngle,
    arcEndAngle,
    arcAlpha,
    impactFlash,
    craterRingScale,
    craterRingAlpha,
  };
}

export interface ObstaclePracticalProfile {
  /** Whether hitting this obstacle puffs a stylized powder/frosting cloudlet. */
  emitPowderPuff: boolean;
  puffColors: readonly string[];
  /** Whether hitting this obstacle releases hard glazed shard splinters. */
  emitHardShards: boolean;
  shardColors: readonly string[];
  /** Physical bounce restitution off board floor/rails. */
  restitution: number;
}

const DEFAULT_PRACTICAL_PROFILE: ObstaclePracticalProfile = {
  emitPowderPuff: false,
  puffColors: ['#ffffff', '#fdf2f8'],
  emitHardShards: true,
  shardColors: ['#ffffff', '#e0f2fe', '#c4b5fd'],
  restitution: 0.42,
};

const OBSTACLE_PRACTICAL_PROFILES: Record<ObstacleType, ObstaclePracticalProfile> = {
  icing: {
    emitPowderPuff: true,
    puffColors: ['#ffffff', '#fdf2f8', '#fbcfe8'],
    emitHardShards: false,
    shardColors: ['#ffffff', '#f9a8d4'],
    restitution: 0.26,
  },
  nougat: {
    emitPowderPuff: true,
    puffColors: ['#faf5ff', '#e9d5ff', '#f3e8ff'],
    emitHardShards: false,
    shardColors: ['#d8b4fe', '#c084fc'],
    restitution: 0.3,
  },
  meringue: {
    emitPowderPuff: true,
    puffColors: ['#ecfdf5', '#d1fae5', '#ffffff'],
    emitHardShards: false,
    shardColors: ['#a7f3d0', '#34d399'],
    restitution: 0.24,
  },
  cupcake: {
    emitPowderPuff: true,
    puffColors: ['#fdf2f8', '#fef3c7', '#fbcfe8'],
    emitHardShards: false,
    shardColors: ['#f472b6', '#2dd4bf'],
    restitution: 0.28,
  },
  truffle: {
    emitPowderPuff: true,
    puffColors: ['#fef3c7', '#fde68a', '#d97706'],
    emitHardShards: true,
    shardColors: ['#451a03', '#78350f', '#facc15'],
    restitution: 0.34,
  },
  chocolate: {
    emitPowderPuff: false,
    puffColors: ['#78350f', '#b45309'],
    emitHardShards: true,
    shardColors: ['#3b1204', '#5c210a', '#92400e', '#fbbf24'],
    restitution: 0.38,
  },
  peppermint: {
    emitPowderPuff: false,
    puffColors: ['#fff1f2', '#ffffff'],
    emitHardShards: true,
    shardColors: ['#ffffff', '#fee2e2', '#ef4444', '#dc2626'],
    restitution: 0.52,
  },
  crystal: {
    emitPowderPuff: false,
    puffColors: ['#f5f3ff', '#ddd6fe'],
    emitHardShards: true,
    shardColors: ['#f5f3ff', '#c4b5fd', '#8b5cf6', '#38bdf8'],
    restitution: 0.56,
  },
  ice: {
    emitPowderPuff: true,
    puffColors: ['#f0f9ff', '#e0f2fe', '#bae6fd'],
    emitHardShards: true,
    shardColors: ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8'],
    restitution: 0.54,
  },
  glaze: {
    emitPowderPuff: false,
    puffColors: ['#eef2ff', '#c7d2fe'],
    emitHardShards: true,
    shardColors: ['#e0e7ff', '#818cf8', '#4f46e5', '#38bdf8'],
    restitution: 0.48,
  },
  cage: {
    emitPowderPuff: false,
    puffColors: ['#e2e8f0', '#94a3b8'],
    emitHardShards: true,
    shardColors: ['#1e293b', '#334155', '#94a3b8', '#fde047'],
    restitution: 0.5,
  },
  jam: {
    emitPowderPuff: false,
    puffColors: ['#ffe4e6', '#fda4af'],
    emitHardShards: false,
    shardColors: ['#be123c', '#fb7185'],
    restitution: 0.36,
  },
  bubblegum: {
    emitPowderPuff: false,
    puffColors: ['#fdf2f8', '#fbcfe8'],
    emitHardShards: false,
    shardColors: ['#ec4899', '#f9a8d4'],
    restitution: 0.44,
  },
  soda: {
    emitPowderPuff: false,
    puffColors: ['#ecfeff', '#a5f3fc'],
    emitHardShards: false,
    shardColors: ['#22d3ee', '#cffafe'],
    restitution: 0.4,
  },
};

export function computeObstaclePracticalProfile(obstacle: ObstacleType): ObstaclePracticalProfile {
  return OBSTACLE_PRACTICAL_PROFILES[obstacle] ?? DEFAULT_PRACTICAL_PROFILE;
}

export interface PoppingRimBurstState {
  active: boolean;
  /** Fracture crack ticks snapping outward right as the glazed shell ruptures. */
  crackAlpha: number;
  crackInnerRatio: number;
  crackOuterRatio: number;
  /** Magnetic forge pull filament intensity when imploding into a special candy. */
  forgePullAlpha: number;
}

/**
 * Pure animation envelope for a popping candy's brittle fracture ticks at rupture and magnetic forge pull filaments.
 */
export function computePoppingRimBurst(
  uRaw: number,
  isImploding: boolean,
): PoppingRimBurstState {
  const u = clamp(uRaw, 0, 1);
  if (isImploding) {
    const pullAlpha = u < 0.1 || u > 0.88 ? 0 : Math.sin(clamp((u - 0.1) / 0.78, 0, 1) * Math.PI);
    return {
      active: pullAlpha > 0.02,
      crackAlpha: 0,
      crackInnerRatio: 0,
      crackOuterRatio: 0,
      forgePullAlpha: clamp(pullAlpha * 0.92, 0, 0.95),
    };
  }

  const crackActive = u >= 0.3 && u <= 0.6;
  const crackU = crackActive ? clamp((u - 0.3) / 0.3, 0, 1) : 0;
  const crackAlpha = crackActive ? Math.sin(crackU * Math.PI) * 0.94 : 0;

  return {
    active: crackAlpha > 0.02,
    crackAlpha,
    crackInnerRatio: 0.32 + crackU * 0.16,
    crackOuterRatio: 0.48 + crackU * 0.24,
    forgePullAlpha: 0,
  };
}

export interface LandingContactRippleState {
  ringRxRatio: number;
  ringRyRatio: number;
  ringAlpha: number;
  flashAlpha: number;
  flashScale: number;
}

/**
 * Pure animation state for the expanding touchdown shockwave ellipse and specular
 * contact glint emitted when a falling candy lands on the board.
 */
export function computeLandingContactRipple(
  uRaw: number,
  intensityRaw: number,
): LandingContactRippleState {
  const u = clamp(uRaw, 0, 1);
  const intensity = clamp(intensityRaw, 0.15, 1.25);
  const easeOut = 1 - Math.pow(1 - u, 2.4);
  const ringAlpha = u < 0.78 ? Math.pow(1 - u / 0.78, 1.35) * 0.85 * Math.min(1, intensity) : 0;
  const flashAlpha = u < 0.36 ? Math.pow(1 - u / 0.36, 1.5) * 0.92 * Math.min(1, intensity) : 0;
  return {
    ringRxRatio: 0.22 + easeOut * 0.36 * Math.min(1.15, 0.75 + intensity * 0.35),
    ringRyRatio: (0.065 + easeOut * 0.09) * (1 - u * 0.45),
    ringAlpha,
    flashAlpha,
    flashScale: 0.65 + (1 - clamp(u / 0.36, 0, 1)) * 0.75,
  };
}

export interface SwapCrossingGlintState {
  active: boolean;
  alpha: number;
  ringRadiusRatio: number;
  starRadiusRatio: number;
  rotation: number;
}

/**
 * Synchronized mid-crossing kinetic glint burst that flashes right as two swapped
 * candies pass each other at u ≈ 0.5.
 */
export function computeSwapCrossingGlint(
  uRaw: number,
  isCombo = false,
): SwapCrossingGlintState {
  const u = clamp(uRaw, 0, 1);
  if (u < 0.3 || u > 0.72) {
    return { active: false, alpha: 0, ringRadiusRatio: 0, starRadiusRatio: 0, rotation: 0 };
  }
  const localU = clamp((u - 0.3) / 0.42, 0, 1);
  const env = Math.sin(localU * Math.PI);
  const boost = isCombo ? 1.28 : 1;
  return {
    active: env > 0.03,
    alpha: clamp(env * (isCombo ? 0.96 : 0.82), 0, 1),
    ringRadiusRatio: (0.14 + localU * 0.3) * boost,
    starRadiusRatio: (0.12 + env * 0.16) * boost,
    rotation: localU * 1.45,
  };
}

export interface HammerHeadDeformState {
  scaleX: number;
  scaleY: number;
}

/**
 * Expressive 12-principles squash-and-stretch deformation for the Lollipop Hammer:
 * anticipation coil on wind-up, directional stretch during smash, and juicy impact squash on strike.
 */
export function computeHammerHeadDeform(uRaw: number): HammerHeadDeformState {
  const u = clamp(uRaw, 0, 1);
  if (u < 0.32) {
    // Wind-up anticipation coil
    const k = u / 0.32;
    const coil = Math.sin(k * Math.PI * 0.5) * 0.1;
    return { scaleX: 1 - coil * 0.65, scaleY: 1 + coil };
  }
  if (u < 0.46) {
    // Fast downward swing stretch
    const k = (u - 0.32) / 0.14;
    const stretch = Math.sin(k * Math.PI) * 0.18;
    return { scaleX: 1 - stretch * 0.62, scaleY: 1 + stretch };
  }
  if (u < 0.72) {
    // Impact squash & damped elastic rebound
    const k = (u - 0.46) / 0.26;
    const wave = Math.cos(k * Math.PI * 1.75) * Math.pow(1 - k, 1.35);
    const scaleX = clamp(1 + wave * 0.28, 0.78, 1.32);
    const scaleY = clamp(1 / scaleX, 0.75, 1.28);
    return { scaleX, scaleY };
  }
  return { scaleX: 1, scaleY: 1 };
}

export interface UfoPracticalState {
  /** Thruster plasma flame length multiplier [0.7..1.35] with high-frequency flicker. */
  thrusterFlameScale: number;
  /** Thruster glow alpha. */
  thrusterAlpha: number;
  /** Tractor beam descending scanline normalized positions [0..1] along the beam cone. */
  scanlinePositions: readonly [number, number, number];
}

/**
 * Animated practical VFX state for the Candy UFO's dual plasma thrusters and
 * descending tractor-beam scanline rings.
 */
export function computeUfoPracticalState(uRaw: number, timeRaw: number): UfoPracticalState {
  const u = clamp(uRaw, 0, 1);
  const t = Number.isFinite(timeRaw) ? timeRaw : 0;
  const flicker = 0.86 + 0.22 * Math.sin(t * 42 + u * 18) + 0.12 * Math.cos(t * 67);
  const edgeFade = u < 0.08 ? u / 0.08 : u > 0.9 ? (1 - u) / 0.1 : 1;
  const base = ((t * 2.4 + u * 3) % 1 + 1) % 1;
  return {
    thrusterFlameScale: clamp(flicker, 0.65, 1.35),
    thrusterAlpha: clamp(edgeFade * (0.72 + 0.2 * Math.sin(t * 31)), 0, 0.96),
    scanlinePositions: [base, (base + 1 / 3) % 1, (base + 2 / 3) % 1],
  };
}

/** Signature rainbow-electric palette shared by Magic Wand, Color Bomb, and Striped Wand effects. */
export const MAGIC_WAND_PRISM_PALETTE = [
  '#00f5ff',
  '#f472b6',
  '#facc15',
  '#a855f7',
  '#39ff88',
  '#38bdf8',
] as const;

const CANDY_HUE_BIAS: Record<CandyColor, number> = {
  red: 348,
  orange: 28,
  yellow: 52,
  green: 138,
  blue: 196,
  purple: 282,
};

/**
 * Computes a deterministic Magic Wand rainbow hue offset for a lightning bolt or striped arm.
 * Preserves a subtle initial hue bias from the candy color while preserving the full rainbow sweep.
 */
export function computeMagicWandHueOffset(candyColor?: CandyColor, indexRaw = 0): number {
  const idx = Number.isFinite(indexRaw) ? Math.trunc(indexRaw) : 0;
  const base = candyColor ? CANDY_HUE_BIAS[candyColor] : 0;
  return (((base + idx * 52) % 360) + 360) % 360;
}

export interface MagicWandStripedArmSpec {
  dir: -1 | 1;
  startX: number;
  startY: number;
  tipX: number;
  tipY: number;
  edgeX: number;
  edgeY: number;
  length: number;
  hueOffset: number;
  seed: number;
  active: boolean;
}

/**
 * Computes the two bidirectional Magic Wand lightning arms (left/right or up/down)
 * swept outward from a Striped Candy origin to opposite board rims.
 */
export function computeMagicWandStripedArms(
  originXRaw: number,
  originYRaw: number,
  startXRaw: number,
  endXRaw: number,
  startYRaw: number,
  endYRaw: number,
  orientation: 'h' | 'v',
  sweepRaw: number,
  seedRaw: number,
  candyColor?: CandyColor,
): readonly [MagicWandStripedArmSpec, MagicWandStripedArmSpec] {
  const ox = Number.isFinite(originXRaw) ? originXRaw : 0;
  const oy = Number.isFinite(originYRaw) ? originYRaw : 0;
  const sx = Number.isFinite(startXRaw) ? startXRaw : ox;
  const ex = Number.isFinite(endXRaw) ? endXRaw : ox;
  const sy = Number.isFinite(startYRaw) ? startYRaw : oy;
  const ey = Number.isFinite(endYRaw) ? endYRaw : oy;
  const sweep = clamp(sweepRaw, 0, 1);
  const seed = Number.isFinite(seedRaw) ? seedRaw : 1;

  const negEdgeX = orientation === 'h' ? sx : ox;
  const negEdgeY = orientation === 'h' ? oy : sy;
  const posEdgeX = orientation === 'h' ? ex : ox;
  const posEdgeY = orientation === 'h' ? oy : ey;

  const makeArm = (dir: -1 | 1, edgeX: number, edgeY: number, idx: number): MagicWandStripedArmSpec => {
    const tipX = ox + (edgeX - ox) * sweep;
    const tipY = oy + (edgeY - oy) * sweep;
    const length = Math.hypot(tipX - ox, tipY - oy);
    return {
      dir,
      startX: ox,
      startY: oy,
      tipX,
      tipY,
      edgeX,
      edgeY,
      length,
      hueOffset: computeMagicWandHueOffset(candyColor, idx * 2),
      seed: seed + (dir < 0 ? 7.3 : 21.9),
      active: length > 4,
    };
  };

  return [
    makeArm(-1, negEdgeX, negEdgeY, 0),
    makeArm(1, posEdgeX, posEdgeY, 1),
  ];
}

/**
 * Evenly selects up to `maxNovas` target indices so Color Bomb detonations unleash
 * Magic Wand shockwave novas across the board without visual overcrowding.
 */
export function selectMagicWandNovaIndices(totalTargetsRaw: number, maxNovasRaw = 6): number[] {
  const total = Number.isFinite(totalTargetsRaw) ? Math.max(0, Math.trunc(totalTargetsRaw)) : 0;
  const maxNovas = Number.isFinite(maxNovasRaw) ? Math.max(0, Math.trunc(maxNovasRaw)) : 0;
  if (total === 0 || maxNovas === 0) return [];
  if (total <= maxNovas) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const out: number[] = [];
  for (let i = 0; i < maxNovas; i++) {
    out.push(Math.floor((i * total) / maxNovas));
  }
  return out;
}

export interface StripedCellStrikeNode {
  cellIndex: number;
  distance: number;
  /** Peak brightness envelope [0..1] right as the lightning wavefront passes this cell. */
  alpha: number;
  /** Expanding mini electric ring radius multiplier [0.18..0.52] of cellSize. */
  ringRadiusRatio: number;
  /** Starburst glint scale multiplier [0..1]. */
  starScale: number;
  /** Rotation angle in radians. */
  spin: number;
}

/**
 * Computes sequential cell-by-cell electric ignition nodes racing outward from a Striped Candy
 * origin as the twin Magic Wand lightning bolts sweep through the row or column.
 */
export function computeStripedCellStrikeNodes(
  originIdxRaw: number,
  totalCellsRaw: number,
  uRaw: number,
  sweepRaw: number,
): StripedCellStrikeNode[] {
  const total = Number.isFinite(totalCellsRaw) ? Math.max(0, Math.min(24, Math.trunc(totalCellsRaw))) : 0;
  if (total === 0) return [];
  const originIdx = clamp(Number.isFinite(originIdxRaw) ? Math.trunc(originIdxRaw) : 0, 0, total - 1);
  const u = clamp(uRaw, 0, 1);
  const sweep = clamp(sweepRaw, 0, 1);
  const maxDist = Math.max(1, originIdx, total - 1 - originIdx);
  const reachedDist = sweep * (maxDist + 0.5);

  const nodes: StripedCellStrikeNode[] = [];
  for (let idx = 0; idx < total; idx++) {
    const dist = Math.abs(idx - originIdx);
    if (dist === 0 || dist > reachedDist + 0.15) continue;
    const arriveU = (dist / maxDist) * 0.2;
    const localU = clamp((u - arriveU) / 0.36, 0, 1);
    if (localU <= 0 || localU >= 1) continue;
    const pop = localU < 0.2 ? localU / 0.2 : Math.pow(1 - (localU - 0.2) / 0.8, 1.35);
    const alpha = clamp(pop * 0.94, 0, 1);
    if (alpha <= 0.03) continue;
    nodes.push({
      cellIndex: idx,
      distance: dist,
      alpha,
      ringRadiusRatio: 0.16 + localU * 0.34,
      starScale: 0.45 + pop * 0.65,
      spin: dist * 0.65 + localU * 2.1,
    });
  }
  return nodes;
}

export interface StripedSideFork {
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  hueShift: number;
  alpha: number;
}

/**
 * Computes short high-voltage side-fork lightning spurs snapping off a Striped Candy arm
 * into the cleared row/column corridor margins (bounded strictly inside +/-0.42 * cellSize).
 */
export function computeStripedSideForks(
  startXRaw: number,
  startYRaw: number,
  tipXRaw: number,
  tipYRaw: number,
  cellSizeRaw: number,
  timeSecRaw: number,
  seedRaw: number,
  countRaw = 4,
): StripedSideFork[] {
  const sx = Number.isFinite(startXRaw) ? startXRaw : 0;
  const sy = Number.isFinite(startYRaw) ? startYRaw : 0;
  const tx = Number.isFinite(tipXRaw) ? tipXRaw : sx;
  const ty = Number.isFinite(tipYRaw) ? tipYRaw : sy;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 16, 160);
  const timeSec = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
  const seed = Number.isFinite(seedRaw) ? seedRaw : 1;
  const count = Math.max(0, Math.min(8, Math.trunc(Number.isFinite(countRaw) ? countRaw : 4)));

  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.hypot(dx, dy);
  if (len < cellSize * 0.55 || count === 0) return [];

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const maxPerp = cellSize * 0.42;
  const bucket = Math.floor(timeSec * 20);

  const hash = (a: number, b: number) => {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return (h - Math.floor(h)) * 2 - 1;
  };

  const forks: StripedSideFork[] = [];
  for (let i = 0; i < count; i++) {
    const t = clamp((i + 0.55) / (count + 0.35) + hash(seed + bucket * 0.17, i * 4.1) * 0.08, 0.12, 0.92);
    const side = i % 2 === 0 ? 1 : -1;
    const p0x = sx + dx * t;
    const p0y = sy + dy * t;
    const reachPerp = clamp(maxPerp * (0.58 + 0.42 * Math.abs(hash(seed * 1.9, i * 2.7 + bucket * 0.13))), 4, maxPerp);
    const forwardDrift = cellSize * (0.16 + 0.16 * Math.abs(hash(seed * 0.7, i * 5.3 + bucket * 0.11)));
    const kink = hash(seed * 2.3 + i, bucket * 0.23) * cellSize * 0.12;
    const p1x = p0x + ux * (forwardDrift * 0.48) + px * (side * reachPerp * 0.56 + kink);
    const p1y = p0y + uy * (forwardDrift * 0.48) + py * (side * reachPerp * 0.56 + kink);
    const p2x = p0x + ux * forwardDrift + px * (side * reachPerp);
    const p2y = p0y + uy * forwardDrift + py * (side * reachPerp);
    forks.push({
      p0x,
      p0y,
      p1x,
      p1y,
      p2x,
      p2y,
      hueShift: i * 68,
      alpha: 0.62 + 0.34 * Math.abs(hash(seed + i * 3.1, bucket * 0.19)),
    });
  }
  return forks;
}

export interface StripedOriginFlareSpec {
  axisHalfLen: number;
  perpHalfWidth: number;
  needleReach: number;
  alpha: number;
}

/**
 * Computes the axis-elongated directional plasma diamond flare at a Striped Candy origin
 * so horizontal vs vertical blast direction reads instantaneously on ignition.
 */
export function computeStripedOriginFlareSpec(
  uRaw: number,
  cellSizeRaw: number,
): StripedOriginFlareSpec {
  const u = clamp(uRaw, 0, 1);
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 16, 160);
  const pulse = u < 0.14 ? 0.55 + (u / 0.14) * 0.45 : Math.pow(1 - (u - 0.14) / 0.86, 1.3);
  const expand = 0.68 + 0.52 * Math.min(1, u / 0.25);
  return {
    axisHalfLen: cellSize * 0.92 * expand,
    perpHalfWidth: cellSize * 0.2 * (0.7 + 0.3 * pulse),
    needleReach: cellSize * (0.48 + 0.38 * Math.min(1, u / 0.22)),
    alpha: clamp(pulse, 0, 1),
  };
}

export interface StripedCorridorSparkle {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  rotation: number;
  hueShift: number;
}

/**
 * Computes deterministic Magic Wand fairy-dust sparkles twinkling along the outer margins
 * of a Striped Candy corridor (+/-0.28..0.42 * cellSize) so they remain crisp around candies
 * while backlighting items and linger into the beam afterglow.
 */
export function computeStripedCorridorSparkles(
  startXRaw: number,
  startYRaw: number,
  tipXRaw: number,
  tipYRaw: number,
  cellSizeRaw: number,
  uRaw: number,
  timeSecRaw: number,
  seedRaw: number,
  countRaw = 7,
): StripedCorridorSparkle[] {
  const sx = Number.isFinite(startXRaw) ? startXRaw : 0;
  const sy = Number.isFinite(startYRaw) ? startYRaw : 0;
  const tx = Number.isFinite(tipXRaw) ? tipXRaw : sx;
  const ty = Number.isFinite(tipYRaw) ? tipYRaw : sy;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 16, 160);
  const u = clamp(uRaw, 0, 1);
  const timeSec = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
  const seed = Number.isFinite(seedRaw) ? seedRaw : 1;
  const count = Math.max(0, Math.min(12, Math.trunc(Number.isFinite(countRaw) ? countRaw : 7)));

  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.hypot(dx, dy);
  if (len < cellSize * 0.45 || count === 0) return [];

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const hash = (a: number, b: number) => {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };

  const out: StripedCorridorSparkle[] = [];
  for (let i = 0; i < count; i++) {
    const h1 = hash(seed + i * 3.17, 1.7);
    const h2 = hash(seed * 1.41, i * 5.91);
    const h3 = hash(seed * 2.13 + i, 9.2);
    const axialT = clamp((i + 0.35 + h1 * 0.5) / (count + 0.2), 0.08, 0.95);
    const side = i % 2 === 0 ? 1 : -1;
    const perpDist = cellSize * (0.27 + h2 * 0.15);
    const drift = u * cellSize * 0.16;
    const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 18 + i * 2.4 + h3 * 6.28);
    const fadeEnv = u < 0.12 ? u / 0.12 : Math.max(0, 1 - Math.pow((u - 0.12) / 0.88, 1.35));
    const alpha = clamp(fadeEnv * twinkle * 0.95, 0, 1);
    if (alpha <= 0.04) continue;
    out.push({
      x: sx + dx * axialT + ux * drift * 0.35 + px * side * perpDist,
      y: sy + dy * axialT + uy * drift * 0.35 + py * side * perpDist,
      radius: cellSize * (0.11 + h3 * 0.09) * (0.65 + 0.45 * twinkle),
      alpha,
      rotation: timeSec * (side * 2.4) + h1 * Math.PI,
      hueShift: i * 54 + h2 * 40,
    });
  }
  return out;
}

export interface StripedActiveSpanBounds {
  minIdx: number;
  maxIdx: number;
  startPx: number;
  endPx: number;
}

/**
 * Computes exact pixel sweep bounds along the active tiles of a row or column so
 * shaped boards sweep cleanly between their real active endpoints without touching cutouts or borders.
 */
export function computeStripedActiveSpanBounds(
  minIdxRaw: number,
  maxIdxRaw: number,
  totalCellsRaw: number,
  originPxRaw: number,
  cellSizeRaw: number,
): StripedActiveSpanBounds {
  const total = Number.isFinite(totalCellsRaw) ? Math.max(1, Math.trunc(totalCellsRaw)) : 1;
  const minIdx = clamp(Number.isFinite(minIdxRaw) ? Math.trunc(minIdxRaw) : 0, 0, total - 1);
  const maxIdx = clamp(Number.isFinite(maxIdxRaw) ? Math.trunc(maxIdxRaw) : total - 1, minIdx, total - 1);
  const originPx = Number.isFinite(originPxRaw) ? originPxRaw : 0;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 8, 200);
  const rimInset = Math.min(3, cellSize * 0.05);
  return {
    minIdx,
    maxIdx,
    startPx: originPx + minIdx * cellSize + rimInset,
    endPx: originPx + (maxIdx + 1) * cellSize - rimInset,
  };
}

export interface MatchBoltSegment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  length: number;
}

/**
 * Builds clean deduplicated edges connecting matched item centers so lightning bolts
 * link orthogonal neighbor candies (including L-shape, T-shape, and 2x2 matches) without
 * diagonal jumps, falling back to sequential spans if points are non-adjacent.
 */
export function buildMatchBoltSegments(
  points: ReadonlyArray<{ x: number; y: number }>,
  cellSizeRaw: number,
): MatchBoltSegment[] {
  if (!points || points.length < 2) return [];
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 12, 200);
  const orthoLimit = cellSize * 1.28;
  const segments: MatchBoltSegment[] = [];
  const seen = new Set<string>();
  const connected = new Set<number>();

  const pushEdge = (i: number, j: number, dist: number) => {
    const lo = Math.min(i, j);
    const hi = Math.max(i, j);
    const key = `${lo}:${hi}`;
    if (seen.has(key)) return;
    seen.add(key);
    connected.add(i);
    connected.add(j);
    segments.push({
      ax: points[i].x,
      ay: points[i].y,
      bx: points[j].x,
      by: points[j].y,
      length: dist,
    });
  };

  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) continue;
    for (let j = i + 1; j < points.length; j++) {
      const b = points[j];
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) continue;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > 1 && dist <= orthoLimit) {
        pushEdge(i, j, dist);
      }
    }
  }

  // Fallback for any disconnected or synthetic points: link each isolated node to its nearest neighbor
  if (segments.length === 0) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) {
        continue;
      }
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > 1) pushEdge(i, i + 1, dist);
    }
  } else if (connected.size < points.length) {
    for (let i = 0; i < points.length; i++) {
      if (connected.has(i)) continue;
      const a = points[i];
      if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) continue;
      let bestJ = -1;
      let bestDist = Infinity;
      for (let j = 0; j < points.length; j++) {
        if (i === j) continue;
        const b = points[j];
        if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) continue;
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d > 1 && d < bestDist) {
          bestDist = d;
          bestJ = j;
        }
      }
      if (bestJ >= 0) pushEdge(i, bestJ, bestDist);
    }
  }

  return segments;
}

export interface SugarCrushMoveFlightItem {
  stepIndex: number;
  row: number;
  col: number;
  stripedType: 'striped-h' | 'striped-v';
  fromX: number;
  fromY: number;
  ctrlX: number;
  ctrlY: number;
  toX: number;
  toY: number;
  launchDelay: number;
  flightDuration: number;
}

export interface SugarCrushFlightPlan {
  items: SugarCrushMoveFlightItem[];
  launchInterval: number;
  detonateStartDelay: number;
  detonateInterval: number;
}

/** Maximum number of objects allowed to launch from the top HUD panel onto the board. */
export const MAX_TOP_PANEL_FLYERS = 3;

/**
 * Computes the end-of-level Sugar Crush flight plan so remaining move objects
 * jump cleanly from the Moves counter HUD along parabolic arcs onto board tiles
 * (capped at MAX_TOP_PANEL_FLYERS), convert those candies into Striped Candies,
 * and then fire striped effects in sequence.
 */
export function computeSugarCrushFlightPlan(
  totalStepsRaw: number,
  fromXRaw: number,
  fromYRaw: number,
  targets: ReadonlyArray<{ row: number; col: number; x: number; y: number }>,
  cellSizeRaw: number,
): SugarCrushFlightPlan {
  const count = Math.max(
    0,
    Math.min(
      MAX_TOP_PANEL_FLYERS,
      Number.isFinite(totalStepsRaw) ? Math.trunc(totalStepsRaw) : 0,
      targets.length,
    ),
  );
  const fromX = Number.isFinite(fromXRaw) ? fromXRaw : 0;
  const fromY = Number.isFinite(fromYRaw) ? fromYRaw : 0;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 20, 160);
  const launchInterval = 0.22;
  const flightDuration = 0.72;
  const items: SugarCrushMoveFlightItem[] = [];

  for (let i = 0; i < count; i++) {
    const t = targets[i];
    const toX = Number.isFinite(t.x) ? t.x : fromX;
    const toY = Number.isFinite(t.y) ? t.y : fromY + cellSize * 2;
    const ctrl = computePanelToBoardArcControl(fromX, fromY, toX, toY, cellSize, i, count);
    const ctrlX = ctrl.ctrlX;
    const ctrlY = ctrl.ctrlY;

    items.push({
      stepIndex: i,
      row: t.row,
      col: t.col,
      stripedType: i % 2 === 0 ? 'striped-h' : 'striped-v',
      fromX,
      fromY,
      ctrlX,
      ctrlY,
      toX,
      toY,
      launchDelay: i * launchInterval,
      flightDuration,
    });
  }

  return {
    items,
    launchInterval,
    detonateStartDelay: 0.44,
    detonateInterval: 0.33,
  };
}

export interface SugarCrushBlastedCell {
  row: number;
  col: number;
  color: CandyColor;
  special: SpecialType;
}

/**
 * Collects every active candy along the row (striped-h) or column (striped-v) of a
 * detonating end-of-level striped candy so all items in the beam explode together,
 * while preserving other landed striped candies whose detonation turn hasn't come yet.
 */
export function collectSugarCrushStripedBlastCells(
  grid: ReadonlyArray<
    ReadonlyArray<{ active: boolean; candy: { color: CandyColor; special: SpecialType } | null }>
  >,
  originRowRaw: number,
  originColRaw: number,
  stripedType: 'striped-h' | 'striped-v',
  protectedKeys?: ReadonlySet<string>,
): SugarCrushBlastedCell[] {
  const rows = grid.length;
  if (rows === 0) return [];
  const cols = grid[0]?.length ?? 0;
  if (cols === 0) return [];
  const originRow = Math.trunc(Number.isFinite(originRowRaw) ? originRowRaw : 0);
  const originCol = Math.trunc(Number.isFinite(originColRaw) ? originColRaw : 0);
  if (originRow < 0 || originRow >= rows || originCol < 0 || originCol >= cols) return [];

  const blasted: SugarCrushBlastedCell[] = [];
  const tryPush = (r: number, c: number) => {
    const cell = grid[r]?.[c];
    if (!cell || !cell.active || !cell.candy) return;
    if (cell.candy.special === 'drop-target') return;
    const isOrigin = r === originRow && c === originCol;
    if (!isOrigin && protectedKeys?.has(`${r},${c}`)) return;
    blasted.push({
      row: r,
      col: c,
      color: cell.candy.color,
      special: cell.candy.special,
    });
  };

  if (stripedType === 'striped-h') {
    for (let c = 0; c < cols; c++) {
      tryPush(originRow, c);
    }
  } else {
    for (let r = 0; r < rows; r++) {
      tryPush(r, originCol);
    }
  }

  // Order radiating outward from the striped origin so origin pops first
  blasted.sort((a, b) => {
    const da = Math.abs(a.row - originRow) + Math.abs(a.col - originCol);
    const db = Math.abs(b.row - originRow) + Math.abs(b.col - originCol);
    return da - db;
  });

  return blasted;
}

export interface StripedKineticRib {
  x: number;
  y: number;
  /** Perpendicular semi-axis length (bounded strictly within +/-0.42 * cellSize). */
  halfWidth: number;
  /** Axis-aligned semi-axis length giving a crisp foreshortened plasma ring look. */
  thickness: number;
  /** Progress along arm [0..1]. */
  t: number;
  /** Visual opacity envelope [0..1]. */
  alpha: number;
  /** Hue rotation offset in degrees for prismatic shimmer. */
  hueShift: number;
}

/**
 * Computes traveling elliptical plasma ribs racing outward along a Striped Candy beam arm
 * so the blast reads with crisp directional velocity rather than a static glow.
 */
export function computeStripedKineticRibs(
  startXRaw: number,
  startYRaw: number,
  tipXRaw: number,
  tipYRaw: number,
  uRaw: number,
  cellSizeRaw: number,
  countRaw = 4,
): StripedKineticRib[] {
  const sx = Number.isFinite(startXRaw) ? startXRaw : 0;
  const sy = Number.isFinite(startYRaw) ? startYRaw : 0;
  const tx = Number.isFinite(tipXRaw) ? tipXRaw : sx;
  const ty = Number.isFinite(tipYRaw) ? tipYRaw : sy;
  const u = clamp(uRaw, 0, 1);
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 16, 160);
  const count = Math.max(0, Math.min(6, Math.trunc(Number.isFinite(countRaw) ? countRaw : 4)));

  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.hypot(dx, dy);
  if (len < cellSize * 0.45 || count === 0 || u >= 0.94) return [];

  const ribs: StripedKineticRib[] = [];
  for (let i = 0; i < count; i++) {
    const phase = (u * 2.35 + i / count) % 1;
    // Slight ease-out travel so ribs accelerate briskly from origin and flare near leading edge
    const t = clamp(0.08 + Math.pow(phase, 0.82) * 0.86, 0.08, 0.95);
    const edgeFade = Math.sin(phase * Math.PI);
    const lifeFade = Math.pow(1 - u, 0.95);
    const alpha = clamp(edgeFade * lifeFade * 0.92, 0, 1);
    if (alpha <= 0.04) continue;
    const widthFactor = 0.24 + 0.16 * (1 - t * 0.32);
    ribs.push({
      x: sx + dx * t,
      y: sy + dy * t,
      halfWidth: Math.min(cellSize * 0.41, cellSize * widthFactor),
      thickness: Math.max(2.2, cellSize * (0.068 + 0.032 * (1 - t))),
      t,
      alpha,
      hueShift: (i * 78 + phase * 60) % 360,
    });
  }
  return ribs;
}

export interface ColorBombChainLink {
  fromIdx: number;
  toIdx: number;
  distCells: number;
  seedOffset: number;
}

/**
 * Deterministically selects crisp secondary chain-lightning links connecting nearby arrived
 * Color Bomb targets so the board crackles with interconnected energy without cluttering.
 */
export function computeColorBombChainLinks(
  targets: ReadonlyArray<{ row: number; col: number }>,
  arrivedMask: ReadonlyArray<boolean>,
  maxLinksRaw = 6,
  maxDistCellsRaw = 3.3,
): ColorBombChainLink[] {
  const n = targets.length;
  const maxLinks = Math.max(0, Math.min(12, Math.trunc(Number.isFinite(maxLinksRaw) ? maxLinksRaw : 6)));
  const maxDist = clamp(Number.isFinite(maxDistCellsRaw) ? maxDistCellsRaw : 3.3, 1, 8);
  if (n < 2 || maxLinks === 0) return [];

  const candidates: ColorBombChainLink[] = [];
  for (let i = 0; i < n; i++) {
    if (!arrivedMask[i]) continue;
    const a = targets[i];
    if (!a || !Number.isFinite(a.row) || !Number.isFinite(a.col)) continue;
    for (let j = i + 1; j < n; j++) {
      if (!arrivedMask[j]) continue;
      const b = targets[j];
      if (!b || !Number.isFinite(b.row) || !Number.isFinite(b.col)) continue;
      const dist = Math.hypot(b.col - a.col, b.row - a.row);
      if (dist >= 0.9 && dist <= maxDist) {
        candidates.push({
          fromIdx: i,
          toIdx: j,
          distCells: dist,
          seedOffset: (i * 19.3 + j * 31.7) % 100,
        });
      }
    }
  }

  candidates.sort((a, b) => a.distCells - b.distCells || a.fromIdx - b.fromIdx || a.toIdx - b.toIdx);

  const selected: ColorBombChainLink[] = [];
  const degree = new Map<number, number>();
  for (const cand of candidates) {
    if (selected.length >= maxLinks) break;
    const degA = degree.get(cand.fromIdx) ?? 0;
    const degB = degree.get(cand.toIdx) ?? 0;
    if (degA >= 2 || degB >= 2) continue;
    selected.push(cand);
    degree.set(cand.fromIdx, degA + 1);
    degree.set(cand.toIdx, degB + 1);
  }
  return selected;
}

export interface PanelToBoardArcControl {
  ctrlX: number;
  ctrlY: number;
}

/**
 * Computes a quadratic Bezier control point for an item launching from a HUD panel
 * onto a game board tile:
 * - Top HUD panel (fromY <= toY): true upward parabolic jump arc peaking cleanly above fromY
 *   with straight ballistic horizontal carry (and minimal lateral nudge only on straight drops).
 * - Bottom Booster Dock (fromY > toY): graceful sweeping loft over the destination tile.
 */
export function computePanelToBoardArcControl(
  fromXRaw: number,
  fromYRaw: number,
  toXRaw: number,
  toYRaw: number,
  cellSizeRaw: number,
  indexRaw = 0,
  totalRaw = 1,
): PanelToBoardArcControl {
  const fromX = Number.isFinite(fromXRaw) ? fromXRaw : 0;
  const fromY = Number.isFinite(fromYRaw) ? fromYRaw : 0;
  const toX = Number.isFinite(toXRaw) ? toXRaw : fromX;
  const toY = Number.isFinite(toYRaw) ? toYRaw : fromY;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 20, 160);
  const index = Math.max(0, Number.isFinite(indexRaw) ? Math.trunc(indexRaw) : 0);
  const total = Math.max(1, Number.isFinite(totalRaw) ? Math.trunc(totalRaw) : 1);

  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  const fromBottomPanel = fromY > toY;

  if (!fromBottomPanel) {
    // True parabolic jump from top panel: leaps UPWARD above fromY, then falls with constant gravity.
    const dyDown = Math.max(0, dy);
    const desiredPeak = clamp(cellSize * 0.78 + dyDown * 0.08, cellSize * 0.55, cellSize * 1.18);
    const safeTopMargin = Math.max(12, cellSize * 0.22);
    const headroom = fromY > 28 ? Math.max(cellSize * 0.44, fromY - safeTopMargin) : desiredPeak;
    const peakHeight = Math.min(desiredPeak, headroom);
    // For quadratic Bezier y(u) = (1-u)^2*fromY + 2(1-u)u*ctrlY + u^2*toY with linear u,
    // lift = fromY - ctrlY satisfies peakHeight = lift^2 / (2*lift + dyDown).
    const lift = peakHeight + Math.sqrt(peakHeight * peakHeight + peakHeight * dyDown);
    const ctrlY = fromY - lift;

    // Keep horizontal travel ballistic (straight toward target) with only a slight lean on near-vertical hops
    const sideSign = index % 2 === 0 ? -1 : 1;
    const slightNudge = Math.abs(dx) < cellSize * 0.4 ? sideSign * cellSize * 0.16 : 0;
    const ctrlX = fromX + dx * 0.5 + slightNudge;

    return { ctrlX, ctrlY };
  }

  // Alternate / symmetrically fan multi-item launches from the bottom dock
  let sideSign = index % 2 === 0 ? -1 : 1;
  if (total === 1) {
    sideSign = Math.abs(dx) > cellSize * 0.35 ? (dx > 0 ? -1 : 1) : -1;
  } else if (total > 2) {
    const centered = index / Math.max(1, total - 1) - 0.5;
    sideSign = centered === 0 ? (index % 2 === 0 ? -1 : 1) : centered < 0 ? -1 : 1;
  }

  const lateralSweep = clamp(
    dist * 0.24 + cellSize * (total > 1 ? 0.95 : 0.72),
    cellSize * 0.8,
    cellSize * 2.55,
  );
  const fanBoost = total > 1 ? 0.62 + 0.22 * Math.abs((index % 3) - 1) : 0.65;
  const ctrlX = fromX + dx * 0.46 + sideSign * lateralSweep * fanBoost;
  const ctrlY =
    Math.min(fromY, toY) - clamp(dist * 0.28 + cellSize * 0.85, cellSize * 1.05, cellSize * 2.8);

  return { ctrlX, ctrlY };
}

export interface PanelToBoardFlightState {
  x: number;
  y: number;
  tangentAngle: number;
  bankRotation: number;
  scaleX: number;
  scaleY: number;
  baseScale: number;
  alpha: number;
  altitude: number;
  trailAlpha: number;
  glowIntensity: number;
}

/**
 * Computes panel-to-board flight motion:
 * - Top HUD panel (fromY <= toY): crisp, trail-free ballistic jump with constant gravity
 *   parabola, springy takeoff stretch, buoyant mid-jump apex swell, gravity plunge, and landing squash.
 * - Bottom Booster Dock (fromY > toY): expressive 4-beat swooping loft onto the board tile.
 */
export function computePanelToBoardFlightState(
  uRaw: number,
  fromXRaw: number,
  fromYRaw: number,
  ctrlXRaw: number,
  ctrlYRaw: number,
  toXRaw: number,
  toYRaw: number,
  cellSizeRaw = 56,
): PanelToBoardFlightState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const fromX = Number.isFinite(fromXRaw) ? fromXRaw : 0;
  const fromY = Number.isFinite(fromYRaw) ? fromYRaw : 0;
  const ctrlX = Number.isFinite(ctrlXRaw) ? ctrlXRaw : (fromX + (Number.isFinite(toXRaw) ? toXRaw : fromX)) * 0.5;
  const ctrlY = Number.isFinite(ctrlYRaw) ? ctrlYRaw : Math.min(fromY, Number.isFinite(toYRaw) ? toYRaw : fromY) - 48;
  const toX = Number.isFinite(toXRaw) ? toXRaw : fromX;
  const toY = Number.isFinite(toYRaw) ? toYRaw : fromY;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 20, 160);
  const isFromTopPanel = fromY <= toY;

  if (isFromTopPanel) {
    // True constant-gravity parabolic jump (linear t = u => constant vx, constant downward acceleration g)
    const t = u;
    const inv = 1 - t;
    const x = inv * inv * fromX + 2 * inv * t * ctrlX + t * t * toX;
    const y = inv * inv * fromY + 2 * inv * t * ctrlY + t * t * toY;

    const vx = 2 * inv * (ctrlX - fromX) + 2 * t * (toX - ctrlX);
    const vy = 2 * inv * (ctrlY - fromY) + 2 * t * (toY - ctrlY);
    const speed = Math.hypot(vx, vy);
    const tangentAngle = speed > 1e-4 ? Math.atan2(vy, vx) : Math.PI * 0.5;

    // Height clearance envelope for shadow & 3D hop scale
    const altitude = clamp(Math.pow(Math.sin(u * Math.PI), 0.78), 0, 1);

    // 3D jump scale: compact spring from top panel (0.58) -> heroic mid-air leap (1.34) -> 1.0 tile landing
    let baseScale: number;
    if (u < 0.18) {
      const k = u / 0.18;
      const pop = 1 - Math.pow(1 - k, 2.4);
      baseScale = 0.58 + pop * 0.58;
    } else if (u < 0.66) {
      const k = (u - 0.18) / 0.48;
      baseScale = 1.16 + Math.sin(k * Math.PI) * 0.18;
    } else {
      const k = (u - 0.66) / 0.34;
      const drop = k * k;
      baseScale = 1.16 - drop * 0.16;
    }

    // Authentic jump squash-and-stretch (area-preserving):
    // 1) Springy vertical stretch on takeoff (u < 0.28)
    // 2) Buoyant round apex hang-time (0.28..0.54)
    // 3) Vertical drop stretch under gravity (0.54..0.88)
    // 4) Snappy horizontal squash right at touchdown (u >= 0.88)
    let stretchY = 1;
    if (u < 0.28) {
      const k = u / 0.28;
      stretchY = 1 + Math.sin(k * Math.PI) * 0.2;
    } else if (u < 0.54) {
      const k = (u - 0.28) / 0.26;
      stretchY = 1 - Math.sin(k * Math.PI) * 0.05;
    } else if (u < 0.88) {
      const k = (u - 0.54) / 0.34;
      stretchY = 1 + Math.sin(k * Math.PI) * 0.12;
    } else {
      const k = (u - 0.88) / 0.12;
      stretchY = 1 - k * 0.13;
    }
    const scaleY = baseScale * stretchY;
    const scaleX = baseScale / Math.sqrt(Math.max(0.5, stretchY));

    // Playful forward hop tilt that levels smoothly for a clean upright touchdown
    const horizontalSign = Math.abs(toX - fromX) > 2 ? Math.sign(toX - fromX) : 1;
    const bankRotation = clamp(
      horizontalSign * 0.26 * Math.sin(u * Math.PI) * (1 - u * 0.72),
      -0.36,
      0.36,
    );

    const alpha = u < 0.05 ? clamp(0.45 + (u / 0.05) * 0.55, 0, 1) : 1;

    return {
      x,
      y,
      tangentAngle,
      bankRotation,
      scaleX,
      scaleY,
      baseScale,
      alpha,
      altitude,
      trailAlpha: 0,
      glowIntensity: 0,
    };
  }

  // Expressive S-weighted flight pacing for bottom-dock boosters
  const easeOutLaunch = 1 - Math.pow(1 - u, 2.35);
  const easeInOut = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const t = clamp(easeOutLaunch * 0.34 + easeInOut * 0.66, 0, 1);
  const inv = 1 - t;

  const x = inv * inv * fromX + 2 * inv * t * ctrlX + t * t * toX;
  const y = inv * inv * fromY + 2 * inv * t * ctrlY + t * t * toY;

  // Derivative along Bezier curve for tangent alignment & aerodynamic speed stretch
  const vx = 2 * inv * (ctrlX - fromX) + 2 * t * (toX - ctrlX);
  const vy = 2 * inv * (ctrlY - fromY) + 2 * t * (toY - ctrlY);
  const speed = Math.hypot(vx, vy);
  const tangentAngle = speed > 1e-4 ? Math.atan2(vy, vx) : 0;

  // Altitude curve peaks cleanly mid-flight and settles to 0 right on touchdown
  const altitude = Math.pow(Math.sin(u * Math.PI), 0.85);

  // Scale profile: crisp pop from compact HUD badge (0.52) -> heroic apex loft (1.34) -> exact board tile (1.0)
  let baseScale: number;
  if (u < 0.16) {
    const k = u / 0.16;
    const pop = 1 - Math.pow(1 - k, 2.6);
    baseScale = 0.52 + pop * 0.64;
  } else if (u < 0.68) {
    const k = (u - 0.16) / 0.52;
    baseScale = 1.16 + Math.sin(k * Math.PI) * 0.18;
  } else {
    const k = (u - 0.68) / 0.32;
    const settle = k * k * (3 - 2 * k);
    baseScale = 1.16 - settle * 0.16;
  }

  // Subtle velocity squash/stretch mid-dive + crisp pre-touchdown cushion at the very end
  const speedNorm = clamp(speed / Math.max(120, cellSize * 7.5), 0, 1);
  const diveStretch = Math.sin(u * Math.PI) * speedNorm * 0.14;
  const touchAnticipation = u > 0.9 ? ((u - 0.9) / 0.1) * 0.06 : 0;
  const scaleX = baseScale * (1 + diveStretch + touchAnticipation);
  const scaleY = baseScale * (1 - diveStretch * 0.68 - touchAnticipation * 0.85);

  // Graceful expressive banking tilt that straightens crisply to 0 rad at touchdown
  const horizontalSign = Math.abs(vx) > 2 ? Math.sign(vx) : Math.sign(toX - fromX || 1);
  const bankEnvelope = Math.sin(u * Math.PI) * (1 - Math.pow(u, 2.2));
  const bankRotation = clamp(
    horizontalSign * (0.28 + speedNorm * 0.18) * bankEnvelope,
    -0.52,
    0.52,
  );

  // Always full opacity once launched (quick 6% pop-in at panel edge, NEVER fading out before board landing!)
  const alpha = u < 0.06 ? clamp(0.35 + (u / 0.06) * 0.65, 0, 1) : 1;
  const trailAlpha = clamp(Math.sin(Math.pow(u, 0.78) * Math.PI) * 1.18, 0, 1);
  const glowIntensity = clamp(0.38 + altitude * 0.62, 0, 1);

  return {
    x,
    y,
    tangentAngle,
    bankRotation,
    scaleX,
    scaleY,
    baseScale,
    alpha,
    altitude,
    trailAlpha,
    glowIntensity,
  };
}

export interface PanelLandingReticleState {
  visible: boolean;
  ringRadius: number;
  ringAlpha: number;
  padAlpha: number;
  bracketRadius: number;
  bracketRotation: number;
  lockFlash: number;
}

/**
 * Computes the contracting target lock-on beacon drawn on the destination board tile
 * while a panel item descends toward it (u in [0.34..1.0]).
 */
export function computePanelLandingReticleState(
  uRaw: number,
  cellSizeRaw: number,
): PanelLandingReticleState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 20, 160);
  if (u < 0.34) {
    return {
      visible: false,
      ringRadius: cellSize * 0.85,
      ringAlpha: 0,
      padAlpha: 0,
      bracketRadius: cellSize * 0.68,
      bracketRotation: 0,
      lockFlash: 0,
    };
  }
  const k = clamp((u - 0.34) / 0.66, 0, 1);
  const ease = 1 - Math.pow(1 - k, 2.1);
  const fadeIn = clamp(k / 0.18, 0, 1);

  return {
    visible: true,
    ringRadius: cellSize * (0.86 - ease * 0.44),
    ringAlpha: clamp(fadeIn * (0.28 + 0.64 * k), 0, 0.95),
    padAlpha: clamp(fadeIn * (0.14 + 0.34 * Math.sin(k * Math.PI * 0.85)), 0, 0.52),
    bracketRadius: cellSize * (0.72 - ease * 0.28),
    bracketRotation: (1 - ease) * 0.62,
    lockFlash: k > 0.78 ? clamp((k - 0.78) / 0.22, 0, 1) : 0,
  };
}

export interface BoosterPanelLaunchState {
  inFlight: boolean;
  progress: number;
  x: number;
  y: number;
  scale: number;
  angleOffset: number;
  trailAlpha: number;
}

/**
 * Computes the dramatic swoop-in arc for a booster prop (Hammer / Stripe Brush)
 * launching from its bottom Booster Dock button up to the target board tile
 * during the tool's initial wind-up window (`0..flightEndU`).
 */
export function computeBoosterPanelLaunchState(
  uRaw: number,
  fromXRaw: number,
  fromYRaw: number,
  toXRaw: number,
  toYRaw: number,
  cellSizeRaw: number,
  flightEndURaw = 0.32,
): BoosterPanelLaunchState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const fromX = Number.isFinite(fromXRaw) ? fromXRaw : 0;
  const fromY = Number.isFinite(fromYRaw) ? fromYRaw : 0;
  const toX = Number.isFinite(toXRaw) ? toXRaw : fromX;
  const toY = Number.isFinite(toYRaw) ? toYRaw : fromY;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 20, 160);
  const flightEndU = clamp(Number.isFinite(flightEndURaw) ? flightEndURaw : 0.32, 0.08, 0.9);

  if (u >= flightEndU) {
    return {
      inFlight: false,
      progress: 1,
      x: toX,
      y: toY,
      scale: 1,
      angleOffset: 0,
      trailAlpha: 0,
    };
  }

  const p = clamp(u / flightEndU, 0, 1);
  // Crisp ease-out cubic swoop so the tool snaps from the dock button into its ready pose
  const t = 1 - Math.pow(1 - p, 2.65);
  const inv = 1 - t;
  const ctrl = computePanelToBoardArcControl(fromX, fromY, toX, toY, cellSize, 0, 1);

  const x = inv * inv * fromX + 2 * inv * t * ctrl.ctrlX + t * t * toX;
  const y = inv * inv * fromY + 2 * inv * t * ctrl.ctrlY + t * t * toY;
  const scale = 0.56 + 0.54 * Math.sin(p * Math.PI * 0.72) + 0.1 * p;
  const angleOffset = (1 - t) * (toX >= fromX ? -0.45 : 0.45);
  const trailAlpha = clamp(Math.sin(p * Math.PI) * 1.15, 0, 1);

  return {
    inFlight: true,
    progress: p,
    x,
    y,
    scale: clamp(scale, 0.5, 1.24),
    angleOffset,
    trailAlpha,
  };
}

export interface WrappedCandyAuraState {
  glowAlpha: number;
  frameAlpha: number;
  bracketInsetRatio: number;
  bracketArmRatio: number;
  bracketAlpha: number;
  shimmerProgress: number;
}

/**
 * Computes layered jewel-box wrapper energy aura parameters for Wrapped candies
 * so they read with the same luminous craftsmanship as Striped and Color Bomb specials.
 */
export function computeWrappedCandyAuraState(timeRaw: number): WrappedCandyAuraState {
  const t = Number.isFinite(timeRaw) ? timeRaw : 0;
  const breath = 0.5 + 0.5 * Math.sin(t * 5.6);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.8 + 0.9);
  const shimmerCycle = ((t * 0.62) % 1 + 1) % 1;
  return {
    glowAlpha: clamp(0.24 + 0.16 * breath, 0, 1),
    frameAlpha: clamp(0.46 + 0.34 * breath, 0, 1),
    bracketInsetRatio: 0.44 + 0.032 * pulse,
    bracketArmRatio: 0.155 + 0.025 * breath,
    bracketAlpha: clamp(0.62 + 0.34 * breath, 0, 1),
    shimmerProgress: shimmerCycle,
  };
}

export interface CalloutSheenState {
  active: boolean;
  progress: number;
  alpha: number;
}

/**
 * Computes a brief celebratory diagonal specular gloss sweep across combo callout plaques
 * right after they land on screen.
 */
export function computeCalloutSheenState(ageRaw: number): CalloutSheenState {
  const age = Number.isFinite(ageRaw) ? ageRaw : 0;
  const start = 0.07;
  const duration = 0.38;
  if (age < start || age > start + duration) {
    return { active: false, progress: 0, alpha: 0 };
  }
  const p = clamp((age - start) / duration, 0, 1);
  const alpha = clamp(Math.sin(p * Math.PI) * 0.58, 0, 0.65);
  return { active: alpha > 0.02, progress: p, alpha };
}

export interface StripedChevronRibbon {
  /** Distance from arm start along the beam axis in pixels. */
  distPx: number;
  /** Axial thickness (band width) in pixels. */
  bandWidth: number;
  /** Normalized progress along the arm in [0, 1]. */
  t: number;
  /** Opacity envelope in [0, 1]. */
  alpha: number;
  /** Alternates white-sugar vs candy-light ribbon highlight. */
  isPrimary: boolean;
}

/**
 * Generates crisp scrolling diagonal candy-stripe chevron bands that travel outward
 * inside a Striped Candy beam arm, giving the blast an unmistakable candy-stripe silhouette.
 */
export function computeStripedChevronRibbons(
  armLengthRaw: number,
  cellSizeRaw: number,
  uRaw: number,
  timeSecRaw: number,
): StripedChevronRibbon[] {
  const armLen = Number.isFinite(armLengthRaw) ? Math.max(0, armLengthRaw) : 0;
  const cellSize = clamp(Number.isFinite(cellSizeRaw) ? cellSizeRaw : 56, 16, 160);
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const timeSec = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
  if (armLen < cellSize * 0.3 || u >= 0.94) return [];

  const spacing = cellSize * 0.56;
  const bandWidth = Math.max(5, cellSize * 0.2);
  const scroll = ((timeSec * cellSize * 6.2 + u * cellSize * 4.5) % spacing + spacing) % spacing;
  const lifeFade = u < 0.08 ? u / 0.08 : Math.pow(1 - (u - 0.08) / 0.92, 1.12);
  const out: StripedChevronRibbon[] = [];
  const maxBands = Math.min(24, Math.ceil((armLen + spacing) / spacing));

  for (let i = -1; i < maxBands; i++) {
    const distPx = i * spacing + scroll;
    if (distPx < -bandWidth || distPx > armLen + bandWidth) continue;
    const t = clamp(distPx / Math.max(1, armLen), 0, 1);
    const tipTaper = t > 0.86 ? (1 - t) / 0.14 : 1;
    const originTaper = t < 0.08 ? t / 0.08 : 1;
    const alpha = clamp(lifeFade * (0.58 + 0.42 * tipTaper * originTaper), 0, 1);
    if (alpha <= 0.03) continue;
    out.push({
      distPx,
      bandWidth,
      t,
      alpha,
      isPrimary: ((i % 2) + 2) % 2 === 0,
    });
  }
  return out;
}

export interface StripedPinchDissolveState {
  /** Multiplier on perpendicular beam corridor width (swells on ignition, pinches cleanly to razor thread). */
  corridorPinch: number;
  /** Multiplier on bright core width. */
  corePinch: number;
  /** Opacity of the scrolling diagonal candy-stripe ribbons. */
  ribbonAlpha: number;
  /** Opacity of outer contrast framing sheath. */
  sheathAlpha: number;
  /** Normalized sparkle-breakup factor during final snap dissolve [0..1]. */
  snapPhase: number;
}

/**
 * Three-stage kinetic envelope for Striped Candy beams:
 * 1) Snappy ignition swell (0..0.12)
 * 2) High-velocity active candy-stripe lance (0.12..0.44)
 * 3) Clean pinched crystalline snap-out dissolve (0.44..1.0)
 */
export function computeStripedPinchDissolve(uRaw: number): StripedPinchDissolveState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  if (u < 0.12) {
    const p = u / 0.12;
    const ease = 1 - Math.pow(1 - p, 2.4);
    return {
      corridorPinch: 0.62 + ease * 0.46,
      corePinch: 0.72 + ease * 0.44,
      ribbonAlpha: clamp(0.4 + ease * 0.6, 0, 1),
      sheathAlpha: clamp(0.5 + ease * 0.5, 0, 1),
      snapPhase: 0,
    };
  }
  if (u < 0.44) {
    const p = (u - 0.12) / 0.32;
    const settle = Math.sin(p * Math.PI) * 0.08;
    return {
      corridorPinch: 1.08 - p * 0.12 + settle,
      corePinch: 1.16 - p * 0.18,
      ribbonAlpha: clamp(1 - p * 0.14, 0, 1),
      sheathAlpha: clamp(1 - p * 0.16, 0, 1),
      snapPhase: 0,
    };
  }
  const p = clamp((u - 0.44) / 0.56, 0, 1);
  const pinch = Math.max(0.06, Math.pow(1 - p, 1.65));
  return {
    corridorPinch: clamp(0.96 * pinch, 0.05, 1),
    corePinch: clamp(0.98 * Math.pow(1 - p, 1.25), 0.08, 1),
    ribbonAlpha: clamp(0.86 * Math.pow(1 - p, 1.45), 0, 1),
    sheathAlpha: clamp(0.84 * Math.pow(1 - p, 1.55), 0, 1),
    snapPhase: p,
  };
}

export interface StripedCrossIntersection {
  row: number;
  col: number;
  hIndex: number;
  vIndex: number;
}

/**
 * Finds simultaneous horizontal + vertical striped beams sharing the same origin cell
 * so Striped-Striped cross combos can draw a unified faceted diamond crest instead of
 * double-stacked blown-out rings.
 */
export function computeStripedCrossIntersections(
  lasers: ReadonlyArray<{ orientation: 'h' | 'v'; row: number; col: number }>,
): StripedCrossIntersection[] {
  if (!lasers || lasers.length < 2) return [];
  const seen = new Set<string>();
  const out: StripedCrossIntersection[] = [];
  for (let i = 0; i < lasers.length; i++) {
    const a = lasers[i];
    if (a.orientation !== 'h' || !Number.isFinite(a.row) || !Number.isFinite(a.col)) continue;
    const key = `${a.row},${a.col}`;
    if (seen.has(key)) continue;
    for (let j = 0; j < lasers.length; j++) {
      if (i === j) continue;
      const b = lasers[j];
      if (b.orientation === 'v' && b.row === a.row && b.col === a.col) {
        seen.add(key);
        out.push({ row: a.row, col: a.col, hIndex: i, vIndex: j });
        break;
      }
    }
  }
  return out;
}

export interface StripedProjectileState {
  /** Eased travel fraction [0..1] along each opposing arm. */
  progress: number;
  /** Whether the sculpted rocket spearhead should render on this frame. */
  visible: boolean;
  /** Uniform scale multiplier for the aerodynamic candy-striped rocket head. */
  headScale: number;
  /** Opacity [0..1] of the rocket spearhead. */
  headAlpha: number;
  /** Opacity [0..1] of the curved Mach bow-shock crescent ahead of the nose. */
  bowShockAlpha: number;
  /** Normalized afterburner wake length ratio relative to arm span. */
  wakeRatio: number;
  /** Origin launch recoil impulse [0..1] for snappy ignition pop. */
  originRecoil: number;
}

/**
 * Pure kinematic envelope for the twin foreground candy-striped rocket spearheads
 * that burst from a Striped Candy origin and carve visibly across the row or column.
 */
export function computeStripedProjectileState(uRaw: number): StripedProjectileState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const travelRaw = clamp(u / STRIPED_COMET_ARRIVAL_U, 0, 1);
  const progress = 1 - Math.pow(1 - travelRaw, 2.25);
  const visible = u < 0.44;
  const launchPop = u < 0.08 ? 0.78 + (u / 0.08) * 0.4 : 1.18 - clamp((u - 0.08) / 0.28, 0, 1) * 0.22;
  const headAlpha = u < 0.03 ? u / 0.03 : u <= 0.34 ? 1 : clamp(1 - (u - 0.34) / 0.1, 0, 1);
  const bowShockAlpha = u < 0.03 ? (u / 0.03) * 0.85 : u <= 0.33 ? 0.96 - (u - 0.03) * 0.55 : clamp(1 - (u - 0.33) / 0.08, 0, 1) * 0.75;
  const wakeRatio = clamp(0.18 + Math.sin(travelRaw * Math.PI) * 0.28, 0.14, 0.48);
  const originRecoil = u < 0.14 ? Math.sin((u / 0.14) * Math.PI) : 0;

  return {
    progress,
    visible,
    headScale: clamp(launchPop, 0.65, 1.25),
    headAlpha: clamp(headAlpha, 0, 1),
    bowShockAlpha: clamp(bowShockAlpha, 0, 1),
    wakeRatio,
    originRecoil: clamp(originRecoil, 0, 1),
  };
}

export interface StripedSliceFlash {
  cellIndex: number;
  /** Contact flash opacity [0..1], peaking the instant the rocket nose slices the tile. */
  alpha: number;
  /** Perpendicular cut-line half-span ratio relative to cellSize. */
  cutHalfRatio: number;
  /** Direction (+1 or -1) of the arm that struck this tile. */
  dir: 1 | -1;
}

/**
 * Computes crisp sequential per-tile razor-cut flashes synchronized to the foreground
 * twin rocket spearheads crossing each cell in the active row/column span.
 */
export function computeStripedSliceFlashes(
  originIdxRaw: number,
  totalCellsRaw: number,
  minIdxRaw: number,
  maxIdxRaw: number,
  projProgressRaw: number,
  uRaw: number,
): StripedSliceFlash[] {
  const total = Number.isFinite(totalCellsRaw) ? Math.max(1, Math.trunc(totalCellsRaw)) : 1;
  const originIdx = clamp(Number.isFinite(originIdxRaw) ? Math.trunc(originIdxRaw) : 0, 0, total - 1);
  const minIdx = clamp(Number.isFinite(minIdxRaw) ? Math.trunc(minIdxRaw) : 0, 0, total - 1);
  const maxIdx = clamp(Number.isFinite(maxIdxRaw) ? Math.trunc(maxIdxRaw) : total - 1, minIdx, total - 1);
  const prog = clamp(Number.isFinite(projProgressRaw) ? projProgressRaw : 0, 0, 1);
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  if (u >= 0.62) return [];

  const maxArmCells = Math.max(1, originIdx - minIdx, maxIdx - originIdx);
  const out: StripedSliceFlash[] = [];

  for (let idx = minIdx; idx <= maxIdx; idx++) {
    if (idx === originIdx) continue;
    const distCells = Math.abs(idx - originIdx);
    const armLimit = idx > originIdx ? Math.max(1, maxIdx - originIdx) : Math.max(1, originIdx - minIdx);
    const arrivalProg = distCells / Math.max(1, armLimit);
    if (prog < arrivalProg * 0.92) continue;

    // Convert arrival progress back into approximate normalized beam life u_arrive
    const arrivalU = 0.36 * (1 - Math.pow(Math.max(0, 1 - arrivalProg), 1 / 2.25));
    const localAge = Math.max(0, u - arrivalU);
    const flashWindow = 0.2 + (distCells / maxArmCells) * 0.04;
    if (localAge > flashWindow) continue;
    const localT = clamp(localAge / flashWindow, 0, 1);
    const alpha = localT < 0.16 ? localT / 0.16 : Math.pow(1 - (localT - 0.16) / 0.84, 1.55);
    if (alpha <= 0.04) continue;

    out.push({
      cellIndex: idx,
      alpha: clamp(alpha, 0, 1),
      cutHalfRatio: clamp(0.32 + Math.sin(localT * Math.PI) * 0.2, 0.22, 0.54),
      dir: idx > originIdx ? 1 : -1,
    });
  }

  return out;
}

/** Base delay (in seconds) after a Striped Candy effect launches before struck items explode. */
export const STRIPED_ITEM_EXPLOSION_DELAY = 0.2;

/** Delay (in seconds) before smoke-puff particles appear after impact. */
export const SMOKE_PUFF_DELAY = 0.3;

/** Per-cell outward stagger (in seconds) for items swept by a Striped Candy beam. */
export const STRIPED_CELL_RIPPLE_DELAY = 0.018;

/** Maximum outward ripple delay (in seconds) across a Striped Candy beam path. */
export const STRIPED_MAX_RIPPLE_DELAY = 0.09;

/**
 * Returns the explosion delay (0.2s base after striped launch + 0.018s/cell
 * outward ripple, capped at +0.09s => 0.29s max) for an item lying on any active
 * horizontal or vertical striped laser path in the same resolution batch. Uses
 * the shortest distance when hit by multiple intersecting beams.
 */
export function computeStripedItemExplosionDelay(
  row: number,
  col: number,
  lasers: ReadonlyArray<{ orientation: 'h' | 'v'; row: number; col: number }>,
): number {
  if (!Number.isFinite(row) || !Number.isFinite(col) || lasers.length === 0) return 0;
  let best = Infinity;
  for (let i = 0; i < lasers.length; i++) {
    const l = lasers[i];
    if (!Number.isFinite(l.row) || !Number.isFinite(l.col)) continue;
    if (l.orientation === 'h' && l.row === row) {
      const dist = Math.abs(col - l.col);
      const delay = STRIPED_ITEM_EXPLOSION_DELAY + Math.min(STRIPED_MAX_RIPPLE_DELAY, dist * STRIPED_CELL_RIPPLE_DELAY);
      if (delay < best) best = delay;
    } else if (l.orientation === 'v' && l.col === col) {
      const dist = Math.abs(row - l.row);
      const delay = STRIPED_ITEM_EXPLOSION_DELAY + Math.min(STRIPED_MAX_RIPPLE_DELAY, dist * STRIPED_CELL_RIPPLE_DELAY);
      if (delay < best) best = delay;
    }
  }
  return best === Infinity ? 0 : best;
}



