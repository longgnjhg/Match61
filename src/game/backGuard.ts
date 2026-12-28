/** The parts of `window.history` used, so tests can stand in for the browser. */
export interface GuardedHistory {
  readonly state: unknown;
  pushState(data: unknown, unused: string): void;
  back(): void;
}

const GUARD_KEY = 'royalCrushBack';

const onGuard = (history: GuardedHistory): boolean =>
  Boolean((history.state as Record<string, unknown> | null)?.[GUARD_KEY]);

/**
 * Lets the back button or gesture close what is open instead of leaving the game.
 *
 * While there is something to close, one spare history entry sits on top of the game's own.
 * Going back uses it up, which is the signal to close one thing. It is taken away again once
 * nothing is left to close, so that the next press leaves as usual.
 */
export function createBackGuard(history: GuardedHistory, onBack: () => void) {
  let wanted = false;
  /** Our own step back is on its way, and arrives like a press would. */
  let releasing = false;

  const sync = () => {
    if (releasing) return;
    const guarded = onGuard(history);
    if (wanted && !guarded) {
      history.pushState({ ...(history.state as object | null), [GUARD_KEY]: true }, '');
    } else if (!wanted && guarded) {
      releasing = true;
      history.back();
    }
  };

  return {
    /** Call whenever there starts or stops being something to close. */
    setWanted(next: boolean): void {
      wanted = next;
      sync();
    },
    /** Call for every `popstate`. */
    handlePopState(): void {
      if (releasing) {
        releasing = false;
      } else if (wanted && !onGuard(history)) {
        onBack();
      }
      // Something may still be open, such as the level under the popup that just closed.
      sync();
    },
  };
}
