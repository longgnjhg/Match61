/**
 * How every obstacle looks. The board, the goal icons and the guide all draw from here.
 *
 * Each obstacle is a chunky sweet of its own shape, lit from above, with a dark outline that holds
 * up at 40 pixels. Hits are seen in the shape instead of a number: a cake loses a layer, a mint
 * loses its wrapper and then a bite, a meringue opens until the fish inside shows its tail.
 *
 * All drawing is in hundredths of a tile.
 */
import type { ObstacleType } from './types';

type Ctx = CanvasRenderingContext2D;
type Stops = ReadonlyArray<readonly [number, string]>;
type Point = readonly [number, number];

/** Hits a new one takes. Goal icons show it this way. */
export const OBSTACLE_FULL_LAYERS: Record<ObstacleType, number> = {
  icing: 3, nougat: 2, meringue: 3, truffle: 2, peppermint: 3, cupcake: 3, crystal: 3,
  cage: 1, ice: 2, chocolate: 1, jam: 1, bubblegum: 1, soda: 1, glaze: 1,
};

/** Coatings lie under the candy; the rest stand in its place or cover it. Chocolate does both. */
export type ObstaclePart = 'whole' | 'under' | 'over';

const TAU = Math.PI * 2;

// ---------------- Small drawing kit ----------------

