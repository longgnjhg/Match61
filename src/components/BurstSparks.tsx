import type { CSSProperties } from 'react';
import type { HudComboBurstParticle } from '../game/animation';

interface BurstSparksProps {
  particles: readonly HudComboBurstParticle[];
  /** Stretch the burst to suit whatever it is bursting out of. */
  scaleX?: number;
  scaleY?: number;
  sizeScale?: number;
}

/** Needle-pointed stars, faceted crystal diamonds, and luminous comet trails for HUD & crest bursts. */
export function BurstSparks({ particles, scaleX = 1, scaleY = 1, sizeScale = 1 }: BurstSparksProps) {
  return particles.map((p, idx) => {
    const tx = Math.round(p.tx * scaleX);
    const ty = Math.round(p.ty * scaleY);
    const star = p.shape === 'star';
    const isDiamond = !star && idx % 3 === 1;
    const size = p.size * sizeScale;
    const style = {
      '--burst-tx': `${tx}px`,
      '--burst-ty': `${ty}px`,
      // A comet trail has to keep pointing the way it flies
      '--burst-rot': star || isDiamond ? `${p.rotationDeg}deg` : '0deg',
      animationDelay: `${p.delayMs}ms`,
      animationDuration: `${p.durationMs}ms`,
    } as CSSProperties;
    return (
      <span key={p.id} style={style} className="animate-combo-burst-particle absolute">
        {star ? (
          <svg
            viewBox="-12 -12 24 24"
            width={size * 1.65}
            height={size * 1.65}
            className="block"
            style={{ filter: `drop-shadow(0 0 4px ${p.color}) drop-shadow(0 1px 1px rgba(15,23,42,0.28))` }}
          >
            {/* Soft counter-rotated 45deg secondary sparkle cross */}
            <path
              d="M0-7.2 1.1-1.1 7.2 0 1.1 1.1 0 7.2-1.1 1.1-7.2 0-1.1-1.1Z"
              fill={p.color}
              fillOpacity="0.62"
              transform="rotate(45)"
            />
            <path d="M0-11 1.05-1.05 11 0 1.05 1.05 0 11-1.05 1.05-11 0-1.05-1.05Z" fill={p.color} />
            <path d="M0-6.8 .65-.65 6.8 0 .65.65 0 6.8-.65.65-6.8 0-.65-.65Z" fill="#fff" />
          </svg>
        ) : isDiamond ? (
          <svg
            viewBox="-10 -12 20 24"
            width={size * 1.25}
            height={size * 1.45}
            className="block"
            style={{ filter: `drop-shadow(0 0 3px ${p.color}) drop-shadow(0 1px 1px rgba(15,23,42,0.25))` }}
          >
            <polygon points="0,-10 7,-1 4.4,7 0,10 -4.4,7 -7,-1" fill={p.color} stroke="#ffffff" strokeWidth="1.2" />
            <polygon points="0,-10 0,-0.5 -7,-1" fill="#ffffff" fillOpacity="0.65" />
            <polygon points="0,-4.8 2.4,-0.6 0,2.2 -2.4,-0.6" fill="#ffffff" fillOpacity="0.92" />
          </svg>
        ) : (
          <span
            className="block rounded-full"
            style={{
              width: size * 2.45,
              height: Math.max(2.6, size * 0.44),
              background: `linear-gradient(90deg, transparent 0%, ${p.color} 55%, #ffffff 92%, #ffffff 100%)`,
              boxShadow: `0 0 6px ${p.color}`,
              transform: `rotate(${Math.atan2(ty, tx)}rad)`,
            }}
          />
        )}
      </span>
    );
  });
}
