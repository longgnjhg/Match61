/**
 * Puts a run in progress aside so it survives the page going away.
 *
 * Held: the web checkout leaves the page, and the run is picked up when the player comes back,
 * whether they paid or not. Kept: a phone may close the game whenever it is in the background, so
 * a level under way is stored each time it is hidden.
 */
import type { RunOutcome } from '../components/GameCanvas';
import type { CustomLevelDraft } from './levelStudio';
import type { GridCell, SugarGameMode } from './types';

/** Everything about a run that a fresh board of the same level would not have. */
export interface BoardSnapshot {
  grid: GridCell[][];
  score: number;
  earnedStars: number;
  movesLeft: number;
  movesTotal: number;
  objectives: Record<string, number>;
  completedObjectiveIds: string[];
  maxCascade: number;
  feverMeter: number;
  feverOverdriveArmed: boolean;
  dispenserCounts: Record<string, number>;
  bossHp: number;
  bossTurnCounter: number;
  bossEnraged: boolean;
  duelTurn: 'you' | 'bot';
  duelYouScore: number;
  duelBotScore: number;
  /** Set while a move is still playing out, so its turn is not lost. */
  turnMoveExecuted?: boolean;
  chocolateDamagedThisTurn?: boolean;
  bossStunned?: boolean;
}

export interface HeldRun {
  savedAt: number;
  levelId: number;
  sugarMode: SugarGameMode | null;
  dailyDateKey: string | null;
  customDraft: CustomLevelDraft | null;
  /** Set when the run was over; null when the shop was opened mid-level. */
  outcome: RunOutcome | null;
  brokenStreak: number;
  board: BoardSnapshot;
}

const KEY = 'royal_crush_held_run';
const KEPT_KEY = 'royal_crush_kept_run';
/** A checkout takes minutes; anything older is a game the player walked away from. */
export const HELD_RUN_TTL_MS = 60 * 60 * 1000;
export const KEPT_RUN_TTL_MS = 3 * 24 * 60 * 60 * 1000;

function save(key: string, run: HeldRun): void {
  try {
    localStorage.setItem(key, JSON.stringify(run));
  } catch {
    // Private browsing or a full store: everything still works, the run does not return.
  }
}

function clear(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was stored.
  }
}

/** Reads a run and forgets it, so it comes back once. */
function take(key: string, ttlMs: number, now: number): HeldRun | null {
  try {
    const run = JSON.parse(localStorage.getItem(key) ?? 'null') as HeldRun | null;
    clear(key);
    const fresh = run && now - run.savedAt >= 0 && now - run.savedAt < ttlMs;
    return fresh && Array.isArray(run.board?.grid) ? run : null;
  } catch {
    return null;
  }
}

export const saveHeldRun = (run: HeldRun): void => save(KEY, run);
export const clearHeldRun = (): void => clear(KEY);
export const takeHeldRun = (now = Date.now()): HeldRun | null => take(KEY, HELD_RUN_TTL_MS, now);

export const saveKeptRun = (run: HeldRun): void => save(KEPT_KEY, run);
export const clearKeptRun = (): void => clear(KEPT_KEY);
export const takeKeptRun = (now = Date.now()): HeldRun | null => take(KEPT_KEY, KEPT_RUN_TTL_MS, now);