function down(ctx: Ctx, y0: number, y1: number, stops: Stops): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function ball(ctx: Ctx, x: number, y: number, r: number, stops: Stops): CanvasGradient {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function box(x: number, y: number, w: number, h: number, r: number | number[]): Path2D {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}

function poly(points: readonly Point[]): Path2D {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

/** A closed soft shape through the middles of the given corners. */
function soft(points: readonly Point[]): Path2D {
  const p = new Path2D();
  const n = points.length;
  const mid = (i: number): Point => {
    const a = points[i % n], b = points[(i + 1) % n];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  p.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i++) p.quadraticCurveTo(...points[i], ...mid(i));
  p.closePath();
  return p;
}

function dot(x: number, y: number, rx: number, ry = rx, turn = 0): Path2D {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, turn, 0, TAU);
  return p;
}

function fill(ctx: Ctx, path: Path2D, paint: string | CanvasGradient): void {
  ctx.fillStyle = paint;
  ctx.fill(path);
}

function line(ctx: Ctx, path: Path2D, color: string | CanvasGradient, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

/** Outline first, then the colour on top of its inner half, so that the edge stays crisp. */
function solid(ctx: Ctx, path: Path2D, paint: string | CanvasGradient, outline: string, width = 7): void {
  line(ctx, path, outline, width);
  fill(ctx, path, paint);
}

function inside(ctx: Ctx, path: Path2D, draw: () => void): void {
  ctx.save();
  ctx.clip(path);
  draw();
  ctx.restore();
}

function curve(...d: Array<[number, number] | [number, number, number, number]>): Path2D {
  const p = new Path2D();
  d.forEach((c, i) => {
    if (i === 0) p.moveTo(c[0], c[1]);
    else if (c.length === 2) p.lineTo(c[0], c[1]);
    else p.quadraticCurveTo(c[0], c[1], c[2], c[3]);
  });
  return p;
}

function shadow(ctx: Ctx, y = 93, rx = 42, ry = 7): void {
  fill(ctx, dot(50, y, rx, ry), 'rgba(24, 8, 54, 0.34)');
}

const shine = (ctx: Ctx, x: number, y: number, rx: number, ry: number, turn = 0, alpha = 0.85) =>
  fill(ctx, dot(x, y, rx, ry, turn), `rgba(255, 255, 255, ${alpha})`);

// ---------------- Blockers that fill their square ----------------

/** A frosted cake. One layer of sponge for each hit it still takes. */
function cake(ctx: Ctx, layers: number): void {
  const tall = [0, 46, 69, 91][layers];
  const top = 95 - tall;
  shadow(ctx, 94, 45, 5);
  const body = box(7, top + 8, 86, tall - 8, [10, 10, 12, 12]);
  solid(ctx, body, down(ctx, top, 95, [[0, '#ffe2ad'], [0.6, '#f9bd74'], [1, '#dd8a45']]), '#8a2453');
  inside(ctx, body, () => {
    // Cream between the layers
    for (let i = 1; i < layers; i++) {
      const y = 95 - i * 23;
      fill(ctx, box(0, y - 5.5, 100, 9, 4), '#e8649d');
      fill(ctx, box(0, y - 6, 100, 6, 3), '#fff3f8');
    }
    for (const [x, y] of [[20, 86], [44, 90], [68, 85], [84, 89], [30, 62], [58, 65], [80, 61]]) fill(ctx, dot(x, y, 1.9), 'rgba(176, 92, 40, 0.5)');
    fill(ctx, box(0, top, 12, 100, 0), 'rgba(255, 255, 255, 0.22)');
    fill(ctx, box(86, top, 12, 100, 0), 'rgba(140, 50, 20, 0.16)');
  });
  // Frosting, running down the front
  const y = top + 2;
  const drip = new Path2D();
  drip.moveTo(5, y + 12);
  drip.quadraticCurveTo(5, y, 18, y);
  drip.lineTo(82, y);
  drip.quadraticCurveTo(95, y, 95, y + 12);
  drip.lineTo(95, y + 22);
  drip.quadraticCurveTo(89, y + 34, 82, y + 22);
  drip.quadraticCurveTo(75, y + 15, 69, y + 24);
  drip.quadraticCurveTo(62, y + 40, 54, y + 25);
  drip.quadraticCurveTo(48, y + 16, 41, y + 22);
  drip.quadraticCurveTo(34, y + 33, 27, y + 22);
  drip.quadraticCurveTo(21, y + 16, 17, y + 25);
  drip.quadraticCurveTo(9, y + 36, 5, y + 22);
  drip.closePath();
  solid(ctx, drip, down(ctx, y, y + 36, [[0, '#ffc9e1'], [0.45, '#ff8dbf'], [1, '#ea4c93']]), '#8a2453', 6);
  line(ctx, curve([17, y + 6], [50, y + 2.5, 83, y + 6]), 'rgba(255, 255, 255, 0.85)', 4.4);
  const sprinkles: Array<[number, number, number, string]> = [[24, 13, 0.6, '#fff27a'], [41, 11, -0.5, '#7ee8ff'], [58, 15, 0.9, '#ffffff'], [75, 12, -0.8, '#fff27a'], [63, 27, 0.4, '#7ee8ff']];
  for (const [x, dy, turn, color] of sprinkles) fill(ctx, dot(x, y + dy, 4, 1.7, turn), color);
}

/** A bar of nougat that fills its square, so that bars side by side read as one wall. */
function nougat(ctx: Ctx, layers: number): void {
  const whole = layers >= 2;
  shadow(ctx, 95, 46, 4);
  const edge = '#7a3b2c';
  const face: Path2D = whole
    ? box(4, 4, 92, 90, 13)
    : poly([[6, 16], [14, 6], [44, 5], [50, 17], [61, 20], [60, 33], [74, 39], [95, 36], [95, 84], [86, 94], [14, 94], [5, 85]]);
  ctx.lineJoin = 'round';
  solid(ctx, face, down(ctx, 4, 95, [[0, '#c98a63'], [0.8, '#b8714d'], [1, '#8f4e36']]), edge);
  const cut: Path2D = whole
    ? box(7, 6, 86, 74, 10)
    : poly([[9, 17], [16, 9], [41, 8], [46, 21], [57, 24], [56, 37], [73, 43], [92, 41], [92, 72], [84, 80], [16, 80], [8, 72]]);
  fill(ctx, cut, down(ctx, 6, 82, [[0, '#fffaf0'], [0.55, '#fdebd3'], [1, '#f2cfae']]));
  inside(ctx, cut, () => {
    const nut = (x: number, y: number, rx: number, ry: number, turn: number, light: string, dark: string) => {
      fill(ctx, dot(x + 0.8, y + 2, rx + 1, ry + 1, turn), 'rgba(122, 59, 44, 0.34)');
      solid(ctx, dot(x, y, rx, ry, turn), ball(ctx, x, y, rx, [[0, light], [1, dark]]), dark, 1.8);
      shine(ctx, x - rx * 0.3, y - ry * 0.35, rx * 0.34, ry * 0.26, turn, 0.8);
    };
    if (whole) nut(69, 24, 10, 7, 0.5, '#ff8fa8', '#c4143f');
    nut(27, 27, 11, 7, -0.5, '#b6f08a', '#4d9a2c');
    nut(49, 46, 11, 7.5, 0.15, '#ffd98a', '#c07a1f');
    nut(23, 59, 9, 7, 0.6, '#ff8fa8', '#c4143f');
    nut(75, 60, 11, 7, -0.4, '#b6f08a', '#4d9a2c');
    if (whole) fill(ctx, box(14, 9, 72, 5, 2.5), 'rgba(255, 255, 255, 0.9)');
  });
  if (whole) return;
  line(ctx, curve([56, 37], [47, 48], [53, 58], [44, 69], [47, 80]), edge, 3.4);
  line(ctx, curve([73, 43], [79, 52], [75, 58]), edge, 2.6);
  for (const [x, y, r] of [[72, 27, 4.4], [84, 29, 3], [66, 11, 3.2]]) solid(ctx, dot(x, y, r, r * 0.85), '#fdebd3', edge, 2.6);
}

/** One roll of piped cream, drawn as a fat rope across the sweet. */
function roll(ctx: Ctx, x0: number, x1: number, y: number, h: number, stops: Stops, outline: string): void {
  const r = h / 2;
  const p = new Path2D();
  p.moveTo(x0 + r, y + 2);
  p.quadraticCurveTo((x0 + x1) / 2, y - r * 0.55, x1 - r, y + 2);
  p.quadraticCurveTo(x1 + r * 0.25, y + r, x1 - r, y + h);
  p.quadraticCurveTo((x0 + x1) / 2, y + h + r * 0.5, x0 + r, y + h);
  p.quadraticCurveTo(x0 - r * 0.25, y + r, x0 + r, y + 2);
  p.closePath();
  solid(ctx, p, down(ctx, y - 2, y + h + 3, stops), outline, 6);
  inside(ctx, p, () => {
    // The twist of the piping bag
    const step = (x1 - x0) / 4;
    for (let i = 1; i < 5; i++) line(ctx, curve([x0 + step * i, y - 4], [x0 + step * i - step * 0.15, y + r, x0 + step * i - step * 0.75, y + h + 5]), outline, 1.9);
    line(ctx, curve([x0 + r, y + h * 0.34], [(x0 + x1) / 2, y + h * 0.06, x1 - r * 2.2, y + h * 0.3]), 'rgba(255, 255, 255, 0.85)', h * 0.14);
  });
}

const MINT: Stops = [[0, '#f0fff8'], [0.45, '#9af0cd'], [1, '#2fb98a']];

/** A mint meringue around a Swedish Fish. It opens from the top until the tail shows. */
function meringue(ctx: Ctx, layers: number): void {
  const outline = '#0c5c49';
  shadow(ctx, 92, 43, 7);
  if (layers === 1) {
    // The fish it holds, tail up
    const tail = poly([[50, 66], [39, 47], [30, 26], [46, 33], [55, 24], [61, 40], [60, 52]]);
    ctx.lineJoin = 'round';
    solid(ctx, tail, down(ctx, 24, 66, [[0, '#ffb35c'], [0.5, '#ff7a45'], [1, '#e0402f']]), '#7d1d1d', 6);
    line(ctx, curve([39, 34], [46, 44, 49, 56]), '#a8321f', 2.4);
    line(ctx, curve([54, 33], [53, 44, 54, 54]), '#a8321f', 2.4);
  }
  if (layers >= 3) {
    const peak = curve([33, 30], [37, 14, 54, 5], [51, 15, 64, 17], [68, 23, 67, 31]);
    peak.closePath();
    solid(ctx, peak, down(ctx, 4, 32, MINT), outline, 6);
    line(ctx, curve([42, 23], [45, 15, 51, 11]), '#ffffff', 3.4);
  }
  if (layers >= 2) {
    if (layers === 2) solid(ctx, poly([[27, 48], [31, 36], [41, 42], [50, 32], [58, 41], [69, 35], [74, 48]]), '#c9f8e4', outline, 6);
    roll(ctx, 20, 80, layers >= 3 ? 28 : 42, layers >= 3 ? 24 : 22, MINT, outline);
  } else {
    solid(ctx, poly([[14, 72], [19, 57], [31, 65], [41, 58], [52, 68], [63, 57], [74, 65], [83, 56], [87, 72]]), '#c9f8e4', outline, 6);
  }
  roll(ctx, 8, 92, layers >= 3 ? 50 : 62, layers >= 3 ? 40 : 29, MINT, outline);
}

/** Chocolate in gold foil; the foil tears first. */
function truffle(ctx: Ctx, layers: number): void {
  shadow(ctx, 93, 38, 6);
  const outline = '#4a1d08';
  const bonbon = dot(50, 45, 40, 39);
  if (layers >= 2) {
    solid(ctx, bonbon, ball(ctx, 50, 45, 42, [[0, '#fffbd6'], [0.3, '#ffe066'], [0.7, '#f2a81d'], [1, '#a8600b']]), '#6b3406');
    inside(ctx, bonbon, () => {
      // Creases in the foil
      const crease: Array<[Point[], string]> = [
        [[[20, 22], [43, 34], [28, 50]], 'rgba(255, 255, 255, 0.55)'], [[[43, 34], [60, 12], [68, 34]], 'rgba(255, 255, 255, 0.42)'],
        [[[28, 50], [43, 34], [54, 55]], 'rgba(176, 98, 8, 0.3)'], [[[68, 34], [92, 40], [72, 60]], 'rgba(150, 80, 6, 0.42)'],
        [[[54, 55], [68, 34], [72, 60]], 'rgba(255, 240, 150, 0.6)'], [[[30, 70], [54, 55], [58, 88]], 'rgba(150, 80, 6, 0.34)'],
        [[[8, 52], [28, 50], [30, 70]], 'rgba(255, 236, 130, 0.5)'], [[[72, 60], [84, 70], [58, 88]], 'rgba(122, 62, 4, 0.45)'],
      ];
      for (const [points, color] of crease) fill(ctx, poly(points), color);
    });
    shine(ctx, 34, 22, 10, 5, -0.6, 0.95);
  } else {
    solid(ctx, bonbon, ball(ctx, 50, 45, 42, [[0, '#b36a3c'], [0.45, '#73371a'], [1, '#33120a']]), outline);
    inside(ctx, bonbon, () => {
      for (const [x, y, r] of [[28, 34, 6], [44, 20, 5], [32, 56, 6.5], [50, 46, 6], [60, 66, 6], [22, 48, 4.5], [47, 65, 4.5], [76, 56, 5]]) {
        fill(ctx, dot(x + 0.6, y + 1.8, r, r * 0.85), 'rgba(20, 6, 2, 0.5)');
        fill(ctx, dot(x, y, r, r * 0.82), '#a8683f');
        fill(ctx, dot(x - r * 0.25, y - r * 0.3, r * 0.45, r * 0.3), '#e0aa78');
      }
    });
    // A bite, and the golden cream that charges Fever
    const bite = soft([[56, 2], [62, 20], [55, 30], [66, 40], [79, 38], [84, 48], [98, 40], [96, 4]]);
    inside(ctx, bonbon, () => solid(ctx, bite, ball(ctx, 74, 24, 28, [[0, '#fff8c4'], [0.6, '#ffc83d'], [1, '#f0860f']]), outline, 6));
    shine(ctx, 29, 23, 8, 4, -0.7, 0.75);
  }
  // The pleated paper cup
  const cup = new Path2D();
  cup.moveTo(8, 60);
  for (let i = 0; i < 7; i++) cup.quadraticCurveTo(14 + i * 12, i % 2 ? 54 : 68, 20 + i * 12, 61);
  cup.lineTo(81, 92);
  cup.quadraticCurveTo(50, 99, 19, 92);
  cup.closePath();
  solid(ctx, cup, down(ctx, 58, 96, layers >= 2 ? [[0, '#8f4a22'], [1, '#4f1f0b']] : [[0, '#ffdb5c'], [0.5, '#e39a1a'], [1, '#98560a']]), outline, 6);
  inside(ctx, cup, () => {
    for (let i = 0; i < 7; i++) line(ctx, curve([14 + i * 12, 56], [22 + i * 9.4, 98]), layers >= 2 ? 'rgba(255, 196, 140, 0.4)' : 'rgba(255, 252, 214, 0.75)', 2.6);
  });
}

/** A wrapped mint: the wrapper goes, then a bite, and then it gives up its Striped candy. */
function peppermint(ctx: Ctx, layers: number): void {
  const outline = '#8f1030';
  const wrapped = layers >= 3;
  const r = wrapped ? 35 : 43;
  shadow(ctx, 92, wrapped ? 32 : 38, 6);
  ctx.lineJoin = 'round';
  if (wrapped) {
    for (const side of [-1, 1]) {
      const at = (x: number) => 50 + side * x;
      const fan = poly([[at(30), 50], [at(47), 25], [at(44), 37], [at(49), 43], [at(43), 50], [at(49), 58], [at(44), 64], [at(47), 76]]);
      solid(ctx, fan, down(ctx, 25, 76, [[0, '#ffffff'], [0.5, '#ffd3de'], [1, '#ff92ab']]), outline, 6);
      line(ctx, curve([at(33), 48], [at(44), 34]), 'rgba(224, 45, 86, 0.75)', 2.4);
      line(ctx, curve([at(33), 52], [at(44), 67]), 'rgba(224, 45, 86, 0.75)', 2.4);
    }
  }
  const bitten = layers === 1;
  const disc = bitten
    ? (() => {
      const p = new Path2D();
      p.arc(50, 49, r, 0.2, TAU - 1.42);
      p.lineTo(52, 20);
      p.lineTo(63, 25);
      p.lineTo(60, 37);
      p.lineTo(73, 38);
      p.lineTo(76, 50);
      p.closePath();
      return p;
    })()
    : dot(50, 49, r);
  solid(ctx, disc, '#fff8f8', outline, 7.5);
  inside(ctx, disc, () => {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + 0.35;
      const b = a + TAU / 12;
      const twist = 0.75;
      const p = new Path2D();
      p.moveTo(50, 49);
      p.quadraticCurveTo(50 + Math.cos(a - twist) * r * 0.62, 49 + Math.sin(a - twist) * r * 0.62, 50 + Math.cos(a) * r * 1.1, 49 + Math.sin(a) * r * 1.1);
      p.lineTo(50 + Math.cos(b) * r * 1.12, 49 + Math.sin(b) * r * 1.12);
      p.quadraticCurveTo(50 + Math.cos(b - twist) * r * 0.62, 49 + Math.sin(b - twist) * r * 0.62, 50, 49);
      p.closePath();
      fill(ctx, p, '#ee2b50');
    }
    // Rounded edge
    fill(ctx, dot(50, 49, r), ((): CanvasGradient => {
      const g = ctx.createRadialGradient(50, 43, r * 0.5, 50, 49, r);
      g.addColorStop(0, 'rgba(120, 0, 40, 0)');
      g.addColorStop(0.75, 'rgba(120, 0, 40, 0.06)');
      g.addColorStop(1, 'rgba(120, 0, 40, 0.42)');
      return g;
    })());
    line(ctx, curve([50 - r * 0.72, 49 - r * 0.28], [50 - r * 0.52, 49 - r * 0.72, 50 - r * 0.06, 49 - r * 0.78]), 'rgba(255, 255, 255, 0.95)', r * 0.15);
  });
  if (bitten) {
    line(ctx, curve([60, 37], [47, 49], [51, 60], [41, 72]), outline, 3);
    for (const [x, y, s] of [[74, 20, 5], [87, 29, 3.6]]) solid(ctx, poly([[x - s, y], [x, y - s], [x + s, y + s * 0.3], [x - s * 0.2, y + s]]), '#ffdbe3', outline, 3);
  }
}

const CREAM: Stops = [[0, '#fff3fa'], [0.45, '#ffb3dc'], [1, '#e8569f']];

/** A cupcake in a teal paper cup. The cherry goes, then the cream, then the cake. */
function cupcake(ctx: Ctx, layers: number): void {
  shadow(ctx, 94, 34, 5);
  const outline = '#7c1a52';
  if (layers === 1) {
    const sponge = soft([[7, 72], [4, 48], [22, 36], [38, 41], [53, 31], [68, 40], [82, 36], [96, 48], [93, 72], [50, 74]]);
    solid(ctx, sponge, down(ctx, 32, 68, [[0, '#ffe2a6'], [0.6, '#f0ab5c'], [1, '#c8752f']]), '#7a3b16');
    for (const [x, y] of [[26, 50], [43, 46], [60, 52], [76, 48], [51, 58], [33, 60]]) fill(ctx, dot(x, y, 2.6, 2), 'rgba(150, 78, 26, 0.55)');
    line(ctx, curve([21, 45], [30, 40, 40, 43]), 'rgba(255, 255, 255, 0.85)', 3.6);
  }
  const cup = poly([[12, 58], [88, 58], [79, 94], [21, 94]]);
  ctx.lineJoin = 'round';
  solid(ctx, cup, down(ctx, 56, 94, [[0, '#4fe3d2'], [0.5, '#17b3a6'], [1, '#0b7c7c']]), '#0a4d54', 7.5);
  inside(ctx, cup, () => {
    for (let i = 0; i < 7; i++) line(ctx, curve([18 + i * 10.7, 57], [25 + i * 8.4, 96]), i % 2 ? 'rgba(7, 84, 88, 0.55)' : 'rgba(214, 255, 248, 0.7)', 3.4);
  });
  if (layers >= 2) {
    roll(ctx, 5, 95, 42, 23, CREAM, outline);
    roll(ctx, 17, 83, layers >= 3 ? 27 : 24, layers >= 3 ? 19 : 22, CREAM, outline);
  }
  if (layers >= 3) {
    line(ctx, curve([52, 14], [56, 4, 68, 5]), '#2f7d32', 4);
    const cherry = dot(50, 19, 12.5, 12);
    solid(ctx, cherry, ball(ctx, 50, 19, 13, [[0, '#ffb4b4'], [0.35, '#f32b45'], [1, '#93061f']]), '#5e0716', 6);
    shine(ctx, 46, 14.5, 3.6, 2.4, -0.5, 0.95);
  } else if (layers === 2) {
    // Where the cherry sat
    fill(ctx, dot(50, 27, 9, 4), '#d63d84');
  }
}

/** Rock candy: one spire for each hit. */
function rockCandy(ctx: Ctx, layers: number): void {
  shadow(ctx, 93, 42, 6);
  ctx.lineJoin = 'round';
  const spire = (x: number, tall: number, half: number, lean: number, tones: readonly [string, string, string, string]) => {
    ctx.save();
    ctx.translate(x, 91);
    ctx.rotate(lean);
    const shape = poly([[0, -tall], [half, -tall + half * 1.15], [half * 0.8, 0], [-half * 0.8, 0], [-half, -tall + half * 1.15]]);
    line(ctx, shape, '#35106e', 7.5);
    const shoulder = -tall + half * 1.15;
    fill(ctx, poly([[-half, shoulder], [-half * 0.25, shoulder + half * 0.5], [-half * 0.2, 0], [-half * 0.8, 0]]), tones[1]);
    fill(ctx, poly([[-half * 0.25, shoulder + half * 0.5], [half * 0.45, shoulder + half * 0.4], [half * 0.35, 0], [-half * 0.2, 0]]), tones[2]);
    fill(ctx, poly([[half * 0.45, shoulder + half * 0.4], [half, shoulder], [half * 0.8, 0], [half * 0.35, 0]]), tones[3]);
    fill(ctx, poly([[0, -tall], [-half, shoulder], [-half * 0.25, shoulder + half * 0.5]]), tones[0]);
    fill(ctx, poly([[0, -tall], [-half * 0.25, shoulder + half * 0.5], [half * 0.45, shoulder + half * 0.4]]), tones[1]);
    fill(ctx, poly([[0, -tall], [half * 0.45, shoulder + half * 0.4], [half, shoulder]]), tones[2]);
    line(ctx, curve([-half * 0.62, shoulder + half * 0.55], [-half * 0.5, -tall * 0.22]), 'rgba(255, 255, 255, 0.9)', 2.8);
    ctx.restore();
  };
  const violet = ['#ffffff', '#dcc4ff', '#a06bf5', '#6a35cf'] as const;
  const azure = ['#ffffff', '#c3e4ff', '#6fa8fb', '#3b62d6'] as const;
  const rose = ['#ffffff', '#ffcdf2', '#ee83dc', '#b443b4'] as const;
  if (layers >= 2) spire(30, 62, 15, -0.34, azure);
  if (layers >= 3) spire(70, 66, 15, 0.34, rose);
  spire(50, layers === 1 ? 62 : 86, layers === 1 ? 17 : 18, layers === 1 ? 0.08 : 0, violet);
  // Sugar crumbs at the foot
  const crumbs: Array<[number, number, number, string]> = [[24, 89, 7, '#c9a8ff'], [40, 92, 6, '#e4d3ff'], [60, 92, 7, '#b78df8'], [76, 89, 6, '#d9c0ff']];
  if (layers === 1) crumbs.push([14, 92, 4.5, '#a8c8ff'], [87, 92, 4.5, '#f5a8e8'], [31, 79, 4, '#a8c8ff'], [71, 79, 4, '#f5a8e8']);
  for (const [x, y, s, color] of crumbs) {
    solid(ctx, poly([[x - s, y + 2], [x - s * 0.4, y - s], [x + s * 0.6, y - s * 0.8], [x + s, y + 2]]), color, '#35106e', 4);
  }
  if (layers === 1) line(ctx, curve([51, 42], [45, 55], [53, 66], [48, 82]), '#35106e', 2.8);
}

// ---------------- Around and over a candy ----------------

/** A net of twisted licorice with a gold lock. It leaves the middle open, so the candy's color shows. */
function cage(ctx: Ctx): void {
  const rope = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    const p = curve([x0, y0], [x1, y1]);
    ctx.lineCap = 'round';
    line(ctx, p, '#0c0716', w + 5);
    line(ctx, p, '#55408c', w);
    const long = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / long, uy = (y1 - y0) / long;
    for (let d = w * 0.5; d < long - w * 0.3; d += w * 0.95) {
      const cx = x0 + ux * d, cy = y0 + uy * d;
      line(ctx, curve([cx - ux * w * 0.28 - uy * w * 0.34, cy - uy * w * 0.28 + ux * w * 0.34], [cx + ux * w * 0.28 + uy * w * 0.34, cy + uy * w * 0.28 - ux * w * 0.34]), '#b9a4ff', w * 0.26);
    }
  };
  line(ctx, curve([10, 94], [90, 94]), 'rgba(12, 7, 22, 0.35)', 10);
  for (const [x0, y0, x1, y1] of [[8, 40, 40, 8], [60, 8, 92, 40], [8, 60, 40, 92], [60, 92, 92, 60]]) rope(x0, y0, x1, y1, 7);
  rope(8, 9, 8, 91, 9);
  rope(92, 9, 92, 91, 9);
  rope(8, 8, 92, 8, 9);
  rope(8, 92, 92, 92, 9);
  for (const [x, y] of [[8, 8], [92, 8], [8, 92], [92, 92]]) {
    solid(ctx, dot(x, y, 6), ball(ctx, x, y, 6.5, [[0, '#fff6c2'], [0.5, '#ffc933'], [1, '#a65f06']]), '#3d1d04', 3.4);
  }
  // Padlock
  line(ctx, curve([42, 79], [42, 66, 50, 66], [58, 66, 58, 79]), '#3d1d04', 9);
  line(ctx, curve([42, 79], [42, 66, 50, 66], [58, 66, 58, 79]), '#e8edf7', 4.4);
  const lock = box(35, 76, 30, 22, 6.5);
  solid(ctx, lock, down(ctx, 76, 98, [[0, '#fff3a8'], [0.4, '#ffc933'], [1, '#c77708']]), '#3d1d04', 6);
  fill(ctx, box(39, 79, 22, 3, 1.5), 'rgba(255, 255, 255, 0.85)');
  fill(ctx, dot(50, 86, 3.2), '#3d1d04');
  fill(ctx, poly([[48.4, 87], [51.6, 87], [52.6, 94], [47.4, 94]]), '#3d1d04');
}

