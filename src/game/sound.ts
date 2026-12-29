// Studio-grade procedural Web Audio API synthesizer crafted for crisp, tactile confectionery match-3 audio.
// Highlights:
// - 100% diatonic key-locked harmony (C4–G6 sparkle register) synced to the active World's musical scale
// - Glossy pitch-bent candy bubble pops, world-synced Xylophone / Kalimba / Glocken timbres & micro-crackle foley
// - Dedicated full-spectrum SFX tone-shaping bus + warm tape soft-clipper (WaveShaper) for punch & clarity on any speaker
// - Procedural stereo Studio Hall convolution reverb + sparkling ping-pong delay + 3 Sound Profiles (Juicy Pop / Sugar Crystal / Warm Cozy)
// - 5 physical material obstacle resonators + dedicated electric arc & aerodynamic stripe-slice engines
// - Sample-accurate 8-bar (128-step) humanized swing adaptive soundtrack with detuned stereo Rhodes pads

import { ANIMATION_SPEED_SCALE, SHUFFLE_GLIDE_SECONDS } from './animation';
import { HAMMER_STRIKE_DELAY } from './practicalEffects';
import {
  classifyComboFoley,
  computeCandySwapSpec,
  computeCascadeMilestoneSpec,
  computeComboRecipe,
  computeElectricArcRecipe,
  computeExplosionLayerSpec,
  computeGlossyPopSpec,
  computeInvalidSwapSpec,
  computeMalletTapRange,
  computeMatchExpression,
  computeMicroVariation,
  computeObstacleModalSpec,
  computeObstacleShatterTail,
  computeSpecialCreateVoicing,
  computeStripeSweepSpec,
  computeUiFoleySpec,
  computeVictoryFanfareRecipe,
  getWorldSfxTimbre,
  SUGAR_SCATTER_SEC,
  writeSugarScatter,
  type SwapMotion,
  type WorldSfxTimbre,
} from './sfxDesigner';
import { haptics } from './haptics';
import type { ComboKind, ObstacleType, SpecialType, WorldTheme } from './types';

export {
  WORLD_SFX_TIMBRES,
  classifyComboFoley,
  classifyObstacleMaterial,
  computeCandySwapSpec,
  computeCascadeMilestoneSpec,
  computeComboRecipe,
  computeElectricArcRecipe,
  computeExplosionLayerSpec,
  computeGlossyPopSpec,
  computeInvalidSwapSpec,
  computeMalletTapRange,
  computeMatchExpression,
  computeMicroVariation,
  computeObstacleModalSpec,
  computeObstacleShatterTail,
  computeSpecialCreateVoicing,
  computeStripeSweepSpec,
  computeUiFoleySpec,
  computeVictoryFanfareRecipe,
  getWorldSfxTimbre,
  type CandySwapSpec,
  type CascadeMilestoneSpec,
  type ComboFoleyFamily,
  type ElectricArcStrikeSpec,
  type ExplosionLayerSpec,
  type GlossyPopSpec,
  type InvalidSwapBounce,
  type MalletTapRange,
  type MaterialFamily,
  type ObstacleModalSpec,
  type ObstacleShatterTailSpec,
  type StripeSweepSpec,
  type UiFoleyKind,
  type UiFoleySpec,
  type VictoryFanfareNote,
  type WorldSfxTimbre,
} from './sfxDesigner';

export type SoundProfile = 'juicy' | 'crystal' | 'cozy';

export const SOUND_PROFILES: Array<{ id: SoundProfile; label: string; hint: string }> = [
  { id: 'juicy', label: 'Juicy Pop', hint: 'Glossy candy pops, crisp sugar-crust crunch & bright harmonic bloom' },
  { id: 'crystal', label: 'Sugar Crystal', hint: 'Sparkling glockenspiel bells, airy shimmer & crisp glass clarity' },
  { id: 'cozy', label: 'Warm Cozy', hint: 'Mellow felt-mallet warmth & softened highs for relaxed late-night play' },
];

export interface SoundProfileConfig {
  lowShelfDb: number;
  presenceDb: number;
  highShelfDb: number;
  cutoffHz: number;
  sfxCutoffHz: number;
  reverbReturn: number;
  delayReturn: number;
  brightness: number;
  sfxPitchScale: number;
}

export function getSoundProfileConfig(profile: SoundProfile): SoundProfileConfig {
  if (profile === 'crystal') {
    return {
      lowShelfDb: 0.6,
      presenceDb: 2.6,
      highShelfDb: 2.2,
      cutoffHz: 14800,
      sfxCutoffHz: 13200,
      reverbReturn: 0.3,
      delayReturn: 0.2,
      brightness: 1.15,
      sfxPitchScale: 1.08,
    };
  }
  if (profile === 'cozy') {
    return {
      lowShelfDb: 3.4,
      presenceDb: -0.8,
      highShelfDb: -3.2,
      cutoffHz: 5400,
      sfxCutoffHz: 4600,
      reverbReturn: 0.18,
      delayReturn: 0.08,
      brightness: 0.58,
      sfxPitchScale: 0.92,
    };
  }
  return {
    lowShelfDb: 2.2,
    presenceDb: 1.6,
    highShelfDb: 0.6,
    cutoffHz: 11800,
    sfxCutoffHz: 9600,
    reverbReturn: 0.24,
    delayReturn: 0.14,
    brightness: 0.92,
    sfxPitchScale: 1.0,
  };
}

export type SfxCategory = 'ui' | 'matches' | 'specials' | 'fanfares';

export interface SfxCategoryVolumes {
  ui: number;
  matches: number;
  specials: number;
  fanfares: number;
}

export const DEFAULT_SFX_CATEGORY_VOLUMES: SfxCategoryVolumes = {
  ui: 1,
  matches: 1,
  specials: 1,
  fanfares: 1,
};

export const SFX_CATEGORY_META: Array<{
  id: SfxCategory;
  label: string;
  hint: string;
}> = [
  { id: 'ui', label: 'UI & Swaps', hint: 'Glossy taps, candy picks, silky swipes & bead tumbles' },
  { id: 'matches', label: 'Matches & Pops', hint: 'Juicy bubble pops, bright chimes & rising cascades' },
  { id: 'specials', label: 'Specials & Blasts', hint: 'Crisp stripe whooshes, electric arcs, blasts & material foley' },
  { id: 'fanfares', label: 'Fanfares & Rewards', hint: 'Glockenspiel star bursts, fireworks & victory blooms' },
];

export type MusicTrackTheme =
  | 'auto'
  | 'sky-caramel'
  | 'lotus-honey'
  | 'frost-berry'
  | 'candy-rush'
  | 'starlight-lofi';

export const MUSIC_TRACK_THEMES: Array<{
  id: MusicTrackTheme;
  label: string;
  subtitle: string;
  keyBadge: string;
}> = [
  {
    id: 'auto',
    label: 'World Sync',
    subtitle: 'Follows active world & Rush mode',
    keyBadge: 'Auto',
  },
  {
    id: 'sky-caramel',
    label: 'Sky Caramel',
    subtitle: 'Bouncy storybook strings, clarinet & bells',
    keyBadge: 'C Maj',
  },
  {
    id: 'lotus-honey',
    label: 'Lotus Honey',
    subtitle: 'Strolling garden flute, harp & strings',
    keyBadge: 'D Maj',
  },
  {
    id: 'frost-berry',
    label: 'Frost Berry',
    subtitle: 'Twinkling music box & sleigh bells',
    keyBadge: 'Eb Maj',
  },
  {
    id: 'candy-rush',
    label: 'Candy Rush',
    subtitle: 'Upbeat neon synthwave & octave bass',
    keyBadge: 'A Min',
  },
  {
    id: 'starlight-lofi',
    label: 'Starlight Lo-Fi',
    subtitle: 'Mellow midnight jazz Rhodes & swing',
    keyBadge: 'F Maj',
  },
];

const SFX_KIND_CATEGORY: Record<string, SfxCategory> = {
  'ui-demo': 'ui',
  'cascade-demo': 'matches',
  'obstacle-demo': 'specials',
  'blast-demo': 'specials',
  click: 'ui',
  'filter-switch': 'ui',
  'level-select': 'ui',
  'candy-select': 'ui',
  'tile-hover': 'ui',
  'candy-land': 'ui',
  swap: 'ui',
  'invalid-swap': 'ui',
  'wheel-tick': 'ui',
  'mascot-chirp': 'ui',
  'objective-spotlight': 'ui',
  'swap-queued': 'ui',
  'objective-collect': 'matches',
  'combo-preview': 'matches',
  match: 'matches',
  'drop-collect': 'matches',
  'countdown-tick': 'matches',
  'cascade-milestone': 'matches',
  'low-moves-tick': 'matches',
  'booster-arm': 'specials',
  'special-create': 'specials',
  'obstacle-crack': 'specials',
  'combo-signature': 'specials',
  laser: 'specials',
  lightning: 'specials',
  explosion: 'specials',
  'color-bomb-charge': 'specials',
  'color-bomb-detonate': 'specials',
  'fish-launch': 'specials',
  'fish-hop': 'specials',
  'fish-impact': 'specials',
  shuffle: 'specials',
  'ufo-swoop': 'specials',
  'ufo-beam': 'specials',
  'mystery-pop': 'specials',
  'booster-use': 'specials',
  'fever-ready': 'specials',
  'fever-overdrive': 'specials',
  'sugar-crush': 'fanfares',
  victory: 'fanfares',
  defeat: 'fanfares',
  reward: 'fanfares',
  'star-earned': 'fanfares',
  'quest-complete': 'fanfares',
  'time-bonus': 'fanfares',
  'clutch-time-bonus': 'fanfares',
  'rush-wave-up': 'fanfares',
  'target-complete': 'fanfares',
  'star-unlock': 'fanfares',
  'victory-firework': 'fanfares',
  'boss-hit': 'specials',
  'boss-attack': 'specials',
  'bot-turn': 'ui',
};

/**
 * Loudness trim per effect, in dB. Measured through the whole mix: the soundtrack sits near
 * -31 LUFS, so anything a player should notice (every swap, a warning, a counter filling up)
 * has to land above it, while matches and blasts stay the loudest things on the board.
 */
const SFX_KIND_TRIM_DB: Readonly<Record<string, number>> = {
  click: 10,
  'filter-switch': 9,
  'level-select': 1,
  'candy-select': 9,
  'tile-hover': 7,
  'candy-land': 9,
  swap: 6.5,
  'swap-queued': 7,
  'wheel-tick': 14,
  'objective-spotlight': 6,
  'objective-collect': 9,
  'low-moves-tick': 13,
  'countdown-tick': 5,
  'bot-turn': 6,
  'fish-impact': 8,
  'fish-hop': 2,
  'practice-pickup': 5,
  'practice-land': 3,
  'practice-retry': 3,
  'victory-firework': 5,
  match: 2.5,
  laser: 6,
  lightning: 3,
  'cascade-milestone': 3,
  'obstacle-crack': 1.5,
  'blast-demo': -4,
  explosion: -2.5,
  'color-bomb-detonate': -1,
  victory: -4,
  'boss-enrage': -4,
  'boss-attack': -1,
};

/** Linear gain for an effect's loudness trim; unlisted effects play at their written level. */
export function sfxTrimGain(kind: string): number {
  return Math.pow(10, (SFX_KIND_TRIM_DB[kind] ?? 0) / 20);
}

/**
 * How much louder than the mix bus the game comes out. The mix was some 10 dB quieter than other
 * phone games, with the headroom to spare.
 */
const OUTPUT_DRIVE = 2.7;

/** Loudness of a mix sample after the output drive: straight up to `KNEE`, then easing towards 1, never past it. */
export function outputLevel(x: number): number {
  const KNEE = 0.7;
  const a = Math.abs(x) * OUTPUT_DRIVE;
  const y = a <= KNEE ? a : KNEE + (0.98 - KNEE) * Math.tanh((a - KNEE) / (0.98 - KNEE));
  return x < 0 ? -y : y;
}

/**
 * Tape-style soft clip for the punch bus. The sample count is odd so that the middle one is exactly
 * silence; with an even count, silence comes out as a constant offset that eats headroom.
 */
export function warmSaturationCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 1025;
  const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

const AUDIO_PREFS_KEY = 'sugar_crest_audio_v1';
/** Where App keeps the player's progress; its presence marks someone who has played before. */
export const PROGRESS_STORAGE_KEY = 'sugar_crest_progress_v1';

/** Music starts on for new players. Anyone who already chose, or already played without it, keeps what they had. */
export function musicStartsOn(savedChoice: unknown, hasProgress: boolean): boolean {
  return typeof savedChoice === 'boolean' ? savedChoice : !hasProgress;
}

/** Browsers refuse sound until the first tap or key press. */
function soundAllowed(): boolean {
  return typeof navigator === 'undefined' || navigator.userActivation?.hasBeenActive !== false;
}

/** Effects play their tunes an octave below where they are written, so they sit in the mids, not up in the treble. */
const SFX_NOTE_DROP = 0.5;

/** Pulls the hiss of an effect's noise down towards 900 Hz: the brighter it was, the further it comes. */
export function softenNoiseHz(hz: number): number {
  return hz <= 900 ? hz : Math.sqrt(900 * hz);
}

/** A match and a blast closer together than this are one event to the player. */
const BLAST_HANDOVER_SECONDS = 0.08;

/** Real games seldom ask for more than five sounds that matter at once; at three, half the blocker cracks were lost. */
export const MAX_CONCURRENT_AUDIO_EFFECTS = 6;

/** Taps, hovers and landings step aside sooner, so they never crowd a busy moment. */
const MAX_BEFORE_QUIET_EFFECTS_YIELD = 3;

/** One sound asked for twice within this time is one event; two copies would only play louder. */
const REPEAT_WINDOW_MS = 30;

/** How much overtone each soft blocker gets, so that all blockers come out alike on a phone. */
const PHONE_BODY_LEVEL = { shell: 0.38, dense: 0.36, pillow: 0.34 } as const;

/**
 * A shuffle's run of notes climbs while the candies glide and the taps fall as they arrive:
 * the far corner sets off a tenth of a second (at game speed) after the near one.
 */
const SHUFFLE_GLIDE = SHUFFLE_GLIDE_SECONDS / ANIMATION_SPEED_SCALE;
const SHUFFLE_RUN_STEP = SHUFFLE_GLIDE / 11;
const SHUFFLE_LAND_FROM = SHUFFLE_GLIDE * 0.85;
const SHUFFLE_LAND_STEP = 0.1 / ANIMATION_SPEED_SCALE / 4;

/** Different blocker materials that may crack together; leaves voices free for the match itself. */
const MAX_OBSTACLE_BURST_LAYERS = 3;

/** Fade for a sound that makes way for a more important one; short, but too long to click. */
const VOICE_STEAL_FADE_SECONDS = 0.035;

export const SFX_PRIORITY = {
  AMBIENT: 1,
  UI: 2,
  TICK: 3,
  GAMEPLAY: 4,
  BOOST: 5,
  MATCH: 6,
  MILESTONE: 7,
  BLAST: 8,
  SUPERNOVA: 9,
  FANFARE: 10,
} as const;

export interface ActiveSfxSlot {
  id: number;
  kind: string;
  startMs: number;
  endMs: number;
  priority: number;
  cancel?: () => void;
}

/** From this share of its length on, a sound is only ringing out and may make way for a new hit. */
const RING_OUT_FROM = 0.7;

/** How firmly a sound holds its slot now. Fanfares hold theirs to the end. */
function heldPriority(slot: ActiveSfxSlot, nowMs: number): number {
  const ringingOut = nowMs >= slot.startMs + (slot.endMs - slot.startMs) * RING_OUT_FROM;
  return ringingOut && slot.priority < SFX_PRIORITY.FANFARE
    ? Math.min(slot.priority, SFX_PRIORITY.GAMEPLAY)
    : slot.priority;
}

/**
 * Enforces a strict concurrency ceiling of MAX_CONCURRENT_AUDIO_EFFECTS simultaneous SFX, and a
 * lower one for UI and ambient sounds. Expired sounds are pruned automatically; if full, only strictly higher-priority SFX can
 * smoothly voice-steal the lowest-priority/oldest active slot. A sound that is ringing out
 * counts as low priority, so a quick run of blasts keeps every hit.
 */
export class SfxConcurrencyLimiter {
  readonly maxConcurrent: number;
  private slots: ActiveSfxSlot[] = [];
  private nextId = 1;

  constructor(maxConcurrent = MAX_CONCURRENT_AUDIO_EFFECTS) {
    this.maxConcurrent = Math.max(1, maxConcurrent);
  }

  prune(nowMs: number): void {
    const len = this.slots.length;
    if (len === 0) return;
    let write = 0;
    for (let read = 0; read < len; read++) {
      if (this.slots[read].endMs > nowMs) {
        if (write !== read) this.slots[write] = this.slots[read];
        write++;
      }
    }
    this.slots.length = write;
  }

  getActiveCount(nowMs?: number): number {
    if (nowMs !== undefined) this.prune(nowMs);
    return this.slots.length;
  }

  getActiveSlots(nowMs?: number): ReadonlyArray<ActiveSfxSlot> {
    if (nowMs !== undefined) this.prune(nowMs);
    return this.slots;
  }

  clear(): void {
    for (const s of this.slots) {
      s.cancel?.();
    }
    this.slots = [];
  }

  private hasRoom(priority: number): boolean {
    const limit = priority <= SFX_PRIORITY.UI
      ? Math.min(this.maxConcurrent, MAX_BEFORE_QUIET_EFFECTS_YIELD)
      : this.maxConcurrent;
    return this.slots.length < limit;
  }

  canAcquire(priority: number, nowMs: number): boolean {
    this.prune(nowMs);
    if (this.hasRoom(priority)) return true;
    for (let i = 0; i < this.slots.length; i++) {
      if (priority > heldPriority(this.slots[i], nowMs)) return true;
    }
    return false;
  }

  acquire(
    kind: string,
    durationMs: number,
    priority: number,
    nowMs: number,
    cancel?: () => void,
  ): ActiveSfxSlot | null {
    this.prune(nowMs);
    const safeDur = Math.max(10, durationMs);
    if (this.hasRoom(priority)) {
      const slot: ActiveSfxSlot = {
        id: this.nextId++,
        kind,
        startMs: nowMs,
        endMs: nowMs + safeDur,
        priority,
        cancel,
      };
      this.slots.push(slot);
      return slot;
    }

    // Find lowest-priority active slot (tie-break by earliest end time / oldest)
    let victimIdx = 0;
    for (let i = 1; i < this.slots.length; i++) {
      const v = this.slots[victimIdx];
      const cur = this.slots[i];
      const vHeld = heldPriority(v, nowMs);
      const curHeld = heldPriority(cur, nowMs);
      if (curHeld < vHeld || (curHeld === vHeld && cur.endMs < v.endMs)) {
        victimIdx = i;
      }
    }

    const victim = this.slots[victimIdx];
    if (priority <= heldPriority(victim, nowMs)) {
      return null;
    }

    this.slots.splice(victimIdx, 1);
    victim.cancel?.();

    const slot: ActiveSfxSlot = {
      id: this.nextId++,
      kind,
      startMs: nowMs,
      endMs: nowMs + safeDur,
      priority,
      cancel,
    };
    this.slots.push(slot);
    return slot;
  }
}

interface SavedAudioPrefs {
  sfxVolume?: number;
  musicVolume?: number;
  muted?: boolean;
  musicEnabled?: boolean;
  clickSwapSfxEnabled?: boolean;
  profile?: SoundProfile;
  sfxCategoryVolumes?: Partial<SfxCategoryVolumes>;
  musicTrackTheme?: MusicTrackTheme;
}

