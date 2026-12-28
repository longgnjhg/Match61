import { useLayoutEffect, useRef } from 'react';

/** Longer than the slowest ghost animation in index.css, in case `animationend` never fires. */
const GHOST_LIFETIME_MS = 600;

/**
 * Animates an overlay out after React has removed it. A non-interactive copy of the
 * element takes its place for the length of the exit animation, so every way of
 * closing gets the same motion without delaying any state change or input.
 */
export function useExitGhost<T extends HTMLElement>(variant: 'popup' | 'title') {
  const ref = useRef<T | null>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    return () => {
      const parent = node?.parentElement;
      if (!node || !parent) return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

      // Copy now, while scroll offsets and canvas pixels are still readable.
      const ghost = node.cloneNode(true) as T;
      const canvases = node.querySelectorAll('canvas');
      ghost.querySelectorAll('canvas').forEach((copy, i) => {
        if (canvases[i].width && canvases[i].height) copy.getContext('2d')?.drawImage(canvases[i], 0, 0);
      });
      const scrolled: Array<[number, number, number]> = [];
      node.querySelectorAll('*').forEach((el, i) => {
        if (el.scrollTop || el.scrollLeft) scrolled.push([i, el.scrollTop, el.scrollLeft]);
      });

      queueMicrotask(() => {
        // Still attached: React only re-ran the effect (Strict Mode), nothing closed.
        if (node.isConnected || !parent.isConnected) return;
        // One popup replacing another: a fading copy would only double the backdrop.
        if (variant === 'popup' && document.querySelector('[role="dialog"]')) return;

        // Ids stay: SVG gradients are referenced by them, and the original is gone.
        for (const el of [ghost, ...ghost.querySelectorAll('[role], [data-testid]')]) {
          el.removeAttribute('role');
          el.removeAttribute('data-testid');
        }
        ghost.inert = true;
        ghost.setAttribute('aria-hidden', 'true');
        ghost.classList.add('exit-ghost', `exit-ghost-${variant}`);
        parent.appendChild(ghost);

        const all = ghost.querySelectorAll('*');
        for (const [i, top, left] of scrolled) {
          all[i].scrollTop = top;
          all[i].scrollLeft = left;
        }

        const remove = () => ghost.remove();
        ghost.addEventListener('animationend', (e) => {
          if (e.target === ghost) remove();
        });
        window.setTimeout(remove, GHOST_LIFETIME_MS);
      });
    };
  }, [variant]);

  return ref;
}