/** A cube of ice round a candy. The thick one wears a cap of snow; the thin one has cracked. */
function ice(ctx: Ctx, layers: number): void {
  const thick = layers >= 2;
  const cube = box(4, 4, 92, 92, 17);
  const glass = ctx.createRadialGradient(50, 50, 16, 50, 50, 66);
  glass.addColorStop(0, thick ? 'rgba(190, 238, 255, 0.1)' : 'rgba(210, 244, 255, 0.1)');
  glass.addColorStop(0.55, thick ? 'rgba(120, 208, 255, 0.26)' : 'rgba(140, 216, 255, 0.24)');
  glass.addColorStop(1, thick ? 'rgba(24, 128, 226, 0.86)' : 'rgba(40, 148, 236, 0.66)');
  fill(ctx, cube, glass);
  inside(ctx, cube, () => {
    // Light across the front, and a bright and a dark side
    const b = thick ? 15 : 10;
    fill(ctx, poly([[4, 4], [4 + b, 4 + b], [4 + b, 96 - b], [4, 96]]), 'rgba(226, 249, 255, 0.72)');
    fill(ctx, poly([[4, 96], [4 + b, 96 - b], [96 - b, 96 - b], [96, 96]]), 'rgba(13, 98, 190, 0.6)');
    fill(ctx, poly([[96, 4], [96 - b, 4 + b], [96 - b, 96 - b], [96, 96]]), 'rgba(40, 140, 228, 0.55)');
    fill(ctx, poly([[4, 4], [96, 4], [96 - b, 4 + b], [4 + b, 4 + b]]), 'rgba(255, 255, 255, 0.9)');
    fill(ctx, poly([[22, 56], [56, 20], [67, 20], [22, 68]]), 'rgba(255, 255, 255, 0.4)');
    fill(ctx, poly([[24, 76], [74, 24], [78, 25], [26, 80]]), 'rgba(255, 255, 255, 0.3)');
  });
  if (!thick) {
    for (const [color, width, dx] of [['rgba(9, 76, 150, 0.7)', 3.6, 0.8], ['#ffffff', 2, 0]] as const) {
      line(ctx, curve([94 + dx, 34 + dx], [80 + dx, 30 + dx], [73 + dx, 15 + dx], [62 + dx, 6 + dx]), color, width);
      line(ctx, curve([80 + dx, 30 + dx], [75 + dx, 43 + dx], [81 + dx, 54 + dx]), color, width);
      line(ctx, curve([6 + dx, 66 + dx], [20 + dx, 71 + dx], [25 + dx, 84 + dx], [38 + dx, 94 + dx]), color, width);
      line(ctx, curve([20 + dx, 71 + dx], [26 + dx, 61 + dx]), color, width);
    }
  }
  line(ctx, cube, thick ? '#0b5cad' : '#2b86cf', 6);
  line(ctx, box(8, 8, 84, 84, 13), 'rgba(255, 255, 255, 0.72)', 2.2);
  if (!thick) return;
  const snow = new Path2D();
  snow.moveTo(2, 20);
  snow.quadraticCurveTo(0, 4, 16, 4);
  snow.quadraticCurveTo(28, -2, 42, 3);
  snow.quadraticCurveTo(58, -3, 70, 3);
  snow.quadraticCurveTo(98, -1, 98, 20);
  snow.quadraticCurveTo(95, 33, 88, 23);
  snow.quadraticCurveTo(82, 15, 76, 22);
  snow.quadraticCurveTo(71, 33, 65, 21);
  snow.quadraticCurveTo(58, 13, 50, 19);
  snow.quadraticCurveTo(42, 26, 35, 20);
  snow.quadraticCurveTo(28, 14, 23, 23);
  snow.quadraticCurveTo(17, 38, 12, 23);
  snow.quadraticCurveTo(6, 30, 2, 20);
  snow.closePath();
  solid(ctx, snow, down(ctx, 0, 32, [[0, '#ffffff'], [0.6, '#f0faff'], [1, '#b5e0fb']]), '#0b5cad', 5);
  const drift = curve([6, 97], [10, 84, 26, 88], [40, 80, 54, 89], [72, 82, 82, 88], [93, 86, 94, 97]);
  drift.closePath();
  solid(ctx, drift, down(ctx, 82, 97, [[0, '#ffffff'], [1, '#c4e7fc']]), '#0b5cad', 4);
}

