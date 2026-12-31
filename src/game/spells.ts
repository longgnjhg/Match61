/**
 * Live blasts from the 3D spells of longgnjhg/vfx60, without their smoke. Its particle, shock ring
 * and flare shaders (geometry-vfx.js) are ported here to the flat board. The game only says where
 * each particle starts and how it is thrown: the graphics chip moves, shades and fades all of
 * them, in one draw call.
 */
import type { CandyColor } from './types';

export type SpellId = 'burst' | 'quake' | 'nova' | 'bloom' | 'pop' | 'gather' | 'lance' | 'strike' | 'crush' | 'splinter' | 'flake';
export type SpellTint = string | 'rainbow';
type Rgb = readonly [number, number, number];

const STAR = 0, SHARD = 1, MOTE = 2, PETAL = 4, RING = 6, FLARE = 7;

/** Numbers kept per particle; `ATTRIBUTES` below reads them back in the same order. */
export const STRIDE = 26;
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
    const { delay = 0, opacity = 1, amount = 1, size = 1, life = 1, heading = 0 } = options;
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
      const plain = shape === RING || shape === FLARE;
      const color = own ?? (plain ? (shape === FLARE ? WHITE : RAINBOW[index++ * 2 % RAINBOW.length]) : RAINBOW[around]);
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
        p.stretch ?? 0, p.swirl ?? 0, (p.wander ?? 0) * scale, p.bright ?? 1,
        p.look ?? Math.random(), Math.random(), Math.random(), Math.random(),
        ...color, ...second,
      ], at);
      // Opacity travels with the brightness, whose own range is far below 16
      this.data[at + 15] = Math.min(15.9, p.bright ?? 1) + 16 * Math.round(Math.max(0, Math.min(1, opacity)) * 255);
    };
    RECIPES[id](put, amount);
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

/** Crystals leave from a ring, so that they fly apart instead of piling up in the middle. */
const crystal = (speed: number, rest: (r: number) => Omit<Throw, 'vx' | 'vy'>) => (c: number, s: number, r: number): Throw => {
  const v = speed * mix(0.45, 1, r);
  return { x: c * 0.24, y: s * 0.24, vx: c * v, vy: s * v, ...rest(r) };
};

/** Beads of light behind each comet's head. */
const BEADS = 8;

/** Comets that lead the blast on curved paths, each drawing a trail that cools and thins. */
const comets = (put: Put, amount: number, count: number, speed: number, life: number, width = 0.085) =>
  around(count, amount, (c, s, r) => {
    const v = speed * mix(0.7, 1, r);
    return {
      x: c * 0.12, y: s * 0.12, vx: c * v, vy: s * v, size: width, life: life * mix(0.75, 1, r),
      drag: 3.4, stretch: 0.9, swirl: (Math.random() < 0.5 ? -1 : 1) * mix(0.5, 1.5, Math.random()), look: 0.8, bright: 1.3,
    };
  }, (head) => {
    for (let i = BEADS; i >= 0; i--) {
      const back = i / BEADS;
      put(MOTE, { ...head, size: head.size * mix(1, 0.4, back), delay: i * 0.013, bright: mix(1.3, 0.85, back), look: mix(0.8, 0.5, back) });
    }
  });

/** Glitter that hangs where the front has passed. */
const wake = (put: Put, amount: number, count: number, front: number) =>
  around(count, amount, (c, s, r) => {
    const far = mix(0.25, 0.95, Math.sqrt(r));
    return { x: c * far, y: s * far, vx: c * 0.35, vy: s * 0.35 - 0.1, size: 0.15, life: mix(0.26, 0.46, Math.random()), delay: front * far * far * 0.6, drag: 2.6, wander: 0.05, bright: 1.35 };
  }, (p) => put(STAR, p));

