import type { BoosterId, GameShellState } from './types';

export type GlobalShortcutAction =
  | { type: 'close-modal' }
  | { type: 'disarm-booster' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'toggle-mute' }
  | { type: 'toggle-music' }
  | { type: 'cycle-theme' }
  | { type: 'restart' }
  | { type: 'hint' }
  | { type: 'fever' }
  | { type: 'toggle-guide' }
  | { type: 'toggle-autoplay' }
  | { type: 'booster'; id: BoosterId };

export interface GlobalShortcutInput {
  key: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  isEditableTarget: boolean;
  shellState: GameShellState;
  modalOpen: boolean;
  hasArmedBooster: boolean;
}

const BOOSTER_KEY_MAP: Record<string, BoosterId> = {
  '1': 'hammer',
  '2': 'colorBomb',
  '3': 'stripeBrush',
  '4': 'shuffle',
  '5': 'magicWand',
  '6': 'candyUfo',
};

/**
 * Pure resolver for global keyboard shortcuts.
 * Rejects repeated keys, OS/browser modifier chords (Ctrl/Cmd/Alt), and editable form targets
 * so shortcuts like Cmd+R / Ctrl+T / Ctrl+P never hijack browser actions or form typing.
 */
export function resolveGlobalShortcutAction(
  input: GlobalShortcutInput,
): GlobalShortcutAction | null {
  if (
    input.repeat ||
    input.ctrlKey ||
    input.metaKey ||
    input.altKey ||
    input.isEditableTarget
  ) {
    return null;
  }

  const k = input.key.toLowerCase();

  if (k === 'escape') {
    if (input.modalOpen) return { type: 'close-modal' };
    if (input.hasArmedBooster) return { type: 'disarm-booster' };
    if (input.shellState === 'playing') return { type: 'pause' };
    if (input.shellState === 'paused') return { type: 'resume' };
    return null;
  }

  if (k === 'p') {
    if (input.modalOpen) return null;
    if (input.shellState === 'playing') return { type: 'pause' };
    if (input.shellState === 'paused') return { type: 'resume' };
    return null;
  }

  if (k === 'm') return { type: 'toggle-mute' };
  if (k === 'b' || k === 'n') return { type: 'toggle-music' };
  if (k === 't') return { type: 'cycle-theme' };
  if (k === '?') return { type: 'toggle-guide' };

  if (
    k === 'r' &&
    !input.modalOpen &&
    (input.shellState === 'playing' || input.shellState === 'paused')
  ) {
    return { type: 'restart' };
  }

  if (input.shellState === 'playing' && !input.modalOpen) {
    if (k === 'h') return { type: 'hint' };
    if (k === 'f') return { type: 'fever' };
    if (k === 'o') return { type: 'toggle-autoplay' };
    const boosterId = BOOSTER_KEY_MAP[k];
    if (boosterId) return { type: 'booster', id: boosterId };
  }

  return null;
}
