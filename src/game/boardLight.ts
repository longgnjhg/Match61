import { lightningTravel, POP_RELEASE } from './animation';

/**
 * Light that effects throw on the board around them. It is worked out each frame from the effects
 * already playing, so it always starts, moves and ends with them.
 *
 * It colours the tiles, and candies near a source get a bright edge on the side that faces it.
 */
export interface BoardLight {
  x: number;
  y: number;
  /** Reach along each axis. A beam lights a long, thin area. */
  rx: number;
  ry: number;
  color: string;
  /** 0 to 1. */
  power: number;
}

/** The parts of the effects state that give off light. */
export interface LightSources {
  juiceSplashes: ReadonlyArray<{ x: number; y: number; color: string; isSpecialBurst: boolean; life: number; maxLife: number }>;
  explosionBlooms: ReadonlyArray<{ x: number; y: number; radius: number; color: string; life: number; maxLife: number }>;
  lasers: ReadonlyArray<{ orientation: 'h' | 'v'; row: number; col: number; color: string; life: number; maxLife: number }>;
  colorBombNovas: ReadonlyArray<{ x: number; y: number; maxRadius: number; life: number; maxLife: number }>;
  matchBeams?: ReadonlyArray<{ centerX: number; centerY: number; color: string; isSpecialForge: boolean; life: number; maxLife: number }>;
  swapArcs?: ReadonlyArray<{ ax: number; ay: number; bx: number; by: number; glowA: string; isCombo?: boolean; life: number; maxLife: number }>;
  fishes?: ReadonlyArray<{ fromX: number; fromY: number; toX: number; toY: number; life: number; maxLife: number }>;
  lightnings?: ReadonlyArray<{ fromRow: number; fromCol: number; flightDuration: number; targets: ReadonlyArray<{ row: number; col: number }>; life: number; maxLife: number }>;
}

interface BoardArea {
  originX: number;
  originY: number;
  cellSize: number;
  boardWidth: number;
  boardHeight: number;
}

export const MAX_BOARD_LIGHTS = 24;
/** Fainter than this it costs drawing time and is barely seen. */
const FAINT = 0.03;
/** A colour bomb shines white-hot, breaking into a rainbow further out: share of its reach, and colour. */
const BOMB_LIGHTS = [[1, '#a855f7'], [0.8, '#ec4899'], [0.58, '#f59e0b'], [0.38, '#22d3ee']] as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Jumps to full, then dies away. Zero before the effect starts and once it ends. */
export function lightLevel(life: number, maxLife: number): number {
  if (!(life > 0) || !(life < maxLife)) return 0;
  const u = life / maxLife;
  return u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 1.7);
}

