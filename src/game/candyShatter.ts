/** Breaks a candy's own picture into wedges that fly apart. Ported from longgnjhg/Popp1 (src/game/shatter.ts). */
import { drawSkyGlow } from './skyVfx';
import { tuningOf } from './particleTuning';
import { computeWedgeTumblePose } from './vfxPolish';

export interface CandyWedge<K> {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  /** Negative while the candy is still swelling. */
  life: number;
  maxLife: number;
  /** Tells the renderer which picture to cut. */
  key: K;
  /** Full width of the picture on the board. */
  size: number;
  pieces: number;
  index: number;
  tone: string;
  gravity: number;
  opacity: number;
}

interface Cut {
  image: HTMLCanvasElement;
  /** Offset and size of the piece from its own centre, as shares of the picture width. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export const MAX_WEDGES = 144;
/** Past this many, new candies break into fewer pieces. */
const BUSY_WEDGES = 72;
/** Distance from the candy's middle to each wedge's own centre, as a share of the picture width. */
const CENTRE = 0.22;
const TAU = Math.PI * 2;

/** Pieces are cut once per picture and reused: clipping them every frame is slow. */
const cuts = new WeakMap<HTMLCanvasElement, Map<number, Cut[]>>();

function getCuts(picture: HTMLCanvasElement, pieces: number): Cut[] {
  const made = cuts.get(picture) ?? new Map<number, Cut[]>();
  cuts.set(picture, made);
  const hit = made.get(pieces);
  if (hit) return hit;
  const list = Array.from({ length: pieces }, (_, i) => {
    const from = (i / pieces) * TAU;
    const to = from + TAU / pieces;
    const mid = (from + to) / 2;
    const corner = (ang: number, reach: number) => ({ x: Math.cos(ang) * reach, y: Math.sin(ang) * reach });
    const reach = 0.5 / Math.cos(Math.PI / Math.max(4, pieces));
    // Uneven tips, so the breaks do not all meet in one point
    const shape = [corner(mid, 0.03 + (i % 3) * 0.035), corner(from, 0.5), corner(mid, reach), corner(to, 0.5)];
    const left = Math.min(...shape.map((p) => p.x));
    const top = Math.min(...shape.map((p) => p.y));
    const w = Math.max(...shape.map((p) => p.x)) - left;
    const h = Math.max(...shape.map((p) => p.y)) - top;
    const px = picture.width;
    const image = document.createElement('canvas');
    image.width = Math.ceil(w * px);
    image.height = Math.ceil(h * px);
    const c = image.getContext('2d');
    if (c) {
      c.translate(-left * px, -top * px);
      c.beginPath();
      shape.forEach((p) => c.lineTo(p.x * px, p.y * px));
      c.closePath();
      c.clip();
      c.drawImage(picture, -px / 2, -px / 2);
    }
    return { image, x: left - Math.cos(mid) * CENTRE, y: top - Math.sin(mid) * CENTRE, w, h };
  });
  made.set(pieces, list);
  return list;
}

export class CandyShatter<K> {
  readonly wedges: CandyWedge<K>[] = [];

  clear(): void {
    this.wedges.length = 0;
  }

  /**
   * Queues a break `delay` seconds from now, thrown along `push` (in candy widths a second).
   * Returns false when there is no room for one, so the caller can fade the candy instead.
   */
  spawn(key: K, size: number, x: number, y: number, full: boolean, tone: string, delay: number, push = { x: 0, y: 0 }): boolean {
    const tune = tuningOf('candy-piece');
    if (tune.amount === 0) return false;
    const pieces = Math.max(2, Math.round((!full ? 3 : this.wedges.length >= BUSY_WEDGES ? 4 : 6) * tune.amount));
    if (this.wedges.length + pieces > MAX_WEDGES) return false;
    for (let i = 0; i < pieces; i++) {
      const mid = ((i + 0.5) / pieces) * TAU;
      const speed = size * (1.75 + Math.random() * 3.2) * tune.speed;
      this.wedges.push({
        x: x + Math.cos(mid) * size * CENTRE,
        y: y + Math.sin(mid) * size * CENTRE,
        vx: Math.cos(mid) * speed + push.x * size * tune.speed,
        vy: Math.sin(mid) * speed + (push.y - 1.1) * size * tune.speed,
        rot: 0,
        vRot: (Math.random() - 0.5) * 13 * tune.spin,
        life: -delay,
        maxLife: (0.38 + Math.random() * 0.26) * tune.life,
        key,
        size: size * (0.85 + Math.random() * 0.4) * tune.size,
        pieces,
        index: i,
        tone,
        gravity: tune.gravity,
        opacity: tune.opacity,
      });
    }
    return true;
  }

  step(dt: number): void {
    let kept = 0;
    for (const w of this.wedges) {
      // Move only for the part of the frame after the break
      const active = Math.min(dt, Math.max(0, w.life + dt));
      w.life += dt;
      if (w.life >= w.maxLife) continue;
      if (active > 0) {
        const drag = Math.pow(0.965, active * 60);
        w.vx *= drag;
        w.vy = w.vy * drag + w.size * 9 * w.gravity * active;
        w.x += w.vx * active;
        w.y += w.vy * active;
        w.rot += w.vRot * active;
      }
      this.wedges[kept++] = w;
    }
    this.wedges.length = kept;
  }

  draw(c: CanvasRenderingContext2D, pictureOf: (key: K) => HTMLCanvasElement | null, glow: boolean): void {
    if (this.wedges.length === 0) return;
    c.save();
    for (const w of this.wedges) {
      if (w.life < 0) continue;
      const picture = pictureOf(w.key);
      if (!picture) continue;
      const left = 1 - w.life / w.maxLife;
      const cut = getCuts(picture, w.pieces)[w.index];
      // Let the refill show through once the wedges have separated.
      const size = w.size * (0.38 + left * 0.66);
      const tumble = computeWedgeTumblePose(w.life, w.maxLife, w.rot, w.index);
      c.save();
      c.translate(w.x, w.y);
      c.rotate(w.rot);
      c.scale(tumble.scaleX, tumble.scaleY);
      const fade = Math.min(1, left / 0.85);
      const alpha = fade * fade * (3 - 2 * fade) * w.opacity;
      c.globalAlpha = alpha;
      c.drawImage(cut.image, cut.x * size, cut.y * size, cut.w * size, cut.h * size);

      // Crystalline fractured-edge specular glint when tumbling past grazing light angle
      if (tumble.edgeGlintAlpha > 0.08) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = alpha * tumble.edgeGlintAlpha * 0.72;
        c.fillStyle = '#ffffff';
        const glintR = Math.max(1.8, size * 0.14);
        c.beginPath();
        c.ellipse(0, 0, glintR * 1.45, glintR * 0.42, 0.35, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    // Luminous early rupture syrup sheen (refined intensity on reduced particles, rich bloom on full)
    c.globalCompositeOperation = 'lighter';
    for (const w of this.wedges) {
      if (w.life < 0) continue;
      const left = 1 - w.life / w.maxLife;
      if (left < 0.25) continue;
      const glowScale = glow ? 0.52 : 0.28;
      c.globalAlpha = left * left * glowScale * w.opacity;
      drawSkyGlow(c, w.x, w.y, w.size * (glow ? 0.31 : 0.22), w.tone);
    }
    c.restore();
  }
}