/** Bubblegum blown round a candy. */
function bubblegum(ctx: Ctx): void {
  const g = ctx.createRadialGradient(42, 40, 8, 50, 50, 45);
  g.addColorStop(0, 'rgba(255, 246, 252, 0.06)');
  g.addColorStop(0.55, 'rgba(255, 190, 226, 0.12)');
  g.addColorStop(0.8, 'rgba(255, 105, 186, 0.6)');
  g.addColorStop(1, 'rgba(226, 32, 138, 0.95)');
  const bubble = dot(50, 50, 44);
  solid(ctx, bubble, 'rgba(0, 0, 0, 0)', '#9c0f5f', 6);
  fill(ctx, bubble, g);
  ctx.lineCap = 'round';
  const arc = (r: number, from: number, to: number) => { const p = new Path2D(); p.arc(50, 50, r, from, to); return p; };
  line(ctx, arc(36, -2.72, -1.72), 'rgba(255, 255, 255, 0.96)', 8);
  shine(ctx, 18.5, 55, 3.4, 3.4, 0, 0.9);
  line(ctx, arc(37, 0.35, 1.25), 'rgba(255, 224, 243, 0.85)', 4.4);
  line(ctx, arc(38, 1.7, 2.5), 'rgba(150, 232, 255, 0.6)', 4);
  // The knot it was blown from
  const knot = soft([[40, 90], [43, 99], [50, 94], [57, 99], [60, 90], [50, 85]]);
  solid(ctx, knot, '#ff6fb8', '#9c0f5f', 4.4);
}