export function collectBoardLights(vfx: LightSources, board: BoardArea, out: BoardLight[] = []): BoardLight[] {
  out.length = 0;
  const cell = board.cellSize;
  const add = (x: number, y: number, rx: number, ry: number, color: string, power: number) => {
    if (power >= FAINT && out.length < MAX_BOARD_LIGHTS) out.push({ x, y, rx, ry, color, power });
  };
  // The widest first, so that a crowd of small ones never leaves a bomb dark
  for (const nova of vfx.colorBombNovas) {
    const reach = Math.min(nova.maxRadius, cell * 6);
    const level = lightLevel(nova.life, nova.maxLife);
    for (const [share, color] of BOMB_LIGHTS) add(nova.x, nova.y, reach * share, reach * share, color, 0.58 * level);
  }
  for (const beam of vfx.lasers) {
    const level = lightLevel(beam.life, beam.maxLife);
    // The light runs outward with the beam
    const run = 0.35 + 0.65 * clamp01(beam.life / 0.14);
    const flat = beam.orientation === 'h';
    const length = (flat ? board.boardWidth : board.boardHeight) * 0.95 * run;
    const width = cell * 2.15;
    add(
      board.originX + (beam.col + 0.5) * cell,
      board.originY + (beam.row + 0.5) * cell,
      flat ? length : width,
      flat ? width : length,
      beam.color,
      0.92 * level,
    );
  }
  for (const blast of vfx.explosionBlooms) {
    const reach = Math.max(cell * 1.65, blast.radius * 2.15);
    add(blast.x, blast.y, reach, reach, blast.color, lightLevel(blast.life, blast.maxLife));
  }
  if (vfx.lightnings) {
    for (const bolt of vfx.lightnings) {
      const level = lightLevel(bolt.life, bolt.maxLife);
      add(
        board.originX + (bolt.fromCol + 0.5) * cell,
        board.originY + (bolt.fromRow + 0.5) * cell,
        cell * 2.4,
        cell * 2.4,
        '#38bdf8',
        0.78 * level,
      );
      const targetCap = Math.min(3, bolt.targets.length);
      for (let ti = 0; ti < targetCap; ti++) {
        const index = Math.floor(ti * bolt.targets.length / targetCap);
        const tgt = bolt.targets[index];
        const distance = Math.hypot(tgt.col - bolt.fromCol, tgt.row - bolt.fromRow);
        const { arrival, sinceHit } = lightningTravel(bolt.life, bolt.flightDuration, distance, index);
        if (sinceHit <= 0 || distance === 0) continue;
        add(
          board.originX + (tgt.col + 0.5) * cell,
          board.originY + (tgt.row + 0.5) * cell,
          cell * 1.65,
          cell * 1.65,
          '#e879f9',
          0.52 * lightLevel(sinceHit, bolt.maxLife - arrival),
        );
      }
    }
  }
  if (vfx.matchBeams) {
    for (const mb of vfx.matchBeams) {
      const level = lightLevel(mb.life, mb.maxLife);
      if (level < FAINT) continue;
      const reach = cell * (mb.isSpecialForge ? 2.5 : 1.85);
      add(mb.centerX, mb.centerY, reach, reach, mb.color, (mb.isSpecialForge ? 0.72 : 0.42) * level);
    }
  }
  if (vfx.swapArcs) {
    for (const arc of vfx.swapArcs) {
      const level = lightLevel(arc.life, arc.maxLife);
      if (level < FAINT) continue;
      const mx = (arc.ax + arc.bx) * 0.5;
      const my = (arc.ay + arc.by) * 0.5;
      const reach = cell * (arc.isCombo ? 2.2 : 1.45);
      add(mx, my, reach, reach, arc.glowA, (arc.isCombo ? 0.62 : 0.34) * level);
    }
  }
  if (vfx.fishes) {
    for (const fish of vfx.fishes) {
      if (!(fish.life > 0) || !(fish.life < fish.maxLife)) continue;
      const u = clamp01(fish.life / fish.maxLife);
      const fx = fish.fromX + (fish.toX - fish.fromX) * u;
      const fy = fish.fromY + (fish.toY - fish.fromY) * u;
      const pulse = Math.sin(u * Math.PI);
      add(fx, fy, cell * 1.8, cell * 1.8, '#38bdf8', 0.42 * pulse);
    }
  }
  let popping = 0;
  for (const pop of vfx.juiceSplashes) if (pop.life > POP_RELEASE && pop.life < pop.maxLife) popping++;
  // Neighbours in a match add up, so each gives less
  const share = 1 / Math.sqrt(Math.max(1, popping / 2));
  for (const pop of vfx.juiceSplashes) {
    const reach = cell * (pop.isSpecialBurst ? 2.25 : 1.75);
    add(pop.x, pop.y, reach, reach, pop.color, 0.82 * share * lightLevel(pop.life - POP_RELEASE, pop.maxLife - POP_RELEASE));
  }
  return out;
}

export interface Rim {
  /** Direction the light comes from, in radians. */
  angle: number;
  power: number;
  color: string;
}

/** How brightly the edge of a candy at (x, y) is lit, and from where. Null when no light reaches it. */
export function rimLightAt(lights: readonly BoardLight[], x: number, y: number, cell: number): Rim | null {
  let sx = 0;
  let sy = 0;
  let best = 0;
  let color = '';
  for (const l of lights) {
    // Along a beam, light comes from the nearest point of the beam rather than from its middle
    const dx = l.rx > l.ry ? 0 : l.x - x;
    const dy = l.ry > l.rx ? 0 : l.y - y;
    const reach = 1 - Math.hypot((l.x - x) / l.rx, (l.y - y) / l.ry);
    if (reach <= 0) continue;
    const dist = Math.hypot(dx, dy);
    // A candy sitting in the light itself has no side that faces it
    const facing = clamp01(dist / cell - 0.3);
    const p = l.power * Math.min(1, reach * 1.8) * facing;
    if (p <= 0) continue;
    sx += (dx / dist) * p;
    sy += (dy / dist) * p;
    if (p > best) {
      best = p;
      color = l.color;
    }
  }
  const power = Math.min(1, Math.hypot(sx, sy));
  return power > 0.06 ? { angle: Math.atan2(sy, sx), power, color } : null;
}

const stamps = new Map<string, HTMLCanvasElement>();

