/**
 * Royal Crush's magic, designed in the style of longgnjhg/vfx60 and drawn live. Each blast is a few
 * bold shapes: a wavy shockwave with a bright rim and glowing cracks, a crown of crystals that
 * grows out of the hit, a wide flash, glossy drops of candy that arc and fall, and glitter that
 * twinkles where the blast has been. Striped candies fire a broad laser along their row, underneath
 * the candies. There is no smoke. The game only says where each piece starts: the graphics chip
 * moves, shades and fades all of them, in one draw call.
 */
import type { CandyColor } from './types';

export type SpellId = 'burst' | 'quake' | 'nova' | 'bloom' | 'pop' | 'gather' | 'launch' | 'laser' | 'strike' | 'crush' | 'splinter' | 'flake';
export type SpellTint = string | 'rainbow';
type Rgb = readonly [number, number, number];

const STAR = 0, SHARD = 1, MOTE = 2, DROP = 3, WAVE = 6, FLARE = 7, CRYSTAL = 8, BOLT = 9, LASER = 10;

/** Numbers kept per particle; `ATTRIBUTES` below reads them back in the same order. */
export const STRIDE = 26;
/** How long a striped candy's laser takes to reach the end of its row, and to burn out, in seconds. */
export const LASER_FLIGHT = 0.1;
/** Lasers are large and lie underneath the candies, so they let the tiles show through. */
export const LASER_OPACITY = 0.5;
const LASER_SECONDS = 0.42;
/** Half the width of a laser with all its glow, in tiles. The white core is about half a tile wide. */
const LASER_REACH = 1.3;
export const MAX_SPELL_PARTICLES = 3072;
const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function rgbOf(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

/** Candy glows are pastel. Light needs a deeper colour, since its hot parts turn white anyway. */
function deepen(color: Rgb): Rgb {
  const low = Math.min(...color), high = Math.max(...color);
  if (high - low < 0.02) return color;
  const push = Math.min(1, low / high) * 0.75;
  const turn = (c: number) => Math.max(0, high - (high - c) * (1 + push * high / (high - low)));
  return [turn(color[0]), turn(color[1]), turn(color[2])];
}

/** The neighbouring hue that Vfx60 mixes in, so that a blast is not all of one colour. */
function neighbour([r, g, b]: Rgb): Rgb {
  const angle = 0.09 * TAU, c = Math.cos(angle), s = Math.sin(angle) / Math.sqrt(3), t = (1 - c) / 3;
  const turn = (x: number, y: number, z: number) => Math.max(0, Math.min(1, x * (c + t) + y * (t - s) + z * (t + s)));
  return [turn(r, g, b), turn(g, b, r), turn(b, r, g)];
}

const RAINBOW = ['#ff4d6d', '#fb923c', '#fbbf24', '#34d399', '#38bdf8', '#c084fc'].map(rgbOf);
const WHITE: Rgb = [1, 0.96, 0.86];

interface Throw {
  /** Start, from the middle of the blast. All lengths are in blast radii, and times in seconds. */
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  size: number;
  life: number;
  delay?: number;
  /** Air drag. Below zero the particle speeds up, as if pulled in. */
  drag?: number;
  gravity?: number;
  swirl?: number;
  wander?: number;
  /** How far speed draws it out into a comet. */
  stretch?: number;
  bright?: number;
  /** Waves only: how many petals the rim has (0 for round), and how strongly the ground cracks. */
  lobes?: number;
  cracks?: number;
  /** 0 to 1: how cool a comet is, or how large a particle is among its kind. */
  look?: number;
}

/** The particles in the air for one scene. */
export class SpellField {
  readonly data = new Float32Array(MAX_SPELL_PARTICLES * STRIDE);
  /** Slots in use, dead ones included. */
  count = 0;
  /** Goes up when the numbers change, so they are sent to the graphics chip only then. */
  version = 0;
  time = 0;
  private next = 0;
  private until = 0;
  private charged = new Map<string, number>();

  get active(): boolean {
    return this.count > 0;
  }

  step(dt: number): void {
    if (this.count === 0) return;
    this.time += dt;
    if (this.time >= this.until) this.clear();
  }

  clear(): void {
    this.count = this.next = this.time = this.until = 0;
    this.charged.clear();
    this.version++;
  }

  /** True once per wind-up, although the board asks on every frame. */
  startsCharging(key: string): boolean {
    const last = this.charged.get(key);
    if (last !== undefined && this.time - last < 0.6) return false;
    this.charged.set(key, this.time);
    return true;
  }

  cast(id: SpellId, x: number, y: number, radius: number, tint: SpellTint, options: CastOptions = {}): void {
    const { delay = 0, opacity = 1, amount = 1, size = 1, life = 1, heading = 0, reach = 0 } = options;
    const cos = Math.cos(heading), sin = Math.sin(heading);
    const own = tint === 'rainbow' ? null : deepen(rgbOf(tint));
    const beside = own && neighbour(own);
    const scale = radius * size;
    let index = 0;
    const put = (shape: number, given: Throw) => {
      const { x: px = 0, y: py = 0, vx = 0, vy = 0 } = given;
      const p = heading === 0 ? given : { ...given, x: px * cos - py * sin, y: px * sin + py * cos, vx: vx * cos - vy * sin, vy: vx * sin + vy * cos };
      const angle = Math.atan2(p.vy ?? p.y ?? 0, p.vx ?? p.x ?? 0);
      const around = Math.floor(((angle / TAU + 1) % 1) * RAINBOW.length) % RAINBOW.length;
      const plain = shape === WAVE || shape === FLARE;
      const lengths = shape === LASER ? scale : 1;
      const color = own ?? (plain ? (shape === FLARE ? WHITE : RAINBOW[index++ * 3 % RAINBOW.length]) : RAINBOW[around]);
      const second = beside ?? RAINBOW[(around + 1) % RAINBOW.length];
      const birth = this.time + delay + (p.delay ?? 0) * life;
      const span = p.life * life;
      const at = this.next * STRIDE;
      this.next = (this.next + 1) % MAX_SPELL_PARTICLES;
      this.count = Math.min(MAX_SPELL_PARTICLES, this.count + 1);
      this.until = Math.max(this.until, birth + span);
      this.data.set([
        x, y, (p.x ?? 0) * scale, (p.y ?? 0) * scale,
        (p.vx ?? 0) * scale / life, (p.vy ?? 0) * scale / life, (p.drag ?? 2.5) / life, (p.gravity ?? 0) * scale / (life * life),
        birth, span, p.size * scale, shape,
        shape === WAVE ? (p.lobes ?? 0) + (own ? 0 : 100) : (p.stretch ?? 0) * lengths, shape === WAVE ? p.cracks ?? 0 : p.swirl ?? 0, (p.wander ?? 0) * scale, p.bright ?? 1,
        p.look ?? Math.random(), Math.random(), Math.random(), Math.random(),
        ...color, ...second,
      ], at);
      // Opacity travels with the brightness, whose own range is far below 16
      this.data[at + 15] = Math.min(15.9, p.bright ?? 1) + 16 * Math.round(Math.max(0, Math.min(1, opacity)) * 255);
    };
    RECIPES[id](put, amount, reach / scale);
    this.version++;
  }
}

export interface CastOptions {
  delay?: number;
  opacity?: number;
  amount?: number;
  size?: number;
  life?: number;
  /** Which way a spell with a direction points, in radians. */
  heading?: number;
  /** How far a laser runs, in the same units as the board. */
  reach?: number;
}

type Put = (shape: number, p: Throw) => void;

/** `count` throws, evenly spread round the circle but never in step. */
function around(count: number, amount: number, make: (cos: number, sin: number, r: number) => Throw, put: (p: Throw) => void): void {
  const total = Math.max(1, Math.round(count * amount));
  const turn = Math.random() * TAU;
  for (let i = 0; i < total; i++) {
    const a = turn + (i + Math.random() * 0.8) / total * TAU;
    put(make(Math.cos(a), Math.sin(a), Math.random()));
  }
}

const thrown = (speed: number, rest: (r: number) => Omit<Throw, 'vx' | 'vy'>) => (c: number, s: number, r: number): Throw => {
  const v = speed * mix(0.35, 1, Math.random());
  return { x: c * 0.08, y: s * 0.08, vx: c * v, vy: s * v, ...rest(r) };
};

/** Rays of light thrown from the hit, straight and thin. */
const rays = (put: Put, amount: number, count: number, speed: number, life: number) =>
  around(count, amount, (c, s, r) => {
    const v = speed * mix(0.6, 1, r);
    return { x: c * 0.1, y: s * 0.1, vx: c * v, vy: s * v, size: 0.075, life: life * mix(0.7, 1, r), drag: 4.2, stretch: 3, bright: 1.35, look: mix(0.6, 1, r) };
  }, (p) => put(MOTE, p));

/** Glossy drops of candy: thrown up and out, they arc and fall, shrinking as they go. */
const drops = (put: Put, amount: number, count: number, speed: number, size: number, life: number) =>
  around(count, amount, (c, s, r) => {
    const v = speed * mix(0.45, 1, Math.sqrt(r));
    return { x: c * 0.15, y: s * 0.15, vx: c * v, vy: s * v * 0.9 - speed * 0.22, size, life: life * mix(0.7, 1, Math.random()), drag: 2.6, gravity: speed * 1.9 };
  }, (p) => put(DROP, p));

/** Crystals that grow out of the hit like the points of a crown, stand a moment and burn away. */
const crown = (put: Put, amount: number, count: number, inner: number, length: number, life: number, delay = 0) => {
  const total = Math.max(3, Math.round(count * Math.min(1, amount)));
  const turn = Math.random() * TAU;
  for (let i = 0; i < total; i++) {
    const a = turn + (i + (Math.random() - 0.5) * 0.4) / total * TAU;
    const c = Math.cos(a), s = Math.sin(a);
    // Long and short points take turns
    const size = length * (i % 2 ? mix(0.55, 0.7, Math.random()) : mix(0.9, 1.1, Math.random()));
    put(CRYSTAL, { x: c * inner, y: s * inner, vx: c, vy: s, size, life: life * mix(0.85, 1, Math.random()), delay: delay + Math.random() * 0.03, bright: 1.1 });
  }
};

/** Glitter that hangs where the front has passed. */
const wake = (put: Put, amount: number, count: number, front: number) =>
  around(count, amount, (c, s, r) => {
    const far = mix(0.25, 0.95, Math.sqrt(r));
    return { x: c * far, y: s * far, vx: c * 0.35, vy: s * 0.35 - 0.1, size: 0.15, life: mix(0.34, 0.56, Math.random()), delay: 0.08 + front * far * far * 0.6, drag: 2.6, wander: 0.05, bright: 1.35 };
  }, (p) => put(STAR, p));

/** Forked bolts that crackle outward from a point. */
const bolts = (put: Put, amount: number, count: number, length: number, life: number, delay = 0) =>
  around(count, amount, (c, s, r) => ({ x: c * 0.06, y: s * 0.06, vx: c, vy: s, size: length * mix(0.7, 1, r), life: life * mix(0.7, 1, r), delay: delay + r * 0.05, bright: 1.4 }), (p) => put(BOLT, p));

const RECIPES: Record<SpellId, (put: Put, amount: number, reach: number) => void> = {
  /** One wrapped candy: the ground cracks and a crown of crystal springs up. */
  burst(put, n) {
    put(WAVE, { size: 1.15, life: 0.52, cracks: 0.9, bright: 1.05 });
    crown(put, n, 10, 0.12, 0.6, 0.37, 0.02);
    rays(put, n, 16, 6.2, 0.38);
    drops(put, n, 12, 4.6, 0.09, 0.62);
    put(FLARE, { size: 1.6, life: 0.26, bright: 0.9 });
    wake(put, n, 14, 0.34);
  },
  /** Two wrapped candies: two waves, and a crown inside a crown. */
  quake(put, n) {
    put(WAVE, { size: 1.12, life: 0.58, cracks: 1, bright: 1.1 });
    put(WAVE, { size: 0.72, life: 0.48, delay: 0.08, lobes: 9, cracks: 0.6 });
    crown(put, n, 14, 0.24, 0.52, 0.4, 0.04);
    crown(put, n, 8, 0.05, 0.34, 0.37);
    rays(put, n, 24, 6.2, 0.44);
    drops(put, n, 18, 4.6, 0.066, 0.68);
    bolts(put, n, 5, 0.75, 0.3, 0.04);
    put(FLARE, { size: 1.35, life: 0.3, bright: 0.85 });
    wake(put, n, 22, 0.36);
  },
  /** A color bomb: rings of light that open like flowers, one after another. */
  nova(put, n) {
    put(WAVE, { size: 1.12, life: 0.62, cracks: 1, bright: 1.1 });
    put(WAVE, { size: 0.8, life: 0.54, delay: 0.09, lobes: 8, cracks: 0.3 });
    put(WAVE, { size: 0.5, life: 0.46, delay: 0.18, lobes: 5, cracks: 0 });
    rays(put, n, 28, 6.2, 0.46);
    drops(put, n, 22, 4.4, 0.062, 0.72);
    bolts(put, n, 7, 0.7, 0.32, 0.05);
    put(FLARE, { size: 1.2, life: 0.32, bright: 0.85 });
    wake(put, n, 30, 0.42);
  },
  /** A new special candy, or a small hit: a lotus of light. */
  bloom(put, n) {
    put(WAVE, { size: 1.15, life: 0.5, lobes: 6, cracks: 0.3 });
    crown(put, n, 8, 0.16, 0.5, 0.42);
    put(FLARE, { size: 1.4, life: 0.26, bright: 0.8 });
    drops(put, n, 5, 3.6, 0.12, 0.48);
    wake(put, n, 7, 0.26);
  },
  /** One matched candy. Kept small: matches happen all the time, and blasts should stand out. */
  pop(put, n) {
    // When half the board goes at once, the crystals are enough
    if (n > 0.4) put(WAVE, { size: 0.95, life: 0.3, lobes: 5, cracks: 0, bright: 0.95 });
    crown(put, n * 0.75, 6, 0.2, 0.42, 0.26);
    drops(put, n, 4, 4.4, 0.17, 0.48);
    rays(put, n, 5, 6.5, 0.26);
    around(3, n, thrown(3, () => ({ size: 0.24, life: mix(0.3, 0.46, Math.random()), drag: 3.4, bright: 1.3 })), (p) => put(STAR, p));
  },
  /** A striped candy goes off: the light gathers to a point and fires. */
  launch(put, n) {
    put(FLARE, { size: 2.6, life: 0.3, bright: 1 });
    put(STAR, { size: 1.3, life: 0.42, bright: 1.3, look: 0.8 });
    rays(put, n, 5, 3.4, 0.22);
  },
  /** One arm of a striped candy's laser, with the sparks it cuts from the wall. */
  laser(put, n, reach) {
    put(LASER, { vx: 1, size: reach, life: LASER_SECONDS, stretch: LASER_REACH, bright: 1 });
    const hit = LASER_FLIGHT * 0.85;
    put(FLARE, { x: reach, size: 1.8, life: 0.34, delay: hit, bright: 1 });
    for (let i = 0, total = Math.max(3, Math.round(9 * n)); i < total; i++) {
      const a = Math.PI + (Math.random() - 0.5) * 2.4;
      const v = mix(2.6, 6.5, Math.random());
      put(MOTE, { x: reach - 0.04, y: mix(-0.25, 0.25, Math.random()), vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: 0.17, life: mix(0.16, 0.34, Math.random()), delay: hit + Math.random() * 0.16, drag: 4.5, gravity: 4, stretch: 1.8, bright: 1.45 });
    }
    // A spark or two leaps off to the sides wherever the beam cuts
    for (let i = 0, total = Math.round(reach * n); i < total; i++) {
      const at = (i + Math.random()) / total;
      const side = i % 2 ? 1 : -1;
      put(MOTE, { x: at * reach, y: side * 0.26, vx: mix(0.6, 2, Math.random()), vy: side * mix(2.4, 5, Math.random()), size: 0.15, life: mix(0.18, 0.3, Math.random()), delay: LASER_FLIGHT * at, drag: 5, stretch: 1.5, bright: 1.45 });
    }
  },
  /** Where a bolt of lightning lands. */
  strike(put, n) {
    put(WAVE, { size: 0.62, life: 0.3, cracks: 0, bright: 0.9 });
    bolts(put, n, 4, 0.62, 0.24);
    put(STAR, { size: 0.5, life: 0.24, bright: 1.2, look: 0.7 });
  },
  /** One heavy blow. The hammer. */
  crush(put, n) {
    put(WAVE, { size: 1.2, life: 0.52, cracks: 1.3, bright: 1.1 });
    crown(put, n, 9, 0.2, 0.5, 0.44);
    around(7, n, (c, s, r) => ({ x: c * 0.2, y: s * 0.2, vx: c * mix(1.4, 3, r), vy: s * 1.6 - mix(1, 2.6, Math.random()), size: 0.17, life: mix(0.46, 0.7, r), drag: 1.6, gravity: 9, bright: 1.15 }), (p) => put(SHARD, p));
    rays(put, n, 14, 5.8, 0.34);
    drops(put, n, 8, 4.4, 0.11, 0.58);
    put(FLARE, { size: 1.5, life: 0.28, bright: 1 });
  },
  /** A hard blocker breaking: a flower of splinters, and a few that drop. */
  splinter(put, n) {
    crown(put, n, 7, 0.2, 0.55, 0.36);
    around(4, n, (c, s, r) => ({ x: c * 0.3, y: s * 0.3, vx: c * mix(1.2, 2.6, r), vy: s * 1.4 - mix(0.8, 2.4, Math.random()), size: 0.22, life: mix(0.42, 0.62, r), drag: 1.6, gravity: 9, bright: 1.1 }), (p) => put(SHARD, p));
  },
  /** A soft blocker breaking: it opens like a flower and lets a few sparks go. */
  flake(put, n) {
    put(WAVE, { size: 0.95, life: 0.4, lobes: 7, cracks: 0.5, bright: 0.95 });
    around(7, n, thrown(3.4, () => ({ size: 0.12, life: mix(0.26, 0.44, Math.random()), drag: 3.8, gravity: 2, stretch: 0.6, bright: 1.35 })), (p) => put(MOTE, p));
  },
  /** The wind-up all of them share: streamers pulled inward, faster and hotter until the blast. */
  gather(put, n) {
    const span = GATHER_SECONDS;
    const pull = 2.6 / span;
    const fall = (c: number, s: number, far: number, life: number) => {
      const f = pull / (Math.exp(pull * life) - 1);
      return { x: c * far, y: s * far, vx: -c * far * f, vy: -s * far * f, life, drag: -pull, swirl: 3 };
    };
    // Curved arms of light, thin at the tail, that wind into the middle
    around(9, n, (c, s, r) => ({ ...fall(c, s, mix(0.7, 1.1, r), span * 0.72), size: 0.1, stretch: 1.6, bright: 1.25 }), (arm) => {
      for (let i = 0; i < ARM_BEADS; i++) {
        const back = i / ARM_BEADS;
        put(MOTE, { ...arm, delay: back * span * 0.26, size: arm.size * mix(1, 0.45, back), look: mix(0.8, 0.4, back) });
      }
    });
    put(STAR, { size: 0.4, life: span, drag: -pull, bright: 1, look: 0.9 });
  },
};

const ARM_BEADS = 9;

/** The board telegraphs a blast for 0.46 s, and effects run at 0.8 speed. */
export const GATHER_SECONDS = 0.37;

/** Which blast suits an explosion of `radius` cells. */
export function spellForBlast(radius: number): SpellId {
  if (radius >= 2.3) return 'quake';
  return radius >= 1.4 ? 'burst' : 'bloom';
}

/** What a spell takes its colour from. A color bomb has none of its own, so it uses them all. */
export function spellTint(palette: Record<CandyColor, { glow: string }>, color: CandyColor | undefined): SpellTint {
  return color ? palette[color].glow : 'rainbow';
}

// ---------------- Drawing ----------------

const ATTRIBUTES = [['aPlace', 4], ['aThrow', 4], ['aSpan', 4], ['aFeel', 4], ['aRnd', 4], ['aMid', 3], ['aAccent', 3]] as const;

const VERTEX = `#version 300 es
precision highp float;
in vec2 aCorner; in vec4 aPlace, aThrow, aSpan, aFeel, aRnd; in vec3 aMid, aAccent;
uniform vec4 uView; uniform float uTime;
out vec2 vQ, vParam; out float vK, vAge, vTail, vCool; flat out float vShape, vBright, vOpacity; flat out vec4 vR; flat out vec3 vMid, vAccent;
void main() {
  float age = uTime - aSpan.x, k = age / aSpan.y, shape = aSpan.w, stretch = aFeel.x, drag = aThrow.z;
  vQ = aCorner; vParam = aFeel.xy; vK = k; vAge = age; vShape = shape; vR = aRnd; vMid = aMid; vAccent = aAccent; vTail = 0.0;
  vOpacity = floor(aFeel.w / 16.0) / 255.0; vBright = mod(aFeel.w, 16.0); vCool = stretch > 2.0 ? 1.0 - aRnd.x : -1.0;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (shape > 9.5) {                         // laser: a strip along its path, measured in tiles or so
    vec2 way = normalize(aThrow.xy), side = vec2(way.y, -way.x); float wide = stretch, along = (0.5 + 0.5 * aCorner.y) * (aSpan.z + wide);
    vParam = vec2(along, aSpan.z) / (wide * 0.76); vec2 on = aPlace.xy + way * along + side * aCorner.x * wide;
    gl_Position = vec4((on - uView.xy) / uView.zw * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0); return;
  }
  if (shape > 7.5) {                         // crystal or bolt: rooted where it starts, growing outward
    vec2 way = normalize(aThrow.xy), side = vec2(way.y, -way.x); float grow = 1.0 - pow(1.0 - clamp(age / 0.11, 0.0, 1.0), 3.0), len = aSpan.z * grow;
    vec2 tip = aPlace.xy + aPlace.zw + way * len * (0.5 + 0.5 * aCorner.y) + side * aCorner.x * (shape > 8.5 ? aSpan.z * 0.28 : len * 0.17);
    gl_Position = vec4((tip - uView.xy) / uView.zw * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0); return;
  }
  float e = exp(-drag * age);
  vec2 p = aPlace.zw + aThrow.xy * (1.0 - e) / drag, v = aThrow.xy * e;
  p.y += 0.5 * aThrow.w * age * age; v.y += aThrow.w * age;
  float s = aFeel.y * (1.0 - exp(-age * 1.5)), c0 = cos(s), s0 = sin(s); mat2 m = mat2(c0, s0, -s0, c0);
  p = m * p; v = m * v + aFeel.y * 1.5 * exp(-age * 1.5) * vec2(-p.y, p.x);
  // Wandering air takes hold as the launch speed fades
  p += aFeel.z * (1.0 - e) * vec2(sin(aRnd.y * 9.0 + age * 7.0) + cos(aRnd.z * 7.0 + age * 5.0), sin(aRnd.w * 8.0 + age * 6.0));
  float speed = length(v), size = aSpan.z; vec2 dir = vec2(0.0, 1.0);
  if (shape < 5.0) {
    float turn = (aRnd.y - 0.5) * 1.2 + age * (aRnd.z - 0.5) * 5.0; vec2 out0 = length(aThrow.xy) > 0.001 ? normalize(aThrow.xy) : vec2(0.0, 1.0);
    bool opens = shape > 0.5 && shape < 1.5; // shards leave pointing outward, and then tumble
    dir = stretch > 0.0 && speed > 0.001 ? v / speed : opens ? mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * out0 : vec2(sin(turn), cos(turn));
    if (shape > 2.5) dir = vec2(0.0, 1.0);   // drops keep their shine on top
    // A few large particles among many small ones read better than an even spread
    size *= mix(0.55, 1.7, aRnd.x * aRnd.x * aRnd.x) * smoothstep(0.0, 0.08, k) * (1.0 - k * k * 0.8);
    if (drag < 0.0) { vK = 0.62 * (1.0 - k); size *= (0.5 + 0.7 * k) / max(1.0 - k * k * 0.8, 0.2); }
  }
  float pull = stretch > 0.0 && shape < 5.0 ? min(stretch * speed / max(aSpan.z, 1.0) * 0.045, drag < 0.0 ? 1.8 + stretch : 7.0) : 0.0;
  vTail = clamp(pull, 0.0, 1.0);
  vec2 q = vec2(aCorner.x * (shape > 6.5 ? 1.5 : 1.0), aCorner.y * (1.0 + pull)) * size;
  vec2 at = aPlace.xy + p + dir * (q.y - pull * size * 0.6) + vec2(dir.y, -dir.x) * q.x;
  gl_Position = vec4((at - uView.xy) / uView.zw * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vQ, vParam; in float vK, vAge, vTail, vCool; flat in float vShape, vBright, vOpacity; flat in vec4 vR; flat in vec3 vMid, vAccent;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// Distance to the borders of a web of cells, for cracked ground
float web(vec2 p) {
  vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 g = vec2(x, y), o = g + vec2(hash(i + g + 7.1), hash(i + g + 31.7)) * 0.9 - f; float d = dot(o, o);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
vec3 hue(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0) * 0.8 + 0.2; }
void main() {
  vec3 hot = mix(vMid, vec3(1.0), 0.38), edge = mix(vMid, vec3(1.0), 0.88), tone = mix(vMid, vAccent, vR.w * 0.7), col; vec2 q = abs(vQ);
  float a, core, light0 = 1.0, heat = exp(-vK * 3.5), r = length(vQ);
  if (vShape > 9.5) {                       // laser: a white-hot core in a coloured glow, with pulses racing along it
    float s = vParam.x, L = vParam.y, t = min(vAge / ${LASER_FLIGHT.toFixed(3)}, 1.0), back = (L + 0.6) * t - s;
    if (back < -0.9) discard;
    float flying = 1.0 - smoothstep(1.0, 1.4, vAge / ${LASER_FLIGHT.toFixed(3)}), off = smoothstep(0.62, 1.0, vK);
    float power = mix(1.7, 1.0, smoothstep(0.0, 0.16, vAge)) * (1.0 - off * 0.88) * (0.93 + 0.07 * sin(vAge * 130.0));
    float pulse = pow(0.5 + 0.5 * sin(s * 1.7 - vAge * 62.0), 10.0), tip = mix(1.0, clamp(back / 2.2, 0.0, 1.0), flying), w = 0.2 * power * tip * (1.0 + 0.6 * pulse * (1.0 - off)) + 0.004;
    float on = smoothstep(-0.06, 0.1, back) * (1.0 - smoothstep(L - 0.02, L + 0.1, s)), side = 1.0 - smoothstep(0.5, 1.0, q.x);
    core = 1.0 - smoothstep(w * 0.55, w, q.x);
    float sheath = exp(-pow(q.x / (w * 1.7), 2.0)), glow = exp(-q.x * 5.0) * 0.6 * side * power;
    // Two fine threads of light wind round the beam
    float swing = sin(s * 1.9 - vAge * 34.0) * 0.3 * power, thread = max(exp(-abs(vQ.x - swing) * 42.0), exp(-abs(vQ.x + swing) * 42.0)) * 0.7 * (1.0 - off) * tip;
    vec2 nose = vec2(vQ.x * 1.1, (back - 0.25) * 0.8); float head = exp(-dot(nose, nose) * 9.0) * flying * side;
    float dim = 1.0 - smoothstep(0.86, 1.0, vK), colour = clamp(max(sheath, thread) + glow, 0.0, 1.0) * on;
    vec3 lit = vMid * colour * 1.15 + hot * sheath * on * 0.35 + vec3(1.0) * (core * on * 0.9 + head * 1.2);
    a = clamp(max(colour * 0.72, core * on) + head, 0.0, 1.0);
    color = vec4(min(lit * vBright, 1.0), a) * dim * vOpacity; return;
  }
  if (vShape > 8.5) {                       // bolt: a jagged line that flickers
    float y = vQ.y * 0.5 + 0.5, step0 = floor(vAge * 26.0), kink = (abs(fract(y * 3.5 + vR.x * 5.0) - 0.5) * 2.0 - 0.5) * 0.45 + (noise(vec2(y * 9.0 + step0 * 3.7, vR.y * 40.0)) - 0.5) * 0.8;
    float d = abs(vQ.x - kink * smoothstep(0.0, 0.2, y)), thin = mix(0.13, 0.03, y), on = 1.0 - smoothstep(0.45, 1.0, vK);
    core = 1.0 - smoothstep(thin * 0.4, thin, d); a = max(core, exp(-d * 9.0) * 0.4) * smoothstep(1.0, 0.85, y) * smoothstep(1.0, 0.8, abs(vQ.x)) * on * (0.7 + 0.3 * sin(vAge * 90.0 + vR.z * 6.0));
    col = mix(vMid, vec3(1.0), core * 0.85) * vBright; color = vec4(min(col, 1.0) * a, a * 0.7) * vOpacity; return;
  }
  if (vShape > 7.5) {                       // crystal: cut faces, a bright ridge, a glowing root; it burns away from the edges in
    float y = vQ.y * 0.5 + 0.5, wide = y < 0.3 ? mix(0.45, 1.0, y / 0.3) : pow(1.0 - (y - 0.3) / 0.7, 0.85), x = vQ.x / max(wide, 0.01), ridge = (vR.y - 0.5) * 0.5;
    if (abs(x) > 1.0) discard;
    float side = step(ridge, x), upper = step(0.3 + abs(x) * 0.12, y), n = noise(vec2(vQ.x * 2.0, y * 5.0) + vR.zw * 20.0), burnt = smoothstep(0.5, 1.0, vK) * 1.25;
    float rim = smoothstep(0.72, 0.95, abs(x)), spine = exp(-abs(x - ridge) * wide * 14.0), glint = exp(-pow((y - vK * 2.2 + 0.2) * 7.0, 2.0));
    a = smoothstep(burnt - 0.08, burnt, n * 0.75 + 0.25 + (1.0 - abs(x)) * 0.12); float fire = burnt > 0.01 ? 1.0 - smoothstep(burnt, burnt + 0.14, n * 0.75 + 0.25 + (1.0 - abs(x)) * 0.12) : 0.0;
    vec3 deep = mix(vMid, vAccent, 0.5) * 0.5; col = mix(mix(deep, vMid, 0.35 + 0.4 * n), mix(vMid, hot, 0.55), side) * mix(0.85, 1.12, upper);
    col += edge * (rim * 0.3 + spine * 0.5 + glint * 0.7 + fire * 0.9) + hot * exp(-y * 5.0) * (0.5 + heat); a *= 0.94;
    color = vec4(min(col * vBright, 1.0) * a, a) * vOpacity; return;
  }
  if (vShape > 6.5) {                       // flash: a white heart, rays, and a wide streak of light
    vec2 w = vec2(vQ.x * 1.5, vQ.y); float rr = length(w), beams = noise(vec2(atan(w.y, w.x) * 5.0 + vR.x * 40.0, rr * 1.5 - vAge * 4.0)), fade = 1.0 - smoothstep(0.5, 1.0, rr);
    float streak = exp(-q.y * 42.0) * pow(max(1.0 - q.x, 0.0), 1.6) + 0.45 * exp(-q.x * 60.0) * pow(max(1.0 - q.y, 0.0), 2.4);
    vec3 light = edge * (exp(-rr * rr * 80.0) * 1.3 + streak) + hot * exp(-rr * rr * 24.0) * 0.4 + vMid * smoothstep(0.45, 0.95, beams) * exp(-rr * 2.4) * 1.3 * fade;
    light *= smoothstep(0.0, 0.08, vK) * pow(1.0 - vK, 1.8) * vBright; a = min(max(light.r, max(light.g, light.b)), 1.0);
    color = vec4(min(light, vec3(a)), a * 0.8) * vOpacity; return;
  }
  if (vShape > 5.5) {                       // shockwave: a wavy bright rim, a dark translucent body and glowing cracks, all burning away
    bool rainbow = vParam.x > 50.0; float lobes = rainbow ? vParam.x - 100.0 : vParam.x, an = atan(vQ.y, vQ.x), gone = smoothstep(0.3, 1.0, vK);
    vec3 mid = rainbow ? hue(an / 6.283 + vK * 0.25 + vR.x) : vMid, pale = mix(mid, vec3(1.0), 0.8);
    vec2 on = vec2(cos(an), sin(an)); float n = noise(on * 3.0 + vR.yz * 20.0 + vAge * 0.8), fine = noise(on * 8.0 + r * 4.0 + vR.zy * 30.0 - vAge * 2.0);
    float petal = lobes > 0.5 ? 0.24 * (1.0 - pow(abs(cos((an + vR.x * 6.283 + vAge * 0.7) * lobes * 0.5)), 0.6)) : 0.0;
    float reach = (0.1 + 0.84 * (1.0 - pow(1.0 - vK, 3.6))) * (1.0 - petal), d = reach - (n - 0.5) * 0.16 * reach - r;
    float inside = smoothstep(0.0, 0.025, d), wide = mix(0.045, 0.018, vK), lip = inside * exp(-max(d, 0.0) / wide), halo = (1.0 - inside) * exp(min(d, 0.0) * 13.0) * 0.4;
    float band = inside * exp(-max(d, 0.0) * mix(5.0, 9.0, vK)) * smoothstep(gone * 1.2 - 0.1, gone * 1.2 + 0.35, fine) * (1.0 - smoothstep(0.12, 0.5, vK)); // tints the board only as it bursts
    float cracks = 0.0;
    if (vParam.y > 0.0) { float c = web(vQ * 5.5 + vR.yz * 30.0 + (n - 0.5) * 0.5); cracks = inside * (1.0 - smoothstep(0.03, 0.13, c)) * vParam.y * smoothstep(0.05, 0.3, r) * (1.0 - smoothstep(0.26, 0.62, vK)) * (0.45 + 0.55 * smoothstep(0.35, 0.7, fine)); }
    float left = 1.0 - gone * gone; vec3 deep = mid * 0.32;
    float cover = band * 0.5 * left, shine = clamp((lip * 1.05 + halo + cracks * 0.8) * left, 0.0, 1.0);
    col = mix(mid, pale, clamp(lip * 1.1 + cracks * 0.35, 0.0, 1.0)) * vBright;
    vec3 body = mix(deep, mid, fine * 0.8) * cover; float edge0 = smoothstep(1.0, 0.93, r);
    color = vec4(min(body * (1.0 - shine) + min(col, 1.0) * shine, 1.0), cover * (1.0 - shine) + shine * 0.85) * edge0 * vOpacity; return;
  }
  {
    if (vShape < 0.5) {                     // four-point star
      float st = pow(q.x, 0.52) + pow(q.y, 0.52); core = 1.0 - smoothstep(0.4, 0.85, st);
      a = max(1.0 - smoothstep(0.82, 0.98, st), 0.22 * exp(-r * r * 5.0) * (1.0 - smoothstep(0.7, 1.0, r)));
    } else if (vShape < 1.5) {              // cut shard: facets that flash as it tumbles
      float dd = q.x * 1.9 + q.y, side = sign(vQ.x) * 0.9 + sign(vQ.y) * 0.5, flash = pow(0.5 + 0.5 * sin(vAge * (14.0 + vR.y * 20.0) + vR.z * 6.3), 6.0), lit = 0.5 + 0.5 * sin(vAge * (10.0 + vR.y * 14.0) + side * 1.7 + vR.z * 6.3);
      a = 1.0 - smoothstep(0.88, 0.98, dd);
      core = lit * lit * 0.6 + smoothstep(0.72, 0.9, dd) * 0.5 + exp(-min(q.x * 1.9, q.y) * 16.0) * 0.45 + flash * step(0.9, side) * 1.4;
    } else {                                // spark: round at rest, a comet with a tapered tail at speed
      float along = clamp((vQ.y + 1.0) / 1.7, 0.0, 1.0), comet = pow(max(1.0 - q.x / (0.15 + 0.7 * along), 0.0), 1.4) * along * along * (1.0 - smoothstep(0.6, 1.0, vQ.y));
      a = mix(min(exp(-r * r * 20.0) * 1.3, 1.0) * (1.0 - smoothstep(0.8, 1.0, r)), comet, vTail); core = mix(exp(-r * r * 34.0), smoothstep(0.35, 0.8, comet), vTail);
    }
    if (vShape < 0.5 || vShape > 1.5) light0 = mix(0.9, 0.65, smoothstep(0.1, 0.5, vK)); // sparks and stars add light to the board, crystals cover it
    // Born white-hot, cooling through the colours, with a flicker that grows as it dies
    float flicker = 1.0 - (0.1 + 0.4 * vK) * (0.5 + 0.5 * sin(vAge * (22.0 + vR.z * 26.0) + vR.y * 6.3));
    col = mix(tone, hot, clamp(core + heat * 0.5, 0.0, 1.0)) + edge * core * (0.2 + 0.7 * heat);
    if (vShape > 0.5 && vShape < 1.5) col = mix(mix(vMid, vAccent, 0.35) * 0.62, mix(vMid, hot, 0.5), smoothstep(0.1, 0.7, core)) + edge * smoothstep(0.75, 1.5, core) * 0.9;
    float cool = vTail * step(1.5, vShape) * (vCool < 0.0 ? smoothstep(0.75, -0.6, vQ.y) : max(vCool, smoothstep(0.6, -0.9, vQ.y)));
    col = mix(col, mix(vMid, vAccent, smoothstep(0.3, 0.9, cool)) * 1.1, cool * 0.8) * vBright; a *= flicker;
  }
  if (vShape > 2.5) {                       // drop of candy: a glossy ball, lit from above, with colour shining through below
    float dome = sqrt(max(1.0 - r * r, 0.0)); vec2 up = vQ - vec2(-0.32, -0.4); a = 1.0 - smoothstep(0.86, 0.98, r);
    vec3 own = mix(mix(vMid, vAccent, vR.w * vR.w), hot, step(0.72, vR.y) * 0.75); // some are paler, like sugar
    col = mix(own * 0.55, mix(own, edge, 0.15), clamp(dome * 0.75 - vQ.y * 0.35, 0.0, 1.0)) + mix(tone, hot, 0.5) * smoothstep(0.3, 0.85, vQ.y) * dome * 0.7 + edge * exp(-dot(up, up) * 16.0) * 1.1 + edge * heat * 0.35;
    color = vec4(min(col * vBright, 1.0), 1.0) * a * (1.0 - smoothstep(0.82, 1.0, vK)) * vOpacity; return;
  }
  a *= 1.0 - smoothstep(0.6, 1.0, vK);
  if (a < 0.004) discard;
  color = vec4(min(col, 1.0) * a, a * light0) * vOpacity;
}`;

class SpellRenderer {
  readonly canvas = document.createElement('canvas');
  private readonly gl: WebGL2RenderingContext;
  private view: WebGLUniformLocation | null = null;
  private time: WebGLUniformLocation | null = null;
  private sent: SpellField | null = null;
  private sentVersion = -1;
  private lost = false;

  constructor() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error('No WebGL 2');
    this.gl = gl;
    // Phones take the graphics chip away from pages in the background
    this.canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.lost = true; });
    this.canvas.addEventListener('webglcontextrestored', () => {
      try {
        this.build();
        this.lost = false;
      } catch {
        // Still unusable: the plain effects go on
      }
    });
    this.build();
  }

  get usable(): boolean {
    return !this.lost;
  }

  private build(): void {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const why = gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader)).join('\n');
      throw new Error(`Spell shaders: ${why || gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);
    this.view = gl.getUniformLocation(program, 'uView');
    this.time = gl.getUniformLocation(program, 'uTime');

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'aCorner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, MAX_SPELL_PARTICLES * STRIDE * 4, gl.DYNAMIC_DRAW);
    let offset = 0;
    for (const [name, size] of ATTRIBUTES) {
      const place = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
      gl.vertexAttribDivisor(place, 1);
      offset += size;
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.sent = null;
  }

  render(field: SpellField, x: number, y: number, width: number, height: number, scale: number): void {
    const { gl, canvas } = this;
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (this.sent !== field || this.sentVersion !== field.version) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, field.data, 0, field.count * STRIDE);
      this.sent = field;
      this.sentVersion = field.version;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(this.view, x, y, width, height);
    gl.uniform1f(this.time, field.time);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, field.count);
  }
}

let renderer: SpellRenderer | null | undefined;
let assumed: boolean | null = null;

function rendererOf(): SpellRenderer | null {
  if (renderer !== undefined) return renderer;
  try {
    renderer = typeof document === 'undefined' ? null : new SpellRenderer();
  } catch {
    renderer = null;
  }
  return renderer;
}

/** False where the device cannot draw spells. The plain effects are used there. */
export function spellsReady(): boolean {
  return assumed ?? rendererOf()?.usable ?? false;
}

/** For tests, which have no graphics chip: null asks the device again. */
export function assumeSpells(ready: boolean | null): void {
  assumed = ready;
}

/** Builds the shaders while the game loads, so that the first blast does not wait for them. */
export function preloadSpells(): void {
  const field = new SpellField();
  field.cast('pop', 4, 4, 4, '#ffffff');
  field.time = 0.1;
  rendererOf()?.render(field, 0, 0, 8, 8, 1);
}

/** Sharp enough for sparks, without a phone's full resolution. */
const MAX_SCALE = 2;
const MAX_SIDE = 1400;

/** Draws the field over the given part of the board, in the units `ctx` is using. */
export function drawSpells(ctx: CanvasRenderingContext2D, field: SpellField, x: number, y: number, width: number, height: number): void {
  if (!field.active) return;
  const live = rendererOf();
  if (!live?.usable) return;
  const scale = Math.min(MAX_SCALE, ctx.getTransform?.().a || 1, MAX_SIDE / Math.max(width, height));
  live.render(field, x, y, width, height, scale);
  ctx.drawImage(live.canvas, x, y, width, height);
}
