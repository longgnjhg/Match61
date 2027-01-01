import type { OutlineCorner } from './cellOutline';
import { traceCellOutline } from './cellOutline';
import type { VisualThemeId, WorldTheme } from './types';

/** Colors of one board: a deep tray with two tones of wells, inside a glossy frame. */
export interface BoardPalette {
  /** Shows in the gaps between the wells. */
  tray: string;
  wellA: string;
  wellB: string;
  /** Frame from its lit top to its shaded underside. */
  frame: readonly [light: string, mid: string, dark: string];
  /** Thin trim along the inner side of the frame. */
  trim: string;
  /** Dark line that separates the frame from the sky. */
  edge: string;
  /** Stone on top of the frame, from its lit core to its rim. */
  jewel: readonly [core: string, body: string, rim: string];
}

const RUBY = ['#ffb3c4', '#f5315f', '#9c0f3c'] as const;
const TOPAZ = ['#fff6bf', '#ffb52e', '#c25a0c'] as const;
const SAPPHIRE = ['#c4ecff', '#2f8df5', '#123f9e'] as const;
const EMERALD = ['#ccffe0', '#22c476', '#0a6b47'] as const;
const AMETHYST = ['#efd2ff', '#a64df0', '#57189b'] as const;


const WORLD_BOARDS: Record<WorldTheme, BoardPalette> = {
  'sky-caramel': {
    tray: '#1d1f57',
    wellA: '#33388a',
    wellB: '#3d4399',
    frame: ['#fff0b8', '#ffc148', '#d97a1c'],
    trim: '#fff7d6',
    edge: '#7a3a12',
    jewel: RUBY,
  },
  'lotus-honey': {
    tray: '#35123f',
    wellA: '#552262',
    wellB: '#622b70',
    frame: ['#ffdcec', '#ff86b9', '#cf3f85'],
    trim: '#ffe08a',
    edge: '#6d1747',
    jewel: AMETHYST,
  },
  'frost-berry': {
    tray: '#122a55',
    wellA: '#1f4480',
    wellB: '#28508f',
    frame: ['#ffffff', '#9fd9fa', '#3f86cc'],
    trim: '#ffffff',
    edge: '#1d4a86',
    jewel: SAPPHIRE,
  },
};

const THEME_BOARDS: Record<Exclude<VisualThemeId, 'classic'>, BoardPalette> = {
  'neon-pulse': {
    tray: '#070a20', wellA: '#151d4a', wellB: '#1d275c',
    frame: ['#c9fdff', '#22dcf0', '#0a7fa6'], trim: '#ff5db4', edge: '#04122c', jewel: RUBY,
  },
  'neon-prism': {
    tray: '#14051f', wellA: '#33124f', wellB: '#401a61',
    frame: ['#ffd3ea', '#ff4fa5', '#a91468'], trim: '#ffd24a', edge: '#260522', jewel: TOPAZ,
  },
  'neon-aurora': {
    tray: '#041a20', wellA: '#0f3a48', wellB: '#164859',
    frame: ['#d4ffe6', '#45eb9c', '#128a63'], trim: '#8ef3ff', edge: '#032420', jewel: SAPPHIRE,
  },
  'neon-sunset': {
    tray: '#1a0722', wellA: '#3b1550', wellB: '#4a1d61',
    frame: ['#ffe2c4', '#ff9152', '#c43d3d'], trim: '#ffd95e', edge: '#350a22', jewel: AMETHYST,
  },
  'neon-circuit': {
    tray: '#061430', wellA: '#12305f', wellB: '#1a3c72',
    frame: ['#d8f4ff', '#5ac6ff', '#1b6fc4'], trim: '#b9ff7a', edge: '#041531', jewel: EMERALD,
  },
  'sunlit-citrus': {
    tray: '#38200b', wellA: '#5c3a1a', wellB: '#6b4521',
    frame: ['#fffbd1', '#ffe04f', '#e79a17'], trim: '#ffffff', edge: '#7a4208', jewel: EMERALD,
  },
  'sakura-breeze': {
    tray: '#42203b', wellA: '#67375b', wellB: '#764268',
    frame: ['#ffffff', '#ffc9de', '#e583ac'], trim: '#ffffff', edge: '#8a3560', jewel: RUBY,
  },
  'midnight-velvet': {
    tray: '#05091a', wellA: '#111a38', wellB: '#182347',
    frame: ['#dff3ff', '#7fb6e6', '#35609c'], trim: '#d9c07a', edge: '#02050f', jewel: SAPPHIRE,
  },
  'obsidian-cocoa': {
    tray: '#0d0603', wellA: '#25140d', wellB: '#301b12',
    frame: ['#ffeeb5', '#e5ac3c', '#8f5713'], trim: '#fff1c4', edge: '#080301', jewel: RUBY,
  },
  'nebula-prism': {
    tray: '#0a0518', wellA: '#1e1240', wellB: '#281950',
    frame: ['#fbe0ff', '#d87bf5', '#7a2fb3'], trim: '#8ef3ff', edge: '#080214', jewel: AMETHYST,
  },
};

