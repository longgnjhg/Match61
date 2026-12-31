/**
 * Blasts filmed from the 3D spell effects of longgnjhg/vfx60 (see scripts/bake-spells.mjs) and
 * played back in 2D. The sheets hold no colour: each frame is tinted when it is first needed.
 */
import type { CandyColor } from './types';
import { drawSkyGlow } from './skyVfx';
import { getLoadedSprite } from './spriteAtlas';

const FOLDER = `${import.meta.env?.BASE_URL ?? '/'}assets/exported-images/spells`;
const COLS = 6;

export type SpellId = 'burst' | 'quake' | 'nova' | 'petal' | 'gather';

interface SpellSheet {
  /** Frame size in the sheet, in pixels. */
  px: number;
  frames: number;
  /** Half a frame's width, for a blast whose ring should end at 1. */
  reach: number;
  /** Seconds it plays for, in the effects' own time. */
  seconds: number;
}

export const SPELLS: Record<SpellId, SpellSheet> = {
  /** Rays through a glass bubble: one wrapped candy, hammer or fish strike. */
  burst: { px: 256, frames: 24, reach: 1.24, seconds: 0.66 },
  /** The widest one: two wrapped candies together. */
  quake: { px: 256, frames: 24, reach: 1.2, seconds: 0.76 },
  /** Rings of light: a color bomb going off. */
  nova: { px: 256, frames: 24, reach: 1.2, seconds: 0.86 },
  /** An opening flower: small and frequent moments. */
  petal: { px: 192, frames: 18, reach: 1.15, seconds: 0.46 },
  /** Streamers pulled inward before a blast. */
  gather: { px: 192, frames: 18, reach: 1, seconds: 0.46 },
};

export type SpellTint = string | 'rainbow';

export interface ActiveSpell {
  id: SpellId;
  x: number;
  y: number;
  radius: number;
  tint: SpellTint;
  angle: number;
  opacity: number;
  life: number;
  maxLife: number;
}

const sheetPath = (id: SpellId) => `${FOLDER}/${id}.webp`;

type Sheet = ImageBitmap | HTMLImageElement;
const sheets = new Map<SpellId, Sheet | 'loading' | 'plain'>();

/**
 * Browsers unpack an image when it is first drawn, which for a sheet takes long enough to stall
 * the start of a blast. A bitmap is unpacked beforehand, away from the game's own thread.
 */
async function unpack(id: SpellId): Promise<void> {
  try {
    const answer = await fetch(sheetPath(id));
    if (!answer.ok) throw new Error(`${answer.status}`);
    sheets.set(id, await createImageBitmap(await answer.blob()));
  } catch {
    sheets.set(id, 'plain');
  }
}

/** The sheet, or null while it loads. The first call starts the loading. */
function sheetOf(id: SpellId): Sheet | null {
  const known = sheets.get(id);
  if (known === 'loading') return null;
  if (known && known !== 'plain') return known;
  if (!known && typeof createImageBitmap === 'function') {
    sheets.set(id, 'loading');
    void unpack(id);
    return null;
  }
  return getLoadedSprite(sheetPath(id));
}

export function spellReady(id: SpellId): boolean {
  return sheetOf(id) !== null;
}

export function preloadSpells(): void {
  for (const id of Object.keys(SPELLS) as SpellId[]) sheetOf(id);
}

/** Which blast suits an explosion of `radius` cells. */
export function spellForBlast(radius: number): SpellId {
  if (radius >= 2.3) return 'quake';
  return radius >= 1.4 ? 'burst' : 'petal';
}

export function spellFrame(id: SpellId, u: number): number {
  const { frames } = SPELLS[id];
  return Math.max(0, Math.min(frames - 1, Math.floor(u * frames)));
}

/** Full while the blast opens, then thinning out so the candies falling in behind it can be read. */
export function spellAlpha(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  const late = Math.max(0, (u - 0.28) / 0.72);
  return 1 - late * (1.25 - 0.25 * late);
}

