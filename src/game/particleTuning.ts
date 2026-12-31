/**
 * Lets the look of each particle be changed without touching the effects that throw it.
 * Every number multiplies what an effect asks for, so 1 leaves it as it was designed.
 * The Particle Studio (ParticleStudioModal.tsx) edits these and keeps them on the device.
 */

export interface ElementTuning {
  amount: number;
  size: number;
  speed: number;
  life: number;
  gravity: number;
  spin: number;
  opacity: number;
  /** Paints every one of them in this color. Null keeps the color each effect picks. */
  tint: string | null;
}

export type TuningField = Exclude<keyof ElementTuning, 'tint'>;

const DESIGNED: Readonly<ElementTuning> = Object.freeze({
  amount: 1, size: 1, speed: 1, life: 1, gravity: 1, spin: 1, opacity: 1, tint: null,
});

export const TUNING_RANGES: Record<TuningField, { label: string; min: number; max: number }> = {
  amount: { label: 'Amount', min: 0, max: 3 },
  size: { label: 'Size', min: 0.2, max: 3 },
  speed: { label: 'Speed', min: 0, max: 3 },
  life: { label: 'Lasts', min: 0.2, max: 3 },
  gravity: { label: 'Gravity', min: -2, max: 3 },
  spin: { label: 'Spin', min: 0, max: 3 },
  opacity: { label: 'Visibility', min: 0.1, max: 1 },
};

const FLYING: readonly TuningField[] = ['amount', 'size', 'speed', 'life', 'gravity', 'spin', 'opacity'];

/** What can be changed, and which settings do something for it. */
export const PARTICLE_ELEMENTS = {
  'candy-piece': { label: 'Candy pieces', fields: FLYING, tintable: false },
  'jelly-droplet': { label: 'Jelly drops', fields: FLYING, tintable: true },
  'sugar-crystal': { label: 'Sugar crystals', fields: FLYING, tintable: true },
  'candy-shard': { label: 'Candy shards', fields: FLYING, tintable: true },
  'star-burst': { label: 'Stars', fields: FLYING, tintable: true },
  'confetti-ribbon': { label: 'Confetti', fields: FLYING, tintable: true },
  'petal-spark': { label: 'Petals', fields: FLYING, tintable: true },
  'glow-ember': { label: 'Embers', fields: FLYING, tintable: true },
  'lightning-spark': { label: 'Electric sparks', fields: FLYING, tintable: true },
  'smoke-puff': { label: 'Smoke', fields: FLYING, tintable: true },
  bubble: { label: 'Bubbles', fields: FLYING, tintable: true },
  crumb: { label: 'Crumbs', fields: FLYING, tintable: true },
  'shockwave-ring': { label: 'Shock rings', fields: ['amount', 'size', 'life', 'opacity'], tintable: true },
  splash: { label: 'Juice splash', fields: ['size', 'life'], tintable: true },
  swirl: { label: 'Light swirls', fields: ['amount', 'size', 'life'], tintable: true },
  spell: { label: 'Magic blasts', fields: ['size', 'life', 'opacity'], tintable: true },
  lightning: { label: 'Lightning bolts', fields: ['size'], tintable: false },
} as const satisfies Record<string, { label: string; fields: readonly TuningField[]; tintable: boolean }>;

export type ParticleElementId = keyof typeof PARTICLE_ELEMENTS;
/** Only what differs from the design is kept. */
export type ParticleTuning = Partial<Record<ParticleElementId, Partial<ElementTuning>>>;

export const PARTICLE_ELEMENT_IDS = Object.keys(PARTICLE_ELEMENTS) as ParticleElementId[];