export function getBoardPalette(visualTheme: VisualThemeId, world: WorldTheme): BoardPalette {
  return visualTheme === 'classic' ? WORLD_BOARDS[world] : THEME_BOARDS[visualTheme];
}

/** Corner radius of the tray at its edge; each layer of the frame bends around the same center. */
export const BOARD_CORNER_RADIUS = 9;
/** Thickness of the frame, and how far its middle sits outside the tray. */
export const BOARD_FRAME_WIDTH = 7.5;
export const BOARD_FRAME_CENTER = BOARD_FRAME_WIDTH / 2 + 0.6;
/** Room a canvas needs around the cells for the frame and the shadow below it. */
export const BOARD_ART_PAD = 22;

type Loops = readonly OutlineCorner[][];
type Ctx = CanvasRenderingContext2D;

/** The shadow under the board and the solid tray the wells sit in. */
export function paintBoardTray(ctx: Ctx, loops: Loops, x: number, y: number, palette: BoardPalette, scale: number): void {
  ctx.save();
  ctx.fillStyle = palette.tray;
  // Shadow sizes ignore the scale of the canvas, so they need it passed in.
  ctx.shadowColor = 'rgba(24, 8, 46, 0.5)';
  ctx.shadowBlur = 9 * scale;
  ctx.shadowOffsetY = 6 * scale;
  traceCellOutline(ctx, loops, x, y, 7, BOARD_CORNER_RADIUS);
  ctx.fill();
  ctx.restore();
}

/** One square of the tray: a shallow well, shaded under its top lip and lit along the bottom. */
export function paintBoardWell(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  alternate: boolean,
  palette: BoardPalette,
): void {
  const radius = size * 0.2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.clip();
  ctx.fillStyle = alternate ? palette.wellB : palette.wellA;
  ctx.fillRect(x, y, size, size);
  const depth = ctx.createLinearGradient(0, y, 0, y + size);
  depth.addColorStop(0, 'rgba(0, 0, 20, 0.22)');
  depth.addColorStop(0.28, 'rgba(0, 0, 20, 0)');
  depth.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
  depth.addColorStop(1, 'rgba(255, 255, 255, 0.11)');
  ctx.fillStyle = depth;
  ctx.fillRect(x, y, size, size);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0, 0, 20, 0.2)';
  ctx.beginPath();
  ctx.roundRect(x - 0.4, y + 0.3, size + 0.8, size + 1.6, radius);
  ctx.stroke();
  ctx.restore();
}

/** The frame and the shadow it drops onto the wells. Needs an empty canvas: it shades its own pixels. */
export function paintBoardFrame(ctx: Ctx, loops: Loops, x: number, y: number, palette: BoardPalette): void {
  const [light, mid, dark] = palette.frame;
  const line = (outset: number, width: number, style: string, dy = 0, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    traceCellOutline(ctx, loops, x, y + dy, outset, BOARD_CORNER_RADIUS);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  line(BOARD_FRAME_CENTER, BOARD_FRAME_WIDTH + 2.4, palette.edge);
  line(BOARD_FRAME_CENTER, BOARD_FRAME_WIDTH, dark);

  // Light from above: thinner, lighter bands climb toward the crest, so the bar looks round.
  ctx.globalCompositeOperation = 'source-atop';
  line(BOARD_FRAME_CENTER, BOARD_FRAME_WIDTH - 1.2, mid, -0.9, 0.55);
  line(BOARD_FRAME_CENTER, BOARD_FRAME_WIDTH - 2.6, mid, -0.7);
  line(BOARD_FRAME_CENTER + 0.3, 3.4, light, -1.1, 0.5);
  line(BOARD_FRAME_CENTER + 0.4, 2, light, -1.2);
  line(BOARD_FRAME_CENTER + 0.6, 0.9, '#ffffff', -1.4, 0.9);
  ctx.globalCompositeOperation = 'source-over';
  line(0.5, 1.2, palette.trim, 0, 0.85);

  // The shadow goes in last, beneath the frame, and only inside the tray.
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-over';
  traceCellOutline(ctx, loops, x, y, 0.4, BOARD_CORNER_RADIUS);
  ctx.clip('evenodd');
  for (let i = 1; i <= 8; i++) line(0.5, i * 1.9, 'rgba(6, 2, 30, 0.1)', 1.8);
  ctx.restore();
}

/** A jewel in a gold setting, `width` wide, centered on (x, y): the crest on top of the frame. */
export function paintBoardJewel(ctx: Ctx, x: number, y: number, width: number, palette: BoardPalette): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 40, width / 40);
  const gold = ctx.createLinearGradient(0, -12, 0, 12);
  gold.addColorStop(0, '#fff6c4');
  gold.addColorStop(0.45, '#ffc93f');
  gold.addColorStop(1, '#c97512');
  const blob = (path: () => void, fill: string | CanvasGradient, outline = 0) => {
    ctx.beginPath();
    path();
    ctx.closePath();
    if (outline) {
      ctx.lineWidth = outline;
      ctx.strokeStyle = palette.edge;
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.fill();
  };
  // Two beads, then the setting over them
  for (const side of [-1, 1]) blob(() => ctx.arc(side * 15, 1, 5, 0, Math.PI * 2), gold, 2.6);
  const heart = (s: number) => () => {
    ctx.moveTo(0, 11 * s);
    ctx.bezierCurveTo(-6 * s, 7 * s, -13 * s, 2 * s, -13 * s, -4 * s);
    ctx.bezierCurveTo(-13 * s, -12 * s, -3 * s, -13 * s, 0, -6 * s);
    ctx.bezierCurveTo(3 * s, -13 * s, 13 * s, -12 * s, 13 * s, -4 * s);
    ctx.bezierCurveTo(13 * s, 2 * s, 6 * s, 7 * s, 0, 11 * s);
  };
  blob(heart(1.1), gold, 2.8);
  const stone = ctx.createRadialGradient(-3, -6, 1, 0, -1, 14);
  stone.addColorStop(0, palette.jewel[0]);
  stone.addColorStop(0.5, palette.jewel[1]);
  stone.addColorStop(1, palette.jewel[2]);
  blob(heart(0.8), stone);
  blob(() => ctx.ellipse(-4.6, -5.4, 2.9, 1.7, -0.6, 0, Math.PI * 2), 'rgba(255, 255, 255, 0.9)');
  ctx.restore();
}

