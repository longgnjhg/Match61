import React, { useEffect, useRef, useState } from 'react';

const COUNT_MS = 700;

/** What each counter last showed, so coins earned while it was closed still fly in. */
const lastShown = new Map<string, number>();

/** Where the player last pressed: coins fly from there to the counter. */
let pressedAt: { x: number; y: number } | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => (pressedAt = { x: e.clientX, y: e.clientY }), true);
}

function throwCoins(target: HTMLElement, delta: number): void {
  const box = target.getBoundingClientRect();
  if (!box.width) return;
  const to = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  // A counter covered by a window stays quiet, or both would throw coins.
  const top = document.elementFromPoint?.(to.x, to.y);
  if (top && !target.parentElement?.contains(top)) return;
  const fly = (className: string, frames: Keyframe[], options: KeyframeAnimationOptions, text = '') => {
    const el = document.createElement('div');
    el.className = className;
    el.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    el.animate(frames, { fill: 'both', ...options }).onfinish = () => el.remove();
  };
  const at = (x: number, y: number, scale = 1) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;

  fly(
    `coin-delta ${delta > 0 ? 'coin-delta-gain' : 'coin-delta-spend'}`,
    [
      { transform: at(to.x, box.bottom + 4, 0.7), opacity: 0 },
      { transform: at(to.x, box.bottom + 14), opacity: 1, offset: 0.25 },
      { transform: at(to.x, box.bottom + 30), opacity: 0 },
    ],
    { duration: 1100, easing: 'ease-out' },
    `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString()}`,
  );
  if (delta < 0) return;

  const from = pressedAt ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const count = Math.min(10, 4 + Math.floor(delta / 150));
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const spread = { x: from.x + Math.cos(angle) * 34, y: from.y + Math.sin(angle) * 34 };
    fly(
      'coin-flight',
      [
        { transform: at(from.x, from.y, 0.4), opacity: 0 },
        { transform: at(spread.x, spread.y, 1.1), opacity: 1, offset: 0.3 },
        { transform: at(to.x, to.y, 0.55), opacity: 1 },
      ],
      { duration: 620, delay: i * 45, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)' },
    );
  }
}

/** A coin total that counts to its new value, with coins flying in or a floating cost. */
export const CoinCounter: React.FC<{ value: number; id: string; className?: string }> = ({
  value,
  id,
  className,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(() => lastShown.get(id) ?? value);
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useEffect(() => {
    const before = lastShown.get(id) ?? value;
    lastShown.set(id, value);
    const from = shownRef.current;
    if (from === value) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    if (ref.current && value !== before) throwCoins(ref.current, value - before);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      setShown(Math.round(from + (value - from) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [id, value]);

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ''}`}>
      {shown.toLocaleString()}
    </span>
  );
};
