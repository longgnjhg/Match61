/**
 * Keeps two open copies of the game (two tabs, or a tab and the installed app) from undoing each
 * other's progress. Each saves everything it knows, so before going on from what it has in memory
 * it must take over whatever the other one has saved since.
 */
export interface SharedSave {
  /** Call after writing the key, so that our own save is not taken for someone else's. */
  saved(): void;
  /** True, once, when another copy has saved the key since. */
  changed(): boolean;
  /** Calls back when another copy has saved the key. Returns a function that stops it. */
  watch(onChange: () => void): () => void;
}

export function createSharedSave(key: string): SharedSave {
  const read = (): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  let seen = read();
  const changed = (): boolean => {
    const now = read();
    // Null means the player cleared the browser's data; the game in memory is all there is.
    if (now === null || now === seen) return false;
    seen = now;
    return true;
  };
  return {
    changed,
    saved() {
      seen = read();
    },
    watch(onChange) {
      const check = () => {
        if (changed()) onChange();
      };
      window.addEventListener('storage', check);
      // A tab the browser had frozen may have missed the event.
      window.addEventListener('pageshow', check);
      document.addEventListener('visibilitychange', check);
      return () => {
        window.removeEventListener('storage', check);
        window.removeEventListener('pageshow', check);
        document.removeEventListener('visibilitychange', check);
      };
    },
  };
}