/** One end of a portal, `width` wide, centered on (x, y): a glossy ring around a glowing hole. */
export function paintPortalRing(ctx: Ctx, x: number, y: number, width: number, hue: string): void {
  const rx = width / 2;
  const ry = rx * 0.4;
  const oval = (scale: number, dy = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y + dy, rx * scale, ry * scale, 0, 0, Math.PI * 2);
  };
  ctx.save();
  oval(1);
  ctx.fillStyle = 'rgba(16, 6, 44, 0.85)';
  ctx.fill();
  oval(0.92);
  ctx.fillStyle = hue;
  ctx.fill();
  const shade = ctx.createLinearGradient(0, y - ry, 0, y + ry);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
  shade.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  shade.addColorStop(1, 'rgba(20, 0, 60, 0.45)');
  ctx.fillStyle = shade;
  ctx.fill();
  oval(0.68, ry * 0.04);
  ctx.fillStyle = '#180a3c';
  ctx.fill();
  ctx.clip();
  ctx.translate(x, y + ry * 0.5);
  ctx.scale(1, ry / rx);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.75);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.35, hue);
  glow.addColorStop(1, 'rgba(24, 10, 60, 0)');
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = glow;
  ctx.fillRect(-rx, -rx * 2, rx * 2, rx * 4);
  ctx.restore();
}

/** The tag under a dragon's exit, `size` tall, hanging from (x, y): a pink drop with a white arrow. */
export function paintExitTag(ctx: Ctx, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-9.5, 1);
    ctx.lineTo(9.5, 1);
    ctx.quadraticCurveTo(10.5, 9, 0, 19);
    ctx.quadraticCurveTo(-10.5, 9, -9.5, 1);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  shape();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8c1556';
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#ffe08a';
  ctx.stroke();
  const pink = ctx.createLinearGradient(0, 0, 0, 19);
  pink.addColorStop(0, '#ff9fd0');
  pink.addColorStop(1, '#ef2f8c');
  ctx.fillStyle = pink;
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, 11.5);
  ctx.moveTo(-3.8, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(3.8, 8);
  ctx.stroke();
  ctx.restore();
}

/** Where the jewel goes: the middle of the flat stretch along the top that is nearest the board's middle. */
export function findJewelSpot(topRows: readonly number[]): { x: number; row: number } | null {
  let best: { x: number; row: number } | null = null;
  for (let start = 0, end = 0; start < topRows.length; start = end) {
    const row = topRows[start];
    while (end < topRows.length && topRows[end] === row) end++;
    if (row < 0) continue;
    // A single square between higher neighbors has no room beside the frame.
    const higher = (top: number | undefined) => top !== undefined && top >= 0 && top < row;
    if (end - start === 1 && (higher(topRows[start - 1]) || higher(topRows[end]))) continue;
    const x = (start + end) / 2;
    const middle = topRows.length / 2;
    if (!best || Math.abs(x - middle) < Math.abs(best.x - middle)) best = { x, row };
  }
  return best;
}