// ---------------- Under a candy ----------------

/** Spilled jam, with seeds. */
function jam(ctx: Ctx): void {
  const spill = soft([[4, 2], [30, 7], [52, 0], [74, 6], [98, 3], [95, 28], [101, 50], [94, 72], [98, 97], [72, 94], [50, 101], [28, 94], [2, 98], [6, 72], [-1, 50], [6, 28]]);
  fill(ctx, spill, 'rgba(50, 0, 30, 0.35)');
  solid(ctx, spill, down(ctx, 0, 100, [[0, '#f03a78'], [0.45, '#c9124f'], [1, '#7c0334']]), '#4f0224', 5);
  inside(ctx, spill, () => {
    const well = ctx.createRadialGradient(50, 50, 10, 50, 50, 46);
    well.addColorStop(0, 'rgba(255, 190, 214, 0.5)');
    well.addColorStop(1, 'rgba(255, 120, 170, 0)');
    fill(ctx, dot(50, 50, 46), well);
    line(ctx, curve([14, 30], [14, 13, 34, 13]), 'rgba(255, 226, 238, 0.95)', 6);
    shine(ctx, 46, 12.5, 4, 2.8, 0, 0.9);
    line(ctx, curve([88, 64], [89, 86, 66, 88]), 'rgba(255, 130, 176, 0.75)', 5);
    for (const [x, y, turn] of [[80, 14, 0.6], [90, 30, 1.1], [13, 80, 0.4], [28, 89, 1.3], [10, 56, -0.3], [64, 10, -0.5], [89, 50, 0.2], [48, 91, 0.1]]) {
      fill(ctx, dot(x, y + 0.8, 3.2, 2, turn), '#57021f');
      fill(ctx, dot(x, y, 2.8, 1.7, turn), '#ffd873');
    }
  });
}

