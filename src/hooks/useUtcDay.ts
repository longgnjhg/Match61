import { useEffect, useState } from 'react';
import { getUtcDateKey } from '../game/rewards';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's UTC date key, kept current when the game stays open past midnight. */
export function useUtcDay(): string {
  const [day, setDay] = useState(() => getUtcDateKey());

  useEffect(() => {
    const check = () => setDay(getUtcDateKey());
    // A second late, so that a timer firing slightly early does not miss the change.
    const timer = window.setTimeout(check, DAY_MS - (Date.now() % DAY_MS) + 1000);
    // Timers stop while a phone sleeps.
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [day]);

  return day;
}
