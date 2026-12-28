/**
 * Short vibrations that go with game events, keyed by sound effect kind so that every place that
 * plays a sound gets the matching touch. Phones that cannot vibrate (all iPhones) ignore this.
 */
const HAPTIC_PATTERNS: Readonly<Record<string, number | readonly number[]>> = {
  swap: 8,
  'invalid-swap': [14, 45, 14],
  'booster-use': 18,
  'special-create': 16,
  laser: 20,
  lightning: 22,
  explosion: 26,
  'color-bomb-detonate': 45,
  'combo-signature': 40,
  'fever-overdrive': [30, 40, 50],
  'boss-hit': 18,
  'boss-attack': [35, 40, 35],
  'target-complete': 24,
  'star-earned': 24,
  victory: [30, 60, 30, 60, 70],
  defeat: [60, 80, 40],
};

/** Weaker buzzes within this window are skipped, so a chain of blasts doesn't become one long rattle. */
const MIN_GAP_MS = 90;

const strengthOf = (pattern: number | readonly number[]): number =>
  typeof pattern === 'number' ? pattern : pattern.reduce((sum, ms, i) => (i % 2 ? sum : sum + ms), 0);

export function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export class HapticsEngine {
  enabled = true;
  private lastAt = -Infinity;
  private lastStrength = 0;

  constructor(
    private readonly vibrate: (pattern: number | number[]) => void = (pattern) => {
      // Browsers refuse (and warn) before the first tap.
      if (canVibrate() && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern);
    },
  ) {}

  /** Returns whether it buzzed. */
  play(kind: string, nowMs: number = performance.now()): boolean {
    const pattern = HAPTIC_PATTERNS[kind];
    if (!this.enabled || pattern === undefined) return false;
    const strength = strengthOf(pattern);
    if (nowMs - this.lastAt < MIN_GAP_MS && strength <= this.lastStrength) return false;
    this.lastAt = nowMs;
    this.lastStrength = strength;
    this.vibrate(typeof pattern === 'number' ? pattern : [...pattern]);
    return true;
  }
}

export const haptics = new HapticsEngine();
