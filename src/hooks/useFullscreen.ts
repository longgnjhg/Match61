import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

/** iPad Safari before 16.4 only has the prefixed names. */
type PrefixedDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type PrefixedElement = HTMLElement & { webkitRequestFullscreen?: () => void };

/** iPhone browsers and pages embedded without permission can't; the Android app fills the screen already. */
export function canGoFullscreen(): boolean {
  if (typeof document === 'undefined' || Capacitor.isNativePlatform()) return false;
  const doc = document as PrefixedDocument;
  return Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
}

function isFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as PrefixedDocument;
  return Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
}

/** Follows the browser, so leaving with Esc or a back swipe updates the button too. */
export function useFullscreen() {
  const [active, setActive] = useState(isFullscreen);

  useEffect(() => {
    const sync = () => setActive(isFullscreen());
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const toggle = useCallback(async () => {
    const doc = document as PrefixedDocument;
    // The whole page, not just the board: popups live outside the game's own element
    const root = document.documentElement as PrefixedElement;
    try {
      if (isFullscreen()) {
        await (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.());
      } else {
        await (root.requestFullscreen
          ? root.requestFullscreen({ navigationUI: 'hide' })
          : root.webkitRequestFullscreen?.());
      }
    } catch {
      // The browser said no; the game carries on in the window
    }
  }, []);

  return { supported: canGoFullscreen(), active, toggle };
}
