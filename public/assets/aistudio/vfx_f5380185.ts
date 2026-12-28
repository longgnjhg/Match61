/**
 * Blasts and energy shockwaves.
 * Bolt shape, blast layers and spark timing are adapted from the Canvas2D engine in the
 * "Yin Yang Shockwave VFX Studio" project; its 3D shockwave shader is recreated here as pre-drawn frames.
 */
import { makeCanvas } from './lighting';
import type { Vec2 } from './types';

export type BlastTone = 'fire' | 'cyan' | 'violet';

export interface Blast {
  x: number;
  y: number;
  /** Final radius of the outer ripple. */
  r: number;
  life: number;
  maxLife: number;
  tone: BlastTone;
  /** Adds the lens flare, speed lines and star flash. */
  big: boolean;
}

const TONES: Record<BlastTone, { base: string; light: string }> = {
  fire: { base: '255,112,24', light: '255,214,130' },
  cyan: { base: '34,170,255', light: '190,244,255' },
  violet: { base: '190,60,255', light: '244,206,255' },
};

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

function noiseHash(seed: number, step: number): number {
  const n = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453123;
  return (n - Math.floor(n)) * 2 - 1;
}

// ---------------- Sprites ----------------

const SHOCK_PX = 288;
/** Radius of the wavefront inside a shock frame, as a share of half its width. */
const SHOCK_FRONT = 0.86;
const SHOCK_FRAMES = 5;

/** Seamless noise around a circle: `u` is 0..1 round the ring. */
function ringNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(v);
  const fx = smooth(0, 1, x - x0);
  const fy = smooth(0, 1, v - y0);
  const at = (ix: number, iy: number) => noiseHash(seed + iy * 3.17, ix % freq) * 0.5 + 0.5;
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
  const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
  return top + (low - top) * fy;
}

/** White frames of a ragged energy ring, each eaten further away by the same noise. */
function paintShockFrames(): HTMLCanvasElement[] {
  const half = SHOCK_PX / 2;
  const frames = Array.from({ length: SHOCK_FRAMES }, (_, k) => {
    const [canvas, ctx] = makeCanvas(SHOCK_PX, SHOCK_PX);
    return { canvas, ctx, img: ctx.createImageData(SHOCK_PX, SHOCK_PX), erosion: (k / (SHOCK_FRAMES - 1)) * 0.62 };
  });
  for (let py = 0; py < SHOCK_PX; py++) {
    for (let px = 0; px < SHOCK_PX; px++) {
      const dx = (px + 0.5 - half) / half;
      const dy = (py + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      if (r > 1 || r < 0.3) continue;
      const u = (Math.atan2(dy, dx) / TAU + 1) % 1;
      const front = SHOCK_FRONT + (ringNoise(u, 0.5, 14, 2) - 0.5) * 0.07 + (ringNoise(u, 0.5, 37, 5) - 0.5) * 0.03;
      const depth = front - r;
      if (depth < -0.06) continue;
      const streak = 0.35 + ringNoise(u, r * 2.2, 64, 9) * 0.95;
      const line = depth < 0 ? Math.exp(depth / 0.012) : 0.9 * Math.exp(-depth / 0.014) + 0.42 * Math.exp(-depth / 0.13) * streak;
      const noise = ringNoise(u, r * 7, 22, 13) * 0.65 + ringNoise(u, r * 16, 48, 17) * 0.35;
      const strength = 255 * line * smooth(0.3, 0.45, r);
      const i = (py * SHOCK_PX + px) * 4;
      for (const { img, erosion } of frames) {
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.min(255, Math.round(strength * smooth(erosion - 0.16, erosion + 0.2, noise * 0.72 + line * 0.34)));
      }
    }
  }
  return frames.map(({ canvas, ctx, img }) => {
    ctx.putImageData(img, 0, 0);
    return canvas;
  });
}

function paintRing(rgb: string): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(160, 160);
  const g = c.createRadialGradient(80, 80, 50, 80, 80, 80);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.38, `rgba(${rgb},0.22)`);
  g.addColorStop(0.55, `rgba(${rgb},1)`);
  g.addColorStop(0.7, `rgba(${rgb},0.22)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 160, 160);
  return canvas;
}

function paintStar(rgb: string): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(96, 96);
  const halo = c.createRadialGradient(48, 48, 0, 48, 48, 30);
  halo.addColorStop(0, `rgba(${rgb},0.75)`);
  halo.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = halo;
  c.fillRect(0, 0, 96, 96);
  [[46, `rgb(${rgb})`], [30, '#ffffff']].forEach(([r, fill]) => {
    c.fillStyle = fill as string;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const d = i % 2 === 0 ? (r as number) : (r as number) * 0.13;
      c.lineTo(48 + Math.cos((i * Math.PI) / 4) * d, 48 + Math.sin((i * Math.PI) / 4) * d);
    }
    c.fill();
  });
  return canvas;
}

/** Soft streak, brightest in the middle: used flat for flares and turned for speed lines. */
function paintStreak(rgb: string): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(128, 16);
  c.scale(1, 0.125);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, `rgba(${rgb},0.8)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return canvas;
}