const RECIPES: Record<SpellId, (put: Put, amount: number) => void> = {
  /** Smoke Crown without the smoke: rays, a glass ring and splinters. One wrapped candy. */
  burst(put, n) {
    put(RING, { size: 1.12, life: 0.56, bright: 1 });
    put(FLARE, { size: 1.5, life: 0.34, bright: 1 });
    comets(put, n, 11, 5, 0.5);
    around(46, n, thrown(4.6, () => ({ size: 0.1, life: mix(0.34, 0.66, Math.random()), drag: 3.6, stretch: 0.8, gravity: 0.7, bright: 1.5 })), (p) => put(MOTE, p));
    around(9, n, crystal(2.7, () => ({ size: 0.17, life: mix(0.42, 0.68, Math.random()), drag: 2.8, gravity: 1.2, bright: 1.2 })), (p) => put(SHARD, p));
    wake(put, n, 14, 0.34);
  },
  /** The blast at the end of Void Collapse: two fronts and a hail of crystal. Two wrapped candies. */
  quake(put, n) {
    put(RING, { size: 1.12, life: 0.62, bright: 1.1 });
    put(RING, { size: 0.76, life: 0.54, delay: 0.09, bright: 0.9 });
    put(FLARE, { size: 1.45, life: 0.4, bright: 1.1 });
    comets(put, n, 16, 5, 0.58);
    around(84, n, thrown(4.8, () => ({ size: 0.075, life: mix(0.4, 0.78, Math.random()), drag: 3.4, stretch: 0.8, gravity: 0.6, bright: 1.6 })), (p) => put(MOTE, p));
    around(16, n, crystal(3.2, () => ({ size: 0.135, life: mix(0.46, 0.8, Math.random()), drag: 2.7, gravity: 1, bright: 1.25 })), (p) => put(SHARD, p));
    wake(put, n, 26, 0.36);
  },
  /** Nova Rings: rings of light thrown off one after another. A color bomb. */
  nova(put, n) {
    for (let i = 0; i < 3; i++) put(RING, { size: 1.12 - i * 0.22, life: 0.6, delay: i * 0.085, bright: 1.05 - i * 0.1 });
    put(FLARE, { size: 1.1, life: 0.36, bright: 0.9 });
    comets(put, n, 20, 4.9, 0.6, 0.045);
    around(110, n, thrown(4.9, () => ({ size: 0.05, life: mix(0.42, 0.85, Math.random()), drag: 3.2, stretch: 0.8, swirl: 0.6, bright: 1.6 })), (p) => put(MOTE, p));
    wake(put, n, 34, 0.4);
  },
  /** Lotus Break: petals that flutter apart. A new special candy, or a small hit. */
  bloom(put, n) {
    put(RING, { size: 1.1, life: 0.46, bright: 0.9 });
    put(FLARE, { size: 1.3, life: 0.28, bright: 0.8 });
    around(8, n, crystal(2.6, () => ({ size: 0.32, life: mix(0.42, 0.62, Math.random()), drag: 3.6, gravity: 0.8, wander: 0.08, bright: 1.05 })), (p) => put(PETAL, p));
    around(20, n, thrown(4.4, () => ({ size: 0.12, life: mix(0.3, 0.55, Math.random()), drag: 3.6, stretch: 0.8, bright: 1.5 })), (p) => put(MOTE, p));
    wake(put, n, 6, 0.28);
  },
  /** One matched candy. Kept small: matches happen all the time, and blasts should stand out. */
  pop(put, n) {
    put(FLARE, { size: 1, life: 0.2, bright: 0.55 });
    around(5, n, crystal(3, () => ({ size: 0.2, life: mix(0.3, 0.46, Math.random()), drag: 3.6, gravity: 1.4, bright: 1.15 })), (p) => put(SHARD, p));
    around(9, n, thrown(5.4, () => ({ size: 0.14, life: mix(0.26, 0.46, Math.random()), drag: 4, stretch: 0.8, gravity: 1, bright: 1.45 })), (p) => put(MOTE, p));
    around(2, n, thrown(2.4, () => ({ size: 0.26, life: 0.36, delay: 0.05, drag: 3, bright: 1.3 })), (p) => put(STAR, p));
  },
  /** Frost Lance: what a beam kicks up to both sides at one spot of its path. Striped candies. */
  lance(put, n) {
    for (const side of [-1, 1]) {
      const flies = (speed: number, back: number) => ({ y: side * 0.12, vx: -back * Math.random(), vy: side * speed * mix(0.5, 1, Math.random()) });
      if (Math.random() < n) put(SHARD, { ...flies(3.4, 1.4), size: 0.2, life: mix(0.34, 0.5, Math.random()), drag: 3.6, gravity: 2, bright: 1.15 });
      for (let i = 0; i < 2 * n; i++) put(MOTE, { ...flies(5, 3), size: 0.12, life: mix(0.26, 0.46, Math.random()), drag: 4, stretch: 0.8, bright: 1.4 });
    }
    if (Math.random() < n * 0.7) put(STAR, { y: mix(-0.4, 0.4, Math.random()), vx: 0.4, size: 0.24, life: mix(0.24, 0.42, Math.random()), delay: 0.05, drag: 2, bright: 1.3 });
  },
  /** Storm Web: where a bolt lands. */
  strike(put, n) {
    put(STAR, { size: 0.62, life: 0.26, bright: 1.2, look: 0.7 });
    around(7, n, thrown(5, () => ({ size: 0.12, life: mix(0.2, 0.38, Math.random()), drag: 4.5, stretch: 1.4, swirl: mix(-1, 1, Math.random()), bright: 1.5 })), (p) => put(MOTE, p));
  },
  /** Meteor Fall: one heavy blow. The hammer. */
  crush(put, n) {
    put(RING, { size: 1.15, life: 0.44, bright: 1.1 });
    put(FLARE, { size: 1.3, life: 0.26, bright: 1 });
    comets(put, n, 8, 4.6, 0.44);
    around(13, n, (c, s, r) => ({ x: c * 0.2, y: s * 0.2, vx: c * mix(1.4, 3.4, r), vy: s * 2 - mix(0.8, 2.6, Math.random()), size: 0.2, life: mix(0.5, 0.78, r), drag: 1.6, gravity: 9, bright: 1.15 }), (p) => put(SHARD, p));
    around(24, n, thrown(4.8, () => ({ size: 0.09, life: mix(0.3, 0.6, Math.random()), drag: 3.4, stretch: 0.8, gravity: 2, bright: 1.5 })), (p) => put(MOTE, p));
  },
  /** A hard blocker breaking: splinters that jump up and drop. */
  splinter(put, n) {
    around(8, n, (c, s, r) => ({ x: c * 0.3, y: s * 0.3, vx: c * mix(1.2, 2.8, r), vy: s * 1.6 - mix(0.6, 2.4, Math.random()), size: 0.26, life: mix(0.42, 0.66, r), drag: 1.6, gravity: 9, bright: 1.1 }), (p) => put(SHARD, p));
    around(9, n, thrown(4.4, () => ({ size: 0.12, life: mix(0.26, 0.46, Math.random()), drag: 3.8, stretch: 0.8, bright: 1.4 })), (p) => put(MOTE, p));
    around(2, n, thrown(1.6, () => ({ size: 0.28, life: 0.36, delay: 0.06, bright: 1.3 })), (p) => put(STAR, p));
  },
  /** A soft blocker breaking: flakes that flutter off. */
  flake(put, n) {
    around(7, n, (c, s, r) => ({ x: c * 0.28, y: s * 0.28, vx: c * mix(1.2, 2.6, r), vy: s * 1.6 - mix(0.3, 1.4, Math.random()), size: mix(0.16, 0.26, r), life: mix(0.38, 0.6, r), drag: 2.4, gravity: 5, wander: 0.05, bright: 1.05 }), (p) => put(PETAL, p));
    around(8, n, thrown(3.8, () => ({ size: 0.12, life: mix(0.26, 0.46, Math.random()), drag: 3.8, gravity: 2, bright: 1.35 })), (p) => put(MOTE, p));
  },
  /** The wind-up all of them share: streamers pulled inward, faster and hotter until the blast. */
  gather(put, n) {
    const span = GATHER_SECONDS;
    const pull = 2.6 / span;
    const fall = (c: number, s: number, far: number, life: number) => {
      const f = pull / (Math.exp(pull * life) - 1);
      return { x: c * far, y: s * far, vx: -c * far * f, vy: -s * far * f, life, drag: -pull, swirl: 2 };
    };
    around(30, n, (c, s, r) => {
      const life = span * mix(0.5, 0.9, r);
      return { ...fall(c, s, mix(0.55, 1, Math.random()), life), delay: (span - life) * Math.random(), size: 0.08, stretch: 0.7, bright: 1.4 };
    }, (p) => put(MOTE, p));
    around(9, n, (c, s, r) => ({ ...fall(c, s, mix(0.8, 1.1, r), span * 0.85), delay: span * 0.15 * r, size: 0.13, stretch: 2.2, bright: 1.1 }), (p) => put(MOTE, p));
    put(STAR, { size: 0.4, life: span, drag: -pull, bright: 1, look: 0.9 });
  },
};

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
out vec2 vQ; out float vK, vAge, vTail, vCool; flat out float vShape, vBright, vOpacity; flat out vec4 vR; flat out vec3 vMid, vAccent;
void main() {
  float age = uTime - aSpan.x, k = age / aSpan.y, shape = aSpan.w, stretch = aFeel.x, drag = aThrow.z;
  vQ = aCorner; vK = k; vAge = age; vShape = shape; vR = aRnd; vMid = aMid; vAccent = aAccent; vTail = 0.0;
  vOpacity = floor(aFeel.w / 16.0) / 255.0; vBright = mod(aFeel.w, 16.0); vCool = stretch > 2.0 ? 1.0 - aRnd.x : -1.0;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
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
    // Petals and crystals leave pointing outward, like an opening flower, and then tumble
    bool opens = shape > 3.0 || (shape > 0.5 && shape < 1.5);
    dir = stretch > 0.0 && speed > 0.001 ? v / speed : opens ? mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * out0 : vec2(sin(turn), cos(turn));
    // A few large particles among many small ones read better than an even spread
    size *= mix(0.55, 1.7, aRnd.x * aRnd.x * aRnd.x) * smoothstep(0.0, 0.08, k) * (1.0 - k * k * 0.8);
    if (drag < 0.0) { vK = 0.62 * (1.0 - k); size *= (0.5 + 0.7 * k) / max(1.0 - k * k * 0.8, 0.2); }
  }
  float pull = stretch > 0.0 ? min(stretch * speed / max(aSpan.z, 1.0) * 0.045, drag < 0.0 ? 1.8 + stretch : 7.0) : 0.0;
  vTail = clamp(pull, 0.0, 1.0);
  vec2 q = vec2(aCorner.x, aCorner.y * (1.0 + pull)) * size;
  vec2 at = aPlace.xy + p + dir * (q.y - pull * size * 0.6) + vec2(dir.y, -dir.x) * q.x;
  gl_Position = vec4((at - uView.xy) / uView.zw * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vQ; in float vK, vAge, vTail, vCool; flat in float vShape, vBright, vOpacity; flat in vec4 vR; flat in vec3 vMid, vAccent;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 hot = mix(vMid, vec3(1.0), 0.38), edge = mix(vMid, vec3(1.0), 0.88), tone = mix(vMid, vAccent, vR.w * 0.7), col; vec2 q = abs(vQ);
  float a, core, light0 = 1.0, heat = exp(-vK * 3.5), r = length(vQ);
  if (vShape > 6.5) {                       // flare: a white heart, rays, and a cross of light
    float rays = noise(vec2(atan(vQ.y, vQ.x) * 5.0 + vR.x * 40.0, r * 1.5 - vAge * 4.0)), fade = 1.0 - smoothstep(0.55, 1.0, r);
    float spike = exp(-q.y * 34.0) * pow(max(1.0 - q.x, 0.0), 2.0) + 0.7 * exp(-q.x * 40.0) * pow(max(1.0 - q.y, 0.0), 2.0);
    vec3 light = edge * (exp(-r * r * 60.0) * 1.5 + spike * 1.2) + hot * exp(-r * r * 20.0) * 0.6 + vMid * smoothstep(0.45, 0.95, rays) * exp(-r * 2.6) * 1.5 * fade + vAccent * exp(-r * 4.0) * 0.3 * fade;
    light *= smoothstep(0.0, 0.08, vK) * pow(1.0 - vK, 1.8) * vBright;
    a = min(max(light.r, max(light.g, light.b)), 1.0);
    color = vec4(min(light, vec3(a)), a) * vOpacity; return;
  }
  if (vShape > 5.5) {                       // shock ring: a crisp lip, lit from inside, that breaks up as it spreads
    float reach = 0.08 + 0.84 * (1.0 - pow(1.0 - vK, 3.4)), an = atan(vQ.y, vQ.x) + vR.x * 6.28, wide = 0.3 * mix(1.0, 0.5, vK), gone = smoothstep(0.25, 1.0, vK);
    vec2 on = vec2(cos(an), sin(an)); float n = noise(on * 4.0 + r * 3.0 - vAge * 1.5 + vR.yz * 20.0), n2 = noise(on * 11.0 + r * 6.0 + vR.zy * 30.0);
    float d = (reach - (n - 0.5) * 0.07 - r) / wide, inside = smoothstep(0.0, 0.06, d), lip = inside * exp(-max(d, 0.0) * 9.0);
    float halo = (1.0 - inside) * exp(min(d, 0.0) * 5.0) * 0.35, glass = inside * exp(-max(d, 0.0) * 2.4) * smoothstep(0.35, 0.8, n2) * 0.4;
    float keep = smoothstep(gone * 1.1 - 0.12, gone * 1.1 + 0.12, n * 0.6 + n2 * 0.4 + 0.12) * (1.0 - gone * 0.6);
    a = clamp(lip * 0.95 + halo + glass, 0.0, 1.0) * keep * smoothstep(1.0, 0.94, r);
    col = mix(vMid, edge, clamp(lip * lip * 1.3, 0.0, 1.0)) * vBright;
    color = vec4(min(col, 1.0) * a, a) * vOpacity; return;
  }
  if (vShape > 3.5) {                       // petal: a curved leaf that turns over as it falls
    float turn = cos(vAge * (4.0 + vR.y * 5.0) + vR.z * 1.2), y = vQ.y * 1.05, wide = 0.62 * sqrt(max(1.0 - y * y, 0.0)) * (0.7 + 0.42 * y) * mix(0.4, 1.0, abs(turn));
    float x = (vQ.x - 0.16 * turn * (1.0 - y * y)) / max(wide, 0.02), side = step(0.0, turn), fold = smoothstep(-0.12, 0.12, x * (side * 2.0 - 1.0));
    a = wide < 0.02 ? 0.0 : (1.0 - smoothstep(0.8, 1.0, abs(x))) * (1.0 - smoothstep(0.85, 0.98, y));
    float through = clamp(0.5 + 0.5 * y, 0.0, 1.0);
    col = mix(mix(vMid, vAccent, 0.45) * 0.8, mix(vMid, hot, through * 0.75), mix(0.35, 0.6 + fold * 0.4, side)) * mix(0.85, 1.1, fold);
    col += edge * (smoothstep(0.7, 0.95, abs(x)) * (0.15 + 0.3 * side) + pow(1.0 - abs(turn), 8.0) * 0.4 + heat * heat * 0.6); col *= vBright;
  } else {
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
