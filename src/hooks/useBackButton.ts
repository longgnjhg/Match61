import { useEffect, useRef } from 'react';
import { createBackGuard } from '../game/backGuard';

/** While `active`, the back button or gesture calls `onBack` instead of leaving the game. */
export function useBackButton(active: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const guardRef = useRef<ReturnType<typeof createBackGuard> | null>(null);

  useEffect(() => {
    const guard = createBackGuard(window.history, () => onBackRef.current());
    guardRef.current = guard;
    window.addEventListener('popstate', guard.handlePopState);
    return () => window.removeEventListener('popstate', guard.handlePopState);
  }, []);

  useEffect(() => guardRef.current?.setWanted(active), [active]);
}