/** A square glass of soda seen from above its foam line. */
function soda(ctx: Ctx): void {
  const glass = box(2.5, 2.5, 95, 95, 17);
  solid(ctx, glass, down(ctx, 0, 100, [[0, '#7df3ff'], [0.3, '#1fc4e6'], [1, '#0476b4']]), '#054d7d', 6);
  inside(ctx, glass, () => {
    const well = ctx.createRadialGradient(50, 52, 8, 50, 52, 44);
    well.addColorStop(0, 'rgba(222, 252, 255, 0.5)');
    well.addColorStop(1, 'rgba(160, 240, 255, 0)');
    fill(ctx, dot(50, 52, 44), well);
    const foam = curve([0, 0], [100, 0], [100, 15], [90, 24, 80, 15], [70, 8, 60, 16], [49, 25, 38, 15], [28, 8, 19, 16], [9, 24, 0, 14]);
    foam.closePath();
    fill(ctx, foam, '#effdff');
    line(ctx, curve([100, 15], [90, 24, 80, 15], [70, 8, 60, 16], [49, 25, 38, 15], [28, 8, 19, 16], [9, 24, 0, 14]), 'rgba(6, 92, 148, 0.45)', 2.4);
    for (const [x, y, r] of [[12, 40, 4.6], [89, 36, 3.6], [13, 82, 6.4], [88, 84, 5.4], [25, 91, 3.4], [74, 92, 3.6], [90, 60, 4.6], [9, 61, 3], [52, 92, 3]]) {
      line(ctx, dot(x, y, r), 'rgba(236, 253, 255, 0.95)', 1.9);
      fill(ctx, dot(x, y, r), 'rgba(236, 253, 255, 0.32)');
      shine(ctx, x - r * 0.3, y - r * 0.35, r * 0.32, r * 0.24, 0, 1);
    }
  });
  line(ctx, curve([8, 74], [8, 30]), 'rgba(255, 255, 255, 0.7)', 3.4);
}