/** Luminous energy orb: pinpoint white-hot core inside a vivid tight halo. */
function paintMote(rgb: string, light: string): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(64, 64);
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, `rgba(${light},0.96)`);
  g.addColorStop(0.38, `rgba(${rgb},0.55)`);
  g.addColorStop(0.72, `rgba(${rgb},0.14)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return canvas;
}

/** Glassy bubble: clear in the middle so the ship shows, bright at the rim. */
function paintShield(): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(224, 224);
  c.beginPath();
  c.arc(112, 112, 104, 0, TAU);
  c.save();
  c.clip();
  // Honeycomb, erased towards the centre
  c.strokeStyle = 'rgba(190,244,255,0.85)';
  c.lineWidth = 1.5;
  const s = 17;
  for (let row = -5; row <= 5; row++) {
    for (let col = -5; col <= 5; col++) {
      const hx = 112 + (col + (row & 1) / 2) * s * Math.sqrt(3);
      const hy = 112 + row * s * 1.5;
      c.beginPath();
      for (let k = 0; k < 6; k++) c.lineTo(hx + Math.sin((k * Math.PI) / 3) * s, hy + Math.cos((k * Math.PI) / 3) * s);
      c.closePath();
      c.stroke();
    }
  }
  c.globalCompositeOperation = 'destination-in';
  const mask = c.createRadialGradient(112, 112, 50, 112, 112, 104);
  mask.addColorStop(0, 'rgba(0,0,0,0)');
  mask.addColorStop(1, 'rgba(0,0,0,0.75)');
  c.fillStyle = mask;
  c.fillRect(0, 0, 224, 224);
  c.restore();
  const rim = c.createRadialGradient(112, 112, 62, 112, 112, 111);
  rim.addColorStop(0, 'rgba(34,170,255,0)');
  rim.addColorStop(0.55, 'rgba(34,170,255,0.16)');
  rim.addColorStop(0.8, 'rgba(70,205,255,0.6)');
  rim.addColorStop(0.86, 'rgba(225,250,255,0.95)');
  rim.addColorStop(0.91, 'rgba(70,205,255,0.4)');
  rim.addColorStop(1, 'rgba(34,170,255,0)');
  c.fillStyle = rim;
  c.fillRect(0, 0, 224, 224);
  // Light catching the upper left
  const shine = c.createRadialGradient(72, 58, 0, 72, 58, 40);
  shine.addColorStop(0, 'rgba(255,255,255,0.5)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = shine;
  c.fillRect(0, 0, 224, 224);
  return canvas;
}

const WAVE_PX = 256;

/** Wall of flame seen from above: a white-hot front with ragged tongues of fire trailing in behind it. */
function paintFireWave(): HTMLCanvasElement {
  const half = WAVE_PX / 2;
  const [canvas, ctx] = makeCanvas(WAVE_PX, WAVE_PX);
  const img = ctx.createImageData(WAVE_PX, WAVE_PX);
  for (let py = 0; py < WAVE_PX; py++) {
    for (let px = 0; px < WAVE_PX; px++) {
      const dx = (px + 0.5 - half) / half;
      const dy = (py + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      if (r > 1 || r < 0.4) continue;
      const u = (Math.atan2(dy, dx) / TAU + 1) % 1;
      const depth = SHOCK_FRONT + (ringNoise(u, 0.5, 18, 41) - 0.5) * 0.08 - r;
      const reach = 0.1 + ringNoise(u, 0.5, 30, 43) * 0.3;
      const body = depth < 0 ? Math.exp(depth / 0.02) : clamp01(1 - depth / reach);
      const heat = body * (0.45 + ringNoise(u, r * 9, 40, 47) * 0.8);
      const i = (py * WAVE_PX + px) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 50 + 205 * smooth(0.2, 1, heat);
      img.data[i + 2] = 10 + 200 * smooth(0.65, 1.2, heat);
      img.data[i + 3] = 255 * clamp01(heat * 1.1);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

const DISK_PX = 288;

/** Matter spiralling into a black hole, seen face on: white inside, through violet to teal at the rim. */
function paintDisk(): HTMLCanvasElement {
  const half = DISK_PX / 2;
  const [canvas, ctx] = makeCanvas(DISK_PX, DISK_PX);
  const img = ctx.createImageData(DISK_PX, DISK_PX);
  for (let py = 0; py < DISK_PX; py++) {
    for (let px = 0; px < DISK_PX; px++) {
      const dx = (px + 0.5 - half) / half;
      const dy = (py + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      if (r > 1 || r < 0.2) continue;
      const u = (Math.atan2(dy, dx) / TAU + 2 + Math.log(r) * 0.42) % 1;
      const n = ringNoise(u, r * 5, 9, 51) * 0.55 + ringNoise(u, r * 15, 26, 53) * 0.45;
      const heat = smooth(0.2, 0.3, r) * (1 - smooth(0.4, 1, r)) * (0.15 + smooth(0.25, 0.8, n) * 1.15);
      const hot = (1 - smooth(0.26, 0.62, r)) * n;
      const teal = smooth(0.5, 0.95, r);
      const i = (py * DISK_PX + px) * 4;
      img.data[i] = 196 - 130 * teal + 59 * hot;
      img.data[i + 1] = 74 + 140 * teal + 170 * hot;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255 * clamp01(heat * 1.25);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

const PLASMA_W = 64;
const PLASMA_H = 256;

/** Tile of streaky plasma that repeats top to bottom, dimmer at the sides. */
function paintPlasma(rgb: [number, number, number], seed: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(PLASMA_W, PLASMA_H);
  const img = ctx.createImageData(PLASMA_W, PLASMA_H);
  for (let y = 0; y < PLASMA_H; y++) {
    for (let x = 0; x < PLASMA_W; x++) {
      const side = Math.abs((x + 0.5) / PLASMA_W - 0.5) * 2;
      const n = ringNoise(y / PLASMA_H, x * 0.16, 5, seed) * 0.6 + ringNoise(y / PLASMA_H, x * 0.34, 13, seed + 4) * 0.4;
      const heat = clamp01(n * 1.5 - 0.15) * (1 - smooth(0.35, 1, side)) + (1 - smooth(0, 0.45, side)) * 0.5;
      const i = (y * PLASMA_W + x) * 4;
      for (let k = 0; k < 3; k++) img.data[i + k] = rgb[k] + (255 - rgb[k]) * smooth(0.6, 1.1, heat);
      img.data[i + 3] = 255 * clamp01(heat);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Comet shape pointing right: white head, coloured tail fading to nothing. */
function paintTrail(rgb: string, light: string): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(128, 32);
  const along = c.createLinearGradient(0, 0, 128, 0);
  along.addColorStop(0, `rgba(${rgb},0)`);
  along.addColorStop(0.6, `rgba(${rgb},0.7)`);
  along.addColorStop(0.86, `rgba(${light},1)`);
  along.addColorStop(1, 'rgba(255,255,255,1)');
  c.fillStyle = along;
  c.beginPath();
  c.moveTo(0, 16);
  c.quadraticCurveTo(90, 3, 114, 3);
  c.arc(114, 16, 13, -Math.PI / 2, Math.PI / 2);
  c.quadraticCurveTo(90, 29, 0, 16);
  c.fill();
  // Soft edges
  c.globalCompositeOperation = 'destination-in';
  const across = c.createLinearGradient(0, 0, 0, 32);
  across.addColorStop(0.05, 'rgba(0,0,0,0)');
  across.addColorStop(0.5, 'rgba(0,0,0,1)');
  across.addColorStop(0.95, 'rgba(0,0,0,0)');
  c.fillStyle = across;
  c.fillRect(0, 0, 128, 32);
  return canvas;
}

/** One flame feather from (x, y), curving as it goes, white at the root and deep orange at the tip. */
function feather(c: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, w: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  const g = c.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, 'rgba(255,250,220,0.95)');
  g.addColorStop(0.3, 'rgba(255,206,84,0.9)');
  g.addColorStop(0.7, 'rgba(255,116,24,0.8)');
  g.addColorStop(1, 'rgba(255,60,20,0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -w * 0.4);
  c.quadraticCurveTo(len * 0.55, -w * 1.1, len, w * 0.7);
  c.quadraticCurveTo(len * 0.5, w * 0.9, 0, w * 0.4);
  c.fill();
  c.restore();
}

/** Right wing of the firebird; the shoulder sits at (12, 120) in a 180 x 210 sprite. */
function paintPhoenixWing(): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(360, 420);
  c.scale(2, 2);
  c.shadowColor = 'rgba(255,110,20,0.9)';
  c.shadowBlur = 16;
  // Leading edge sweeps up and out; flight feathers fan from it, longest near the tip
  for (let i = 11; i >= 0; i--) {
    const t = i / 11;
    const x = 12 + t * 88;
    const y = 120 - Math.sin(t * 1.9) * 58;
    feather(c, x, y, 1.45 - t * 1.75, 46 + Math.sin(t * 2.4) * 34, 9 - t * 2);
  }
  for (let i = 7; i >= 0; i--) {
    const t = i / 7;
    feather(c, 12 + t * 78, 120 - Math.sin(t * 1.9) * 56, 1.2 - t * 1.5, 30, 8);
  }
  c.strokeStyle = 'rgba(255,248,214,0.95)';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i <= 12; i++) c.lineTo(12 + (i / 12) * 88, 120 - Math.sin((i / 12) * 1.9) * 58);
  c.stroke();
  return canvas;
}

/** Body, crested head and tail plumes, centred on (60, 80) in a 120 x 240 sprite. */
function paintPhoenixBody(): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(240, 480);
  c.scale(2, 2);
  c.translate(60, 80);
  c.shadowColor = 'rgba(255,110,20,0.9)';
  c.shadowBlur = 16;
  [[-0.42, 104], [0.42, 104], [-0.2, 130], [0.2, 130], [0, 148]].forEach(([lean, len]) => feather(c, lean * 14, 24, Math.PI / 2 - lean, len, 9));
  // Crest swept back from the head
  [-2.4, -2.75, -0.74, -0.39].forEach((ang) => feather(c, 0, -48, ang + (ang < -1.5 ? -0.75 : 0.75), 24, 4));
  c.fillStyle = '#fff3c4';
  c.beginPath();
  c.moveTo(0, -74);
  c.quadraticCurveTo(5, -62, 8, -54);
  c.quadraticCurveTo(8, -44, 5.5, -36);
  c.quadraticCurveTo(17, -14, 11, 12);
  c.quadraticCurveTo(6, 28, 0, 36);
  c.quadraticCurveTo(-6, 28, -11, 12);
  c.quadraticCurveTo(-17, -14, -5.5, -36);
  c.quadraticCurveTo(-8, -44, -8, -54);
  c.quadraticCurveTo(-5, -62, 0, -74);
  c.fill();
  return canvas;
}

export class VfxPainter {
  private rings = {} as Record<BlastTone, HTMLCanvasElement>;
  private stars = {} as Record<BlastTone, HTMLCanvasElement>;
  private trails = {} as Record<BlastTone, HTMLCanvasElement>;
  private streaks = {} as Record<BlastTone, HTMLCanvasElement>;
  private motes = {} as Record<BlastTone, HTMLCanvasElement>;
  private whiteRing = paintRing('255,255,255');
  private shock = paintShockFrames();
  private tinted = new Map<string, HTMLCanvasElement>();
  private ghosts = new Map<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
  public readonly shield = paintShield();
  private fireWave = paintFireWave();
  private disk = paintDisk();
  private wing = paintPhoenixWing();
  private bird = paintPhoenixBody();
  private plasma = [paintPlasma([255, 30, 84], 21), paintPlasma([255, 96, 40], 33)];

  constructor() {
    (Object.keys(TONES) as BlastTone[]).forEach((tone) => {
      this.rings[tone] = paintRing(TONES[tone].base);
      this.stars[tone] = paintStar(TONES[tone].light);
      this.trails[tone] = paintTrail(TONES[tone].base, TONES[tone].light);
      this.streaks[tone] = paintStreak(TONES[tone].base);
      this.motes[tone] = paintMote(TONES[tone].base, TONES[tone].light);
    });
  }

  private shockFrame(rgb: string, frame: number): HTMLCanvasElement {
    const key = `${rgb}|${frame}`;
    const hit = this.tinted.get(key);
    if (hit) return hit;
    const [canvas, c] = makeCanvas(SHOCK_PX, SHOCK_PX);
    c.drawImage(this.shock[frame], 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = `rgb(${rgb})`;
    c.fillRect(0, 0, SHOCK_PX, SHOCK_PX);
    this.tinted.set(key, canvas);
    return canvas;
  }

  /** Ragged ring of energy that frays as it spreads. `left` runs from 1 down to 0; expects additive blending. */
  public drawShockwave(c: CanvasRenderingContext2D, x: number, y: number, r: number, left: number, rgb: string): void {
    const at = (1 - left) * (SHOCK_FRAMES - 1);
    const frame = Math.min(SHOCK_FRAMES - 2, Math.floor(at));
    const half = r / SHOCK_FRONT;
    // Quiet while tiny (it would hide the ship) and softer once it fills the screen
    const fade = Math.min(1, left * 1.7) * smooth(15, 90, r) * (1 - 0.45 * smooth(120, 420, r));
    c.save();
    c.translate(x, y);
    c.rotate(x * 0.7 + (1 - left) * 0.5);
    const layer = (img: HTMLCanvasElement, size: number, alpha: number) => {
      if (alpha <= 0.01) return;
      c.globalAlpha = clamp01(alpha);
      c.drawImage(img, -size, -size, size * 2, size * 2);
    };
    layer(this.shockFrame(rgb, frame), half, fade * (frame + 1 - at));
    layer(this.shockFrame(rgb, frame + 1), half, fade * (at - frame));
    // White-hot while fresh
    layer(this.shock[frame], half * 0.99, fade * left * 0.55 * (1 - smooth(90, 260, r)));
    c.restore();
  }

  public drawStar(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, tone: BlastTone): void {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.drawImage(this.stars[tone], -r, -r, r * 2, r * 2);
    c.restore();
  }

  /** Crisp luminous energy orb with a white-hot pinpoint centre. Expects additive blending. */
  public drawMote(c: CanvasRenderingContext2D, x: number, y: number, r: number, tone: BlastTone): void {
    c.drawImage(this.motes[tone], x - r, y - r, r * 2, r * 2);
  }

  private streak(c: CanvasRenderingContext2D, x: number, y: number, ang: number, from: number, to: number, w: number, tone: BlastTone): void {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.drawImage(this.streaks[tone], from, -w, to - from, w * 2);
    c.restore();
  }

  /** One-colour silhouette of a sprite, brighter at the nose. */
  public ghost(sprite: HTMLCanvasElement, rgb: string): HTMLCanvasElement {
    const made = this.ghosts.get(sprite) ?? new Map<string, HTMLCanvasElement>();
    this.ghosts.set(sprite, made);
    const hit = made.get(rgb);
    if (hit) return hit;
    const [canvas, c] = makeCanvas(sprite.width, sprite.height);
    c.drawImage(sprite, 0, 0);
    c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(0, 0, 0, sprite.height);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(1, `rgba(${rgb},0.25)`);
    c.fillStyle = g;
    c.fillRect(0, 0, sprite.width, sprite.height);
    made.set(rgb, canvas);
    return canvas;
  }

  /** Sparks thrown back from a shot landing. `left` runs from 1 down to 0; expects additive blending. */
  public drawImpact(c: CanvasRenderingContext2D, x: number, y: number, left: number, tone: BlastTone, crit: boolean): void {
    const u = 1 - left;
    const ease = 1 - Math.pow(1 - u, 2.2);
    const size = crit ? 1.55 : 1;
    const seed = x * 0.37 + y * 0.11;
    for (let i = 0; i < (crit ? 10 : 6); i++) {
      const ang = Math.PI / 2 + noiseHash(seed, i * 2.3) * (crit ? 1.65 : 1.38);
      const speed = 0.55 + 0.5 * Math.abs(noiseHash(seed, i * 5.1 + 1));
      const from = (3 + 28 * ease * speed) * size;
      c.globalAlpha = clamp01(left * 1.55);
      this.streak(c, x, y, ang, from, from + (5 + 17 * left) * speed * size, (i % 2 === 0 ? 2.0 : 1.35) * size, tone);
    }
    if (crit) {
      const ringHalf = (11 + 24 * ease) / 0.83;
      c.globalAlpha = clamp01(left * left * 0.72);
      c.drawImage(this.whiteRing, x - ringHalf, y - ringHalf, ringHalf * 2, ringHalf * 2);
      const flare = (22 + 18 * ease) * left;
      c.globalAlpha = clamp01(left * 0.9);
      this.streak(c, x, y, 0, -flare, flare, 2.8 * left + 0.8, tone);
    }
    c.globalAlpha = clamp01(left * 1.15);
    this.drawStar(c, x, y, (9 + 10 * Math.sqrt(u)) * size, seed + u * 0.7, tone);
  }

  /** Wall of fire rolling outward to radius `r`. `left` runs from 1 down to 0; expects additive blending. */
  public drawFireWave(c: CanvasRenderingContext2D, x: number, y: number, r: number, left: number): void {
    const half = r / SHOCK_FRONT;
    const fade = smooth(20, 110, r) * Math.min(1, left * 2.2) * (1 - 0.6 * smooth(160, 620, r));
    [[1, 0.8], [-0.7, 0.5]].forEach(([dir, alpha], k) => {
      c.save();
      c.translate(x, y);
      c.rotate(dir * (1 - left) * 0.9 + k * 2);
      c.globalAlpha = clamp01(fade * alpha);
      const size = half * (k === 0 ? 1 : 0.93);
      c.drawImage(this.fireWave, -size, -size, size * 2, size * 2);
      c.restore();
    });
  }

  /**
   * Black hole with a tilted disk of light. Drawn in two parts: the wide disk goes behind whatever is falling in,
   * then `front` adds the core, the light bent round it and the near side of the disk.
   */
  public drawBlackHole(c: CanvasRenderingContext2D, x: number, y: number, open: number, time: number, front: boolean): void {
    if (open <= 0.01) return;
    const core = 29;
    c.save();
    c.translate(x, y);
    c.scale(open, open);
    c.rotate(-0.3 + Math.sin(time * 0.9) * 0.07);
    const layer = (r: number, squash: number, spin: number, alpha: number) => {
      c.save();
      c.scale(1, squash);
      c.rotate(spin);
      c.globalAlpha = alpha;
      c.drawImage(this.disk, -r, -r, r * 2, r * 2);
      c.restore();
    };
    if (!front) {
      const well = c.createRadialGradient(0, 0, core, 0, 0, 135);
      well.addColorStop(0, 'rgba(6,1,18,0.9)');
      well.addColorStop(0.5, 'rgba(30,6,66,0.45)');
      well.addColorStop(1, 'rgba(30,6,66,0)');
      c.fillStyle = well;
      c.fillRect(-135, -135, 270, 270);
      c.globalCompositeOperation = 'lighter';
      layer(145, 0.4, time * 2.2, 0.9);
      layer(104, 0.4, time * 3.6, 0.8);
      c.restore();
      return;
    }
    c.globalCompositeOperation = 'lighter';
    // Light from the far side, bent round the core
    layer(70, 0.96, time * 3, 0.42);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#04010b';
    c.beginPath();
    c.arc(0, 0, core, 0, TAU);
    c.fill();
    c.globalCompositeOperation = 'lighter';
    [['rgba(200,110,255,0.4)', 7], ['rgba(255,236,255,0.95)', 1.8]].forEach(([color, w]) => {
      c.strokeStyle = color as string;
      c.lineWidth = w as number;
      c.beginPath();
      c.arc(0, 0, core + 0.5, 0, TAU);
      c.stroke();
    });
    // Near side of the disk crosses in front
    c.beginPath();
    c.rect(-150, 3, 300, 70);
    c.clip();
    layer(104, 0.3, time * 3.6, 0.5);
    c.restore();
  }

  /** Boss beam pointing down from the origin: two plasma layers racing past a white core. */
  public drawBeam(c: CanvasRenderingContext2D, len: number, halfW: number, time: number): void {
    const glow = c.createLinearGradient(-halfW * 1.9, 0, halfW * 1.9, 0);
    glow.addColorStop(0, 'rgba(255,30,84,0)');
    glow.addColorStop(0.5, 'rgba(255,30,84,0.62)');
    glow.addColorStop(1, 'rgba(255,30,84,0)');
    c.globalAlpha = 1;
    c.fillStyle = glow;
    c.fillRect(-halfW * 1.9, 0, halfW * 3.8, len);
    c.save();
    c.beginPath();
    c.rect(-halfW * 2, 0, halfW * 4, len);
    c.clip();
    this.plasma.forEach((tile, k) => {
      const w = halfW * (k === 0 ? 1.12 : 0.8);
      const shift = (time * (k === 0 ? 900 : 1500)) % PLASMA_H;
      for (let y = shift - PLASMA_H; y < len; y += PLASMA_H) c.drawImage(tile, -w, y, w * 2, PLASMA_H);
    });
    c.restore();
    // Core swells and pinches as it travels
    c.fillStyle = 'rgba(255,240,236,0.95)';
    c.beginPath();
    const edge = (y: number) => halfW * (0.2 + 0.05 * Math.sin(y * 0.05 - time * 40) + 0.03 * Math.sin(y * 0.13 - time * 63));
    for (let y = 0; y <= len; y += 14) c.lineTo(edge(y), y);
    for (let y = len; y >= 0; y -= 14) c.lineTo(-edge(y), y);
    c.fill();
    this.drawStar(c, 0, 0, halfW * (2.5 + 0.3 * Math.sin(time * 50)), time * 3, 'fire');
  }

  /** Streaks sucked into a point that is charging up. */
  public drawIntake(c: CanvasRenderingContext2D, x: number, y: number, r: number, time: number, tone: BlastTone): void {
    for (let i = 0; i < 12; i++) {
      const t = (time * 2.2 + Math.abs(noiseHash(3, i))) % 1;
      const from = r * (1 - t * t);
      c.globalAlpha = t * 0.9;
      this.streak(c, x, y, i * 2.4, from, from + r * 0.34, 2.2, tone);
    }
  }

  /** Firebird facing up; `beat` from -1 to 1 lifts and drops its wings. Expects additive blending. */
  public drawPhoenix(c: CanvasRenderingContext2D, x: number, y: number, size: number, beat: number, alpha: number): void {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.globalAlpha = clamp01(alpha);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.translate(5, -16);
      c.rotate(beat * 0.3);
      c.scale(1 - Math.abs(beat) * 0.12, 1);
      c.drawImage(this.wing, -12, -120, 180, 210);
      c.restore();
    }
    c.drawImage(this.bird, -60, -80, 120, 240);
    c.restore();
  }

  /** Light tail behind something moving along `ang`; `x`, `y` is its head. */
  public drawTrail(c: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, w: number, tone: BlastTone): void {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    // Head end of the streak sprite only, so it tapers away behind
    const img = this.trails[tone];
    c.drawImage(img, -len, -w, len + w, w * 2);
    c.restore();
  }

  /** Staggered ripples, plus a lens flare, speed lines and star flash on big blasts. Expects additive blending. */
  public drawBlast(c: CanvasRenderingContext2D, b: Blast): void {
    const u = clamp01(1 - b.life / b.maxLife);
    const core = Math.max(0, 1 - u * 1.65);
    const ripples = b.big ? 3 : 1;
    for (let i = 0; i < ripples; i++) {
      const delay = i * 0.12;
      const lu = clamp01((u - delay) / (1 - delay));
      if (lu <= 0) continue;
      const r = b.r * (0.16 + (1 - Math.pow(1 - lu, 2.35)) * (0.84 - i * 0.2));
      // The ring sits at 0.83 of the sprite's half width
      const half = r / 0.83;
      c.globalAlpha = (1 - Math.pow(lu, 1.25)) * (0.62 - i * 0.16);
      c.drawImage(i === 1 ? this.whiteRing : this.rings[b.tone], b.x - half, b.y - half, half * 2, half * 2);
    }
    if (!b.big) return;
    const ease = 1 - Math.pow(1 - u, 2.4);
    const lines = 12;
    const seed = b.x * 0.09 + b.y * 0.13;
    const fade = 1 - Math.pow(u, 1.4);
    for (let i = 0; i < lines; i++) {
      const bias = 0.78 + 0.36 * (0.5 + 0.5 * Math.cos(seed * 5.3 + i * 2.1));
      const inner = (0.14 + ease * 0.72 * bias) * b.r;
      const outer = inner + (0.28 + 0.24 * (1 - u)) * bias * b.r;
      c.globalAlpha = clamp01(fade * (i % 2 === 0 ? 0.95 : 0.6));
      this.streak(c, b.x, b.y, (i / lines) * TAU + Math.sin(seed * 9.17 + i * 3.73) * 0.14, inner, outer, 2.4, b.tone);
    }
    if (core <= 0.02) return;
    const flare = b.r * (0.95 + ease * 0.65);
    c.globalAlpha = core * 0.85;
    this.streak(c, b.x, b.y, 0, -flare, flare, 2 + b.r * 0.06 * core, b.tone);
    c.globalAlpha = core * 0.9;
    this.drawStar(c, b.x, b.y, b.r * 0.55 * (0.65 + ease * 0.5), u * 0.9, b.tone);
  }

  /** Spinning spokes tipped with stars, for specials. Expects additive blending. */
  public drawSpokes(c: CanvasRenderingContext2D, x: number, y: number, r: number, left: number, tone: BlastTone): void {
    const u = 1 - left;
    const ease = 1 - Math.pow(1 - u, 2.1);
    const alpha = clamp01((1 - Math.pow(u, 1.25)) * 0.92);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU + u * Math.PI * 0.45;
      const tip = r * (0.28 + ease * 0.94);
      c.globalAlpha = alpha * 0.8;
      this.streak(c, x, y, ang, r * (0.08 + ease * 0.22), tip, 5 * (1 - u * 0.5), tone);
      c.globalAlpha = alpha;
      this.drawStar(c, x + Math.cos(ang) * tip, y + Math.sin(ang) * tip, 15 * Math.min(1, 0.35 + ease) * (1 - u * 0.45), ang + u * 2.4, tone);
    }
  }
}

/** Size of a spark over its life: pops in fast, then shrinks away. `left` runs from 1 down to 0. */
export function sparkScale(left: number): number {
  const u = clamp01(1 - left);
  if (u < 0.16) return 0.25 + (1 - Math.pow(1 - u / 0.16, 3)) * 0.92;
  return Math.max(0.12, 1.17 * Math.pow((1 - u) / 0.84, 0.72));
}

/** Smoke opacity over its life: swells in quickly as the flash subsides, then drifts away softly. */
export function smokeAlpha(left: number): number {
  const l = clamp01(left);
  const fadeIn = smooth(0, 0.18, 1 - l);
  const fadeOut = Math.pow(l, 1.2);
  return clamp01(fadeIn * fadeOut * 0.95);
}

/** Gentle cinder twinkle for embers and motes; stays calm when reduced motion is enabled. */
export function emberFlicker(phase: number, time: number, calm: boolean): number {
  if (calm) return 0.88;
  return 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(time * 18 + phase * 6.283));
}

const HEAT_RAMPS: Record<BlastTone, { hot: string; mid: string; cool: string }> = {
  fire: { hot: '#fff9dc', mid: '#ffaa33', cool: '#dc2626' },
  cyan: { hot: '#f0fdff', mid: '#38bdf8', cool: '#1d4ed8' },
  violet: { hot: '#fdf4ff', mid: '#d946ef', cool: '#6d28d9' },
};

/** Temperature shift for sparks and molten shards as they cool from ignition (`left = 1`) to embers (`left = 0`). */
export function sparkHeatColor(tone: BlastTone, left: number, customColor?: string): string {
  const l = clamp01(left);
  const ramp = HEAT_RAMPS[tone];
  if (l > 0.76) return ramp.hot;
  if (l > 0.34) return customColor && customColor !== '#ffffff' && customColor !== '#fff' ? customColor : ramp.mid;
  return ramp.cool;
}

/** Pseudo-3D tumbling foreshortening (`0.22..1.0`) for spinning metallic hull debris and shards. */
export function tumbleScale(rot: number): number {
  return 0.22 + 0.78 * Math.abs(Math.cos(rot * 1.35));
}

/** Specular metallic glint (`0..1`) when a spinning piece catches light edge-on. */
export function tumbleGlint(rot: number): number {
  const c = Math.abs(Math.sin(rot * 1.35));
  return Math.pow(c, 6);
}