const RAINBOW = ['#ff4d6d', '#fb923c', '#fbbf24', '#34d399', '#38bdf8', '#c084fc'];
/** Tinted frames kept for reuse. A line of five equal candies then costs one tint, not five. */
const KEPT = 24;
const tinted = new Map<string, HTMLCanvasElement>();

function tintFrame(sheet: Sheet, id: SpellId, frame: number, tint: SpellTint): HTMLCanvasElement | null {
  const key = `${id}/${frame}/${tint}`;
  const known = tinted.get(key);
  if (known) {
    tinted.delete(key);
    tinted.set(key, known);
    return known;
  }
  const { px } = SPELLS[id];
  let canvas: HTMLCanvasElement | undefined;
  if (tinted.size >= KEPT) {
    const [oldKey, old] = tinted.entries().next().value!;
    tinted.delete(oldKey);
    canvas = old;
  }
  canvas ??= document.createElement('canvas');
  if (canvas.width !== px || canvas.height !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  const c = canvas.getContext('2d');
  if (!c) return null;
  const sx = (frame % COLS) * px;
  const sy = Math.floor(frame / COLS) * px;
  // Hard light reads the greys as a ramp: black, the tint at middle grey, white
  c.globalCompositeOperation = 'copy';
  if (tint === 'rainbow') {
    // Safari before 16.1 has no conic gradient
    const wheel = c.createConicGradient?.(0, px / 2, px / 2) ?? c.createLinearGradient(0, 0, px, px);
    for (let i = 0; i <= RAINBOW.length; i++) wheel.addColorStop(i / RAINBOW.length, RAINBOW[i % RAINBOW.length]);
    c.fillStyle = wheel;
  } else {
    c.fillStyle = tint;
  }
  c.fillRect(0, 0, px, px);
  c.globalCompositeOperation = 'hard-light';
  c.drawImage(sheet, sx, sy, px, px, 0, 0, px, px);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(sheet, sx, sy, px, px, 0, 0, px, px);
  tinted.set(key, canvas);
  return canvas;
}

/** Draws the moment `u` (0 to 1) of a spell. False when its sheet has not arrived. */
export function drawSpell(
  ctx: CanvasRenderingContext2D, id: SpellId, x: number, y: number, radius: number, u: number,
  tint: SpellTint, alpha: number, angle = 0,
): boolean {
  const sheet = sheetOf(id);
  if (!sheet) return false;
  if (alpha <= 0.01 || radius <= 1) return true;
  const picture = tintFrame(sheet, id, spellFrame(id, u), tint);
  if (!picture) return false;
  const half = radius * SPELLS[id].reach;
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(picture, -half, -half, half * 2, half * 2);
  ctx.restore();
  return true;
}

export function drawActiveSpell(ctx: CanvasRenderingContext2D, spell: ActiveSpell, share: number): void {
  if (spell.life < 0) return;
  const u = spell.life / spell.maxLife;
  const alpha = spellAlpha(u) * spell.opacity * share;
  if (alpha <= 0.01) return;
  // The halo is left out of the sheets, where compression would turn it into steps
  const glow = Math.max(0, 1 - u * 2.2);
  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha *= glow * 0.5 * alpha;
    drawSkyGlow(ctx, spell.x, spell.y, spell.radius * (1.1 + u), spell.tint === 'rainbow' ? '#f0abfc' : spell.tint);
    ctx.restore();
  }
  drawSpell(ctx, spell.id, spell.x, spell.y, spell.radius, u, spell.tint, alpha, spell.angle);
}

/** What a spell takes its colour from. A color bomb has none of its own, so it uses them all. */
export function spellTint(palette: Record<CandyColor, { glow: string }>, color: CandyColor | undefined): SpellTint {
  return color ? palette[color].glow : 'rainbow';
}