/** A night sky set in glaze. */
function glaze(ctx: Ctx): void {
  const tile = box(2.5, 2.5, 95, 95, 17);
  const sky = ctx.createLinearGradient(0, 0, 100, 100);
  for (const [at, color] of [[0, '#6b4dff'], [0.35, '#3b23b8'], [0.7, '#231180'], [1, '#7a1fa8']] as const) sky.addColorStop(at, color);
  solid(ctx, tile, sky, '#120748', 6);
  inside(ctx, tile, () => {
    // The milky way
    ctx.save();
    ctx.translate(50, 50);
    ctx.rotate(-0.72);
    const way = ctx.createLinearGradient(0, -26, 0, 26);
    for (const [at, color] of [[0, 'rgba(255, 120, 230, 0)'], [0.45, 'rgba(255, 150, 238, 0.62)'], [0.55, 'rgba(140, 220, 255, 0.62)'], [1, 'rgba(120, 220, 255, 0)']] as const) way.addColorStop(at, color);
    ctx.fillStyle = way;
    ctx.fillRect(-80, -26, 160, 52);
    ctx.restore();
    const star = (x: number, y: number, r: number, color: string) => {
      const p = new Path2D();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU, k = i % 2 ? r * 0.3 : r;
        if (i) p.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k);
        else p.moveTo(x, y - r);
      }
      p.closePath();
      fill(ctx, p, color);
    };
    star(83, 17, 10, '#fff6c4');
    star(15, 84, 9, '#ffffff');
    star(87, 82, 6, '#9fe8ff');
    star(13, 40, 5, '#ffc9f4');
    for (const [x, y, r] of [[30, 11, 1.7], [64, 9, 1.4], [91, 44, 1.7], [10, 62, 1.5], [36, 92, 1.7], [62, 91, 1.5], [92, 62, 1.3], [24, 22, 1.3]]) fill(ctx, dot(x, y, r), '#ffffff');
  });
  line(ctx, curve([9, 32], [9, 9, 32, 9]), 'rgba(220, 210, 255, 0.95)', 4.6);
  line(ctx, box(7, 7, 86, 86, 13), 'rgba(170, 150, 255, 0.5)', 1.8);
}