export function shouldPlayClickSwapSfx(
  muted: boolean,
  clickSwapSfxEnabled: boolean,
): boolean {
  return !muted && clickSwapSfxEnabled;
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

export function isValidSoundProfile(val: unknown): val is SoundProfile {
  return val === 'juicy' || val === 'crystal' || val === 'cozy';
}

export function isValidMusicTrackTheme(val: unknown): val is MusicTrackTheme {
  return (
    val === 'auto' ||
    val === 'sky-caramel' ||
    val === 'lotus-honey' ||
    val === 'frost-berry' ||
    val === 'candy-rush' ||
    val === 'starlight-lofi'
  );
}

export function resolveEffectiveMusicTrack(
  trackTheme: MusicTrackTheme,
  worldTheme: WorldTheme,
  rushMode: boolean,
): Exclude<MusicTrackTheme, 'auto'> {
  if (trackTheme !== 'auto') return trackTheme;
  if (rushMode) return 'candy-rush';
  return worldTheme;
}

export function colToStereoPan(col: number, cols = 7): number {
  if (cols <= 1) return 0;
  const norm = (col / (cols - 1)) * 2 - 1;
  return Math.max(-0.62, Math.min(0.62, norm * 0.56));
}

// 14-step joyful C Major Pentatonic ladder (C4–G6) — glossy confectionery xylophone & glockenspiel sweet spot
// where every cascade step lifts brightly and every diatonic interval (idx+2) rings 100% consonant!
const DIATONIC_CASCADE_LADDER = [
  261.63, // 0: C4
  293.66, // 1: D4
  329.63, // 2: E4
  392.0, // 3: G4
  440.0, // 4: A4
  523.25, // 5: C5
  587.33, // 6: D5
  659.25, // 7: E5
  783.99, // 8: G5
  880.0, // 9: A5
  1046.5, // 10: C6
  1174.66, // 11: D6
  1318.51, // 12: E6
  1567.98, // 13: G6
];

/**
 * The three-to-five marimba notes a match plays, low to high. Each cascade starts one step further
 * up the ladder, so a chain climbs like a tune; bigger matches run on higher.
 */
export function matchArpeggio(cascade: number, cleared: number, scale = 1): number[] {
  const last = DIATONIC_CASCADE_LADDER.length - 1;
  const start = 3 + Math.min(6, Math.max(0, Math.round(cascade) - 1));
  const count = cleared >= 5 ? 5 : cleared >= 4 ? 4 : 3;
  const notes: number[] = [];
  for (let i = 0; i < count; i++) {
    const step = start + i * 2;
    // Past the top of the ladder, carry on an octave up from the notes below
    const hz = step <= last ? DIATONIC_CASCADE_LADDER[step] : DIATONIC_CASCADE_LADDER[step - 5] * 2;
    notes.push(hz * scale);
  }
  return notes;
}

/** How much higher a match's boom is than the first of its chain: it follows the run up, but stays a boom. */
export function boomPitch(cascade: number): number {
  return Math.pow(matchArpeggio(cascade, 3)[0] / matchArpeggio(1, 3)[0], 0.6);
}

export interface CascadeHarmonicProfile {
  rootFreq: number;
  harmonyFreq: number;
  shimmerFreq: number;
  reverbSend: number;
  panSpread: number;
}

/**
 * Computes strictly diatonic key-locked harmonic frequencies and stereo sheen parameters
 * for a given cascade step so rapid match chains escalate musically without dissonant clashes.
 */
export function computeCascadeHarmonicProfile(
  cascade: number,
  worldScale = 1,
): CascadeHarmonicProfile {
  const safeCascade = Math.max(1, Math.round(cascade));
  const safeScale = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
  const idx = Math.min(safeCascade - 1, 10);
  const last = DIATONIC_CASCADE_LADDER.length - 1;
  return {
    rootFreq: DIATONIC_CASCADE_LADDER[idx] * safeScale,
    harmonyFreq: DIATONIC_CASCADE_LADDER[Math.min(last, idx + 2)] * safeScale,
    shimmerFreq: DIATONIC_CASCADE_LADDER[Math.min(last, idx + 4)] * safeScale,
    reverbSend: Math.min(0.48, 0.22 + Math.min(6, safeCascade - 1) * 0.04),
    panSpread: Math.min(0.42, 0.16 + Math.min(5, safeCascade - 1) * 0.045),
  };
}

/**
 * Computes material-specific pitch multiplier for obstacle crack foley so multi-layer
 * blockers rise subtly in pitch as they crack down to their final shattering layer.
 */
export function computeObstacleCrackPitch(
  obstacle: ObstacleType | undefined,
  remainingLayers = 0,
  worldScale = 1,
): number {
  const safeScale = Number.isFinite(worldScale) && worldScale > 0 ? worldScale : 1;
  const layers = Math.max(0, Math.min(3, Math.round(remainingLayers)));
  // Final shatter (0 remaining layers) sings brightest (+14%); heavier thick layers sit warmer
  const layerLift = layers === 0 ? 1.14 : layers === 1 ? 1.05 : layers === 2 ? 0.96 : 0.89;
  const materialTint =
    obstacle === 'ice' ||
    obstacle === 'cage' ||
    obstacle === 'peppermint' ||
    obstacle === 'crystal' ||
    obstacle === 'glaze'
      ? 1.07
      : obstacle === 'meringue' || obstacle === 'icing'
        ? 1.08
        : obstacle === 'chocolate' ||
            obstacle === 'nougat' ||
            obstacle === 'truffle'
          ? 0.94
          : obstacle === 'cupcake'
            ? 0.98
            : obstacle === 'soda' || obstacle === 'jam' || obstacle === 'bubblegum'
              ? 1.04
              : 1.0;
  return Number((safeScale * layerLift * materialTint).toFixed(4));
}

export interface CascadeChordInterval {
  sparkleRatio: number;
  sparkleGain: number;
  airGain: number;
  panOffset: number;
}

/**
 * Returns luminous Lydian / Major-9th crystal bell intervals for high cascades (4x+),
 * adding musical euphoria on deep chain reactions without muddying low-cascade pops.
 */
export function computeCascadeChordInterval(cascade: number): CascadeChordInterval {
  const safeCascade = Math.max(1, Math.round(cascade));
  if (safeCascade < 4) {
    return { sparkleRatio: 1.5, sparkleGain: 0, airGain: 0, panOffset: 0 };
  }
  const tier = Math.min(6, safeCascade - 4);
  const ratios = [1.5, 1.667, 1.875, 2.0, 2.25, 2.5, 3.0];
  return {
    sparkleRatio: ratios[tier],
    sparkleGain: Number((0.032 + tier * 0.005).toFixed(4)),
    airGain: Number((0.022 + tier * 0.004).toFixed(4)),
    panOffset: (safeCascade % 2 === 0 ? 1 : -1) * Math.min(0.62, 0.34 + tier * 0.045),
  };
}

export type ResolvedMusicTrack = Exclude<MusicTrackTheme, 'auto'>;

export interface AdaptiveMusicInput {
  feverMode: boolean;
  rushMode: boolean;
  cascadeStreak: number;
  urgency: number;
  track?: ResolvedMusicTrack;
}

export interface AdaptiveMusicMix {
  tempoMultiplier: number;
  filterCutoffHz: number;
  shimmerGain: number;
  grooveIntensity: number;
  bassGain: number;
  delaySendGain: number;
  energyLabel: 'Calm' | 'Groove' | 'Hyper' | 'Clutch';
}

/**
 * Computes real-time adaptive soundtrack dynamics from live gameplay state
 * (cascade chains, Fever Overdrive, Endless Rush mode, and low-moves / low-time urgency).
 */
export function computeAdaptiveMusicMix(input: AdaptiveMusicInput): AdaptiveMusicMix {
  const safeCascade = Number.isFinite(input.cascadeStreak)
    ? Math.max(0, Math.min(8, input.cascadeStreak))
    : 0;
  const safeUrgency = Number.isFinite(input.urgency)
    ? Math.max(0, Math.min(1, input.urgency))
    : 0;
  const track = input.track ?? 'sky-caramel';

  const cascadeNorm = Math.min(1, safeCascade / 5);
  const feverBoost = input.feverMode ? 1 : 0;
  const rushBoost = input.rushMode ? 0.35 : 0;

  const tempoMultiplier = Number(
    Math.min(
      1.18,
      1 +
        feverBoost * 0.085 +
        safeUrgency * 0.055 +
        cascadeNorm * 0.028 +
        (input.rushMode && safeUrgency > 0.5 ? 0.02 : 0),
    ).toFixed(4),
  );

  const trackBaseCutoff =
    track === 'starlight-lofi'
      ? 2800
      : track === 'lotus-honey'
        ? 4400
        : track === 'frost-berry'
          ? 5600
          : track === 'candy-rush'
            ? 5200
            : 4600;

  const filterCutoffHz = Math.round(
    Math.min(
      10800,
      trackBaseCutoff +
        cascadeNorm * 2200 +
        feverBoost * 1950 +
        safeUrgency * 1100 +
        rushBoost * 800,
    ),
  );

  const shimmerGain = Number(
    Math.min(1, 0.14 + cascadeNorm * 0.52 + feverBoost * 0.36 + safeUrgency * 0.18).toFixed(3),
  );

  const grooveIntensity = Number(
    Math.min(1, 0.12 + cascadeNorm * 0.35 + feverBoost * 0.45 + safeUrgency * 0.38 + rushBoost).toFixed(3),
  );

  const bassGain = Number(
    Math.min(1.26, 0.96 + feverBoost * 0.14 + safeUrgency * 0.1 + cascadeNorm * 0.06).toFixed(3),
  );

  const delaySendGain = Number(
    Math.min(
      0.34,
      (track === 'frost-berry' || track === 'lotus-honey' ? 0.18 : 0.12) +
        cascadeNorm * 0.11 +
        feverBoost * 0.06,
    ).toFixed(3),
  );

  const energyLabel: AdaptiveMusicMix['energyLabel'] =
    safeUrgency >= 0.55
      ? 'Clutch'
      : input.feverMode || safeCascade >= 4
        ? 'Hyper'
        : safeCascade >= 2 || input.rushMode
          ? 'Groove'
          : 'Calm';

  return {
    tempoMultiplier,
    filterCutoffHz,
    shimmerGain,
    grooveIntensity,
    bassGain,
    delaySendGain,
    energyLabel,
  };
}

/**
 * Produces subtle human-performed velocity dynamics across a 16-step bar so
 * procedural melodies breathe naturally instead of sounding mechanically flat.
 */
export function computeHumanizedStepVelocity(step: number, phraseLift = 0): number {
  const safeStep = Number.isFinite(step) ? Math.abs(Math.floor(step)) : 0;
  const stepInBar = safeStep % 16;
  const bar = Math.floor(safeStep / 16) % 8;
  const lift = Number.isFinite(phraseLift) ? Math.max(-0.15, Math.min(0.2, phraseLift)) : 0;

  let base = 0.94;
  if (stepInBar === 0) base = 1.1;
  else if (stepInBar === 8) base = 1.04;
  else if (stepInBar === 4 || stepInBar === 12) base = 0.97;
  else if (stepInBar % 2 === 1) base = 0.8;

  // Section B (bars 4-7) swells warmly into bar 6-7 before resolving
  const sectionArc = bar >= 4 ? (bar === 6 ? 0.06 : 0.03) : bar === 3 ? 0.03 : 0;
  return Number(Math.max(0.65, Math.min(1.18, base + sectionArc + lift)).toFixed(3));
}

export interface MusicProgressionMeta {
  track: ResolvedMusicTrack;
  bar: number;
  section: 'A' | 'B';
  chordName: string;
  sectionLift: number;
}

const TRACK_CHORD_NAMES: Record<ResolvedMusicTrack, readonly string[]> = {
  'sky-caramel': ['C6', 'Dm7', 'Em7', 'G7', 'F6', 'C/G', 'D9', 'G13'],
  'lotus-honey': ['D6', 'G6', 'F#m7', 'Em7', 'Gadd9', 'D/A', 'E9', 'D6/9'],
  'frost-berry': ['Eb6', 'Ab6', 'Ebadd9', 'Cm7', 'Cm', 'Abmaj7', 'Fm7', 'Eb/Bb'],
  'candy-rush': ['Am9', 'G6', 'Fmaj7', 'G9', 'Fmaj7', 'G6', 'Em7', 'E7sus4'],
  'starlight-lofi': ['Fmaj7', 'Em7', 'Dm9', 'Cmaj7', 'Bbmaj7', 'Am7', 'Gm9', 'C13'],
};

/**
 * Returns the 8-bar A-B harmonic progression metadata for any active music track.
 */
export function computeMusicProgressionMeta(
  track: ResolvedMusicTrack,
  rawBar: number,
): MusicProgressionMeta {
  const safeBar = Number.isFinite(rawBar) ? ((Math.floor(rawBar) % 8) + 8) % 8 : 0;
  const chords = TRACK_CHORD_NAMES[track] ?? TRACK_CHORD_NAMES['sky-caramel'];
  const section: 'A' | 'B' = safeBar < 4 ? 'A' : 'B';
  return {
    track,
    bar: safeBar,
    section,
    chordName: chords[safeBar],
    sectionLift: section === 'B' ? 1 : 0,
  };
}

// Chord degrees for a short answer to the player's move. A dash of space
// after the attack leaves room for the immediate candy sound.
export function matchPhrase(cascade: number, cleared: number): readonly number[] {
  if (cascade >= 3 || cleared >= 8) return [0, 2, 3, -1, 2, 1, 0];
  if (cascade >= 2 || cleared >= 4) return [0, 1, -1, 2];
  return [2, -1, 1];
}

// A quiet answering line in each track's own rhythm. Each pair is a
// sixteenth-note offset within the bar and a degree of its current chord.
const GOAL_LINES: Record<Exclude<MusicTrackTheme, 'auto'>, readonly [number, number][]> = {
  'sky-caramel': [[2, 0], [6, 2], [9, 1], [12, 3], [14, 2]],
  'lotus-honey': [[3, 1], [5, 2], [8, 3], [11, 2], [14, 0]],
  'frost-berry': [[1, 3], [4, 2], [7, 1], [10, 2], [13, 0]],
  'candy-rush': [[2, 0], [5, 0], [6, 2], [10, 1], [13, 3], [14, 2]],
  'starlight-lofi': [[3, 2], [7, 1], [11, 0], [14, 3]],
};

export function goalNote(track: Exclude<MusicTrackTheme, 'auto'>, step: number, progress: number) {
  if (!(progress > 0)) return null;
  const line = GOAL_LINES[track];
  const index = line.findIndex(([beat]) => beat === step % 16);
  if (index < 0 || (progress < 0.35 && index > 1) || (progress < 0.7 && index > 2)) return null;
  const degree = line[index][1];
  const answer = step % 32 >= 16;
  return {
    degree: answer ? 3 - degree : degree,
    pan: (answer ? -1 : 1) * (0.36 - 0.14 * index),
    gain: 0.016 + 0.009 * Math.min(1, progress),
    length: track === 'candy-rush' ? 1.35 : index === line.length - 1 ? 3 : 2.2,
  };
}

/** Evens the tracks out, in linear gain; as written they differ by 4 dB. */
const TRACK_LEVEL: Readonly<Record<ResolvedMusicTrack, number>> = {
  'sky-caramel': 1,
  'lotus-honey': 1,
  'frost-berry': 1.05,
  'candy-rush': 1.35,
  'starlight-lofi': 1.35,
};

/** The songs' leads play an octave below where they are written, in the mids, over a bass that stays put. */
const MUSIC_LEAD_DROP = 0.5;

/** How late the off-beats fall, as a share of a step. */
const TRACK_SWING: Readonly<Record<ResolvedMusicTrack, number>> = {
  'sky-caramel': 0.2,
  'lotus-honey': 0.16,
  'frost-berry': 0,
  'candy-rush': 0,
  'starlight-lofi': 0.12,
};

export interface MusicSection {
  /** How loud the written tune plays; at 0 the counter-line leads. */
  melody: number;
  /** How loud the slow line of chord tones over it plays. */
  counter: number;
  /** Added to the mix, so sparkle and drums join as they do for a cascade. */
  shimmer: number;
  groove: number;
}

/** The 8 written bars, dressed differently on each round: as written, full, stripped back, then together. */
const MUSIC_SECTIONS: readonly MusicSection[] = [
  { melody: 1, counter: 0, shimmer: 0, groove: 0 },
  { melody: 1, counter: 0, shimmer: 0.36, groove: 0.4 },
  { melody: 0, counter: 1, shimmer: 0, groove: 0 },
  { melody: 0.9, counter: 0.6, shimmer: 0.12, groove: 0.26 },
];

export function musicSection(round: number): MusicSection {
  const safe = Number.isFinite(round) ? Math.abs(Math.floor(round)) : 0;
  return MUSIC_SECTIONS[safe % MUSIC_SECTIONS.length];
}

const NOTE_STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frequency of a note written like `C#5`; a dot is a rest. */
export function noteHz(name: string): number {
  if (name === '.') return 0;
  const sharp = name[1] === '#' ? 1 : 0;
  const octave = Number(name.slice(1 + sharp));
  return 440 * Math.pow(2, (NOTE_STEPS[name[0]] + sharp - 9) / 12 + octave - 4);
}

const notesHz = (line: string): number[] => line.trim().split(/\s+/).map(noteHz);

type TuneVoice = 'strings' | 'clarinet' | 'flute' | 'harp' | 'music-box';

export interface StorybookSong {
  /** 16 measures of eight notes. */
  tune: readonly number[];
  /** One chord per measure, each with the two bass notes that rock under it. */
  chords: readonly { bass: readonly number[]; notes: number[] }[];
  /** Who plays the tune in measures 1 to 8, then in 9 to 16. */
  leads: readonly [TuneVoice, TuneVoice];
  sleighBells: boolean;
}

/** Chords the songs are built from: two bass notes, then four notes for the strings. */
const CHORDS: Record<string, string> = {
  C: 'C3 G2 C4 E4 G4 A4',
  'C/G': 'G2 C3 C4 E4 G4 A4',
  Em7: 'E3 B2 B3 D4 E4 G4',
  E7: 'E3 B2 B3 D4 E4 G#4',
  A7: 'A2 E3 A3 C#4 E4 G4',
  Am7: 'A2 E3 A3 C4 E4 G4',
  Dm7: 'D3 A2 A3 C4 D4 F4',
  D7: 'D3 A2 A3 C4 D4 F#4',
  F: 'F2 C3 A3 C4 D4 F4',
  Fm6: 'F2 C3 G#3 C4 D4 F4',
  'F#dim': 'F#2 C3 A3 C4 D#4 F#4',
  G7: 'G2 D3 B3 D4 F4 G4',
};

const chordLine = (line: string) =>
  line.trim().split(/\s+/).map((name) => {
    const hz = notesHz(CHORDS[name]);
    return { bass: hz.slice(0, 2), notes: hz.slice(2) };
  });

/** All written in C, and played in the key of the current world so they always suit its sound effects. */
export const STORYBOOK_SONGS: Record<WorldTheme, StorybookSong> = {
  // A skipping march through the candy kingdom
  'sky-caramel': {
    tune: notesHz(`
      G4 . C5 E5 . C5 G5 .    A5 . G5 E5 . C#5 E5 .
      F5 . D5 F5 . A5 F5 .    E5 D5 B4 G4 . . . .
      G5 . E5 G5 . B5 G5 .    A5 G#5 A5 C#6 . A5 . .
      B5 . A5 G5 . F5 D5 .    C5 . E5 . C5 . . .
      A5 . C6 A5 . F5 A5 .    C6 . A5 D#5 . F#5 A5 .
      G5 . E5 G5 . C6 G5 .    E5 . G5 . A5 . C#6 .
      D6 . C6 A5 . F#5 A5 .   E5 . F#5 . A5 . . .
      G5 . B5 D6 . B5 F5 .    E5 . D5 . B4 . G4 .
    `),
    chords: chordLine('C A7 Dm7 G7 Em7 A7 G7 C F F#dim C/G A7 D7 D7 G7 G7'),
    leads: ['strings', 'clarinet'],
    sleighBells: false,
  },
  // A lazy stroll round the honey garden
  'lotus-honey': {
    tune: notesHz(`
      E5 . . G5 . . A5 .      G5 . E5 . C5 . . .
      F5 . . A5 . . C6 .      B5 . A5 . G5 . . .
      G5 . . B5 . . D6 .      C#6 . A5 . E5 . G5 .
      F5 . E5 . D5 . F5 .     D5 . . . G4 . . .
      A5 . C6 . D6 . C6 .     G#5 . C6 . D6 . C6 .
      G5 . E5 . G5 . C6 .     A5 . . G5 . . E5 .
      F#5 . A5 . C6 . A5 .    B5 . G5 . F5 . D5 .
      E5 . G5 . A5 . G5 .     F5 . D5 . B4 . G4 .
    `),
    chords: chordLine('C Am7 F G7 Em7 A7 Dm7 G7 F Fm6 C/G A7 D7 G7 C G7'),
    leads: ['flute', 'harp'],
    sleighBells: false,
  },
  // A sleigh ride through the frosting
  'frost-berry': {
    tune: notesHz(`
      C6 . G5 E5 G5 . C6 .    A5 . E5 C5 E5 . A5 .
      A5 . F5 C5 F5 . A5 .    B5 . G5 D5 F5 . G5 .
      E5 G5 C6 . B5 . G5 .    G#5 . B5 . D6 . B5 .
      C6 . A5 . E5 . A5 .     G5 . F5 . D5 . . .
      E5 . A5 C6 B5 . A5 .    G#5 . B5 D6 C6 . B5 .
      C6 . A5 . F5 . A5 .     G5 . E5 . C5 . . .
      F5 . A5 D6 C6 . A5 .    B5 . D6 . B5 . G5 .
      C6 . G5 E5 G5 . C6 .    B5 . G5 . F5 . D5 .
    `),
    chords: chordLine('C Am7 F G7 C E7 Am7 G7 Am7 E7 F C Dm7 G7 C/G G7'),
    leads: ['music-box', 'strings'],
    sleighBells: true,
  },
};

/** Sixteenth-note offsets and chord degrees of the counter-line, over a call bar and an answer bar. */
const COUNTER_LINE: readonly (readonly [number, number])[][] = [
  [[0, 2], [6, 3], [10, 1]],
  [[0, 3], [4, 2], [8, 0]],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxToneFilter: BiquadFilterNode | null = null;
  private punchBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbReturn: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private delayReturn: GainNode | null = null;
  private warmLowShelf: BiquadFilterNode | null = null;
  private presenceFilter: BiquadFilterNode | null = null;
  private smoothHighShelf: BiquadFilterNode | null = null;
  private profileFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crackleBuffer: AudioBuffer | null = null;
  private sugarBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicEnabled = false;
  private clickSwapSfxEnabled = true;
  private musicPaused = true;
  private musicAudition = false;
  private feverMode = false;
  private rushMode = false;
  private cascadeStreak = 0;
  private musicUrgency = 0;
  private cascadeDecayTimer: number | null = null;
  private worldTheme: WorldTheme = 'sky-caramel';
  private sfxVolume = 0.88;
  private musicVolume = 0.52;
  private profile: SoundProfile = 'juicy';
  private musicTrackTheme: MusicTrackTheme = 'auto';
  private sfxCategoryVolumes: SfxCategoryVolumes = { ...DEFAULT_SFX_CATEGORY_VOLUMES };

  // Sample-accurate 128-step lookahead music scheduler state
  private musicTimer: number | null = null;
  private musicStep = 0;
  /** Times round the 8 bars, which picks the section. */
  private musicRound = 0;
  private levelledTrack: ResolvedMusicTrack | null = null;
  private goalProgress = 0;

  setGoalProgress(progress: number): void {
    this.goalProgress = clamp01(progress);
  }

  private phrase: { notes: readonly number[]; index: number; pan: number } | null = null;
  private nextStepTime = 0;

  // Tactile SFX throttling, golden-ratio micro-variation & pitch-chain state
  private lastComboPreviewMs = 0;
  private lastObjTickMs = 0;
  private objTickChain = 0;
  private sfxVariationCounter = 0;
  private readonly sfxLimiter = new SfxConcurrencyLimiter(MAX_CONCURRENT_AUDIO_EFFECTS);
  private readonly voiceDelayBuses = new WeakMap<AudioNode, AudioNode>();

  constructor() {
    this.loadPreferences();
  }

  private loadPreferences(): void {
    if (typeof window === 'undefined') return;
    // Even asking for localStorage throws when the browser blocks site data, so it stays inside the try
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (!raw) {
        this.musicEnabled = musicStartsOn(undefined, localStorage.getItem(PROGRESS_STORAGE_KEY) !== null);
        // Saved now, because by the next visit a new player has progress too
        this.savePreferences();
        return;
      }
      const parsed = JSON.parse(raw) as SavedAudioPrefs;
      if (typeof parsed.sfxVolume === 'number') this.sfxVolume = clamp01(parsed.sfxVolume);
      if (typeof parsed.musicVolume === 'number') this.musicVolume = clamp01(parsed.musicVolume);
      if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
      this.musicEnabled = musicStartsOn(parsed.musicEnabled, true);
      if (typeof parsed.clickSwapSfxEnabled === 'boolean') {
        this.clickSwapSfxEnabled = parsed.clickSwapSfxEnabled;
      }
      if (isValidSoundProfile(parsed.profile)) this.profile = parsed.profile;
      if (isValidMusicTrackTheme(parsed.musicTrackTheme)) {
        this.musicTrackTheme = parsed.musicTrackTheme;
      }
      if (parsed.sfxCategoryVolumes && typeof parsed.sfxCategoryVolumes === 'object') {
        const cats = parsed.sfxCategoryVolumes;
        if (typeof cats.ui === 'number') this.sfxCategoryVolumes.ui = clamp01(cats.ui);
        if (typeof cats.matches === 'number') this.sfxCategoryVolumes.matches = clamp01(cats.matches);
        if (typeof cats.specials === 'number') this.sfxCategoryVolumes.specials = clamp01(cats.specials);
        if (typeof cats.fanfares === 'number') this.sfxCategoryVolumes.fanfares = clamp01(cats.fanfares);
      }
    } catch {
      // Ignore storage access errors
    }
  }

  private savePreferences(): void {
    if (typeof window === 'undefined') return;
    try {
      if (typeof localStorage === 'undefined') return;
      const data: SavedAudioPrefs = {
        sfxVolume: Math.round(this.sfxVolume * 100) / 100,
        musicVolume: Math.round(this.musicVolume * 100) / 100,
        muted: this.muted,
        musicEnabled: this.musicEnabled,
        clickSwapSfxEnabled: this.clickSwapSfxEnabled,
        profile: this.profile,
        musicTrackTheme: this.musicTrackTheme,
        sfxCategoryVolumes: {
          ui: Math.round(this.sfxCategoryVolumes.ui * 100) / 100,
          matches: Math.round(this.sfxCategoryVolumes.matches * 100) / 100,
          specials: Math.round(this.sfxCategoryVolumes.specials * 100) / 100,
          fanfares: Math.round(this.sfxCategoryVolumes.fanfares * 100) / 100,
        },
      };
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  private getWorldScaleRatio(): number {
    // Syncs all SFX cascades, candy picks, fanfares, and music into one cohesive musical key!
    if (this.worldTheme === 'lotus-honey') return 1.12246; // D Major (+2 semitones)
    if (this.worldTheme === 'frost-berry') return 1.18921; // Eb Major (+3 semitones)
    return 1.0; // Sky Caramel: C Major
  }

  private getSfxPitchScale(): number {
    return this.getProfileConfig().sfxPitchScale;
  }

  private getSfxScale(): number {
    return this.getWorldScaleRatio() * this.getSfxPitchScale();
  }

  /** Scale for the melodic notes of an effect; `getSfxScale` stays for basses and thumps, which are low already. */
  private getSfxNoteScale(): number {
    return this.getSfxScale() * SFX_NOTE_DROP;
  }

  private getProfileConfig(): SoundProfileConfig {
    return getSoundProfileConfig(this.profile);
  }

  private applyProfileToGraph(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const cfg = this.getProfileConfig();
    if (this.sfxToneFilter) {
      this.sfxToneFilter.frequency.setTargetAtTime(cfg.sfxCutoffHz, now, 0.04);
    }
    if (this.warmLowShelf) {
      this.warmLowShelf.gain.setTargetAtTime(cfg.lowShelfDb, now, 0.04);
    }
    if (this.presenceFilter) {
      this.presenceFilter.gain.setTargetAtTime(cfg.presenceDb, now, 0.04);
    }
    if (this.smoothHighShelf) {
      this.smoothHighShelf.gain.setTargetAtTime(cfg.highShelfDb, now, 0.04);
    }
    if (this.profileFilter) {
      this.profileFilter.frequency.setTargetAtTime(cfg.cutoffHz, now, 0.05);
    }
    if (this.reverbReturn) {
      this.reverbReturn.gain.setTargetAtTime(cfg.reverbReturn, now, 0.05);
    }
    if (this.delayReturn) {
      this.delayReturn.gain.setTargetAtTime(cfg.delayReturn, now, 0.05);
    }
    this.applyAdaptiveMusicFilter();
  }

  private applyAdaptiveMusicFilter(): void {
    if (!this.ctx || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    const mix = this.getAdaptiveMusicMix();
    const cfg = this.getProfileConfig();
    const targetHz = this.musicPaused && !this.musicAudition
      ? Math.min(1150, mix.filterCutoffHz)
      : Math.min(cfg.cutoffHz, mix.filterCutoffHz);
    this.musicFilter.frequency.setTargetAtTime(Math.max(420, targetHz), now, 0.14);
  }

  private createVelvetImpulse(ctx: AudioContext): AudioBuffer {
    const rate = ctx.sampleRate;
    const duration = 0.96;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);

    const earlyTaps = [
      [0.011, 0.24, -1],
      [0.019, 0.19, 1],
      [0.029, 0.14, -1],
      [0.043, 0.1, 1],
    ] as const;

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      let lp2 = 0;
      let seed = ch === 0 ? 13379 : 48271;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed / 4294967296) * 2 - 1;
      };
      const preDelay = Math.floor(rate * (ch === 0 ? 0.008 : 0.012));
      for (let i = 0; i < length; i++) {
        if (i < preDelay) {
          data[i] = 0;
          continue;
        }
        const t = (i - preDelay) / (length - preDelay);
        const attack = Math.min(1, (i - preDelay) / (rate * 0.012));
        const decay = Math.pow(1 - t, 2.85) * attack;
        const white = rand();
        const alpha = 0.48 - t * 0.28;
        lp += alpha * (white - lp);
        lp2 += alpha * 0.86 * (lp - lp2);
        data[i] = lp2 * decay * 0.82;
      }

      // Crisp early-reflection taps give tactile SFX dimensional acoustic presence
      for (const [sec, amp, polarity] of earlyTaps) {
        const idx = Math.floor(rate * (sec + (ch === 1 ? 0.0028 : 0)));
        if (idx > 0 && idx < length - 2) {
          const val = amp * (ch === 0 ? polarity : -polarity);
          data[idx] += val;
          data[idx + 1] += val * 0.42;
        }
      }
    }
    return impulse;
  }

  private ensureContext(): {
    ctx: AudioContext;
    sfx: AudioNode;
    punch: AudioNode;
    music: AudioNode;
    reverb: AudioNode | null;
  } | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    // iPhones report 'interrupted' after a call or Siri, which TypeScript does not list
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain || !this.sfxBus || !this.punchBus || !this.musicBus || !this.musicDuckGain) {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const cfg = this.getProfileConfig();

      const warmLowShelf = ctx.createBiquadFilter();
      warmLowShelf.type = 'lowshelf';
      warmLowShelf.frequency.setValueAtTime(125, now);
      warmLowShelf.gain.setValueAtTime(cfg.lowShelfDb, now);

      // Gentle mid-bass mud pocket carve so crisp pops & sub punches stay clean
      const mudDipFilter = ctx.createBiquadFilter();
      mudDipFilter.type = 'peaking';
      mudDipFilter.frequency.setValueAtTime(290, now);
      mudDipFilter.Q.setValueAtTime(1.1, now);
      mudDipFilter.gain.setValueAtTime(-1.5, now);

      const presenceFilter = ctx.createBiquadFilter();
      presenceFilter.type = 'peaking';
      presenceFilter.frequency.setValueAtTime(3200, now);
      presenceFilter.Q.setValueAtTime(0.85, now);
      presenceFilter.gain.setValueAtTime(cfg.presenceDb, now);

      const smoothHighShelf = ctx.createBiquadFilter();
      smoothHighShelf.type = 'highshelf';
      smoothHighShelf.frequency.setValueAtTime(7600, now);
      smoothHighShelf.gain.setValueAtTime(cfg.highShelfDb, now);

      const profileFilter = ctx.createBiquadFilter();
      profileFilter.type = 'lowpass';
      profileFilter.frequency.setValueAtTime(cfg.cutoffHz, now);
      profileFilter.Q.setValueAtTime(0.55, now);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-10, now);
      compressor.knee.setValueAtTime(16, now);
      compressor.ratio.setValueAtTime(4.0, now);
      compressor.attack.setValueAtTime(0.004, now);
      compressor.release.setValueAtTime(0.14, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.muted ? 0.0001 : 0.9, now);

      const sfxBus = ctx.createGain();
      sfxBus.gain.setValueAtTime(this.sfxVolume, now);

      // Warm tape soft-clipper sub-bus for punchy bass/explosions on small speakers
      const punchBus = ctx.createGain();
      punchBus.gain.setValueAtTime(1.0, now);
      if (typeof ctx.createWaveShaper === 'function') {
        try {
          const shaper = ctx.createWaveShaper();
          shaper.curve = warmSaturationCurve(1.55);
          shaper.oversample = '2x';
          punchBus.connect(shaper);
          shaper.connect(sfxBus);
        } catch {
          punchBus.connect(sfxBus);
        }
      } else {
        punchBus.connect(sfxBus);
      }

      const musicBus = ctx.createGain();
      musicBus.gain.setValueAtTime(this.getMusicLevel(), now);

      // Dedicated adaptive tone filter for the soundtrack (opens up smoothly during cascades/Fever/Rush)
      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.Q.setValueAtTime(0.65, now);
      musicFilter.frequency.setValueAtTime(this.getAdaptiveMusicMix().filterCutoffHz, now);

      const musicDuckGain = ctx.createGain();
      musicDuckGain.gain.setValueAtTime(1.0, now);

      // Stereo Velvet Room Reverb Send
      let reverbSend: GainNode | null = null;
      let reverbNode: ConvolverNode | null = null;
      let reverbReturn: GainNode | null = null;
      if (typeof ctx.createConvolver === 'function') {
        try {
          reverbSend = ctx.createGain();
          reverbSend.gain.setValueAtTime(1.0, now);
          reverbNode = ctx.createConvolver();
          reverbNode.buffer = this.createVelvetImpulse(ctx);
          reverbReturn = ctx.createGain();
          reverbReturn.gain.setValueAtTime(cfg.reverbReturn, now);

          reverbSend.connect(reverbNode);
          reverbNode.connect(reverbReturn);
          reverbReturn.connect(warmLowShelf);
        } catch {
          reverbSend = null;
          reverbNode = null;
          reverbReturn = null;
        }
      }

      // Lush Studio Stereo Ping-Pong Delay Send (warmly damped L/R crystalline shimmer echo)
      let delaySend: GainNode | null = null;
      let delayReturn: GainNode | null = null;
      if (typeof ctx.createDelay === 'function') {
        try {
          delaySend = ctx.createGain();
          delaySend.gain.setValueAtTime(1.0, now);

          const delayL = ctx.createDelay(0.6);
          const delayR = ctx.createDelay(0.6);
          delayL.delayTime.setValueAtTime(0.185, now);
          delayR.delayTime.setValueAtTime(0.278, now);

          const dampL = ctx.createBiquadFilter();
          dampL.type = 'lowpass';
          dampL.frequency.setValueAtTime(5200, now);

          const dampR = ctx.createBiquadFilter();
          dampR.type = 'lowpass';
          dampR.frequency.setValueAtTime(4100, now);

          const fbL = ctx.createGain();
          const fbR = ctx.createGain();
          fbL.gain.setValueAtTime(0.24, now);
          fbR.gain.setValueAtTime(0.22, now);

          delayReturn = ctx.createGain();
          delayReturn.gain.setValueAtTime(cfg.delayReturn, now);

          delaySend.connect(delayL);
          delayL.connect(dampL);
          dampL.connect(fbL);
          fbL.connect(delayR);

          delayR.connect(dampR);
          dampR.connect(fbR);
          fbR.connect(delayL);

          if (typeof ctx.createStereoPanner === 'function') {
            const panL = ctx.createStereoPanner();
            const panR = ctx.createStereoPanner();
            panL.pan.setValueAtTime(-0.58, now);
            panR.pan.setValueAtTime(0.58, now);
            dampL.connect(panL);
            dampR.connect(panR);
            panL.connect(delayReturn);
            panR.connect(delayReturn);
          } else {
            dampL.connect(delayReturn);
            dampR.connect(delayReturn);
          }

          delayReturn.connect(warmLowShelf);
        } catch {
          delaySend = null;
          delayReturn = null;
        }
      }

      // Dedicated warm low-pass tone shaper for all SFX so transients stay rich & velvety
      const sfxToneFilter = ctx.createBiquadFilter();
      sfxToneFilter.type = 'lowpass';
      sfxToneFilter.frequency.setValueAtTime(cfg.sfxCutoffHz, now);
      sfxToneFilter.Q.setValueAtTime(0.65, now);

      // Fuller lows and a rounded-off top for effects only; music keeps its own balance
      const sfxBodyShelf = ctx.createBiquadFilter();
      sfxBodyShelf.type = 'lowshelf';
      sfxBodyShelf.frequency.setValueAtTime(260, now);
      sfxBodyShelf.gain.setValueAtTime(1, now);
      const sfxTopShelf = ctx.createBiquadFilter();
      sfxTopShelf.type = 'highshelf';
      sfxTopShelf.frequency.setValueAtTime(2200, now);
      sfxTopShelf.gain.setValueAtTime(-6, now);

      sfxBus.connect(sfxToneFilter);
      sfxToneFilter.connect(sfxBodyShelf);
      sfxBodyShelf.connect(sfxTopShelf);
      sfxTopShelf.connect(warmLowShelf);
      const musicTopShelf = ctx.createBiquadFilter();
      musicTopShelf.type = 'highshelf';
      musicTopShelf.frequency.setValueAtTime(2200, now);
      musicTopShelf.gain.setValueAtTime(-4, now);
      musicBus.connect(musicTopShelf);
      musicTopShelf.connect(musicFilter);
      musicFilter.connect(musicDuckGain);
      musicDuckGain.connect(warmLowShelf);

      warmLowShelf.connect(mudDipFilter);
      mudDipFilter.connect(presenceFilter);
      presenceFilter.connect(smoothHighShelf);
      smoothHighShelf.connect(profileFilter);
      profileFilter.connect(compressor);
      compressor.connect(masterGain);
      const output = ctx.createWaveShaper();
      const outputCurve = new Float32Array(new ArrayBuffer(4097 * Float32Array.BYTES_PER_ELEMENT));
      for (let i = 0; i < outputCurve.length; i++) outputCurve[i] = outputLevel(i / 2048 - 1);
      output.curve = outputCurve;
      output.oversample = '2x';
      masterGain.connect(output);
      output.connect(ctx.destination);

      this.warmLowShelf = warmLowShelf;
      this.presenceFilter = presenceFilter;
      this.smoothHighShelf = smoothHighShelf;
      this.profileFilter = profileFilter;
      this.masterGain = masterGain;
      this.sfxBus = sfxBus;
      this.sfxToneFilter = sfxToneFilter;
      this.punchBus = punchBus;
      this.musicBus = musicBus;
      this.musicFilter = musicFilter;
      this.musicDuckGain = musicDuckGain;
      this.reverbSend = reverbSend;
      this.reverbReturn = reverbReturn;
      this.delaySend = delaySend;
      this.delayReturn = delayReturn;
    }
    return {
      ctx: this.ctx,
      sfx: this.sfxBus,
      punch: this.punchBus,
      music: this.musicBus,
      reverb: this.reverbSend,
    };
  }

  private beginSfxEffect(
    kind: string,
    durationMs: number,
    priority: number,
    explicitCategory?: SfxCategory,
  ): {
    ctx: AudioContext;
    sfx: AudioNode;
    punch: AudioNode;
    reverb: AudioNode | null;
  } | null {
    // Every event passes through here, muted or not, so touch feedback hooks in once.
    haptics.play(kind);
    const category = explicitCategory ?? SFX_KIND_CATEGORY[kind] ?? 'matches';
    const catVol = this.sfxCategoryVolumes[category] ?? 1;
    if (catVol <= 0.001 || this.sfxVolume <= 0.001) return null;

    const audio = this.ensureContext();
    if (!audio) return null;
    const { ctx, sfx, punch, reverb } = audio;
    const voiceGain = catVol * sfxTrimGain(kind);
    const now = ctx.currentTime;
    const nowMs = now * 1000;

    if (!this.sfxLimiter.canAcquire(priority, nowMs)) {
      return null;
    }
    if (this.sfxLimiter.getActiveSlots().some((slot) => slot.kind === kind && nowMs - slot.startMs < REPEAT_WINDOW_MS)) {
      return null;
    }

    const sfxVoice = ctx.createGain();
    sfxVoice.gain.setValueAtTime(voiceGain, now);
    sfxVoice.connect(sfx);

    const punchVoice = ctx.createGain();
    punchVoice.gain.setValueAtTime(voiceGain, now);
    punchVoice.connect(punch);

    let reverbVoice: GainNode | null = null;
    if (reverb) {
      reverbVoice = ctx.createGain();
      reverbVoice.gain.setValueAtTime(voiceGain, now);
      reverbVoice.connect(reverb);
    }

    let delayVoice: GainNode | null = null;
    if (this.delaySend) {
      delayVoice = ctx.createGain();
      delayVoice.gain.setValueAtTime(voiceGain, now);
      delayVoice.connect(this.delaySend);
      this.voiceDelayBuses.set(sfxVoice, delayVoice);
      this.voiceDelayBuses.set(punchVoice, delayVoice);
    }

    let disconnected = false;
    const disconnectVoice = () => {
      if (disconnected) return;
      disconnected = true;
      try {
        sfxVoice.disconnect();
        punchVoice.disconnect();
        reverbVoice?.disconnect();
        delayVoice?.disconnect();
      } catch {
        // Ignore teardown errors
      }
    };

    const cancelVoice = () => {
      try {
        const t = ctx.currentTime;
        sfxVoice.gain.cancelScheduledValues(t);
        sfxVoice.gain.setValueAtTime(sfxVoice.gain.value, t);
        sfxVoice.gain.linearRampToValueAtTime(0.0001, t + VOICE_STEAL_FADE_SECONDS);

        punchVoice.gain.cancelScheduledValues(t);
        punchVoice.gain.setValueAtTime(punchVoice.gain.value, t);
        punchVoice.gain.linearRampToValueAtTime(0.0001, t + VOICE_STEAL_FADE_SECONDS);

        if (reverbVoice) {
          reverbVoice.gain.cancelScheduledValues(t);
          reverbVoice.gain.setValueAtTime(reverbVoice.gain.value, t);
          reverbVoice.gain.linearRampToValueAtTime(0.0001, t + VOICE_STEAL_FADE_SECONDS);
        }

        if (delayVoice) {
          delayVoice.gain.cancelScheduledValues(t);
          delayVoice.gain.setValueAtTime(delayVoice.gain.value, t);
          delayVoice.gain.linearRampToValueAtTime(0.0001, t + VOICE_STEAL_FADE_SECONDS);
        }
      } catch {
        // Ignore teardown errors
      }
      if (typeof window !== 'undefined') {
        window.setTimeout(disconnectVoice, VOICE_STEAL_FADE_SECONDS * 1000 + 20);
      } else {
        disconnectVoice();
      }
    };

    const slot = this.sfxLimiter.acquire(kind, durationMs, priority, nowMs, cancelVoice);
    if (!slot) {
      disconnectVoice();
      return null;
    }

    // Generous teardown grace window so stereo reverb & ping-pong delay tails decay naturally
    if (typeof window !== 'undefined') {
      window.setTimeout(disconnectVoice, Math.max(120, durationMs) + 520);
    }

    return {
      ctx,
      sfx: sfxVoice,
      punch: punchVoice,
      reverb: reverbVoice,
    };
  }

  getActiveSfxCount(): number {
    if (!this.ctx || this.muted) {
      return this.sfxLimiter.getActiveCount();
    }
    return this.sfxLimiter.getActiveCount(this.ctx.currentTime * 1000);
  }

  private routeToBus(
    ctx: AudioContext,
    node: AudioNode,
    bus: AudioNode,
    pan = 0,
    reverbAmt = 0,
    reverbBus: AudioNode | null = null,
    busScale = 1,
    delayAmt = 0,
  ): void {
    let targetNode: AudioNode = node;
    if (Math.abs(pan) > 0.01 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
      node.connect(panner);
      targetNode = panner;
    }
    targetNode.connect(bus);

    if (reverbAmt > 0.005 && reverbBus && busScale > 0.001) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(reverbAmt * busScale, ctx.currentTime);
      targetNode.connect(wet);
      wet.connect(reverbBus);
    }

    const delayTarget = this.voiceDelayBuses.get(bus) ?? this.delaySend;
    if (delayAmt > 0.005 && delayTarget && busScale > 0.001) {
      const dWet = ctx.createGain();
      dWet.gain.setValueAtTime(Math.min(0.45, delayAmt) * busScale, ctx.currentTime);
      targetNode.connect(dWet);
      dWet.connect(delayTarget);
    }
  }

  private duckMusic(amount = 0.62, holdSec = 0.22, releaseSec = 0.45): void {
    if (!this.ctx || !this.musicDuckGain || !this.musicEnabled) return;
    const now = this.ctx.currentTime;
    const g = this.musicDuckGain.gain;
    // A lighter duck landing inside a deeper one must not lift the music back up
    const level = Math.max(0.28, Math.min(1, amount, g.value));
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(level, now + 0.03);
    g.setValueAtTime(level, now + 0.03 + holdSec);
    g.linearRampToValueAtTime(1.0, now + 0.03 + holdSec + releaseSec);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.992 * b0 + white * 0.05;
      b1 = 0.96 * b1 + white * 0.14;
      data[i] = Math.max(-1, Math.min(1, white * 0.72 + b0 * 0.65 + b1 * 0.35));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Sparse high-crest micro-impulse buffer for hyper-tactile sugar-shell crunch,
   * ice-shard crackle, candy foil crinkle, firework sparkles, and electric arc zaps.
   */
  private getCrackleBuffer(ctx: AudioContext): AudioBuffer {
    if (this.crackleBuffer && this.crackleBuffer.sampleRate === ctx.sampleRate) {
      return this.crackleBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 918273645;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let last = 0;
    for (let i = 0; i < len; i++) {
      const r = rand();
      const impulse = r > 0.965 ? (rand() * 2 - 1) * 1.0 : (rand() * 2 - 1) * 0.08;
      // High-pass emphasize micro-impulses so crackle transients stay super crisp
      const hp = impulse - last * 0.68;
      last = impulse;
      data[i] = Math.max(-1, Math.min(1, hp));
    }
    this.crackleBuffer = buffer;
    return buffer;
  }

  /** Starts noise from a random point, so repeated pops and cracks are never the same recording. */
  private startNoise(src: AudioBufferSourceNode, startTime: number): void {
    src.loop = true;
    src.start(startTime, Math.random() * (src.buffer?.duration ?? 0));
  }

  private playCrackleBurst(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    duration: number,
    centerHz: number,
    q: number,
    peakGain: number,
    pan = 0,
    reverbAmt = 0.18,
    reverbBus: AudioNode | null = null,
    busScale = this.sfxVolume,
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getCrackleBuffer(ctx);
    const center = out === this.musicBus ? centerHz : softenNoiseHz(centerHz);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(Math.max(300, Math.min(9000, center)), startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(240, Math.min(7200, center * 0.62)),
      startTime + duration,
    );

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.006, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    this.routeToBus(ctx, gain, out, pan, reverbAmt, reverbBus, busScale);
    this.startNoise(src, startTime);
    src.stop(startTime + duration + 0.02);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    pan = 0,
    reverbAmt = 0,
    reverbBus: AudioNode | null = null,
    busScale = this.sfxVolume,
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const soften = out === this.musicBus ? (hz: number) => hz : softenNoiseHz;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(Math.max(40, soften(freqStart)), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, soften(freqEnd)), startTime + duration);

    const gain = ctx.createGain();
    // Shut from the outset: a gain starts at 1, and noise can slip a sample out before `startTime`
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.008, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    this.routeToBus(ctx, gain, out, pan, reverbAmt, reverbBus, busScale);

    this.startNoise(src, startTime);
    src.stop(startTime + duration + 0.025);
  }

  /** Reuse one short sample so a burst of grains only needs one source per clear. */
  private playSugarScatter(
    ctx: AudioContext, sfx: AudioNode, reverb: AudioNode | null, time: number, pan: number, level: number,
  ): void {
    if (this.sugarBuffer?.sampleRate !== ctx.sampleRate) {
      this.sugarBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * SUGAR_SCATTER_SEC), ctx.sampleRate);
      writeSugarScatter(this.sugarBuffer.getChannelData(0), ctx.sampleRate);
    }
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const v = this.nextVariation(1);
    const brightness = this.getProfileConfig().brightness;
    src.buffer = this.sugarBuffer;
    src.playbackRate?.setValueAtTime((0.68 + 0.32 * brightness) * v.filterMul, time);
    gain.gain.setValueAtTime(level * v.gainMul * brightness, time);
    src.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan, 0.09, reverb, this.sfxVolume);
    src.start(time);
  }

  /**
   * Glossy confectionery candy bubble pop: rapid upward resonant pitch scoop + crystalline 2nd harmonic ping
   * + crisp micro-air snap + subtle warm body anchor so every pop feels juicy and unmistakable.
   */
  private playBubblePop(
    ctx: AudioContext,
    bus: AudioNode,
    reverbBus: AudioNode | null,
    freq: number,
    startTime: number,
    peakGain: number,
    pan = 0,
    reverb = 0.14,
  ): void {
    const v = this.nextVariation(0.75);
    const spec = computeGlossyPopSpec(freq * v.pitchMul, Math.max(0.65, Math.min(1.35, peakGain / 0.1)));
    const dur = spec.durationSec;

    // 1. Primary glossy upward resonant bubble scoop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(spec.startHz, startTime);
    const crest = startTime + 0.013;
    osc.frequency.exponentialRampToValueAtTime(spec.peakHz, crest);
    osc.frequency.exponentialRampToValueAtTime(spec.peakHz * 0.88, startTime + dur);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain * v.gainMul, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(peakGain * 0.52 * v.gainMul, crest);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(gain);
    this.routeToBus(ctx, gain, bus, pan, reverb, reverbBus, this.sfxVolume);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.015);

    // 2. Glassy sugar-coat harmonic ping for candy gloss
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(spec.harmonicHz * 0.8, startTime + 0.002);
    ping.frequency.exponentialRampToValueAtTime(Math.min(4400, spec.peakHz * 2.005), crest);
    pingGain.gain.setValueAtTime(0.0001, startTime + 0.002);
    pingGain.gain.linearRampToValueAtTime(peakGain * 0.35 * this.getProfileConfig().brightness, startTime + 0.005);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.72);
    ping.connect(pingGain);
    this.routeToBus(ctx, pingGain, bus, Math.max(-0.8, Math.min(0.8, pan * 1.1)), reverb * 0.85, reverbBus, this.sfxVolume);
    ping.start(startTime + 0.002);
    ping.stop(startTime + dur + 0.012);

    // 3. Crisp micro air-snap transient
    this.playFilteredNoise(
      ctx,
      bus,
      startTime,
      0.011,
      'bandpass',
      spec.snapStartHz * v.filterMul,
      spec.snapEndHz,
      2.6,
      peakGain * 0.34,
      pan,
      reverb * 0.4,
      reverbBus,
      this.sfxVolume,
    );
  }

  /**
   * Bright acoustic xylophone / crystalline music-box chime:
   * Pure sine fundamental + crisp felt/wood mallet click + airy harmonic overtone.
   */
  private playAcousticChime(
    ctx: AudioContext,
    bus: AudioNode,
    reverbBus: AudioNode | null,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    options?: {
      pan?: number;
      reverb?: number;
      delay?: number;
      brightness?: number;
      busScale?: number;
      woodKnock?: boolean;
      pitchBend?: number;
      subWarmth?: boolean;
    },
  ): void {
    const pan = options?.pan ?? 0;
    const reverb = options?.reverb ?? 0.22;
    const delay = options?.delay ?? 0;
    const profileBright = this.getProfileConfig().brightness;
    const brightness = (options?.brightness ?? 1.0) * profileBright;
    const busScale = options?.busScale ?? this.sfxVolume;

    // 1. Clear resonant fundamental
    const fund = ctx.createOscillator();
    const fundGain = ctx.createGain();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(Math.max(55, freq), startTime);
    if (options?.pitchBend) {
      fund.frequency.exponentialRampToValueAtTime(
        Math.max(48, Math.min(4800, freq * options.pitchBend)),
        startTime + Math.min(0.068, duration * 0.42),
      );
    }
    fundGain.gain.setValueAtTime(0.0001, startTime);
    fundGain.gain.linearRampToValueAtTime(peakGain * 1.08, startTime + 0.004);
    fundGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    fund.connect(fundGain);
    this.routeToBus(ctx, fundGain, bus, pan, reverb, reverbBus, busScale, delay);
    fund.start(startTime);
    fund.stop(startTime + duration + 0.024);

    // 2. Gentle warm sub-octave anchor only when explicitly grounded
    if (options?.subWarmth && freq >= 180 && freq <= 1200) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq * 0.5, startTime);
      const subDur = duration * 0.65;
      subGain.gain.setValueAtTime(0.0001, startTime);
      subGain.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.006);
      subGain.gain.exponentialRampToValueAtTime(0.0001, startTime + subDur);
      sub.connect(subGain);
      this.routeToBus(ctx, subGain, bus, pan * 0.35, reverb * 0.35, reverbBus, busScale, 0);
      sub.start(startTime);
      sub.stop(startTime + subDur + 0.02);
    }

    // 3. Crisp xylophone/mallet tap impulse
    if (options?.woodKnock !== false) {
      this.playFilteredNoise(
        ctx,
        bus,
        startTime,
        0.011,
        'bandpass',
        Math.min(4600, Math.max(900, freq * 2.4)),
        Math.min(2800, Math.max(550, freq * 1.4)),
        2.9,
        peakGain * 0.28,
        pan,
        reverb * 0.25,
        reverbBus,
        busScale,
      );
    }

    // 4. Sparkling octave / bell overtone
    if (brightness > 0.24 && freq * 2 < 5200) {
      const over = ctx.createOscillator();
      const overGain = ctx.createGain();
      over.type = 'sine';
      over.frequency.setValueAtTime(freq * 2.0015, startTime);
      const overDur = duration * 0.52;
      overGain.gain.setValueAtTime(0.0001, startTime);
      overGain.gain.linearRampToValueAtTime(peakGain * 0.24 * Math.min(1.15, brightness), startTime + 0.004);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + overDur);
      over.connect(overGain);
      this.routeToBus(ctx, overGain, bus, -pan * 0.3, reverb * 0.9, reverbBus, busScale, delay * 0.55);
      over.start(startTime);
      over.stop(startTime + overDur + 0.02);
    }
  }

  /**
   * Round, woody marimba bar: a warm fundamental, the bar's own overtone two octaves up that dies
   * away at once, and a soft mallet tap.
   */
  private playMarimba(
    ctx: AudioContext,
    bus: AudioNode,
    reverbBus: AudioNode | null,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    pan = 0,
    reverb = 0.2,
    delay = 0,
    busScale = this.sfxVolume,
  ): void {
    const v = this.nextVariation(0.4);
    const f = freq * v.pitchMul;
    const safePan = Math.max(-0.75, Math.min(0.75, pan));
    const bright = this.getProfileConfig().brightness;
    // As with the boom, an octave overtone carries low notes on phone speakers
    const low = bus !== this.musicBus && f < 420;
    const partials = [
      [1, 1, duration],
      ...(low ? [[2, 0.55, duration * 0.8]] : []),
      [3.93, 0.3 * bright, Math.min(0.09, duration * 0.4)],
      [9.6, 0.09 * bright, 0.028],
    ];
    for (const [ratio, level, length] of partials) {
      if (f * ratio > 9000) continue;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * ratio, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain * level * v.gainMul, startTime + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + length);
      osc.connect(gain);
      this.routeToBus(ctx, gain, bus, safePan, reverb, reverbBus, busScale, delay);
      osc.start(startTime);
      osc.stop(startTime + length + 0.02);
    }
    const tap = computeMalletTapRange(f);
    this.playFilteredNoise(
      ctx,
      bus,
      startTime,
      0.014,
      'bandpass',
      tap.startHz * v.filterMul,
      tap.endHz,
      1.6,
      peakGain * 0.3,
      safePan,
      reverb * 0.3,
      reverbBus,
      busScale,
    );
  }

  /** Soft bass note under a run of notes, so a bright moment also has some weight. */
  private playBassNote(
    ctx: AudioContext, punch: AudioNode, reverb: AudioNode | null, freq: number, time: number, duration = 0.32, level = 0.075,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    this.routeToBus(ctx, gain, punch, 0, 0.12, reverb, this.sfxVolume);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  /** A celebration note: marimba in front, with the world's bell ringing on behind it. */
  private playFanfareNote(
    ctx: AudioContext,
    bus: AudioNode,
    reverbBus: AudioNode | null,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    options: { pan?: number; reverb?: number; delay?: number; brightness?: number; pitchBend?: number; fmBoost?: number; woodKnock?: boolean } = {},
  ): void {
    this.playMarimba(ctx, bus, reverbBus, freq, startTime, duration * 0.8, peakGain * 0.95, options.pan, options.reverb, options.delay);
    this.playFmMallet(ctx, bus, reverbBus, freq, startTime, duration, peakGain * 0.42, { ...options, woodKnock: false });
  }

  /** Plucked string for the soundtrack: a bright snap that closes down to a round, short note. */
  private playPluck(
    ctx: AudioContext, music: AudioNode, reverb: AudioNode | null,
    freq: number, time: number, duration: number, peakGain: number, pan: number,
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.8, time);
    filter.frequency.setValueAtTime(Math.min(4200, freq * 7), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(130, freq * 1.3), time + duration * 0.5);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(filter);
    filter.connect(gain);
    this.routeToBus(ctx, gain, music, pan, 0.3, reverb, this.musicVolume);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  /** Clarinet (hollow) or flute (pure, with a breath) for the soundtrack; vibrato grows on held notes. */
  private playWoodwind(
    ctx: AudioContext, music: AudioNode, reverb: AudioNode | null, voice: 'clarinet' | 'flute',
    freq: number, time: number, duration: number, peakGain: number, pan: number,
  ): void {
    const osc = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const depth = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = voice === 'flute' ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.linearRampToValueAtTime(freq, time + 0.03);
    vibrato.frequency.setValueAtTime(5.4, time);
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(freq * 0.006, time + Math.max(0.12, duration * 0.8));
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 2.6), time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.022);
    gain.gain.setValueAtTime(peakGain, time + duration * 0.6);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration);
    vibrato.connect(depth);
    depth.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    this.routeToBus(ctx, gain, music, pan, 0.36, reverb, this.musicVolume);
    osc.start(time);
    vibrato.start(time);
    if (voice === 'flute') {
      this.playFilteredNoise(ctx, music, time, 0.07, 'bandpass', freq * 2, freq * 2, 2, peakGain * 0.3, pan, 0.3, reverb, this.musicVolume);
    }
    osc.stop(time + duration + 0.02);
    vibrato.stop(time + duration + 0.02);
  }

  private nextVariation(amount = 1) {
    this.sfxVariationCounter = (this.sfxVariationCounter + 1) % 4096;
    return computeMicroVariation(this.sfxVariationCounter, amount);
  }

  getActiveWorldTimbre(): WorldSfxTimbre {
    return getWorldSfxTimbre(this.worldTheme);
  }

  /**
   * World-timbre-aware 2-operator FM confectionery mallet / kalimba / glockenspiel synthesizer.
   * Morphs cleanly between Caramel Xylophone (sky-caramel), Honey Kalimba (lotus-honey),
   * and Crystal Glocken (frost-berry) with sparkling upper partials and organic micro-variation.
   */
  private playFmMallet(
    ctx: AudioContext,
    bus: AudioNode,
    reverbBus: AudioNode | null,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    options?: {
      pan?: number;
      reverb?: number;
      delay?: number;
      brightness?: number;
      busScale?: number;
      woodKnock?: boolean;
      pitchBend?: number;
      subWarmth?: boolean;
      fmBoost?: number;
      variationAmt?: number;
    },
  ): void {
    const timbre = this.getActiveWorldTimbre();
    const v = this.nextVariation(options?.variationAmt ?? 0.7);
    const f = Math.max(65, Math.min(2800, freq * v.pitchMul));
    const pan = Math.max(-0.82, Math.min(0.82, (options?.pan ?? 0) + v.panOffset * 0.6));
    const reverb = Math.min(0.56, (options?.reverb ?? 0.22) + timbre.reverbBoost);
    const delay = Math.min(0.36, (options?.delay ?? 0) + (options?.delay ? timbre.delayBoost : 0));
    const profileBright = this.getProfileConfig().brightness;
    const brightness = (options?.brightness ?? 1.0) * profileBright * timbre.filterTilt;
    const busScale = options?.busScale ?? this.sfxVolume;
    const dur = Math.max(0.036, duration * timbre.bodyDecayScale);
    const gainScaled = peakGain * v.gainMul;

    const carrier = ctx.createOscillator();
    const carrierGain = ctx.createGain();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(f, startTime);
    if (options?.pitchBend) {
      carrier.frequency.exponentialRampToValueAtTime(
        Math.max(55, Math.min(3600, f * options.pitchBend)),
        startTime + Math.min(0.068, dur * 0.42),
      );
    }

    // Crisp 2-operator FM transient shimmer (smoothly tamed above 4400 Hz to avoid any harshness)
    const modIndex = timbre.fmIndex * (options?.fmBoost ?? 1.0) * Math.min(1.3, brightness);
    const rawModRatio = f > 1200 ? Math.min(1.5, timbre.fmModRatio) : f > 760 ? Math.min(2.0, timbre.fmModRatio) : timbre.fmModRatio;
    const modFreq = Math.min(3800, f * rawModRatio);
    if (modIndex > 0.05 && modFreq >= 90) {
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(modFreq, startTime);
      const fmPeak = Math.min(620, f * modIndex);
      modGain.gain.setValueAtTime(fmPeak, startTime);
      modGain.gain.exponentialRampToValueAtTime(0.6, startTime + Math.max(0.016, dur * timbre.fmDecayScale));
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      mod.start(startTime);
      mod.stop(startTime + dur * 0.58 + 0.025);
    }

    carrierGain.gain.setValueAtTime(0.0001, startTime);
    carrierGain.gain.linearRampToValueAtTime(gainScaled * 1.08, startTime + 0.004);
    carrierGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    carrier.connect(carrierGain);
    this.routeToBus(ctx, carrierGain, bus, pan, reverb, reverbBus, busScale, delay);
    carrier.start(startTime);
    carrier.stop(startTime + dur + 0.028);

    // Signature world-timbre upper sparkle partial (gives Xylophone / Kalimba / Glocken distinct acoustic character)
    const sparkleHz = f * timbre.sparkleRatio;
    if (brightness > 0.45 && sparkleHz < 5600 && timbre.sparkleGain > 0.01) {
      const sp = ctx.createOscillator();
      const spGain = ctx.createGain();
      sp.type = 'sine';
      sp.frequency.setValueAtTime(sparkleHz, startTime);
      const spDur = dur * 0.34;
      spGain.gain.setValueAtTime(0.0001, startTime);
      spGain.gain.linearRampToValueAtTime(gainScaled * timbre.sparkleGain * Math.min(1.25, brightness), startTime + 0.003);
      spGain.gain.exponentialRampToValueAtTime(0.0001, startTime + spDur);
      sp.connect(spGain);
      this.routeToBus(ctx, spGain, bus, -pan * 0.35, reverb * 0.95, reverbBus, busScale, delay * 0.65);
      sp.start(startTime);
      sp.stop(startTime + spDur + 0.02);
    }

    // Subtle sub-octave body cushion when requested or on lower-mid hits
    if (options?.subWarmth && f >= 200 && f <= 900) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(Math.max(55, f * 0.5), startTime);
      const subDur = dur * 0.62;
      subGain.gain.setValueAtTime(0.0001, startTime);
      subGain.gain.linearRampToValueAtTime(gainScaled * 0.22, startTime + 0.006);
      subGain.gain.exponentialRampToValueAtTime(0.0001, startTime + subDur);
      sub.connect(subGain);
      this.routeToBus(ctx, subGain, bus, pan * 0.35, reverb * 0.3, reverbBus, busScale, 0);
      sub.start(startTime);
      sub.stop(startTime + subDur + 0.02);
    }

    // Crisp mallet / tine pluck attack transient matched to active world timbre
    if (options?.woodKnock !== false) {
      this.playFilteredNoise(
        ctx,
        bus,
        startTime,
        0.011,
        'bandpass',
        Math.min(4800, Math.max(900, f * 2.4 * v.filterMul)),
        Math.min(2800, Math.max(580, f * 1.45)),
        2.7,
        gainScaled * timbre.malletKnockGain,
        pan,
        reverb * 0.24,
        reverbBus,
        busScale,
      );
    }
  }

  /**
   * Physical 3-mode resonator bank + micro-crackle burst for hyper-tactile obstacle foley
   * (sparkling ice/crystal, flaky sugar shell, snappy chocolate/caramel, soft pillow, bouncy gel).
   */
  private playModalResonator(
    ctx: AudioContext,
    sfxBus: AudioNode,
    punchBus: AudioNode,
    reverbBus: AudioNode | null,
    obstacle: ObstacleType | undefined,
    remainingLayers: number,
    pan: number,
    startTime: number,
  ): void {
    const spec = computeObstacleModalSpec(obstacle, remainingLayers, this.getSfxScale());
    const v = this.nextVariation(1.0);
    // Glassy and shell blockers ring an octave down, over a firmer knock
    const glassy = spec.family === 'crystal' || spec.family === 'shell';
    const baseHz = Math.max(120, Math.min(1480, spec.baseFreqHz * v.pitchMul * (glassy ? SFX_NOTE_DROP : 1)));

    // 1. Tactile material crunch / puff noise transient
    this.playFilteredNoise(
      ctx,
      spec.family === 'dense' || spec.family === 'crystal' ? punchBus : sfxBus,
      startTime,
      spec.noiseDurationSec,
      spec.family === 'pillow' ? 'lowpass' : 'bandpass',
      spec.noiseStartHz * v.filterMul,
      spec.noiseEndHz,
      spec.noiseQ,
      spec.noiseGain * v.gainMul,
      pan,
      spec.reverb * 0.72,
      reverbBus,
      this.sfxVolume,
    );

    // 2. High-definition granular micro-crackle for realistic ice shards, meringue crust & chocolate snaps
    if (spec.crackleGain > 0.025) {
      this.playCrackleBurst(
        ctx,
        sfxBus,
        startTime,
        spec.noiseDurationSec * 1.15,
        spec.crackleFreqHz * v.filterMul,
        spec.family === 'crystal' ? 2.2 : 1.7,
        spec.crackleGain * v.gainMul,
        pan,
        spec.reverb * 0.8,
        reverbBus,
        this.sfxVolume,
      );
    }

    // 3. Anchoring body thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(Math.max(58, spec.thumpHz * v.pitchMul), startTime);
    thump.frequency.exponentialRampToValueAtTime(
      Math.max(44, spec.thumpHz * 0.52),
      startTime + Math.min(0.1, spec.durationSec * 0.62),
    );
    thumpGain.gain.setValueAtTime(0.0001, startTime);
    thumpGain.gain.linearRampToValueAtTime(spec.thumpGain * (glassy ? 1.35 : 1) * v.gainMul, startTime + 0.004);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, startTime + spec.durationSec * 0.74);
    thump.connect(thumpGain);
    this.routeToBus(ctx, thumpGain, punchBus, pan * 0.4, spec.reverb * 0.25, reverbBus, this.sfxVolume);
    thump.start(startTime);
    thump.stop(startTime + spec.durationSec * 0.78 + 0.02);

    // The softer, lower blockers all but vanish on a phone without their overtones
    if (spec.family !== 'crystal' && spec.family !== 'gel') {
      this.playPhoneBody(ctx, sfxBus, reverbBus, startTime, pan, {
        fromHz: spec.thumpHz * 3 * v.pitchMul, toHz: spec.thumpHz * 1.9, glideSec: 0.1,
        durationSec: spec.durationSec * 0.74, level: PHONE_BODY_LEVEL[spec.family] * v.gainMul,
      });
    }

    // 4. 3 tuned modal partials defining material character (crisp up to 4800 Hz for genuine glass/shell shimmer)
    spec.modes.forEach((mode, idx) => {
      const mFreq = baseHz * mode.ratio;
      if (mFreq > 4800) return;
      const mDur = Math.max(0.04, spec.durationSec * mode.decayScale);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 && spec.family === 'dense' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(mFreq, startTime);
      if (idx === 0) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(60, Math.min(3600, mFreq * spec.pitchBend)),
          startTime + Math.min(0.085, mDur * 0.58),
        );
      }
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(mode.gain * v.gainMul, startTime + 0.003 + idx * 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + mDur);
      osc.connect(gain);
      this.routeToBus(
        ctx,
        gain,
        sfxBus,
        Math.max(-0.78, Math.min(0.78, pan + (idx - 1) * 0.16)),
        spec.reverb * (idx === 0 ? 0.8 : 1.08),
        reverbBus,
        this.sfxVolume,
      );
      osc.start(startTime);
      osc.stop(startTime + mDur + 0.02);
    });

    // 5. Distinct secondary physical release tail (shard tinkle, flake double-crunch, wood snap, puff, or gel wobble)
    const tail = computeObstacleShatterTail(spec.family, remainingLayers, this.getSfxScale());
    const tTail = startTime + tail.offsetSec;
    if (tail.kind === 'shard-tinkle') {
      this.playAcousticChime(ctx, sfxBus, reverbBus, tail.freqHz * SFX_NOTE_DROP * v.pitchMul, tTail, tail.durationSec, tail.gain, {
        pan: Math.max(-0.8, Math.min(0.8, pan + 0.22)),
        reverb: 0.42,
        brightness: 1.2,
        woodKnock: false,
      });
      this.playAcousticChime(ctx, sfxBus, reverbBus, tail.freqHz * SFX_NOTE_DROP * tail.ratio, tTail + 0.022, tail.durationSec * 0.85, tail.gain * 0.72, {
        pan: Math.max(-0.8, Math.min(0.8, pan - 0.22)),
        reverb: 0.46,
        brightness: 1.22,
        woodKnock: false,
      });
    } else if (tail.kind === 'flake-double') {
      this.playCrackleBurst(ctx, sfxBus, tTail, tail.durationSec, tail.freqHz * v.filterMul, 2.1, tail.gain, pan, 0.22, reverbBus, this.sfxVolume);
    } else if (tail.kind === 'wood-snap') {
      this.playFilteredNoise(ctx, punchBus, tTail, tail.durationSec, 'bandpass', tail.freqHz, tail.freqHz * tail.ratio, 2.4, tail.gain, pan, 0.14, reverbBus, this.sfxVolume);
    } else if (tail.kind === 'sugar-puff') {
      this.playFilteredNoise(ctx, sfxBus, tTail, tail.durationSec, 'lowpass', tail.freqHz, tail.freqHz * tail.ratio, 0.9, tail.gain, pan, 0.22, reverbBus, this.sfxVolume);
    } else {
      const wob = ctx.createOscillator();
      const wobGain = ctx.createGain();
      wob.type = 'sine';
      wob.frequency.setValueAtTime(tail.freqHz * v.pitchMul, tTail);
      wob.frequency.exponentialRampToValueAtTime(Math.min(1800, tail.freqHz * tail.ratio), tTail + tail.durationSec * 0.45);
      wob.frequency.exponentialRampToValueAtTime(tail.freqHz * 0.86, tTail + tail.durationSec);
      wobGain.gain.setValueAtTime(0.0001, tTail);
      wobGain.gain.linearRampToValueAtTime(tail.gain, tTail + 0.008);
      wobGain.gain.exponentialRampToValueAtTime(0.0001, tTail + tail.durationSec);
      wob.connect(wobGain);
      this.routeToBus(ctx, wobGain, sfxBus, pan, 0.24, reverbBus, this.sfxVolume);
      wob.start(tTail);
      wob.stop(tTail + tail.durationSec + 0.02);
    }
  }

  /**
   * Dedicated multi-strike electric arc synthesizer for jumping neon lightning bolts:
   * high-voltage crackle bursts + FM buzz zaps + crisp crystalline impact pings.
   */
  private playElectricArc(
    ctx: AudioContext,
    sfxBus: AudioNode,
    punchBus: AudioNode,
    reverbBus: AudioNode | null,
    scale: number,
    startTime: number,
    strikeCount = 3,
    level = 1,
  ): void {
    const strikes = computeElectricArcRecipe(strikeCount, scale);
    strikes.forEach((strike) => {
      const t = startTime + strike.offsetSec;

      // 1. Sizzling electric crackle impulse
      this.playCrackleBurst(
        ctx,
        sfxBus,
        t,
        0.095,
        strike.crackleHz,
        2.1,
        strike.gain * level * 1.05,
        strike.pan,
        0.3,
        reverbBus,
        this.sfxVolume,
      );

      // 2. High-voltage FM arc zap sweep
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const bp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(strike.startHz, t);
      carrier.frequency.exponentialRampToValueAtTime(Math.max(120, strike.endHz), t + 0.075);

      mod.type = 'square';
      mod.frequency.setValueAtTime(strike.modHz, t);
      modGain.gain.setValueAtTime(strike.startHz * 0.38, t);
      modGain.gain.exponentialRampToValueAtTime(14, t + 0.07);

      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, t);
      bp.frequency.setValueAtTime(Math.min(5200, strike.startHz * 1.4), t);
      bp.frequency.exponentialRampToValueAtTime(680, t + 0.085);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(strike.gain * level * 0.72, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(bp);
      bp.connect(gain);
      this.routeToBus(ctx, gain, punchBus, strike.pan, 0.28, reverbBus, this.sfxVolume, 0.14);

      carrier.start(t);
      mod.start(t);
      carrier.stop(t + 0.11);
      mod.stop(t + 0.11);

      // 3. Bright crystalline target-impact chime
      this.playFmMallet(ctx, sfxBus, reverbBus, strike.pingHz, t + 0.01, 0.19, strike.gain * level * 0.56, {
        pan: strike.pan,
        reverb: 0.36,
        delay: 0.14,
        brightness: 1.05,
        woodKnock: false,
        pitchBend: 1.06,
      });
    });
  }

  /**
   * Lush stereo detuned warm pad bloom used beneath fanfares, Fever Overdrive & Color Bomb climaxes.
   */
  private playStereoChorusPad(
    ctx: AudioContext,
    bus: AudioNode,
    reverbBus: AudioNode | null,
    chordHz: readonly number[],
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.7, startTime);
    filter.frequency.setValueAtTime(720, startTime);
    filter.frequency.linearRampToValueAtTime(2200, startTime + duration * 0.42);
    filter.frequency.exponentialRampToValueAtTime(620, startTime + duration);

    const masterEnv = ctx.createGain();
    masterEnv.gain.setValueAtTime(0.0001, startTime);
    masterEnv.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.14, duration * 0.26));
    masterEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    filter.connect(masterEnv);
    this.routeToBus(ctx, masterEnv, bus, 0, 0.46, reverbBus, this.sfxVolume, 0.16);

    chordHz.forEach((rawHz, idx) => {
      const hz = Math.max(65, Math.min(1320, rawHz));
      const panSpread = chordHz.length > 1 ? ((idx / (chordHz.length - 1)) * 2 - 1) * 0.38 : 0;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz * (idx % 2 === 0 ? 0.9982 : 1.0018), startTime);
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(panSpread, startTime);
        osc.connect(p);
        p.connect(filter);
      } else {
        osc.connect(filter);
      }
      osc.start(startTime);
      osc.stop(startTime + duration + 0.04);
    });
  }

  // --- Public Controls, Profiles & Persistence ---

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.sfxLimiter.clear();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.9, now, 0.02);
    }
    this.savePreferences();
    this.syncMusicLoop();
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** Call from a tap or key press: iPhones only let sound start from inside one. */
  unlock(): void {
    if (this.sfxVolume > 0.001 || (this.musicEnabled && !this.musicPaused)) this.ensureContext();
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.savePreferences();
    this.syncMusicLoop();
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setClickSwapSfxEnabled(enabled: boolean): void {
    this.clickSwapSfxEnabled = Boolean(enabled);
    this.savePreferences();
  }

  isClickSwapSfxEnabled(): boolean {
    return this.clickSwapSfxEnabled;
  }

  canPlayClickSwapSfx(): boolean {
    return shouldPlayClickSwapSfx(this.muted, this.clickSwapSfxEnabled);
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = clamp01(vol);
    if (this.ctx && this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.02);
    }
    this.savePreferences();
  }

  getSfxVolume(): number {
    return this.sfxVolume;
  }

  setMusicVolume(vol: number): void {
    this.musicVolume = clamp01(vol);
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.getMusicLevel(), this.ctx.currentTime, 0.03);
    }
    this.savePreferences();
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  getSfxCategoryVolume(category: SfxCategory): number {
    return this.sfxCategoryVolumes[category] ?? 1;
  }

  getSfxCategoryVolumes(): SfxCategoryVolumes {
    return { ...this.sfxCategoryVolumes };
  }

  setSfxCategoryVolume(category: SfxCategory, vol: number): void {
    this.sfxCategoryVolumes[category] = clamp01(vol);
    this.savePreferences();
  }

  playCategorySample(category: SfxCategory): void {
    if (this.muted) return;
    if (category === 'ui') {
      this.playSwap(0);
    } else if (category === 'matches') {
      this.playMatch(3, 0, 4);
    } else if (category === 'specials') {
      this.playLaser(0);
    } else {
      this.playStarUnlock(2);
    }
  }

  setSoundProfile(profile: SoundProfile): void {
    if (!isValidSoundProfile(profile)) return;
    this.profile = profile;
    this.applyProfileToGraph();
    this.savePreferences();
  }

  getSoundProfile(): SoundProfile {
    return this.profile;
  }

  setMusicTrackTheme(theme: MusicTrackTheme): void {
    if (!isValidMusicTrackTheme(theme)) return;
    if (this.musicTrackTheme === theme) return;
    this.musicTrackTheme = theme;
    this.musicStep = 0;
    this.musicRound = 0;
    this.savePreferences();
    this.syncMusicLoop();
  }

  getMusicTrackTheme(): MusicTrackTheme {
    return this.musicTrackTheme;
  }

  getResolvedMusicTrack(): Exclude<MusicTrackTheme, 'auto'> {
    return resolveEffectiveMusicTrack(this.musicTrackTheme, this.worldTheme, this.rushMode);
  }

  resetAudioSettings(): void {
    this.sfxVolume = 0.88;
    this.musicVolume = 0.52;
    this.muted = false;
    this.clickSwapSfxEnabled = true;
    this.profile = 'juicy';
    this.musicTrackTheme = 'auto';
    this.sfxCategoryVolumes = { ...DEFAULT_SFX_CATEGORY_VOLUMES };
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain?.gain.setTargetAtTime(0.9, now, 0.02);
      this.sfxBus?.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
      this.musicBus?.gain.setTargetAtTime(this.getMusicLevel(), now, 0.03);
    }
    this.applyProfileToGraph();
    this.musicStep = 0;
    this.musicRound = 0;
    this.savePreferences();
    this.syncMusicLoop();
  }

  setMusicPaused(paused: boolean): void {
    if (this.musicPaused === paused) return;
    this.musicPaused = paused;
    this.applyAdaptiveMusicFilter();
    this.syncMusicLoop();
  }

  setMusicAudition(audition: boolean): void {
    if (this.musicAudition === audition) return;
    this.musicAudition = audition;
    this.applyAdaptiveMusicFilter();
    this.syncMusicLoop();
  }

  setFeverMode(hot: boolean): void {
    if (this.feverMode === hot) return;
    this.feverMode = hot;
    this.applyAdaptiveMusicFilter();
  }

  setRushMode(rush: boolean): void {
    if (this.rushMode === rush) return;
    this.rushMode = rush;
    this.musicStep = 0;
    this.musicRound = 0;
    this.applyAdaptiveMusicFilter();
  }

  setWorldTheme(world: WorldTheme): void {
    this.worldTheme = world;
    this.applyAdaptiveMusicFilter();
  }

  /**
   * Updates live musical energy from gameplay state (cascade chains & low-moves / clutch urgency).
   */
  setMusicIntensity(opts: { cascadeStreak?: number; urgency?: number }): void {
    let changed = false;
    if (typeof opts.cascadeStreak === 'number') {
      const nextCascade = Number.isFinite(opts.cascadeStreak)
        ? Math.max(0, Math.min(8, Math.round(opts.cascadeStreak)))
        : 0;
      if (nextCascade !== this.cascadeStreak) {
        this.cascadeStreak = nextCascade;
        changed = true;
      }
    }
    if (typeof opts.urgency === 'number') {
      const nextUrgency = clamp01(opts.urgency);
      if (Math.abs(nextUrgency - this.musicUrgency) >= 0.02) {
        this.musicUrgency = nextUrgency;
        changed = true;
      }
    }
    if (changed) {
      this.applyAdaptiveMusicFilter();
    }
  }

  /**
   * Momentarily swells the adaptive soundtrack brightness and shimmer in lockstep with match cascades,
   * then gracefully glides back down after the combo finishes.
   */
  pulseCascadeEnergy(cascade: number): void {
    const safe = Number.isFinite(cascade) ? Math.max(1, Math.min(8, Math.round(cascade))) : 1;
    this.cascadeStreak = Math.max(this.cascadeStreak, safe);
    this.applyAdaptiveMusicFilter();
    if (typeof window !== 'undefined') {
      if (this.cascadeDecayTimer !== null) {
        window.clearTimeout(this.cascadeDecayTimer);
      }
      this.cascadeDecayTimer = window.setTimeout(() => {
        this.cascadeDecayTimer = null;
        this.cascadeStreak = Math.max(0, this.cascadeStreak - 2);
        this.applyAdaptiveMusicFilter();
        if (this.cascadeStreak > 0) {
          this.cascadeDecayTimer = window.setTimeout(() => {
            this.cascadeDecayTimer = null;
            this.cascadeStreak = 0;
            this.applyAdaptiveMusicFilter();
          }, 1800);
        }
      }, 2200);
    }
  }

  getAdaptiveMusicMix(): AdaptiveMusicMix {
    return computeAdaptiveMusicMix({
      feverMode: this.feverMode,
      rushMode: this.rushMode,
      cascadeStreak: this.cascadeStreak,
      urgency: this.musicUrgency,
      track: this.getResolvedMusicTrack(),
    });
  }

  // --- Sample-Accurate 8-Bar (128-Step) Humanized Adaptive Soundtrack ---

  private clearMusicTimer(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
    }
    this.musicTimer = null;
  }

  private getMusicLevel(): number {
    return this.musicVolume * TRACK_LEVEL[this.getResolvedMusicTrack()];
  }

  private getStepSeconds(): number {
    const track = this.getResolvedMusicTrack();
    const baseStep =
      track === 'candy-rush'
        ? 0.214
        : track === 'lotus-honey'
          ? 0.25
          : track === 'frost-berry'
            ? 0.206
            : track === 'starlight-lofi'
              ? 0.304
              : 0.22;
    const mix = this.getAdaptiveMusicMix();
    return Number((baseStep / mix.tempoMultiplier).toFixed(4));
  }

  private syncMusicLoop(): void {
    this.clearMusicTimer();
    this.phrase = null;
    const shouldPlay =
      this.musicEnabled &&
      !this.muted &&
      (!this.musicPaused || this.musicAudition) &&
      typeof window !== 'undefined';
    if (this.ctx && this.musicBus) {
      // Ease in and out rather than cutting the tune dead
      this.musicBus.gain.setTargetAtTime(shouldPlay ? this.getMusicLevel() : 0, this.ctx.currentTime, shouldPlay ? 0.12 : 0.07);
    }
    if (!shouldPlay) return;
    const audio = soundAllowed() ? this.ensureContext() : null;
    if (audio) {
      this.nextStepTime = audio.ctx.currentTime + 0.04;
      this.applyAdaptiveMusicFilter();
    }
    this.scheduleMusicAhead();
    this.musicTimer = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 26);
  }

  private scheduleMusicAhead(): void {
    if (!this.musicEnabled || this.muted || (this.musicPaused && !this.musicAudition)) return;
    if (!soundAllowed()) return;
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx } = audio;
    if (this.nextStepTime < ctx.currentTime - 0.16) {
      this.nextStepTime = ctx.currentTime + 0.03;
    }
    const track = this.getResolvedMusicTrack();
    if (track !== this.levelledTrack) {
      this.levelledTrack = track;
      this.musicBus?.gain.setTargetAtTime(this.getMusicLevel(), ctx.currentTime, 0.12);
    }
    const swingAmount = TRACK_SWING[track];
    const lookaheadSec = 0.12;
    let safety = 0;
    while (this.nextStepTime < ctx.currentTime + lookaheadSec && safety < 6) {
      const stepDur = this.getStepSeconds();
      // Organic human groove swing on offbeat 8th notes for acoustic & lo-fi tracks
      const swingOffset = this.musicStep % 2 === 1 ? stepDur * swingAmount : 0;
      this.scheduleMusicStep(this.musicStep, this.nextStepTime + swingOffset, stepDur);
      this.musicStep = (this.musicStep + 1) % 128;
      if (this.musicStep === 0) this.musicRound++;
      this.nextStepTime += stepDur;
      safety++;
    }
  }

  // Sample against the current bar on every note, even when a cascade
  // crosses a chord change. A new clear replaces the previous phrase.
  private playPhraseStep(
    ctx: AudioContext, music: AudioNode, reverb: AudioNode | null,
    chord: number[], scale: number, time: number, stepDur: number,
  ): void {
    const phrase = this.phrase;
    this.playCounterLine(ctx, music, reverb, chord, scale, time, stepDur);
    // Leave space for the immediate match response, even during its rests.
    if (!phrase) {
      if (this.musicAudition || this.musicVolume <= 0 || this.goalProgress <= 0) return;
      const note = goalNote(this.getResolvedMusicTrack(), this.musicStep, this.goalProgress);
      if (!note) return;
      const freq = chord[note.degree] * scale;
      this.playAcousticChime(ctx, music, reverb, freq < 140 ? freq * 2 : freq,
        time, stepDur * note.length, note.gain, {
          busScale: this.musicVolume, pan: note.pan, reverb: 0.34, delay: 0.12,
          woodKnock: false, subWarmth: false, brightness: 0.9,
        });
      return;
    }
    const degree = phrase.notes[phrase.index++];
    const end = phrase.index === phrase.notes.length;
    if (end) this.phrase = null;
    if (degree < 0) return;
    const tone = chord[degree] * scale;
    const progress = (phrase.index - 1) / (phrase.notes.length - 1);
    this.playFmMallet(ctx, music, reverb, tone < 212 ? tone * 2 : tone, time,
      stepDur * (end ? 2.1 : 1.15), end ? 0.029 : 0.037, {
        busScale: this.musicVolume, pan: phrase.pan * (1 - progress * 1.5),
        reverb: 0.3, delay: end ? 0.13 : 0, brightness: 0.76, fmBoost: 0.65,
        woodKnock: false, variationAmt: 0.08,
      });
  }

  /** Chord tones only, so it fits whatever the tune is doing. Gives way to the answer to a match. */
  private playCounterLine(
    ctx: AudioContext, music: AudioNode, reverb: AudioNode | null,
    chord: number[], scale: number, time: number, stepDur: number,
  ): void {
    const { counter } = musicSection(this.musicRound);
    if (counter <= 0 || this.phrase) return;
    const bar = Math.floor(this.musicStep / 16);
    const note = COUNTER_LINE[bar % 2].find(([beat]) => beat === this.musicStep % 16);
    if (!note) return;
    this.playFmMallet(ctx, music, reverb, chord[note[1]] * scale * 2 * MUSIC_LEAD_DROP, time, stepDur * 5, 0.041 * counter, {
      busScale: this.musicVolume, pan: note[1] % 2 === 0 ? -0.22 : 0.22,
      reverb: 0.42, delay: 0.14, brightness: 0.7, fmBoost: 0.55,
      woodKnock: false, variationAmt: 0.06,
    });
  }

  private scheduleMusicStep(step: number, time: number, stepDur: number): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, music, reverb } = audio;
    const track = this.getResolvedMusicTrack();
    const section = musicSection(this.musicRound);
    const live = this.getAdaptiveMusicMix();
    const mix: AdaptiveMusicMix = {
      ...live,
      shimmerGain: Math.min(1, live.shimmerGain + section.shimmer),
      grooveIntensity: Math.min(1, live.grooveIntensity + section.groove),
    };
    if (track === 'candy-rush') {
      this.scheduleRushStep(ctx, music, reverb, step, time, stepDur, mix);
      return;
    }
    if (track === 'starlight-lofi') {
      this.scheduleLofiStep(ctx, music, reverb, step, time, stepDur, mix);
      return;
    }
    this.scheduleStorybookStep(STORYBOOK_SONGS[track], ctx, music, reverb, step, time, stepDur, mix);
  }

  private playWarmRhodesPad(
    ctx: AudioContext,
    music: AudioNode,
    reverb: AudioNode | null,
    chord: number[],
    worldScale: number,
    time: number,
    padDur: number,
    mix?: AdaptiveMusicMix,
  ): void {
    const activeMix = mix ?? this.getAdaptiveMusicMix();
    const padCutoff = Math.min(2100, 780 + activeMix.shimmerGain * 640);
    chord.forEach((f, idx) => {
      const baseF = f * worldScale;
      const spreadPan = (idx - (chord.length - 1) * 0.5) * 0.26;
      // Gently detuned stereo warm Fender Rhodes pair (-3.5 cents / +3.5 cents)
      [-0.002, 0.002].forEach((detuneRatio, pairIdx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = pairIdx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(baseF * (1 + detuneRatio), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(padCutoff, time);
        filter.frequency.exponentialRampToValueAtTime(410, time + padDur);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(pairIdx === 0 ? 0.0145 : 0.0072, time + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + padDur);
        osc.connect(filter);
        filter.connect(gain);
        this.routeToBus(
          ctx,
          gain,
          music,
          Math.max(-0.72, Math.min(0.72, spreadPan + (pairIdx === 0 ? -0.1 : 0.1))),
          0.46,
          reverb,
          this.musicVolume,
        );
        osc.start(time);
        osc.stop(time + padDur + 0.06);
      });

      // Signature warm Rhodes bell-tine transient on chord onset (upper 2 voices for velvety clarity)
      if (idx >= chord.length - 2 && baseF * 3 < 4600) {
        const tine = ctx.createOscillator();
        const tineGain = ctx.createGain();
        tine.type = 'sine';
        tine.frequency.setValueAtTime(baseF * 3.0, time + idx * 0.008);
        tineGain.gain.setValueAtTime(0.0001, time + idx * 0.008);
        tineGain.gain.linearRampToValueAtTime(0.0055 + activeMix.shimmerGain * 0.003, time + idx * 0.008 + 0.008);
        tineGain.gain.exponentialRampToValueAtTime(0.0001, time + idx * 0.008 + 0.16);
        tine.connect(tineGain);
        this.routeToBus(ctx, tineGain, music, spreadPan, 0.42, reverb, this.musicVolume, 0.12);
        tine.start(time + idx * 0.008);
        tine.stop(time + idx * 0.008 + 0.18);
      }
    });
  }

  /** The world songs: bass and strings trade beats under a tune that two instruments share. */
  private scheduleStorybookStep(
    song: StorybookSong,
    ctx: AudioContext,
    music: AudioNode,
    reverb: AudioNode | null,
    step: number,
    time: number,
    stepDur: number,
    mix: AdaptiveMusicMix,
  ): void {
    const key = this.getWorldScaleRatio();
    const measure = Math.floor(step / 8) % 16;
    const beat = step % 8;
    const chord = song.chords[measure];
    const { melody } = musicSection(this.musicRound);
    const lead = song.leads[measure < 8 ? 0 : 1];
    this.playPhraseStep(ctx, music, reverb, chord.notes, key, time, stepDur);

    // 1. The tune
    const note = melody > 0 ? song.tune[step % 128] * MUSIC_LEAD_DROP * key : 0;
    const velocity = computeHumanizedStepVelocity(step, mix.shimmerGain * 0.08) * melody * 1.2;
    if (note > 0) {
      let rests = 0;
      while (rests < 3 && song.tune[(step + rests + 1) % 128] === 0) rests++;
      const held = stepDur * (rests + 0.85);
      if (lead === 'clarinet' || lead === 'flute') {
        this.playWoodwind(ctx, music, reverb, lead, note, time, held, (lead === 'flute' ? 0.036 : 0.021) * velocity, -0.12);
      } else if (lead === 'strings') {
        this.playPluck(ctx, music, reverb, note, time, 0.24, 0.036 * velocity, -0.12);
      } else {
        // Harp and music box ring on; the box sits higher and glassier
        const box = lead === 'music-box';
        this.playAcousticChime(ctx, music, reverb, note, time, box ? 0.5 : 0.7, 0.04 * velocity, {
          pan: -0.12, reverb: 0.42, delay: mix.delaySendGain * 0.5, brightness: box ? 1.3 : 0.7, woodKnock: false, busScale: this.musicVolume,
        });
      }
      const marimba = lead === 'strings' ? 0.038 : 0.016;
      this.playMarimba(ctx, music, reverb, note, time, 0.24, marimba * velocity, 0.12, 0.3, 0, this.musicVolume);
      // Bells an octave up touch the strong beats, and more of the tune as the play heats up
      if (beat === 0 || (mix.shimmerGain >= 0.4 && beat % 2 === 0)) {
        this.playAcousticChime(ctx, music, reverb, note * 2, time, 0.5, 0.013 + mix.shimmerGain * 0.008, {
          pan: 0.3, reverb: 0.5, delay: mix.delaySendGain, brightness: 0.9, woodKnock: false, busScale: this.musicVolume,
        });
      }
    }

    // 2. Oom: round plucked bass on beats one and three
    if (beat === 0 || beat === 4) {
      const hz = chord.bass[beat === 0 ? 0 : 1] * key;
      this.playPluck(ctx, music, reverb, hz, time, 0.34, 0.07 * mix.bassGain, 0);
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(hz, time);
      bodyGain.gain.setValueAtTime(0.0001, time);
      bodyGain.gain.linearRampToValueAtTime(0.06 * mix.bassGain, time + 0.012);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 1.7);
      body.connect(bodyGain);
      this.routeToBus(ctx, bodyGain, music, 0, 0.05, reverb, this.musicVolume);
      body.start(time);
      body.stop(time + stepDur * 1.8);
    }

    // 3. Pah: short string chord on beats two and four, with a brush
    if (beat === 2 || beat === 6) {
      chord.notes.slice(1).forEach((hz, i) => {
        this.playPluck(ctx, music, reverb, hz * key, time + i * 0.005, 0.15, 0.017, -0.34 + i * 0.3);
      });
      this.playFilteredNoise(ctx, music, time, 0.05, 'bandpass', 2000, 1300, 0.8, 0.008 + mix.grooveIntensity * 0.01, 0.2, 0.1, reverb, this.musicVolume);
    }

    // Sleigh bells jingle on every beat, harder on the first
    if (song.sleighBells && beat % 2 === 0) {
      const level = beat === 0 ? 0.02 : 0.012;
      this.playFilteredNoise(ctx, music, time, 0.09, 'bandpass', 3000, 2600, 4, level * 0.7, 0.28, 0.2, reverb, this.musicVolume);
      this.playFilteredNoise(ctx, music, time + 0.03, 0.07, 'bandpass', 2300, 2000, 4, level * 0.4, 0.28, 0.2, reverb, this.musicVolume);
    }

    // 4. Woodblock clip-clop and a soft drum join as the energy rises
    if (mix.grooveIntensity >= 0.36 && (beat === 3 || beat === 7)) {
      this.playMarimba(ctx, music, reverb, beat === 3 ? 523.25 : 392.0, time, 0.035, 0.02, 0.36, 0.16, 0, this.musicVolume);
    }
    if (mix.grooveIntensity >= 0.5 && (beat === 0 || beat === 4)) {
      const drum = ctx.createOscillator();
      const drumGain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(116, time);
      drum.frequency.exponentialRampToValueAtTime(48, time + 0.09);
      drumGain.gain.setValueAtTime(0.0001, time);
      drumGain.gain.linearRampToValueAtTime(0.064 * mix.bassGain, time + 0.005);
      drumGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      drum.connect(drumGain);
      this.routeToBus(ctx, drumGain, music, 0, 0, null, this.musicVolume);
      drum.start(time);
      drum.stop(time + 0.13);
    }

    // 5. Harp sweeps up through the last measure, back into the top of the tune
    if (measure === 15) {
      const notes = chord.notes;
      const hz = notes[beat % 4] * (beat < 4 ? 2 : 4) * MUSIC_LEAD_DROP * key;
      this.playAcousticChime(ctx, music, reverb, hz, time, 0.5, 0.013 + beat * 0.001, {
        pan: -0.4 + beat * 0.11, reverb: 0.48, delay: 0.1, brightness: 0.8, woodKnock: false, busScale: this.musicVolume,
      });
    }
  }

  private scheduleRushStep(
    ctx: AudioContext,
    music: AudioNode,
    reverb: AudioNode | null,
    step: number,
    time: number,
    stepDur: number,
    mix: AdaptiveMusicMix,
  ): void {
    const bar = Math.floor(step / 16) % 8; // Full 8-bar A-B synthwave anthem!
    const stepInBar = step % 16;

    // Section A: Am9 -> G6 -> Fmaj7 -> G9
    // Section B: Fmaj7 -> G6 -> Em7 -> E7sus4 (heroic soaring lift!)
    const padChords: number[][] = [
      [220.0, 261.63, 329.63, 392.0], // 0: Am7
      [196.0, 246.94, 293.66, 329.63], // 1: G6
      [174.61, 220.0, 261.63, 329.63], // 2: Fmaj7
      [196.0, 246.94, 293.66, 440.0], // 3: G9
      [174.61, 220.0, 261.63, 329.63], // 4: Fmaj7 (B-lift)
      [196.0, 246.94, 329.63, 392.0], // 5: G6
      [164.81, 196.0, 246.94, 329.63], // 6: Em7
      [164.81, 220.0, 246.94, 329.63], // 7: E7sus4
    ];
    this.playPhraseStep(ctx, music, reverb, padChords[bar], 1, time, stepDur);
    const arpPatterns: number[][] = [
      [440.0, 523.25, 659.25, 880.0, 659.25, 523.25, 880.0, 1046.5],
      [392.0, 493.88, 587.33, 783.99, 587.33, 493.88, 783.99, 987.77],
      [349.23, 440.0, 523.25, 698.46, 523.25, 440.0, 698.46, 880.0],
      [392.0, 493.88, 659.25, 783.99, 659.25, 783.99, 987.77, 1046.5],
      [523.25, 659.25, 783.99, 1046.5, 880.0, 659.25, 1046.5, 1318.51],
      [493.88, 587.33, 783.99, 987.77, 783.99, 587.33, 987.77, 1174.66],
      [493.88, 659.25, 783.99, 987.77, 783.99, 659.25, 987.77, 1318.51],
      [440.0, 587.33, 659.25, 987.77, 880.0, 783.99, 987.77, 1046.5],
    ];
    const bassRoots = [110.0, 98.0, 87.31, 98.0, 87.31, 98.0, 82.41, 82.41];

    // 0. Lush neon synth pad bed on bar downbeats
    if (stepInBar === 0) {
      this.playWarmRhodesPad(ctx, music, reverb, padChords[bar], 1.0, time, stepDur * 14.8, mix);
    }

    // 1. Sleek low-pass sculpted synthwave arpeggio lead with stereo ping-pong delay
    const velocity = computeHumanizedStepVelocity(step, mix.shimmerGain * 0.08);
    // With the lead resting, the arpeggio stays on as a murmur
    const melody = Math.max(0.4, musicSection(this.musicRound).melody);
    const arpNote = arpPatterns[bar][stepInBar % 8] * MUSIC_LEAD_DROP;
    const lead = ctx.createOscillator();
    const lFilter = ctx.createBiquadFilter();
    const lGain = ctx.createGain();
    lead.type = 'sawtooth';
    lead.frequency.setValueAtTime(arpNote, time);
    lFilter.type = 'lowpass';
    lFilter.Q.setValueAtTime(2.3, time);
    lFilter.frequency.setValueAtTime(1100 + mix.shimmerGain * 800, time);
    lFilter.frequency.exponentialRampToValueAtTime(520, time + stepDur * 0.85);
    lGain.gain.setValueAtTime(0.0001, time);
    lGain.gain.linearRampToValueAtTime(0.03 * velocity * melody, time + 0.006);
    lGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 0.9);
    lead.connect(lFilter);
    lFilter.connect(lGain);
    this.routeToBus(
      ctx,
      lGain,
      music,
      Math.sin(step * 0.78) * 0.4,
      0.26,
      reverb,
      this.musicVolume,
      mix.delaySendGain * 0.9,
    );
    lead.start(time);
    lead.stop(time + stepDur + 0.02);

    // 1b. Heroic crystal counter-lead melody in Section B & Fever/Clutch surges
    if ((bar >= 4 || mix.shimmerGain >= 0.55) && (stepInBar === 0 || stepInBar === 6 || stepInBar === 12)) {
      const heroNote = arpPatterns[bar][stepInBar === 0 ? 7 : stepInBar === 6 ? 3 : 5];
      this.playAcousticChime(ctx, music, reverb, heroNote * MUSIC_LEAD_DROP, time, stepDur * 1.9, 0.022 + mix.shimmerGain * 0.01, {
        pan: stepInBar === 6 ? -0.42 : 0.42,
        reverb: 0.4,
        delay: mix.delaySendGain,
        brightness: 1.15,
        woodKnock: false,
        busScale: this.musicVolume,
      });
    }

    // 2. Pulsing octave synthwave bass
    const bassFreq = bassRoots[bar] * (stepInBar % 2 === 1 ? 2 : 1);
    const bOsc = ctx.createOscillator();
    const bFilter = ctx.createBiquadFilter();
    const bGain = ctx.createGain();
    bOsc.type = 'sawtooth';
    bOsc.frequency.setValueAtTime(bassFreq, time);
    bFilter.type = 'lowpass';
    bFilter.frequency.setValueAtTime(440 + mix.grooveIntensity * 220, time);
    bFilter.frequency.exponentialRampToValueAtTime(165, time + stepDur * 0.8);
    bGain.gain.setValueAtTime(0.0001, time);
    bGain.gain.linearRampToValueAtTime(0.044 * mix.bassGain, time + 0.006);
    bGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 0.85);
    bOsc.connect(bFilter);
    bFilter.connect(bGain);
    this.routeToBus(ctx, bGain, music, 0, 0, null, this.musicVolume);
    bOsc.start(time);
    bOsc.stop(time + stepDur + 0.02);

    // 3. Punchy neon kick, snappy clap & stereo hats (extra clutch energy under 15s!)
    if (stepInBar % 4 === 0) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(142, time);
      kick.frequency.exponentialRampToValueAtTime(42, time + 0.095);
      kGain.gain.setValueAtTime(0.0001, time);
      kGain.gain.linearRampToValueAtTime(0.098 * mix.bassGain, time + 0.004);
      kGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      kick.connect(kGain);
      this.routeToBus(ctx, kGain, music, 0, 0, null, this.musicVolume);
      kick.start(time);
      kick.stop(time + 0.13);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this.playFilteredNoise(
        ctx,
        music,
        time,
        0.085,
        'bandpass',
        1750,
        880,
        1.1,
        0.036 + mix.grooveIntensity * 0.01,
        0,
        0.22,
        reverb,
        this.musicVolume,
      );
    }
    if (stepInBar % 2 === 1 || (mix.energyLabel === 'Clutch' && stepInBar % 2 === 0)) {
      this.playFilteredNoise(
        ctx,
        music,
        time,
        0.026,
        'bandpass',
        3000,
        2400,
        1.2,
        stepInBar % 2 === 1 ? 0.016 : 0.009,
        stepInBar % 4 === 1 ? -0.3 : 0.3,
        0.08,
        reverb,
        this.musicVolume,
      );
    }
  }

  private scheduleLofiStep(
    ctx: AudioContext,
    music: AudioNode,
    reverb: AudioNode | null,
    step: number,
    time: number,
    stepDur: number,
    mix: AdaptiveMusicMix,
  ): void {
    const bar = Math.floor(step / 16) % 8; // Full 8-bar midnight jazz Rhodes progression!
    const stepInBar = step % 16;
    // Section A: Fmaj7 -> Em7 -> Dm9 -> Cmaj7
    // Section B: Bbmaj7 -> Am7 -> Gm9 -> C13
    const padChords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // 0: Fmaj7
      [164.81, 196.0, 246.94, 293.66], // 1: Em7
      [146.83, 174.61, 220.0, 329.63], // 2: Dm9
      [130.81, 164.81, 196.0, 246.94], // 3: Cmaj7
      [233.08, 293.66, 349.23, 440.0], // 4: Bbmaj7
      [220.0, 261.63, 329.63, 392.0], // 5: Am7
      [196.0, 233.08, 293.66, 349.23], // 6: Gm9
      [130.81, 196.0, 233.08, 293.66], // 7: C13
    ];
    this.playPhraseStep(ctx, music, reverb, padChords[bar], 1, time, stepDur);
    if (stepInBar === 0 || stepInBar === 10) {
      const dur = stepInBar === 0 ? stepDur * 9.5 : stepDur * 5.2;
      this.playWarmRhodesPad(ctx, music, reverb, padChords[bar], 1.0, time, dur, mix);
    }
    const chillLead: number[][] = [
      [440.0, 0, 523.25, 0, 659.25, 0, 523.25, 440.0],
      [392.0, 0, 493.88, 0, 587.33, 0, 493.88, 392.0],
      [349.23, 0, 440.0, 0, 523.25, 0, 440.0, 329.63],
      [329.63, 0, 392.0, 0, 493.88, 0, 392.0, 329.63],
      [587.33, 0, 698.46, 0, 880.0, 0, 698.46, 587.33],
      [523.25, 0, 659.25, 0, 783.99, 0, 659.25, 523.25],
      [587.33, 0, 698.46, 0, 783.99, 0, 698.46, 523.25],
      [523.25, 0, 587.33, 0, 659.25, 0, 523.25, 440.0],
    ];
    const velocity = computeHumanizedStepVelocity(step, mix.shimmerGain * 0.05);
    const { melody } = musicSection(this.musicRound);
    const leadHz = melody > 0 ? chillLead[bar][Math.floor(stepInBar / 2) % 8] * MUSIC_LEAD_DROP : 0;
    if (stepInBar % 2 === 0 && leadHz > 0) {
      this.playAcousticChime(ctx, music, reverb, leadHz, time, stepDur * 1.9, (0.031 + mix.shimmerGain * 0.008) * velocity * melody, {
        pan: -0.2 + (step % 4) * 0.13,
        reverb: 0.36,
        delay: mix.delaySendGain * 0.8,
        brightness: 0.56 + mix.shimmerGain * 0.25,
        woodKnock: true,
        busScale: this.musicVolume,
      });
    }
    // Warm walking jazz upright bass
    const lofiBass = [87.31, 82.41, 73.42, 65.41, 116.54, 110.0, 98.0, 130.81];
    if (stepInBar === 0 || stepInBar === 10) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(stepInBar === 10 ? lofiBass[bar] * 1.5 : lofiBass[bar], time);
      bGain.gain.setValueAtTime(0.0001, time);
      bGain.gain.linearRampToValueAtTime(0.052 * mix.bassGain, time + 0.018);
      bGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 3.4);
      bOsc.connect(bGain);
      this.routeToBus(ctx, bGain, music, 0, 0, null, this.musicVolume);
      bOsc.start(time);
      bOsc.stop(time + stepDur * 3.6);
    }
    // Dusty lo-fi boom-bap groove + warm swung hi-hat ticks
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(92, time);
      kick.frequency.exponentialRampToValueAtTime(38, time + 0.11);
      kGain.gain.setValueAtTime(0.0001, time);
      kGain.gain.linearRampToValueAtTime(0.056 * mix.bassGain, time + 0.008);
      kGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      kick.connect(kGain);
      this.routeToBus(ctx, kGain, music, 0, 0, null, this.musicVolume);
      kick.start(time);
      kick.stop(time + 0.14);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this.playFilteredNoise(
        ctx,
        music,
        time,
        0.068,
        'bandpass',
        1220,
        620,
        0.9,
        0.022 + mix.grooveIntensity * 0.008,
        0.06,
        0.18,
        reverb,
        this.musicVolume,
      );
    }
    if (stepInBar % 2 === 1) {
      this.playFilteredNoise(
        ctx,
        music,
        time,
        0.022,
        'bandpass',
        2400,
        1900,
        1.4,
        0.007 + mix.grooveIntensity * 0.006,
        stepInBar % 4 === 1 ? -0.18 : 0.18,
        0.1,
        reverb,
        this.musicVolume,
      );
    }
  }

  // --- Tactile Confectionery UI & Micro-Interaction SFX ---

  playClick(): void {
    if (!this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect('click', 84, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const v = this.nextVariation(0.75);
    const spec = computeUiFoleySpec('click', this.getSfxPitchScale() * v.pitchMul);

    // 1. Crisp glossy candy-button press body
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(spec.bodyStartHz, now);
    body.frequency.exponentialRampToValueAtTime(Math.max(120, spec.bodyEndHz), now + spec.bodyDurationSec);
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(spec.bodyGain * v.gainMul, now + 0.0025);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + spec.bodyDurationSec + 0.012);
    body.connect(bodyGain);
    this.routeToBus(ctx, bodyGain, sfx, v.panOffset * 0.4, spec.reverb, reverb, this.sfxVolume);
    body.start(now);
    body.stop(now + spec.bodyDurationSec + 0.025);

    // 2. Tactile wooden micro-snap transient
    this.playFilteredNoise(
      ctx,
      sfx,
      now,
      0.013,
      'bandpass',
      spec.snapStartHz * v.filterMul,
      spec.snapEndHz,
      2.6,
      spec.snapGain * v.gainMul,
      v.panOffset * 0.4,
      spec.reverb * 0.5,
      reverb,
    );

    this.playMarimba(ctx, sfx, reverb, 523.25 * this.getSfxNoteScale(), now, 0.07, 0.05, v.panOffset * 0.4, 0.1);

    // 3. Tiny airy glossy button release tick
    this.playAcousticChime(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.036, spec.releaseGain, {
      pan: v.panOffset * 0.5,
      reverb: spec.reverb * 1.1,
      brightness: 0.92,
      woodKnock: false,
      pitchBend: 1.05,
    });
  }

  playFilterSwitch(): void {
    if (!this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect('filter-switch', 92, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const v = this.nextVariation(0.55);
    const spec = computeUiFoleySpec('filter-switch', this.getSfxScale() * v.pitchMul);

    // Dual-phase mechanical sugar-tab click-snick
    const tap = ctx.createOscillator();
    const tapGain = ctx.createGain();
    tap.type = 'sine';
    tap.frequency.setValueAtTime(spec.bodyStartHz, now);
    tap.frequency.exponentialRampToValueAtTime(Math.max(140, spec.bodyEndHz), now + spec.bodyDurationSec);
    tapGain.gain.setValueAtTime(0.0001, now);
    tapGain.gain.linearRampToValueAtTime(spec.bodyGain, now + 0.0025);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + spec.bodyDurationSec);
    tap.connect(tapGain);
    this.routeToBus(ctx, tapGain, sfx, -0.09, spec.reverb, reverb, this.sfxVolume);
    tap.start(now);
    tap.stop(now + spec.bodyDurationSec + 0.015);

    this.playFilteredNoise(ctx, sfx, now, 0.011, 'bandpass', spec.snapStartHz * v.filterMul, spec.snapEndHz, 3.0, spec.snapGain, -0.08, 0.08, reverb);

    this.playFmMallet(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.056, spec.releaseGain, {
      pan: 0.1,
      reverb: spec.reverb * 1.2,
      brightness: 1.02,
      woodKnock: false,
      pitchBend: 1.09,
      fmBoost: 0.72,
    });
  }

  playLevelSelect(): void {
    if (!this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect('level-select', 300, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 130.81 * this.getSfxScale(), now, 0.3);
    // Joyful ascending crystalline major-9th welcome bloom when entering a level
    [523.25, 659.25, 783.99, 1174.66].forEach((hz, idx) => {
      this.playFmMallet(ctx, sfx, reverb, hz * scale, now + idx * 0.042, idx === 3 ? 0.28 : 0.19, idx === 3 ? 0.072 : 0.082, {
        pan: (idx - 1.5) * 0.18,
        reverb: 0.28 + idx * 0.03,
        delay: idx >= 2 ? 0.12 : 0,
        brightness: 0.98 + idx * 0.04,
        woodKnock: idx === 0,
        fmBoost: idx === 3 ? 0.78 : 0.92,
      });
    });
  }

  playCandySelect(col = 3, cols = 7): void {
    if (!this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect('candy-select', 86, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const pan = colToStereoPan(col, cols);
    const scale = this.getSfxNoteScale();
    const colNotes = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const baseFreq = colNotes[Math.max(0, Math.min(colNotes.length - 1, Math.round(col)))] * scale;

    // Wooden tap with a little candy pop inside it
    this.playMarimba(ctx, sfx, reverb, baseFreq * 2, now, 0.1, 0.085, pan, 0.12);
    this.playBubblePop(ctx, sfx, reverb, baseFreq, now, 0.06, pan, 0.1);
  }

  private lastHoverSoundMs = 0;

  playTileHover(col = 3, cols = 7, isSpecialPreview = false): void {
    if (!this.clickSwapSfxEnabled) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastHoverSoundMs < 65) return;
    this.lastHoverSoundMs = nowMs;

    const audio = this.beginSfxEffect('tile-hover', 68, SFX_PRIORITY.AMBIENT);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const pan = colToStereoPan(col, cols);
    const spec = computeUiFoleySpec('hover', this.getSfxScale(), Math.max(0, Math.round(col)));

    // Whisper-light glass-dew brush when hovering into a valid swap target
    this.playAcousticChime(ctx, sfx, reverb, spec.bodyStartHz * SFX_NOTE_DROP, now, spec.bodyDurationSec, isSpecialPreview ? 0.05 : spec.bodyGain, {
      pan,
      reverb: spec.reverb,
      brightness: isSpecialPreview ? 1.16 : 0.85,
      pitchBend: isSpecialPreview ? 1.09 : 1.04,
      woodKnock: false,
    });
    if (isSpecialPreview) {
      this.playAcousticChime(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.06, 0.022, {
        pan,
        reverb: 0.24,
        brightness: 1.15,
        woodKnock: false,
      });
    }
  }

  private lastLandSoundMs = 0;

  /** Soft wooden patter as candies drop into place; one tap at most per few frames, never over anything else. */
  playCandyLand(col = 3, cols = 7, impact = 0.6): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastLandSoundMs < 45) return;
    this.lastLandSoundMs = nowMs;
    const audio = this.beginSfxEffect('candy-land', 60, SFX_PRIORITY.AMBIENT);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const step = Math.max(0, Math.min(4, Math.round(col) % 5));
    const level = 0.022 + 0.026 * Math.max(0, Math.min(1, impact));
    this.playMarimba(ctx, sfx, reverb, DIATONIC_CASCADE_LADDER[step] * this.getSfxScale(), ctx.currentTime, 0.055, level, colToStereoPan(col, cols), 0.08);
  }

  playObjectiveCollect(pan = 0): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastObjTickMs < 52) return;
    if (nowMs - this.lastObjTickMs > 550) {
      this.objTickChain = 0;
    } else {
      this.objTickChain = Math.min(7, this.objTickChain + 1);
    }
    this.lastObjTickMs = nowMs;

    const audio = this.beginSfxEffect('objective-collect', 175, SFX_PRIORITY.AMBIENT);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    const freq = DIATONIC_CASCADE_LADDER[Math.min(11, 5 + this.objTickChain)] * scale;

    // Sparkling crystalline gem-pickup ping
    this.playAcousticChime(ctx, sfx, reverb, freq, now, 0.16, 0.062, {
      pan,
      reverb: 0.34,
      delay: 0.08,
      brightness: 1.05,
      woodKnock: false,
      pitchBend: 1.03,
    });

    // Bright fifth sparkle harmonic when flying objectives arrive in rapid succession
    if (this.objTickChain >= 2) {
      const fifthFreq =
        DIATONIC_CASCADE_LADDER[
          Math.min(DIATONIC_CASCADE_LADDER.length - 1, 7 + this.objTickChain)
        ] * scale;
      this.playAcousticChime(ctx, sfx, reverb, fifthFreq, now + 0.016, 0.18, 0.036, {
        pan: -pan * 0.45,
        reverb: 0.4,
        brightness: 1.12,
        woodKnock: false,
      });
    }
  }

  playComboPreview(): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastComboPreviewMs < 260) return;
    this.lastComboPreviewMs = nowMs;

    const audio = this.beginSfxEffect('combo-preview', 230, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    [523.25, 659.25, 783.99].forEach((freq, i) => {
      this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + i * 0.028, 0.16, 0.048, {
        pan: (i - 1) * 0.24,
        reverb: 0.32,
        brightness: 1.05,
        woodKnock: false,
      });
    });
  }

  playBoosterArm(): void {
    const audio = this.beginSfxEffect('booster-arm', 260, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.2);

    [392.0, 587.33, 783.99].forEach((freq, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + idx * 0.036, 0.18, 0.084, {
        pan: (idx - 1) * 0.24,
        reverb: 0.26,
        brightness: 1.04,
        pitchBend: 1.04,
      });
    });
  }

  playSwap(pan = 0, motion?: SwapMotion): void {
    if (!this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect('swap', motion?.rejected ? 145 : 300, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    this.playSwapGesture(audio.ctx, audio.sfx, audio.reverb, audio.ctx.currentTime, pan, motion);
  }

  private playSwapGesture(
    ctx: AudioContext, sfx: AudioNode, reverb: AudioNode | null, now: number, pan: number, motion?: SwapMotion,
  ): void {
    const v = this.nextVariation(0.75);
    const spec = computeCandySwapSpec(pan, this.getSfxPitchScale() * v.pitchMul, motion);
    const crossing = now + spec.crossingSec;
    const settle = now + spec.settleSec;
    const { center } = spec;

    // The leading candy is louder. On vertical moves its pitch carries the direction.
    for (const rising of [true, false]) {
      const lead = rising !== spec.descending;
      const startHz = rising ? spec.glideLowStartHz : spec.glideHighStartHz;
      const endHz = rising ? spec.glideLowEndHz : spec.glideHighEndHz;
      const peak = (lead ? 0.031 : 0.018) * v.gainMul;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(endHz, settle - 0.01);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.007);
      gain.gain.linearRampToValueAtTime(peak * 0.7, crossing);
      if (!motion?.rejected) gain.gain.linearRampToValueAtTime(peak * 0.25, settle - 0.026);
      gain.gain.exponentialRampToValueAtTime(0.0001, settle);
      osc.connect(gain);

      const panner = ctx.createStereoPanner?.();
      if (panner) {
        const side = lead ? 1 : -1;
        panner.pan.setValueAtTime(center + side * (spec.panStart - center), now);
        panner.pan.linearRampToValueAtTime(center, crossing);
        panner.pan.linearRampToValueAtTime(center + side * (spec.panEnd - center), settle - 0.01);
        gain.connect(panner);
      }
      this.routeToBus(ctx, panner ?? gain, sfx, 0, 0.1, reverb, this.sfxVolume);
      osc.start(now);
      osc.stop(settle + 0.005);
    }

    this.playSwell(ctx, sfx, reverb, crossing - spec.whooshDurationSec, spec.whooshDurationSec,
      spec.whooshEndHz * v.filterMul, 0.043 * v.gainMul, center, spec.whooshStartHz);
    if (!motion?.rejected) {
      const tick = spec.tickHz * this.getWorldScaleRatio() * SFX_NOTE_DROP;
      this.playMarimba(ctx, sfx, reverb, tick, settle, 0.075, 0.047, spec.panEnd, 0.1);
    }
  }

  playInvalidSwap(pan = 0): void {
    if (!this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect('invalid-swap', 210, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const v = this.nextVariation(0.6);
    const bounces = computeInvalidSwapSpec(this.getSfxPitchScale() * v.pitchMul);

    // A two-note "nuh-uh" on dull wooden bars
    const scale = this.getSfxScale();
    this.playMarimba(ctx, sfx, reverb, 329.63 * scale, now + bounces[0].offsetSec, 0.11, 0.08, pan, 0.08);
    this.playMarimba(ctx, sfx, reverb, 261.63 * scale, now + bounces[1].offsetSec, 0.14, 0.08, pan, 0.08);

    // Rubbery gumdrop recoil under it
    bounces.forEach((b) => {
      const t = now + b.offsetSec;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(Math.max(85, b.f0), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(62, b.f1), t + b.durationSec * 0.8);
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(1.5, t);
      filter.frequency.setValueAtTime(720 * v.filterMul, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(b.gain * 0.6 * v.gainMul, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + b.durationSec);
      osc.connect(filter);
      filter.connect(gain);
      this.routeToBus(ctx, gain, punch, pan, 0.08, reverb, this.sfxVolume);
      osc.start(t);
      osc.stop(t + b.durationSec + 0.02);

      this.playFilteredNoise(ctx, sfx, t, 0.015, 'bandpass', b.knockHz * v.filterMul, b.knockHz * 0.58, 2.4, 0.03 * v.gainMul, pan, 0.06, reverb);
    });
  }

  // --- Signature Diatonic Confectionery Match & Cascade Engine ---

  private lastBlastAt = -1;
  private matchBoom: { at: number; gain: GainNode } | null = null;

  /**
   * A blast set off by a match takes over its boom, so the two do not blur; the match keeps its notes.
   * Returns how loud the blast may be: less when another has just gone off, so they do not pile up.
   */
  private claimBoom(now: number): number {
    const shared = this.lastBlastAt >= 0 && now - this.lastBlastAt < BLAST_HANDOVER_SECONDS;
    this.lastBlastAt = now;
    if (this.matchBoom && now - this.matchBoom.at < BLAST_HANDOVER_SECONDS) {
      const { gain } = this.matchBoom.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(1, now);
      gain.linearRampToValueAtTime(0.0001, now + 0.012);
    }
    this.matchBoom = null;
    return shared ? 0.6 : 1;
  }

  playMatch(
    cascade: number, pan = 0, clearedCount = 3,
    burst?: { pans: readonly number[]; releaseSec: number },
  ): void {
    this.pulseCascadeEnergy(cascade);
    if (this.musicTimer !== null && !this.musicAudition && this.musicVolume > 0) {
      this.phrase = { notes: matchPhrase(cascade, clearedCount), index: 0, pan };
    }
    const audio = this.beginSfxEffect('match', 380, SFX_PRIORITY.MATCH);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    const expr = computeMatchExpression(cascade, clearedCount);
    const harmonic = computeCascadeHarmonicProfile(cascade, scale);

    // 1. The boom, a little higher on every cascade and longer for bigger matches
    if (now - this.lastBlastAt >= BLAST_HANDOVER_SECONDS || this.lastBlastAt < 0) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1, now);
      gain.connect(sfx);
      this.matchBoom = { at: now, gain };
      this.playBoom(ctx, gain, null, now, pan, {
        level: Math.min(0.066, expr.subWeight),
        size: 0.94 + 0.08 * Math.min(5, clearedCount - 2),
        pitch: boomPitch(cascade),
      });
    }

    // Start the first pop immediately, then break the shell as the candy reaches peak swell.
    const release = now + (burst?.releaseSec ?? 0.094);
    const run = matchArpeggio(cascade, clearedCount, scale);
    const popCount = Math.min(expr.popCount, run.length);
    const { popStaggerSec } = expr;
    const large = clearedCount >= 4 || cascade >= 3;
    for (let i = 0; i < popCount; i++) {
      const position = i / (popCount - 1);
      const cells = burst?.pans;
      const popPan = cells?.length
        ? cells[Math.round(position * (cells.length - 1))]
        : Math.max(-0.78, Math.min(0.78, pan + (position - 0.5) * 0.5));
      const time = i === 0 ? now : release + (i - 2) * popStaggerSec;
      this.playBubblePop(ctx, sfx, reverb, run[i] * 1.02, time,
        i === 2 ? 0.082 : 0.062, popPan, Math.min(0.28, expr.reverbSend * 0.65));
    }
    this.playSugarScatter(ctx, sfx, reverb, release, pan, large ? 0.094 : 0.056);

    // Let the climbing mallets ring through the pops, with a glint on the last note.
    const step = popStaggerSec * 1.65;
    run.forEach((hz, i) => {
      const top = i === run.length - 1;
      this.playFmMallet(ctx, sfx, reverb, hz, now + 0.018 + i * step, top ? 0.28 : 0.19, top ? 0.055 : 0.042, {
        pan: Math.max(-0.78, Math.min(0.78, pan + (i - (run.length - 1) * 0.5) * 0.2)),
        reverb: expr.reverbSend,
        delay: top ? expr.delaySend : expr.delaySend * 0.45,
        brightness: 0.96 + Math.min(0.22, (cascade - 1) * 0.035),
        woodKnock: i === 0,
        variationAmt: 0.35,
      });
    });

    if (expr.shimmerGain > 0) {
      this.playAcousticChime(ctx, sfx, reverb, harmonic.shimmerFreq, now + run.length * step, 0.32, Math.min(0.046, expr.shimmerGain * 0.65), {
        pan: Math.max(-0.78, Math.min(0.78, -pan * 0.45)),
        reverb: Math.min(0.5, expr.reverbSend + 0.08),
        delay: expr.delaySend,
        brightness: 1.14,
        woodKnock: false,
      });
    }
  }

  playSpecialCreate(special: SpecialType = 'striped-h', pan = 0): void {
    const audio = this.beginSfxEffect('special-create', 480, SFX_PRIORITY.MATCH);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();
    const voicing = computeSpecialCreateVoicing(special, scale);

    // Distinct tactile low-end contour for every special candy type
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(Math.max(58, voicing.subStartHz), now);
    sub.frequency.exponentialRampToValueAtTime(Math.max(46, voicing.subEndHz), now + 0.2);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(special === 'wrapped' ? 0.18 : 0.135, now + 0.01);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    sub.connect(subG);
    this.routeToBus(ctx, subG, punch, special === 'color-bomb' ? 0 : pan * 0.5, 0.12, reverb, this.sfxVolume);
    sub.start(now);
    sub.stop(now + 0.3);

    // Signature material texture per special candy
    if (special === 'wrapped') {
      // Crisp candy-foil wrapper crinkle!
      this.playCrackleBurst(ctx, sfx, now, 0.11, 3800, 1.8, 0.11, pan, 0.24, reverb);
    } else if (special === 'fish') {
      // Playful twin underwater bubble-bloops!
      this.playBubblePop(ctx, sfx, reverb, 415 * scale, now, 0.1, pan - 0.18, 0.2);
      this.playBubblePop(ctx, sfx, reverb, 620 * scale, now + 0.042, 0.095, pan + 0.18, 0.22);
    } else if (special === 'striped-h' || special === 'striped-v') {
      // Zippy aerodynamic energy swish!
      this.playFilteredNoise(ctx, sfx, now, 0.12, 'bandpass', 1400, 4200, 1.8, 0.068, pan, 0.24, reverb);
    } else if (special === 'color-bomb') {
      // Prismatic cosmic shimmer + chorus pad!
      this.playCrackleBurst(ctx, sfx, now, 0.15, 5200, 2.2, 0.072, 0, 0.38, reverb);
      this.playStereoChorusPad(ctx, sfx, reverb, [261.63 * scale, 392.0 * scale, 523.25 * scale], now, 0.46, 0.056);
    }

    // Harp-like run up, then a bright ting: something good just appeared
    voicing.notesHz.forEach((freq, i) => {
      const spread = voicing.notesHz.length > 1 ? ((i / (voicing.notesHz.length - 1)) * 2 - 1) * 0.52 : 0;
      this.playMarimba(ctx, sfx, reverb, freq, now + 0.05 + i * voicing.staggerSec * 1.3, voicing.durationSec, 0.08, pan * 0.4 + spread, 0.36, 0.1);
    });
    const top = voicing.notesHz[voicing.notesHz.length - 1];
    this.playFmMallet(ctx, sfx, reverb, top, now + 0.05 + voicing.notesHz.length * voicing.staggerSec * 1.3, 0.42, 0.075, {
      pan: pan * 0.4,
      reverb: 0.46,
      delay: 0.2,
      brightness: 1.15,
      woodKnock: false,
      fmBoost: voicing.fmBoost,
    });
  }

  // --- Distinct Physical Material Obstacle Foley Voices ---

  playObstacleCrack(obstacle?: ObstacleType, pan = 0, remainingLayers = 0): void {
    const audio = this.beginSfxEffect('obstacle-crack', 240, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    this.playModalResonator(ctx, sfx, punch, reverb, obstacle, remainingLayers, pan, ctx.currentTime);
  }

  /**
   * Plays up to MAX_OBSTACLE_BURST_LAYERS staggered material-accurate obstacle cracks when multiple blockers shatter at once.
   */
  playObstacleBurst(
    hits: Array<{ obstacle: ObstacleType; col: number; remainingLayers?: number }>,
    cols = 7,
  ): void {
    if (hits.length === 0) return;
    const audio = this.beginSfxEffect('obstacle-crack', 270, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const seen = new Set<string>();
    for (const hit of hits) {
      const key = hit.obstacle + ':' + Math.round(hit.col / 2) + ':' + (hit.remainingLayers === 0);
      if (seen.has(key)) continue;
      const pan = colToStereoPan(hit.col, cols);
      this.playModalResonator(ctx, sfx, punch, reverb, hit.obstacle, hit.remainingLayers ?? 0,
        pan, ctx.currentTime + seen.size * 0.044);
      seen.add(key);
      if (seen.size >= MAX_OBSTACLE_BURST_LAYERS) break;
    }
  }

  // --- High-Impact Special, Combo, Stripe, Lightning & Blast Audio ---

  playComboSignature(combo: ComboKind, pan = 0): void {
    const audio = this.beginSfxEffect('combo-signature', 520, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    this.claimBoom(now);
    const scale = this.getSfxScale();
    const recipe = computeComboRecipe(combo, scale);
    const family = classifyComboFoley(combo);

    this.duckMusic(0.54, 0.26, 0.48);

    // Two booms, one answering the other
    this.playBoom(ctx, sfx, reverb, now, pan, { level: 0.145, size: family === 'wrapped' ? 1.55 : 1.4 });
    this.playBoom(ctx, sfx, reverb, now + 0.125, -pan, { level: 0.11, size: 1.5, pitch: 1.24 });

    // Distinct tactile foley signature per combo family
    if (family === 'fish') {
      this.playBubblePop(ctx, sfx, reverb, 480 * scale, now, 0.11, pan - 0.16, 0.24);
      this.playBubblePop(ctx, sfx, reverb, 720 * scale, now + 0.055, 0.095, pan + 0.16, 0.26);
      this.playFilteredNoise(ctx, sfx, now, 0.18, 'bandpass', 2400, 860, 1.5, 0.075, pan, 0.24, reverb);
    } else if (family === 'stripe') {
      this.playStripeRush(ctx, sfx, punch, reverb, now, pan, { level: 0.85, size: 1.05, pitch: 1.08 });
    } else if (family === 'striped-wrapped') {
      this.playStripeRush(ctx, sfx, punch, reverb, now, pan, { level: 0.9, size: 1.15 });
      this.playCrackleBurst(ctx, sfx, now + 0.02, 0.18, recipe.burstCutoffHz, 1.8, 0.11, pan, 0.34, reverb);
    } else if (family === 'wrapped') {
      this.playCrackleBurst(ctx, sfx, now, 0.19, recipe.burstCutoffHz, 1.6, 0.13, pan - 0.25, 0.34, reverb);
      this.playCrackleBurst(ctx, sfx, now + 0.085, 0.21, recipe.burstCutoffHz * 1.18, 1.9, 0.115, pan + 0.25, 0.38, reverb);
    } else {
      this.playElectricArc(ctx, sfx, punch, reverb, this.getSfxNoteScale(), now, 2);
      this.playCrackleBurst(ctx, sfx, now + 0.015, 0.18, 4600, 2.0, 0.085, pan, 0.4, reverb);
    }

    // Clear triumphant chord rising above the dual booms
    recipe.chordHz.forEach((hz, i) => {
      this.playFmMallet(ctx, sfx, reverb, hz * SFX_NOTE_DROP, now + i * recipe.staggerSec, 0.34, 0.064, {
        pan: Math.max(-0.74, Math.min(0.74, pan * 0.4 + (i - 2) * 0.24)),
        reverb: 0.44,
        delay: 0.16,
        brightness: 1.1,
        fmBoost: recipe.fmIndex * 1.9,
      });
    });
  }

  playDropCollect(): void {
    const audio = this.beginSfxEffect('drop-collect', 540, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.4);

    this.duckMusic(0.62, 0.24, 0.4);
    this.playStereoChorusPad(ctx, sfx, reverb, [392.0 * scale, 587.33 * scale], now, 0.48, 0.04);
    [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((freq, i) => {
      this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + i * 0.042, 0.38, 0.092, {
        pan: (i - 2.5) * 0.2,
        reverb: 0.44,
        delay: 0.16,
        brightness: 1.08,
      });
    });
  }

  playPortalWarp(pan = 0): void {
    const audio = this.beginSfxEffect('portal-warp', 320, SFX_PRIORITY.MATCH);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    // Shimmering stereo vortex glide (in -> out)
    const warp = ctx.createOscillator();
    const warpGain = ctx.createGain();
    warp.type = 'sine';
    warp.frequency.setValueAtTime(280 * scale, now);
    warp.frequency.exponentialRampToValueAtTime(1180 * scale, now + 0.11);
    warp.frequency.exponentialRampToValueAtTime(420 * scale, now + 0.25);
    warpGain.gain.setValueAtTime(0.0001, now);
    warpGain.gain.linearRampToValueAtTime(0.072, now + 0.04);
    warpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    warp.connect(warpGain);
    this.routeToBus(ctx, warpGain, sfx, pan, 0.44, reverb, this.sfxVolume, 0.12);
    warp.start(now);
    warp.stop(now + 0.29);

    this.playFilteredNoise(ctx, sfx, now, 0.18, 'bandpass', 620, 3400, 2.2, 0.064, pan - 0.18, 0.38, reverb);
    this.playFilteredNoise(ctx, sfx, now + 0.08, 0.16, 'bandpass', 3200, 880, 2.2, 0.056, pan + 0.18, 0.42, reverb);

    [523.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playFmMallet(ctx, sfx, reverb, freq * scale, now + i * 0.032, 0.24, 0.062, {
        pan: Math.max(-0.78, Math.min(0.78, pan + (i - 1) * 0.2)),
        reverb: 0.52,
        delay: 0.16,
        brightness: 1.24,
        pitchBend: 1.06,
        woodKnock: false,
      });
    });
  }

  /** A slice of air, two rockets leaving for opposite sides, and a falling zip. `size` stretches it. */
  private playStripeRush(
    ctx: AudioContext, sfx: AudioNode, punch: AudioNode, reverb: AudioNode | null,
    time: number, pan: number, { level = 1, size = 1, pitch = 1 } = {},
  ): void {
    const v = this.nextVariation(0.7);
    const sweep = computeStripeSweepSpec(this.getSfxNoteScale() * pitch);
    const loud = level * v.gainMul;

    // 1. Zippy aerodynamic candy-stripe slice whoosh
    this.playFilteredNoise(
      ctx, sfx, time, 0.21 * size, 'bandpass', sweep.whooshStartHz * v.filterMul, sweep.whooshEndHz,
      1.8, 0.115 * loud, pan, 0.28, reverb,
    );

    // Two rockets leaving for opposite ends of the line: a rush up, then away on each side
    [-0.6, 0.6].forEach((side, i) => {
      const t = time + i * 0.012;
      this.playFilteredNoise(ctx, sfx, t, 0.12 * size, 'bandpass', 300, 1500, 0.9, 0.1 * loud, pan * 0.4 + side * 0.4, 0.2, reverb);
      this.playFilteredNoise(ctx, sfx, t + 0.08 * size, 0.34 * size, 'bandpass', 1500, 260, 0.8, 0.13 * loud, pan * 0.3 + side, 0.34, reverb);
    });

    // 2. Crisp FM zip sweep (bright punchy slice, zero muddy drone)
    const fall = time + 0.22 * size;
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(sweep.zipStartHz * v.pitchMul, time);
    carrier.frequency.exponentialRampToValueAtTime(sweep.zipEndHz, fall);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(Math.min(3400, sweep.zipStartHz * 2.0), time);
    mod.frequency.exponentialRampToValueAtTime(sweep.zipEndHz * 1.5, fall);
    modGain.gain.setValueAtTime(280, time);
    modGain.gain.exponentialRampToValueAtTime(16, time + 0.2 * size);

    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, time);
    filter.frequency.setValueAtTime(1200 * v.filterMul, time);
    filter.frequency.exponentialRampToValueAtTime(300, time + 0.24 * size);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.155 * loud, time + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.25 * size);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(filter);
    filter.connect(gain);
    this.routeToBus(ctx, gain, punch, pan, 0.28, reverb, this.sfxVolume, 0.12);

    carrier.start(time);
    mod.start(time);
    carrier.stop(time + 0.28 * size);
    mod.stop(time + 0.28 * size);
  }

  /** The opposite of a rush: air that rises in level and pitch, and stops where the hit lands. */
  private playSwell(
    ctx: AudioContext, sfx: AudioNode, reverb: AudioNode | null, time: number, duration: number, topHz: number, peak: number, pan: number,
    startHz = 260,
  ): void {
    const src = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.1, time);
    band.frequency.setValueAtTime(startHz, time);
    band.frequency.exponentialRampToValueAtTime(topHz, time + duration);
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(peak * 0.08, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + duration);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration + 0.03);
    src.connect(band);
    band.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan, 0.2, reverb, this.sfxVolume);
    this.startNoise(src, time);
    src.stop(time + duration + 0.05);
  }

  /**
   * The boom that matches, chains and blasts are made of: a deep tone falling from 114 to 36 Hz that fades
   * fast, inside a dark puff of noise. `size` stretches it, `pitch` lifts all of it.
   */
  private playBoom(
    ctx: AudioContext, sfx: AudioNode, reverb: AudioNode | null,
    time: number, pan: number, { level = 0.2, size = 1, pitch = 1 } = {},
  ): void {
    const v = this.nextVariation(0.4);
    const end = time + 0.27 * size;
    const peak = level * v.gainMul;
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(114 * pitch * v.pitchMul, time);
    tone.frequency.exponentialRampToValueAtTime(36 * pitch, time + 0.18 * size);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.002);
    gain.gain.setValueAtTime(peak, time + 0.014 * size);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    tone.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan * 0.4, 0.03, reverb, this.sfxVolume);
    tone.start(time);
    tone.stop(end + 0.02);

    this.playPhoneBody(ctx, sfx, reverb, time, pan, {
      fromHz: 114 * pitch * v.pitchMul, toHz: 44 * pitch, glideSec: 0.18 * size, durationSec: 0.27 * size, level: peak * 1.1,
    });
    this.playFilteredNoise(ctx, sfx, time, 0.2 * size, 'lowpass', 1100 * pitch, 650, 0.6, peak * 2.6, pan, 0.06, reverb);
  }

  /** Phone speakers cannot play a deep tone. Its overtones, which they can, let the ear fill it in. */
  private playPhoneBody(
    ctx: AudioContext, sfx: AudioNode, reverb: AudioNode | null, time: number, pan: number,
    { fromHz, toHz, glideSec, durationSec, level }: {
      fromHz: number; toHz: number; glideSec: number; durationSec: number; level: number;
    },
  ): void {
    const end = time + durationSec;
    const overtones = ctx.createOscillator();
    const band = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    overtones.type = 'sawtooth';
    overtones.frequency.setValueAtTime(fromHz, time);
    overtones.frequency.exponentialRampToValueAtTime(toHz, time + glideSec);
    band.type = 'bandpass';
    band.Q.setValueAtTime(0.8, time);
    band.frequency.setValueAtTime(620, time);
    band.frequency.exponentialRampToValueAtTime(380, end);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    overtones.connect(band);
    band.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan, 0.05, reverb, this.sfxVolume);
    overtones.start(time);
    overtones.stop(end + 0.02);
  }

  playLaser(pan = 0): void {
    const audio = this.beginSfxEffect('laser', 340, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const share = this.claimBoom(now);
    this.playStripeRush(ctx, sfx, punch, reverb, now, pan, { level: 0.75 * share, size: 1.1 });
    // One to each side, as the two halves of the stripe leave
    this.playBoom(ctx, sfx, reverb, now, pan - 0.45, { level: 0.07 * share, size: 1.15, pitch: 1.12 });
    this.playBoom(ctx, sfx, reverb, now + 0.06, pan + 0.45, { level: 0.06 * share, size: 1.25 });
  }

  /** Three crackling neon lightning arcs jumping from side to side over three descending stereo booms. */
  playLightning(): void {
    const audio = this.beginSfxEffect('lightning', 420, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const share = this.claimBoom(now);
    this.playElectricArc(ctx, sfx, punch, reverb, this.getSfxNoteScale(), now, 3, share);
    // The final boom is centered in both channels and overlaps both earlier tails.
    this.playBoom(ctx, sfx, reverb, now, -0.5, { level: 0.052 * share, size: 0.65, pitch: 1.7 });
    this.playBoom(ctx, sfx, reverb, now + 0.07, 0.5, { level: 0.054 * share, size: 0.85, pitch: 1.35 });
    this.playBoom(ctx, sfx, reverb, now + 0.14, 0, { level: 0.036 * share, size: 1.05 });
  }

  /** A round candy blast: deep boom + crisp foil crackle + shockwave air burst + upper sparkle flare. */
  playExplosion(pan = 0, intensity = 1): void {
    const audio = this.beginSfxEffect('explosion', 430, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const share = this.claimBoom(now);
    const spec = computeExplosionLayerSpec(intensity, this.getSfxScale());
    this.duckMusic(0.66, 0.12, 0.36);

    this.playBoom(ctx, sfx, reverb, now, pan, { level: spec.boomLevel * share, size: spec.boomSize });
    this.playCrackleBurst(
      ctx,
      sfx,
      now + 0.004,
      spec.crackleDurationSec,
      spec.crackleHz,
      1.75,
      spec.crackleGain * share,
      pan,
      0.3,
      reverb,
    );
    this.playFilteredNoise(
      ctx,
      punch,
      now,
      0.22 * spec.clampedIntensity,
      'bandpass',
      spec.shockStartHz,
      spec.shockEndHz,
      1.15,
      spec.shockGain * share,
      pan,
      0.22,
      reverb,
    );
    this.playSugarScatter(ctx, sfx, reverb, now + 0.082, pan, 0.11 * share);
    this.playAcousticChime(ctx, sfx, reverb, spec.sparkleHz * SFX_NOTE_DROP, now + 0.018, 0.28, spec.sparkleGain * share, {
      pan: Math.max(-0.78, Math.min(0.78, -pan * 0.35)),
      reverb: 0.42,
      delay: 0.12,
      brightness: 1.15,
      woodKnock: false,
      pitchBend: 1.08,
    });
  }

  playColorBombCharge(duration = 0.5): void {
    const total = Math.max(0.35, duration);
    const audio = this.beginSfxEffect('color-bomb-charge', Math.round(total * 1000) + 80, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    this.duckMusic(0.4, total, 0.6);
    this.playElectricArc(ctx, sfx, punch, reverb, scale, now, 2);

    const freqs = [293.66, 392.0, 493.88, 587.33, 783.99, 987.77];
    const step = Math.min(0.052, (total * 0.5) / freqs.length);
    freqs.forEach((f, i) => {
      this.playFanfareNote(ctx, sfx, reverb, f * scale, now + i * step, 0.3, 0.068, {
        pan: ((i / (freqs.length - 1)) * 2 - 1) * 0.58,
        reverb: 0.44,
        delay: 0.14,
        brightness: 1.04,
        pitchBend: 1.08,
      });
    });

    // Air rushing in from both sides, louder and brighter until it goes off
    for (const side of [-0.7, 0.7]) this.playSwell(ctx, sfx, reverb, now, total, 1500, 0.36, side);

    const swellStart = now + Math.min(0.1, total * 0.2);
    const swellEnd = now + total;
    [-0.36, 0.36].forEach((spread, idx) => {
      const swell = ctx.createOscillator();
      const swellFilter = ctx.createBiquadFilter();
      const swellGain = ctx.createGain();
      swell.type = 'sawtooth';
      swell.frequency.setValueAtTime((idx === 0 ? 130.81 : 131.9) * scale, swellStart);
      swell.frequency.exponentialRampToValueAtTime((idx === 0 ? 392.0 : 395.2) * scale, swellEnd);

      swellFilter.type = 'lowpass';
      swellFilter.Q.setValueAtTime(2.8, swellStart);
      swellFilter.frequency.setValueAtTime(340, swellStart);
      swellFilter.frequency.exponentialRampToValueAtTime(1700, swellEnd);

      swellGain.gain.setValueAtTime(0.0001, swellStart);
      swellGain.gain.exponentialRampToValueAtTime(0.13, Math.max(swellStart + 0.02, swellEnd - 0.03));
      swellGain.gain.exponentialRampToValueAtTime(0.0001, swellEnd + 0.04);

      swell.connect(swellFilter);
      swellFilter.connect(swellGain);
      this.routeToBus(ctx, swellGain, sfx, spread, 0.38, reverb, this.sfxVolume);
      swell.start(swellStart);
      swell.stop(swellEnd + 0.06);
    });
  }

  playColorBombDetonate(): void {
    const audio = this.beginSfxEffect('color-bomb-detonate', 640, SFX_PRIORITY.SUPERNOVA);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    this.claimBoom(now);
    const scale = this.getSfxNoteScale();

    this.duckMusic(0.34, 0.42, 0.74);

    // The biggest boom, rolling sub tail, prismatic starburst crackle, and electric flash
    this.playBoom(ctx, sfx, reverb, now, 0, { level: 0.185, size: 1.9 });
    this.playBoom(ctx, sfx, reverb, now + 0.2, 0, { level: 0.115, size: 2.4, pitch: 0.9 });
    this.playCrackleBurst(ctx, sfx, now, 0.24, 5000, 1.9, 0.115, 0, 0.44, reverb);
    this.playElectricArc(ctx, sfx, punch, reverb, scale, now + 0.015, 2);
    this.playStereoChorusPad(ctx, sfx, reverb, [261.63 * scale, 392.0 * scale, 523.25 * scale, 659.25 * scale], now + 0.03, 0.68, 0.052);
    const waterfall = [392.0, 493.88, 587.33, 783.99, 880.0, 987.77, 1174.66, 1567.98];
    waterfall.forEach((f, idx) => {
      const t = now + idx * 0.022;
      this.playFanfareNote(ctx, sfx, reverb, f * scale, t, 0.42, 0.058, {
        pan: ((idx / (waterfall.length - 1)) * 2 - 1) * 0.72,
        reverb: 0.52,
        delay: 0.22,
        brightness: 1.15,
        woodKnock: false,
      });
    });
  }

  playFishLaunch(pan = 0): void {
    const audio = this.beginSfxEffect('fish-launch', 270, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const pitchScale = this.getSfxPitchScale() * 0.7;

    // Springy playful gummy-fish leap glide
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 * pitchScale, now);
    osc.frequency.exponentialRampToValueAtTime(760 * pitchScale, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(520 * pitchScale, now + 0.23);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.125, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan, 0.22, reverb, this.sfxVolume);
    osc.start(now);
    osc.stop(now + 0.26);

    [0, 0.062, 0.124].forEach((offset, idx) => {
      this.playBubblePop(
        ctx,
        sfx,
        reverb,
        (idx === 0 ? 420 : idx === 1 ? 580 : 780) * pitchScale,
        now + offset,
        0.095,
        Math.max(-0.65, Math.min(0.65, pan + (idx - 1) * 0.22)),
        0.22,
      );
    });
    // A light striped rush carries it off the board
    this.playStripeRush(ctx, sfx, punch, reverb, now, pan, { level: 1.3, size: 0.7, pitch: 1.25 });
  }

  playFishHop(pan = 0): void {
    const audio = this.beginSfxEffect('fish-hop', 180, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const pitchScale = this.getSfxPitchScale() * 0.7;

    // Bouncy droplet spring hop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 * pitchScale, now);
    osc.frequency.exponentialRampToValueAtTime(840 * pitchScale, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(620 * pitchScale, now + 0.17);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan, 0.18, reverb, this.sfxVolume);
    osc.start(now);
    osc.stop(now + 0.19);

    this.playBubblePop(ctx, sfx, reverb, 520 * pitchScale, now, 0.088, pan, 0.2);
    this.playBubblePop(ctx, sfx, reverb, 740 * pitchScale, now + 0.044, 0.078, pan, 0.18);
  }

  playFishImpact(pan = 0): void {
    const audio = this.beginSfxEffect('fish-impact', 210, SFX_PRIORITY.GAMEPLAY);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const pitchScale = this.getSfxPitchScale() * 0.7;

    this.playBubblePop(ctx, sfx, reverb, 640 * pitchScale, now, 0.125, pan, 0.26);
    this.playFilteredNoise(ctx, sfx, now, 0.14, 'bandpass', 2600, 920, 1.7, 0.09, pan, 0.26, reverb);
    this.playCrackleBurst(ctx, sfx, now + 0.006, 0.1, 3400, 1.9, 0.068, pan, 0.28, reverb);
    this.playAcousticChime(ctx, sfx, reverb, 783.99 * this.getSfxNoteScale(), now + 0.018, 0.18, 0.044, {
      pan: Math.max(-0.75, Math.min(0.75, pan + 0.14)),
      reverb: 0.34,
      brightness: 1.12,
      pitchBend: 1.12,
      woodKnock: false,
    });
  }

  /** Soft taps as the shuffled candies reach their new cells, from one corner of the board to the other. */
  private playShuffleLanding(ctx: AudioContext, sfx: AudioNode, reverb: AudioNode | null, now: number, level: number): void {
    const scale = this.getSfxNoteScale();
    [523.25, 659.25, 587.33, 783.99, 1046.5].forEach((hz, i) => {
      this.playMarimba(ctx, sfx, reverb, hz * scale, now + SHUFFLE_LAND_FROM + i * SHUFFLE_LAND_STEP, i === 4 ? 0.2 : 0.09,
        level * (i === 4 ? 1.25 : 1), -0.4 + i * 0.2, 0.2);
    });
  }

  playShuffle(): void {
    const audio = this.beginSfxEffect('shuffle', 700, SFX_PRIORITY.MATCH);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    // Velvet stereo candy-tumble sweep + wooden clatter beneath the ascending chimes
    this.playFilteredNoise(ctx, sfx, now, 0.34, 'bandpass', 780, 2900, 1.25, 0.078, -0.35, 0.24, reverb);
    this.playFilteredNoise(ctx, sfx, now + 0.2, 0.34, 'bandpass', 2600, 920, 1.35, 0.068, 0.35, 0.24, reverb);

    const notes = [329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99];
    notes.forEach((n, idx) => {
      const pan = ((idx / (notes.length - 1)) * 2 - 1) * 0.58;
      this.playAcousticChime(ctx, sfx, reverb, n * scale, now + idx * SHUFFLE_RUN_STEP, 0.16, 0.068, {
        pan,
        reverb: 0.28,
        delay: idx >= 4 ? 0.12 : 0,
        brightness: 1.0,
      });
      if (idx % 2 === 0) {
        this.playMarimba(ctx, sfx, reverb, n * scale, now + idx * SHUFFLE_RUN_STEP, 0.08, 0.044, pan, 0.14);
      }
    });
    this.playShuffleLanding(ctx, sfx, reverb, now, 0.062);
  }

  // --- Celebratory Fanfares, Fireworks, Rewards & Arcade Cues ---

  playSugarCrush(): void {
    const audio = this.beginSfxEffect('sugar-crush', 640, SFX_PRIORITY.FANFARE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.45);

    this.duckMusic(0.5, 0.42, 0.55);
    this.playCrackleBurst(ctx, sfx, now, 0.16, 4800, 2.0, 0.075, 0, 0.36, reverb);
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, n * scale, now + idx * 0.044, 0.4, 0.092, {
        pan: ((idx / (notes.length - 1)) * 2 - 1) * 0.58,
        reverb: 0.44,
        delay: 0.2,
        brightness: 1.1,
      });
    });
  }

  playVictory(): void {
    const audio = this.beginSfxEffect('victory', 1240, SFX_PRIORITY.FANFARE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();
    const fanfare = computeVictoryFanfareRecipe(scale);

    this.duckMusic(0.28, 0.88, 0.82);
    // Luminous Major-9th chorus bloom underneath a royal glockenspiel/bell anthem
    this.playStereoChorusPad(
      ctx,
      sfx,
      reverb,
      [261.63 * scale, 329.63 * scale, 392.0 * scale, 587.33 * scale],
      now + 0.1,
      1.12,
      0.07,
    );

    fanfare.forEach((note, idx) => {
      const t = now + note.offsetSec;
      const isFinal = idx === fanfare.length - 1;
      this.playFanfareNote(ctx, sfx, reverb, note.freqHz * SFX_NOTE_DROP, t, note.durationSec, note.gain, {
        pan: note.pan,
        reverb: isFinal ? 0.52 : 0.44,
        delay: isFinal ? 0.28 : note.sparkle ? 0.16 : 0.08,
        brightness: isFinal ? 1.18 : 1.08,
        fmBoost: isFinal ? 1.18 : 0.96,
      });
      if (note.timpani) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(Math.max(62, note.freqHz * 0.125), t);
        bOsc.frequency.exponentialRampToValueAtTime(Math.max(48, note.freqHz * 0.095), t + (isFinal ? 0.45 : 0.24));
        bGain.gain.setValueAtTime(0.0001, t);
        bGain.gain.linearRampToValueAtTime(isFinal ? 0.135 : 0.105, t + 0.012);
        bGain.gain.exponentialRampToValueAtTime(0.0001, t + (isFinal ? 0.78 : 0.34));
        bOsc.connect(bGain);
        this.routeToBus(ctx, bGain, punch, 0, 0.14, reverb, this.sfxVolume);
        bOsc.start(t);
        bOsc.stop(t + (isFinal ? 0.82 : 0.38));
      }
      if (note.sparkle && isFinal) {
        this.playAcousticChime(ctx, sfx, reverb, note.freqHz, t + 0.03, 0.74, 0.048, {
          pan: 0.32,
          reverb: 0.56,
          delay: 0.26,
          brightness: 1.24,
          woodKnock: false,
        });
      }
    });
    this.playCrackleBurst(ctx, sfx, now + 0.4, 0.26, 5200, 1.9, 0.082, 0, 0.48, reverb);
  }

  playDefeat(): void {
    const audio = this.beginSfxEffect('defeat', 680, SFX_PRIORITY.FANFARE);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const pitchScale = this.getSfxPitchScale();

    this.duckMusic(0.42, 0.5, 0.52);
    // Gentle sympathetic descending music-box sigh
    this.playStereoChorusPad(ctx, sfx, reverb, [220.0 * pitchScale, 261.63 * pitchScale, 329.63 * pitchScale], now + 0.04, 0.64, 0.042);
    const notes = [440.0, 392.0, 349.23, 261.63];
    notes.forEach((n, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, n * pitchScale, now + idx * 0.12, 0.42, 0.088, {
        pan: (1.5 - idx) * 0.16,
        reverb: 0.36,
        brightness: 0.62,
        pitchBend: 0.96,
        fmBoost: 0.58,
      });
    });
  }

  playReward(): void {
    const audio = this.beginSfxEffect('reward', 480, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.36);

    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, n * scale, now + idx * 0.05, 0.36, 0.094, {
        pan: ((idx / (notes.length - 1)) * 2 - 1) * 0.48,
        reverb: 0.42,
        delay: 0.15,
        brightness: 1.08,
      });
    });
  }

  playFeverOverdrive(): void {
    const audio = this.beginSfxEffect('fever-overdrive', 560, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.45);

    this.duckMusic(0.5, 0.38, 0.52);
    this.playStereoChorusPad(ctx, sfx, reverb, [293.66 * scale, 392.0 * scale, 587.33 * scale], now + 0.03, 0.56, 0.056);
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + i * 0.034, 0.42, 0.088, {
        pan: ((i / (notes.length - 1)) * 2 - 1) * 0.58,
        reverb: 0.48,
        delay: 0.18,
        brightness: 1.14,
        fmBoost: 1.1,
      });
    });
    this.playFilteredNoise(ctx, sfx, now, 0.22, 'bandpass', 1800, 5200, 1.4, 0.058, 0, 0.36, reverb);
  }

  playStarEarned(starNum: number): void {
    const audio = this.beginSfxEffect('star-earned', 500, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, (starNum >= 3 ? 130.81 : 98) * this.getSfxScale(), now, 0.36);

    const chord =
      starNum >= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : starNum === 2
          ? [440.0, 587.33, 783.99, 987.77]
          : [392.0, 493.88, 587.33];
    this.playStereoChorusPad(ctx, sfx, reverb, chord.slice(0, 3).map((hz) => hz * scale), now + 0.02, 0.48, 0.042);
    chord.forEach((freq, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + idx * 0.042, 0.38, 0.092, {
        pan: ((idx / Math.max(1, chord.length - 1)) * 2 - 1) * 0.44,
        reverb: 0.44,
        delay: 0.18,
        brightness: 1.1,
      });
    });
  }

  playWheelTick(pitchStep = 0): void {
    const audio = this.beginSfxEffect('wheel-tick', 56, SFX_PRIORITY.AMBIENT);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const spec = computeUiFoleySpec('wheel-tick', this.getSfxPitchScale(), pitchStep);
    const pan = (pitchStep % 2 === 0 ? -1 : 1) * 0.14;

    // Crisp wooden/lacquer carnival-flap clack
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(spec.bodyStartHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(160, spec.bodyEndHz), now + spec.bodyDurationSec);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(spec.bodyGain, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.bodyDurationSec + 0.008);
    osc.connect(gain);
    this.routeToBus(ctx, gain, sfx, pan, spec.reverb, reverb, this.sfxVolume);
    osc.start(now);
    osc.stop(now + spec.bodyDurationSec + 0.018);
    this.playFilteredNoise(ctx, sfx, now, 0.01, 'bandpass', spec.snapStartHz, spec.snapEndHz, 3.1, spec.snapGain, pan, 0.05, reverb);
  }

  playQuestComplete(): void {
    const audio = this.beginSfxEffect('quest-complete', 450, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.36);

    const notes = [392.0, 493.88, 587.33, 783.99, 1174.66];
    notes.forEach((freq, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, freq * scale, now + idx * 0.046, 0.36, 0.09, {
        pan: (idx - 2) * 0.22,
        reverb: 0.42,
        delay: 0.14,
        brightness: 1.08,
      });
    });
  }

  playCountdownTick(secondsLeft: number): void {
    const audio = this.beginSfxEffect('countdown-tick', 110, SFX_PRIORITY.TICK);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const urgent = secondsLeft <= 3;
    const pitchScale = this.getSfxPitchScale();

    const baseFreq = (urgent ? 783.99 : 587.33) * pitchScale * SFX_NOTE_DROP;
    this.playAcousticChime(ctx, sfx, reverb, baseFreq, now, 0.088, urgent ? 0.105 : 0.074, {
      reverb: 0.18,
      brightness: urgent ? 1.08 : 0.88,
      pitchBend: urgent ? 1.08 : 0.94,
    });
    // A wooden clock tick that a small speaker carries over the music
    this.playMarimba(ctx, sfx, reverb, baseFreq * 2, now, 0.07, urgent ? 0.09 : 0.1, 0, 0.12);
    if (urgent) {
      const pulse = ctx.createOscillator();
      const pGain = ctx.createGain();
      pulse.type = 'sine';
      pulse.frequency.setValueAtTime(145, now);
      pulse.frequency.exponentialRampToValueAtTime(72, now + 0.07);
      pGain.gain.setValueAtTime(0.0001, now);
      pGain.gain.linearRampToValueAtTime(0.078, now + 0.005);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      pulse.connect(pGain);
      this.routeToBus(ctx, pGain, punch, 0, 0.05, reverb, this.sfxVolume);
      pulse.start(now);
      pulse.stop(now + 0.095);
    }
  }

  playTimeBonus(): void {
    const audio = this.beginSfxEffect('time-bonus', 260, SFX_PRIORITY.BOOST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.24);

    [587.33, 783.99, 987.77].forEach((freq, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + idx * 0.036, 0.24, 0.078, {
        pan: (idx - 1) * 0.26,
        reverb: 0.34,
        brightness: 1.06,
      });
    });
  }

  playClutchTimeBonus(): void {
    const audio = this.beginSfxEffect('clutch-time-bonus', 320, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 110 * this.getSfxScale(), now, 0.26);

    [659.25, 880.0, 1046.5, 1318.51].forEach((freq, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + idx * 0.032, 0.26, 0.082, {
        pan: (idx - 1.5) * 0.22,
        reverb: 0.38,
        delay: 0.14,
        brightness: 1.12,
        woodKnock: false,
      });
    });
  }

  playWaveAdvance(wave: number): void {
    const audio = this.beginSfxEffect('rush-wave-up', 420, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const pitchLift = Math.pow(2, Math.min(5, Math.max(0, wave - 2)) / 12);
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * pitchLift * this.getSfxScale(), now, 0.34);

    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, idx) => {
      this.playFmMallet(
        ctx,
        sfx,
        reverb,
        freq * pitchLift * scale,
        now + idx * 0.042,
        0.3,
        0.08,
        {
          pan: (idx - 2) * 0.18,
          reverb: 0.42,
          delay: 0.14,
          brightness: 1.08,
          woodKnock: false,
        },
      );
    });
  }

  playUfoSwoop(): void {
    const audio = this.beginSfxEffect('ufo-swoop', 850, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const pitchScale = this.getSfxPitchScale() * 0.6;

    this.duckMusic(0.6, 0.68, 0.42);

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320 * pitchScale, now);
    osc.frequency.exponentialRampToValueAtTime(780 * pitchScale, now + 0.36);
    osc.frequency.exponentialRampToValueAtTime(420 * pitchScale, now + 0.78);

    harm.type = 'sine';
    harm.frequency.setValueAtTime(640 * pitchScale, now);
    harm.frequency.exponentialRampToValueAtTime(1560 * pitchScale, now + 0.36);
    harm.frequency.exponentialRampToValueAtTime(840 * pitchScale, now + 0.78);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(10.5, now);
    lfoGain.gain.setValueAtTime(20, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfoGain.connect(harm.frequency);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    harmGain.gain.setValueAtTime(0.0001, now);
    harmGain.gain.linearRampToValueAtTime(0.032, now + 0.08);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    osc.connect(gain);
    harm.connect(harmGain);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(-0.68, now);
      panner.pan.linearRampToValueAtTime(0.68, now + 0.8);
      gain.connect(panner);
      harmGain.connect(panner);
      panner.connect(sfx);
      if (reverb) {
        const wet = ctx.createGain();
        wet.gain.setValueAtTime(0.32 * this.sfxVolume, now);
        panner.connect(wet);
        wet.connect(reverb);
      }
    } else {
      gain.connect(sfx);
      harmGain.connect(sfx);
    }

    osc.start(now);
    harm.start(now);
    lfo.start(now);
    osc.stop(now + 0.85);
    harm.stop(now + 0.85);
    lfo.stop(now + 0.85);

    // Subtle stereo air-rush following the flying saucer across the board
    this.playFilteredNoise(ctx, sfx, now, 0.42, 'bandpass', 480, 1950, 1.3, 0.056, -0.45, 0.28, reverb);
    this.playFilteredNoise(ctx, sfx, now + 0.34, 0.46, 'bandpass', 1950, 520, 1.25, 0.052, 0.45, 0.3, reverb);
  }

  playUfoBeam(pan = 0): void {
    const audio = this.beginSfxEffect('ufo-beam', 260, SFX_PRIORITY.BOOST);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    this.playFilteredNoise(ctx, sfx, now, 0.16, 'bandpass', 3200, 980, 2.2, 0.058, pan, 0.28, reverb);
    this.playCrackleBurst(ctx, sfx, now + 0.01, 0.11, 4600, 2.4, 0.048, pan, 0.32, reverb);
    [493.88, 659.25, 880.0].forEach((freq, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + idx * 0.026, 0.22, 0.076, {
        pan,
        reverb: 0.36,
        delay: 0.12,
        brightness: 1.12,
        pitchBend: 1.1,
        woodKnock: false,
      });
    });
  }

  playMysteryPop(pan = 0): void {
    const audio = this.beginSfxEffect('mystery-pop', 380, SFX_PRIORITY.MATCH);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    this.playBubblePop(ctx, sfx, reverb, 520 * scale, now, 0.11, pan, 0.22);
    this.playCrackleBurst(ctx, sfx, now + 0.01, 0.09, 4400, 2.0, 0.078, pan, 0.28, reverb);
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, freq * scale, now + 0.014 + idx * 0.028, 0.28, 0.078, {
        pan: Math.max(-0.68, Math.min(0.68, pan + (idx - 2.5) * 0.16)),
        reverb: 0.42,
        brightness: 1.08,
        woodKnock: false,
      });
    });
  }

  playMascotChirp(mascotIdx = 0): void {
    const audio = this.beginSfxEffect('mascot-chirp', 220, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    const baseList = [440.0, 392.0, 523.25, 587.33];
    const base = baseList[Math.abs(mascotIdx) % baseList.length] * scale;
    [base, base * 1.25, base * 1.5].forEach((freq, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, freq, now + idx * 0.036, 0.14, 0.07, {
        pan: (idx - 1) * 0.2,
        reverb: 0.26,
        brightness: 1.0,
        pitchBend: 1.07,
        woodKnock: false,
      });
    });
  }

  /**
   * Sparkling stereo glockenspiel-harp flourish on high chain cascades (3x+).
   */
  playCascadeMilestone(cascade: number, pan = 0): void {
    if (cascade < 3) return;
    this.pulseCascadeEnergy(cascade);
    const audio = this.beginSfxEffect('cascade-milestone', 480, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    const spec = computeCascadeMilestoneSpec(cascade);

    // A second boom answers the match, bigger as the chain grows
    this.playBoom(ctx, sfx, reverb, now + 0.14, -pan * 0.5, {
      level: spec.boomLevel,
      size: spec.boomSize,
      pitch: boomPitch(cascade + 1),
    });

    if (spec.crackleGain > 0) {
      this.playCrackleBurst(ctx, sfx, now + 0.13, 0.14, 4200 + Math.min(1800, cascade * 180), 2.0, spec.crackleGain, pan, spec.reverb, reverb);
    }
    if (spec.chorusGain > 0) {
      this.playStereoChorusPad(ctx, sfx, reverb, [261.63 * scale, 392.0 * scale, 523.25 * scale], now + 0.14, 0.44, spec.chorusGain);
    }

    const startIdx = Math.min(5, Math.max(0, cascade - 2));
    for (let i = 0; i < spec.noteCount; i++) {
      const freq =
        DIATONIC_CASCADE_LADDER[Math.min(DIATONIC_CASCADE_LADDER.length - 1, startIdx + i * 2)] *
        scale;
      const spread = spec.noteCount > 1 ? ((i / (spec.noteCount - 1)) * 2 - 1) * 0.58 : 0;
      this.playFmMallet(ctx, sfx, reverb, freq * 2, now + 0.15 + i * 0.042, 0.34, spec.noteGain, {
        pan: Math.max(-0.8, Math.min(0.8, pan * 0.4 + spread)),
        reverb: spec.reverb,
        delay: spec.delay,
        brightness: 1.14,
        woodKnock: false,
      });
    }
  }

  /**
   * Tailored tactile material foley when activating each of the shop boosters.
   */
  playBoosterUse(boosterId: string, pan = 0): void {
    if (boosterId === 'candy-ufo' || boosterId === 'candyUfo') {
      this.playUfoSwoop();
      return;
    }
    const audio = this.beginSfxEffect('booster-use', 460, SFX_PRIORITY.MATCH);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    if (boosterId === 'lollipop' || boosterId === 'hammer') {
      // The swing, then a woody thwack and candy shatter as the mallet lands
      const hit = now + HAMMER_STRIKE_DELAY;
      this.playSwell(ctx, sfx, reverb, now, HAMMER_STRIKE_DELAY, 1180, 0.32, pan);
      this.playBoom(ctx, sfx, reverb, hit, pan, { level: 0.14, size: 0.85 });
      this.playFilteredNoise(ctx, punch, hit, 0.045, 'bandpass', 1800, 620, 2.0, 0.11, pan, 0.18, reverb);
      this.playMarimba(ctx, sfx, reverb, 392.0 * scale, hit, 0.15, 0.088, pan, 0.18);
      this.playCrackleBurst(ctx, sfx, hit + 0.004, 0.14, 3900, 1.9, 0.13, pan, 0.24, reverb);
      return;
    }

    if (boosterId === 'striped-brush' || boosterId === 'stripeBrush') {
      // Silky glaze paint-brush swish + light stripe micro-rush + sparkling triad
      this.playFilteredNoise(ctx, sfx, now, 0.17, 'bandpass', 1400, 4400, 1.7, 0.078, pan, 0.26, reverb);
      this.playStripeRush(ctx, sfx, punch, reverb, now + 0.02, pan, { level: 0.44, size: 0.58, pitch: 1.18 });
      [523.25, 783.99, 987.77].forEach((f, idx) => {
        this.playFmMallet(ctx, sfx, reverb, f * scale, now + idx * 0.03, 0.24, 0.072, {
          pan: Math.max(-0.6, Math.min(0.6, pan + (idx - 1) * 0.2)),
          reverb: 0.34,
          delay: 0.12,
          brightness: 1.1,
        });
      });
      return;
    }

    if (boosterId === 'free-swap') {
      // Magical twin-chime teleport swoosh + glossy twin bubble pops
      this.playFilteredNoise(ctx, sfx, now, 0.12, 'bandpass', 1800, 3800, 2.0, 0.052, pan, 0.24, reverb);
      this.playBubblePop(ctx, sfx, reverb, 480 * scale, now, 0.072, pan - 0.18, 0.22);
      this.playBubblePop(ctx, sfx, reverb, 720 * scale, now + 0.038, 0.068, pan + 0.18, 0.24);
      [440.0, 659.25].forEach((f, idx) => {
        this.playAcousticChime(ctx, sfx, reverb, f * scale, now + idx * 0.038, 0.2, 0.076, {
          pan: idx === 0 ? -0.25 : 0.25,
          reverb: 0.32,
          delay: 0.1,
          brightness: 1.08,
          pitchBend: 1.09,
          woodKnock: false,
        });
      });
      return;
    }

    // color-bomb / extra-moves radiant triad
    [392.0, 587.33, 783.99, 1174.66].forEach((f, idx) => {
      this.playFmMallet(ctx, sfx, reverb, f * scale, now + idx * 0.034, 0.3, 0.078, {
        pan: ((idx / 3) * 2 - 1) * 0.45,
        reverb: 0.4,
        brightness: 1.08,
      });
    });
  }

  playTargetComplete(): void {
    const audio = this.beginSfxEffect('target-complete', 420, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 130.81 * this.getSfxScale(), now, 0.34);

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playFanfareNote(ctx, sfx, reverb, f * scale, now + idx * 0.042, 0.36, 0.088, {
        pan: ((idx / (notes.length - 1)) * 2 - 1) * 0.42,
        reverb: 0.44,
        delay: 0.16,
        brightness: 1.1,
        woodKnock: false,
      });
    });
  }

  playStarUnlock(starCount: 1 | 2 | 3): void {
    const audio = this.beginSfxEffect('star-unlock', 360, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 130.81 * this.getSfxScale(), now, 0.34);
    const chord = computeStarMilestoneChord(starCount);

    chord.notesHz.forEach((hz, idx) => {
      const spread = chord.notesHz.length > 1 ? ((idx / (chord.notesHz.length - 1)) * 2 - 1) * 0.44 : 0;
      this.playFanfareNote(ctx, sfx, reverb, hz * scale, now + idx * 0.04, 0.34, chord.gain, {
        pan: spread,
        reverb: 0.44,
        delay: 0.16,
        brightness: chord.brightness,
        woodKnock: false,
      });
    });
  }

  playObjectiveSpotlight(): void {
    const audio = this.beginSfxEffect('objective-spotlight', 140, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    this.playAcousticChime(ctx, sfx, reverb, 587.33 * scale, now, 0.15, 0.062, {
      pan: -0.1,
      reverb: 0.28,
      brightness: 1.0,
      woodKnock: false,
    });
    this.playAcousticChime(ctx, sfx, reverb, 880.0 * scale, now + 0.034, 0.19, 0.058, {
      pan: 0.1,
      reverb: 0.34,
      brightness: 1.08,
      woodKnock: false,
    });
  }

  playLowMovesTick(movesLeft: number): void {
    if (movesLeft <= 0 || movesLeft > 5) return;
    const audio = this.beginSfxEffect('low-moves-tick', 155, SFX_PRIORITY.TICK);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();
    const urgency = (6 - movesLeft) / 5;
    const baseHz = (420 + urgency * 160) * scale;

    // Warm heartbeat sub-thump + taut glass tick urgency cue
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(118 + urgency * 28, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.042 + urgency * 0.026, now + 0.004);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    thump.connect(tGain);
    this.routeToBus(ctx, tGain, punch, 0, 0.05, reverb, this.sfxVolume);
    thump.start(now);
    thump.stop(now + 0.105);

    this.playAcousticChime(ctx, sfx, reverb, baseHz, now, 0.1, 0.048 + urgency * 0.02, {
      pan: 0,
      reverb: 0.18,
      brightness: 0.88 + urgency * 0.22,
      woodKnock: true,
    });
  }

  /**
   * Celebratory firework pop + crackle shower + golden glockenspiel sparkle burst.
   */
  playVictoryFireworkBurst(intensityRaw = 1, panRaw = 0): void {
    const audio = this.beginSfxEffect('victory-firework', 155, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    const intensity = Number.isFinite(intensityRaw) ? Math.max(0.5, Math.min(1.5, intensityRaw)) : 1;
    const pan = Number.isFinite(panRaw) ? Math.max(-0.75, Math.min(0.75, panRaw)) : 0;

    // Crisp pyrotechnic launch fizz, burst pop, and sparkling crackle shower
    this.playFilteredNoise(ctx, sfx, now, 0.06, 'bandpass', 1200, 4400, 2.4, 0.042 * intensity, pan, 0.28, reverb);
    this.playBubblePop(ctx, sfx, reverb, 240 * scale, now, 0.078 * intensity, pan, 0.36);
    this.playCrackleBurst(ctx, sfx, now + 0.015, 0.15, 5200, 1.8, 0.076 * intensity, pan, 0.46, reverb);

    // Golden glockenspiel cascade
    const sparkleNotes = [659.25, 783.99, 987.77, 1318.51];
    sparkleNotes.forEach((hz, idx) => {
      const jitterPan = Math.max(-0.85, Math.min(0.85, pan + (idx - 1.5) * 0.18));
      this.playAcousticChime(
        ctx,
        sfx,
        reverb,
        hz * scale,
        now + 0.02 + idx * 0.03,
        0.26,
        (0.056 - idx * 0.005) * intensity,
        {
          pan: jitterPan,
          reverb: 0.54,
          delay: 0.14,
          brightness: 1.15,
          woodKnock: false,
        },
      );
    });
  }

  playFeverReady(): void {
    const audio = this.beginSfxEffect('fever-ready', 420, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playBassNote(ctx, punch, reverb, 98 * this.getSfxScale(), now, 0.34);
    this.playFilteredNoise(ctx, sfx, now, 0.2, 'bandpass', 920, 4800, 1.6, 0.068, 0, 0.36, reverb);
    const notes = [493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((hz, idx) => {
      const pan = ((idx / (notes.length - 1)) * 2 - 1) * 0.48;
      this.playFanfareNote(ctx, sfx, reverb, hz * scale, now + idx * 0.036, 0.34, 0.082, {
        pan,
        reverb: 0.46,
        delay: 0.16,
        brightness: 1.12,
        woodKnock: idx === 0,
      });
    });
  }

  playSwapQueued(col = 3, cols = 7): void {
    const audio = this.beginSfxEffect('swap-queued', 115, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const spec = computeUiFoleySpec('swap-queued', this.getSfxScale());
    const pan = colToStereoPan(col, cols);
    this.playFmMallet(ctx, sfx, reverb, spec.bodyStartHz * SFX_NOTE_DROP, now, spec.bodyDurationSec + 0.028, spec.bodyGain, {
      pan,
      reverb: spec.reverb,
      brightness: 0.96,
      woodKnock: true,
      fmBoost: 0.72,
    });
    this.playFmMallet(ctx, sfx, reverb, spec.releaseHz * SFX_NOTE_DROP, now + spec.releaseDelaySec, 0.095, spec.releaseGain, {
      pan,
      reverb: spec.reverb + 0.05,
      brightness: 1.06,
      woodKnock: false,
      fmBoost: 0.78,
    });
  }

  // Sound only follows player input. The looping glove demonstration stays silent.
  playPracticeCue(cue: 'pickup' | 'retry' | 'land', pan: number, targetPan = pan): void {
    const landed = cue === 'land';
    if (!landed && !this.clickSwapSfxEnabled) return;
    const audio = this.beginSfxEffect(
      `practice-${cue}`,
      landed ? 340 : cue === 'retry' ? 300 : 160,
      landed ? SFX_PRIORITY.MATCH : SFX_PRIORITY.GAMEPLAY,
      landed ? 'matches' : 'ui',
    );
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();
    const noteScale = this.getSfxNoteScale();
    if (cue === 'retry') {
      // A soft falling third points back to the starting candy.
      this.playAcousticChime(ctx, sfx, reverb, 329.63 * scale, now, 0.14, 0.075, {
        pan, brightness: 0.72, reverb: 0.1, woodKnock: true,
      });
      this.playAcousticChime(ctx, sfx, reverb, 261.63 * scale, now + 0.095, 0.2, 0.072, {
        pan: targetPan, brightness: 0.84, reverb: 0.14,
      });
      return;
    }
    this.playBubblePop(ctx, sfx, reverb, (landed ? 523.25 : 392) * noteScale, now, 0.09, pan, 0.12);
    this.playAcousticChime(ctx, sfx, reverb, (landed ? 784 : 523.25) * noteScale,
      now + 0.026, landed ? 0.31 : 0.13, landed ? 0.085 : 0.055, {
        pan, brightness: 1.04, reverb: landed ? 0.28 : 0.12, woodKnock: landed,
      });
  }

  playPracticeStepComplete(final = false): void {
    const audio = this.beginSfxEffect('practice-step', final ? 900 : 460,
      SFX_PRIORITY.MILESTONE, 'fanfares');
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    const notes = final ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [392, 523.25, 659.25];
    notes.forEach((hz, idx) => {
      const resolve = final && idx === notes.length - 1;
      const start = now + idx * 0.078 + (resolve ? 0.055 : 0);
      const pan = resolve ? 0 : (idx / (notes.length - 1) - 0.5) * 0.72;
      this.playAcousticChime(ctx, sfx, reverb, hz * scale, start, resolve ? 0.52 : 0.3, 0.078, {
        pan, reverb: 0.34, brightness: 1.04, woodKnock: idx === 0,
      });
      if (resolve) {
        this.playAcousticChime(ctx, sfx, reverb, 261.63 * this.getSfxScale(), start, 0.5, 0.068, {
          pan, brightness: 0.78, subWarmth: true,
        });
      }
    });
  }

  /**
   * Plays a crisp tactile UI & swap showcase (button tap -> candy pick -> stereo swap -> bubble pop -> landing thud).
   */
  playUiPreviewDemo(): void {
    if (this.muted) return;
    const audio = this.beginSfxEffect('ui-demo', 630, SFX_PRIORITY.UI);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    const click = computeUiFoleySpec('click', this.getSfxPitchScale());

    // 1. Crisp button tap
    this.playFilteredNoise(ctx, sfx, now, 0.013, 'bandpass', click.snapStartHz, click.snapEndHz, 2.6, click.snapGain, -0.35, 0.06, reverb);
    this.playAcousticChime(ctx, sfx, reverb, click.bodyStartHz, now, 0.045, click.bodyGain, {
      pan: -0.35,
      reverb: 0.1,
      brightness: 0.94,
      pitchBend: 0.72,
      woodKnock: false,
    });

    // 2. Jelly-drop candy pickup
    this.playBubblePop(ctx, sfx, reverb, 440 * scale, now + 0.1, 0.095, -0.18, 0.14);

    // 3. The same two glides and landing as a board swap
    this.playSwapGesture(ctx, sfx, reverb, now + 0.2, 0);

    // 4. Tactile candy settle thud + chime
    this.playBubblePop(ctx, sfx, reverb, 587.33 * scale, now + 0.44, 0.088, 0.28, 0.16);
    this.playAcousticChime(ctx, sfx, reverb, 783.99 * scale, now + 0.47, 0.14, 0.048, {
      pan: 0.32,
      reverb: 0.24,
      brightness: 1.05,
      woodKnock: true,
    });
  }

  /**
   * Plays an escalating 4-step world-timbre match-cascade showcase so players in the Audio Studio
   * can instantly audition their active Sound Profile, World Timbre, SFX mix, and stereo delay depth.
   */
  playCascadePreviewDemo(): void {
    if (this.muted) return;
    const audio = this.beginSfxEffect('cascade-demo', 820, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();

    this.pulseCascadeEnergy(4);
    [1, 2, 3, 4].forEach((cascade, idx) => {
      const t = now + idx * 0.145;
      const pan = ((idx / 3) * 2 - 1) * 0.52;
      const harmonic = computeCascadeHarmonicProfile(cascade, scale);
      this.playBoom(ctx, sfx, reverb, t, pan, { level: 0.06, pitch: boomPitch(cascade) });
      this.playSugarScatter(ctx, sfx, reverb, t + 0.06, pan, 0.06 + idx * 0.01);
      this.playFmMallet(ctx, sfx, reverb, harmonic.rootFreq, t + 0.014, 0.3, 0.102, {
        pan,
        reverb: harmonic.reverbSend,
        delay: idx >= 1 ? 0.14 + idx * 0.04 : 0,
        brightness: 0.94 + idx * 0.06,
        fmBoost: 0.95 + idx * 0.1,
      });
      if (idx >= 2) {
        this.playFmMallet(ctx, sfx, reverb, harmonic.shimmerFreq, t + 0.04, 0.38, 0.062, {
          pan: -pan * 0.65,
          reverb: 0.48,
          delay: 0.22,
          brightness: 1.12,
          woodKnock: false,
        });
      }
    });
  }

  /**
   * Plays a crisp 3-material obstacle foley sampler (sparkling ice -> snappy chocolate -> bouncy jelly).
   */
  playObstaclePreviewDemo(): void {
    if (this.muted) return;
    const audio = this.beginSfxEffect('obstacle-demo', 680, SFX_PRIORITY.MILESTONE);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    this.playModalResonator(ctx, sfx, punch, reverb, 'ice', 0, -0.35, now);
    this.playModalResonator(ctx, sfx, punch, reverb, 'chocolate', 1, 0, now + 0.18);
    this.playModalResonator(ctx, sfx, punch, reverb, 'soda', 0, 0.35, now + 0.36);
  }

  /**
   * Plays a punchy 2-stage special blast showcase (striped blast, then a wrapped candy explosion).
   */
  playBlastPreviewDemo(): void {
    if (this.muted) return;
    const audio = this.beginSfxEffect('blast-demo', 560, SFX_PRIORITY.BLAST);
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    this.playStripeRush(ctx, sfx, punch, reverb, now, 0, { level: 1.4, size: 1.1 });
    this.playBoom(ctx, sfx, reverb, now, -0.45, { level: 0.14, size: 1.15, pitch: 1.12 });
    this.playBoom(ctx, sfx, reverb, now + 0.06, 0.45, { level: 0.12, size: 1.25 });
    this.playBoom(ctx, sfx, reverb, now + 0.3, 0, { level: 0.16, size: 1.45 });
  }

  /** Punchy thud + licorice-shield metallic ring & crack when player matches damage the Licorice King Boss. */
  playBossHit(heavy = false): void {
    const audio = this.beginSfxEffect('boss-hit', heavy ? 160 : 95, heavy ? SFX_PRIORITY.BLAST : SFX_PRIORITY.MATCH, 'specials');
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((heavy ? 215 : 175) * scale, now);
    osc.frequency.exponentialRampToValueAtTime(48 * scale, now + (heavy ? 0.24 : 0.15));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.25 : 0.17, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.26 : 0.17));
    osc.connect(gain);
    this.routeToBus(ctx, gain, punch, 0, 0.14, reverb, this.sfxVolume);
    osc.start(now);
    osc.stop(now + 0.28);
    if (!heavy) {
      this.playPhoneBody(ctx, sfx, reverb, now, 0, {
        fromHz: 480 * scale, toHz: 260 * scale, glideSec: 0.12, durationSec: 0.17, level: 0.42,
      });
    }
    this.playCrackleBurst(ctx, sfx, now + 0.008, heavy ? 0.14 : 0.09, 3200, 1.5, heavy ? 0.135 : 0.088, 0, 0.24, reverb);
    this.playAcousticChime(ctx, sfx, reverb, (heavy ? 311.13 : 261.63) * scale, now + 0.01, heavy ? 0.22 : 0.14, heavy ? 0.068 : 0.044, {
      pan: heavy ? -0.18 : 0,
      reverb: 0.28,
      brightness: 1.18,
      pitchBend: 0.94,
      woodKnock: false,
    });
    if (heavy) {
      this.playBoom(ctx, sfx, reverb, now, 0, { level: 0.12, size: 1.1, pitch: 0.85 });
    }
  }

  /** Menacing low licorice-rumble + descending sweep + metallic cage snap when Licorice King casts Licorice Curse. */
  playBossAttack(): void {
    const audio = this.beginSfxEffect('boss-attack', 290, SFX_PRIORITY.BLAST, 'specials');
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(145 * scale, now);
    sub.frequency.exponentialRampToValueAtTime(42 * scale, now + 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(560, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.34);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    sub.connect(lp);
    lp.connect(subGain);
    this.routeToBus(ctx, subGain, punch, 0, 0.28, reverb, this.sfxVolume);
    sub.start(now);
    sub.stop(now + 0.38);

    // Stereo dark-whoosh sweep & metallic licorice-cage snap
    this.playFilteredNoise(ctx, sfx, now, 0.22, 'bandpass', 1800, 320, 1.4, 0.105, 0, 0.28, reverb);
    this.playCrackleBurst(ctx, sfx, now + 0.09, 0.14, 2100, 2.2, 0.14, -0.28, 0.28, reverb);
    this.playCrackleBurst(ctx, sfx, now + 0.17, 0.13, 2600, 2.4, 0.125, 0.28, 0.28, reverb);
    this.playAcousticChime(ctx, sfx, reverb, 233.08 * scale, now + 0.1, 0.22, 0.052, {
      pan: -0.24,
      reverb: 0.3,
      brightness: 1.15,
      pitchBend: 0.9,
      woodKnock: false,
    });
  }

  /** Playful dual-chirp mechanical synth cue with servo micro-click signaling Gummi Bot's turn in VS Duel mode. */
  playBotTurn(): void {
    const audio = this.beginSfxEffect('bot-turn', 180, SFX_PRIORITY.UI, 'ui');
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playFilteredNoise(ctx, sfx, now, 0.018, 'bandpass', 3200, 1800, 3.0, 0.044, -0.14, 0.14, reverb);
    [440, 587.33].forEach((hz, idx) => {
      const start = now + idx * 0.075;
      this.playAcousticChime(ctx, sfx, reverb, hz * scale, start, 0.15, 0.068, {
        pan: idx === 0 ? -0.18 : 0.18,
        reverb: 0.2,
        brightness: 1.1,
        pitchBend: 1.06,
      });
    });
  }

  /** Dramatic low brass swell + roar + dissonant crystal chord when Licorice King enters Enraged Phase. */
  playBossEnrage(): void {
    const audio = this.beginSfxEffect('boss-enrage', 520, SFX_PRIORITY.FANFARE, 'fanfares');
    if (!audio) return;
    const { ctx, sfx, punch, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxScale();

    [-0.008, 0.008].forEach((detune, idx) => {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(98 * scale * (1 + detune), now);
      sub.frequency.exponentialRampToValueAtTime(146.83 * scale * (1 + detune), now + 0.18);
      sub.frequency.exponentialRampToValueAtTime(65.4 * scale * (1 + detune), now + 0.56);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(720, now);
      lp.frequency.exponentialRampToValueAtTime(210, now + 0.56);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
      sub.connect(lp);
      lp.connect(subGain);
      this.routeToBus(ctx, subGain, punch, idx === 0 ? -0.32 : 0.32, 0.36, reverb, this.sfxVolume);
      sub.start(now);
      sub.stop(now + 0.6);
    });

    this.playCrackleBurst(ctx, sfx, now + 0.02, 0.28, 2200, 1.5, 0.115, 0, 0.36, reverb);
    [311.13, 466.16, 622.25].forEach((hz, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, hz * scale, now + 0.05 + idx * 0.06, 0.36, 0.08, {
        pan: (idx - 1) * 0.28,
        reverb: 0.4,
        delay: 0.14,
        brightness: 1.25,
      });
    });
  }

  /** Airy pentatonic harp glissando with gentle wind-chime breeze for serene free shuffles in Zen Sugar Garden. */
  playZenShuffle(): void {
    const audio = this.beginSfxEffect('zen-shuffle', 700, SFX_PRIORITY.GAMEPLAY, 'ui');
    if (!audio) return;
    const { ctx, sfx, reverb } = audio;
    const now = ctx.currentTime;
    const scale = this.getSfxNoteScale();
    this.playFilteredNoise(ctx, sfx, now, 0.36, 'bandpass', 1100, 3200, 1.1, 0.036, -0.25, 0.42, reverb);
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    pentatonic.forEach((hz, idx) => {
      this.playAcousticChime(ctx, sfx, reverb, hz * scale, now + idx * SHUFFLE_RUN_STEP * 1.3, 0.3, 0.058, {
        pan: -0.35 + idx * 0.14,
        reverb: 0.46,
        delay: idx >= 3 ? 0.16 : 0,
        brightness: 0.96,
      });
    });
    this.playShuffleLanding(ctx, sfx, reverb, now, 0.04);
  }
}

export interface StarMilestoneChord {
  starCount: 1 | 2 | 3;
  notesHz: number[];
  brightness: number;
  gain: number;
}

/**
 * Pure radiant glockenspiel chord profile for mid-level 1★, 2★, and 3★ threshold fanfare chimes.
 */
export function computeStarMilestoneChord(starCount: 1 | 2 | 3): StarMilestoneChord {
  if (starCount === 1) {
    return {
      starCount: 1,
      notesHz: [523.25, 659.25, 783.99],
      brightness: 0.94,
      gain: 0.076,
    };
  }
  if (starCount === 2) {
    return {
      starCount: 2,
      notesHz: [587.33, 783.99, 987.77, 1174.66],
      brightness: 1.06,
      gain: 0.084,
    };
  }
  return {
    starCount: 3,
    notesHz: [659.25, 783.99, 987.77, 1174.66, 1567.98],
    brightness: 1.18,
    gain: 0.094,
  };
}

export const soundEngine = new SoundEngine();