/** The look every player gets. Paste a code copied from the Particle Studio here to ship it. */
export const SHIPPED_TUNING: ParticleTuning = {
  'candy-piece': { amount: 1.95, size: 0.8, opacity: 0.4 },
  'jelly-droplet': { amount: 0 },
  'sugar-crystal': { amount: 0 },
  'candy-shard': { amount: 0 },
  'star-burst': { amount: 0 },
  'confetti-ribbon': { amount: 0 },
  'petal-spark': { amount: 0 },
  'glow-ember': { amount: 0, size: 1.35 },
  'lightning-spark': { amount: 0, size: 0.2 },
  'smoke-puff': { amount: 0 },
  lightning: { size: 1.5 },
};

const STORAGE_KEY = 'royal-crush-particle-tuning';

const STUDIO_KEY = 'royal-crush-particle-studio';

/**
 * Players do not see the Particle Studio. Opening the game once with ?studio=1 turns it on for
 * that device, and ?studio=0 turns it off again.
 */
export function isParticleStudioOn(): boolean {
  if (typeof window === 'undefined') return false;
  const asked = new URLSearchParams(window.location.search).get('studio');
  try {
    if (asked === '1') window.localStorage.setItem(STUDIO_KEY, '1');
    if (asked === '0') window.localStorage.removeItem(STUDIO_KEY);
    return window.localStorage.getItem(STUDIO_KEY) === '1';
  } catch {
    return asked === '1';
  }
}

/** Keeps the parts of `raw` that make sense, so an old or hand-typed code cannot break an effect. */
export function sanitizeParticleTuning(raw: unknown): ParticleTuning {
  const clean: ParticleTuning = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const id of PARTICLE_ELEMENT_IDS) {
    const given = (raw as Record<string, unknown>)[id] as Partial<ElementTuning> | null | undefined;
    if (!given || typeof given !== 'object') continue;
    const kept: Partial<ElementTuning> = {};
    for (const field of PARTICLE_ELEMENTS[id].fields) {
      const value = given[field];
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      const { min, max } = TUNING_RANGES[field];
      const safe = Math.round(Math.min(max, Math.max(min, value)) * 100) / 100;
      if (safe !== DESIGNED[field]) kept[field] = safe;
    }
    if (PARTICLE_ELEMENTS[id].tintable && typeof given.tint === 'string' && /^#[0-9a-f]{6}$/i.test(given.tint)) {
      kept.tint = given.tint.toLowerCase();
    }
    if (Object.keys(kept).length > 0) clean[id] = kept;
  }
  return clean;
}

/** Reads a copied code. Null when it is not one. */
export function parseParticleTuning(code: string): ParticleTuning | null {
  try {
    const raw: unknown = JSON.parse(code);
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? sanitizeParticleTuning(raw) : null;
  } catch {
    return null;
  }
}

const active = new Map<ParticleElementId, Readonly<ElementTuning>>();

/** Uses `tuning` for everything thrown from now on. */
export function applyParticleTuning(tuning: ParticleTuning): void {
  active.clear();
  for (const [id, changes] of Object.entries(sanitizeParticleTuning(tuning))) {
    active.set(id as ParticleElementId, { ...DESIGNED, ...changes });
  }
}

export function tuningOf(id: ParticleElementId): Readonly<ElementTuning> {
  return active.get(id) ?? DESIGNED;
}

export function loadParticleTuning(): ParticleTuning {
  // Tests run outside a browser, and check the effects as they were designed
  if (typeof window === 'undefined') return {};
  // Without the studio there is no way to undo a look, so everybody else gets the shipped one
  if (!isParticleStudioOn()) return SHIPPED_TUNING;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return (saved && parseParticleTuning(saved)) || SHIPPED_TUNING;
  } catch {
    return SHIPPED_TUNING;
  }
}

/** Forgets the device's own look when it matches the shipped one, so later updates still reach it. */
export function saveParticleTuning(tuning: ParticleTuning): void {
  try {
    const code = JSON.stringify(sanitizeParticleTuning(tuning));
    if (code === JSON.stringify(sanitizeParticleTuning(SHIPPED_TUNING))) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Without storage the look lasts until the game is closed
  }
}

applyParticleTuning(loadParticleTuning());