/** A square of chocolate that has started to melt over its edges. */
function chocolateUnder(ctx: Ctx): void {
  const slab = soft([[2, 0], [34, 3], [66, 0], [99, 2], [97, 34], [101, 66], [98, 100], [66, 97], [33, 101], [1, 98], [3, 66], [-1, 33]]);
  solid(ctx, slab, down(ctx, 0, 100, [[0, '#8f4a22'], [0.5, '#64290e'], [1, '#3a1305']]), '#1f0902', 5);
  const dent = box(15, 17, 70, 68, 12);
  fill(ctx, dent, down(ctx, 17, 85, [[0, '#4a1b08'], [1, '#7b3b18']]));
  line(ctx, curve([20, 84], [84, 84], [84, 24]), 'rgba(214, 140, 84, 0.65)', 3);
}

function chocolateOver(ctx: Ctx): void {
  const drip = new Path2D();
  drip.moveTo(0, 12);
  drip.quadraticCurveTo(1, -1, 14, 1);
  drip.lineTo(86, 1);
  drip.quadraticCurveTo(99, -1, 100, 12);
  drip.lineTo(99, 40);
  drip.quadraticCurveTo(92, 52, 87, 38);
  drip.quadraticCurveTo(85, 21, 77, 22);
  drip.quadraticCurveTo(68, 22, 64, 15);
  drip.quadraticCurveTo(54, 9, 47, 15);
  drip.quadraticCurveTo(42, 29, 34, 20);
  drip.quadraticCurveTo(26, 15, 22, 27);
  drip.quadraticCurveTo(17, 46, 9, 33);
  drip.quadraticCurveTo(3, 36, 0, 26);
  drip.closePath();
  solid(ctx, drip, down(ctx, 0, 48, [[0, '#b8683a'], [0.4, '#7d3a17'], [1, '#4b1b07']]), '#1f0902', 4.4);
  line(ctx, curve([10, 9], [36, 5, 62, 8]), 'rgba(255, 224, 190, 0.92)', 4);
  shine(ctx, 76, 9.5, 5, 2.2, 0.1, 0.85);
  shine(ctx, 93, 30, 1.9, 5, 0, 0.6);
  shine(ctx, 13.5, 27, 1.9, 5, 0, 0.6);
  const pool = curve([-1, 101], [-1, 80, 10, 84], [20, 94, 36, 92], [56, 88, 70, 93], [88, 92, 91, 80], [101, 78, 101, 101]);
  pool.closePath();
  solid(ctx, pool, down(ctx, 80, 101, [[0, '#8f4a22'], [1, '#431706']]), '#1f0902', 4.4);
  line(ctx, curve([8, 90], [20, 97, 38, 96]), 'rgba(255, 214, 170, 0.6)', 2.6);
}

/** Draws one obstacle on a `size` by `size` canvas. */
export function paintObstacle(ctx: Ctx, size: number, obstacle: ObstacleType, layers: number, part: ObstaclePart = 'whole'): void {
  const left = Math.max(1, Math.min(OBSTACLE_FULL_LAYERS[obstacle], Math.round(layers) || 1));
  ctx.save();
  ctx.scale(size / 100, size / 100);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (obstacle) {
    case 'icing': cake(ctx, left); break;
    case 'nougat': nougat(ctx, left); break;
    case 'meringue': meringue(ctx, left); break;
    case 'truffle': truffle(ctx, left); break;
    case 'peppermint': peppermint(ctx, left); break;
    case 'cupcake': cupcake(ctx, left); break;
    case 'crystal': rockCandy(ctx, left); break;
    case 'cage': cage(ctx); break;
    case 'ice': ice(ctx, left); break;
    case 'bubblegum': bubblegum(ctx); break;
    case 'jam': jam(ctx); break;
    case 'soda': soda(ctx); break;
    case 'glaze': glaze(ctx); break;
    case 'chocolate':
      if (part !== 'over') chocolateUnder(ctx);
      if (part !== 'under') chocolateOver(ctx);
      break;
  }
  ctx.restore();
}