/** Falls off more evenly than a spark's glow, so there is no bright spot in the middle. */
function lightStamp(color: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = color.startsWith('#') && color.length >= 7 ? color : '#38bdf8';
  const made = stamps.get(key);
  if (made) return made;
  const n = parseInt(key.slice(1, 7), 16);
  // Brighter than the effect itself, or the light would turn to grey haze over the tiles
  const rgb = [n >> 16, n >> 8, n].map((v) => Math.min(255, Math.round((v & 255) * 1.32))).join();
  const img = document.createElement('canvas');
  img.width = img.height = 64;
  const g = img.getContext('2d');
  if (!g) return null;
  const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  ([[0, 1], [0.25, 0.82], [0.5, 0.42], [0.75, 0.13], [1, 0]] as const)
    .forEach(([at, a]) => fill.addColorStop(at, `rgba(${rgb},${a})`));
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  stamps.set(key, img);
  return img;
}

/** Pixels per cell in the picture the lights are gathered in. Light is soft, so few are needed. */
const GATHER_PX = 8;
let gathered: HTMLCanvasElement | null = null;

/**
 * Colours the tiles. All lights are first added up in a tiny picture, which is then stretched over
 * the board, so many effects at once cost no more to draw than one. Clip to the tiles first.
 */
export function drawBoardLights(ctx: CanvasRenderingContext2D, lights: readonly BoardLight[], board: BoardArea): void {
  if (!lights.length || typeof document === 'undefined') return;
  const k = GATHER_PX / board.cellSize;
  const w = Math.max(1, Math.round(board.boardWidth * k));
  const h = Math.max(1, Math.round(board.boardHeight * k));
  gathered ??= document.createElement('canvas');
  const g = gathered.getContext('2d');
  if (!g) return;
  if (gathered.width !== w || gathered.height !== h) {
    gathered.width = w;
    gathered.height = h;
  }
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    const img = lightStamp(l.color);
    if (!img) continue;
    g.globalAlpha = l.power;
    g.drawImage(img, (l.x - l.rx - board.originX) * k, (l.y - l.ry - board.originY) * k, l.rx * 2 * k, l.ry * 2 * k);
  }
  g.globalAlpha = 1;

  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.68;
  ctx.drawImage(gathered, board.originX, board.originY, board.boardWidth, board.boardHeight);
  ctx.globalAlpha = alpha;
}

const RIM_PX = 96;
const RIM_TURNS = 16;
const MAX_RIMS = 160;
const rims = new Map<string, HTMLCanvasElement>();

/**
 * A lit edge cut from the candy's own outline, so it follows every shape. `picture` is the candy
 * filling a square, and `key` names it. Drawn at the candy's place in the current transform.
 */
export function drawRimLight(ctx: CanvasRenderingContext2D, picture: HTMLCanvasElement, key: string, rim: Rim, size: number): void {
  const turn = ((Math.round((rim.angle / (Math.PI * 2)) * RIM_TURNS) % RIM_TURNS) + RIM_TURNS) % RIM_TURNS;
  const id = `${key}|${rim.color}|${turn}`;
  let img = rims.get(id);
  if (!img) {
    img = document.createElement('canvas');
    img.width = img.height = RIM_PX;
    const g = img.getContext('2d');
    if (!g) return;
    const a = (turn / RIM_TURNS) * Math.PI * 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const mid = RIM_PX / 2;
    g.drawImage(picture, 0, 0, RIM_PX, RIM_PX);
    // Keep only the crescent on the lit side, soft on its inner edge
    g.globalCompositeOperation = 'destination-out';
    for (const [shift, alpha] of [[0.045, 0.42], [0.08, 0.58], [0.125, 1]] as const) {
      g.globalAlpha = alpha;
      g.drawImage(picture, -ux * RIM_PX * shift, -uy * RIM_PX * shift, RIM_PX, RIM_PX);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-in';
    const fill = g.createLinearGradient(mid - ux * mid * 0.12, mid - uy * mid * 0.12, mid + ux * mid * 0.84, mid + uy * mid * 0.84);
    fill.addColorStop(0, rim.color);
    fill.addColorStop(0.58, rim.color);
    fill.addColorStop(1, '#ffffff');
    g.fillStyle = fill;
    g.fillRect(0, 0, RIM_PX, RIM_PX);
    if (rims.size >= MAX_RIMS) rims.delete(rims.keys().next().value as string);
    rims.set(id, img);
  }
  const alpha = ctx.globalAlpha;
  const mode = ctx.globalCompositeOperation;
  ctx.globalAlpha = alpha * Math.min(1, rim.power * 1.72);
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
}
