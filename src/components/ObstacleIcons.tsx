import React from 'react';
import { OBSTACLE_FULL_LAYERS, paintObstacle } from '../game/obstacleArt';
import type { ObstacleType } from '../game/types';

const ICON_PIXELS = 144;
const pictures = new Map<ObstacleType, string>();

/** The obstacle as the board draws it, whole and unhit. Painted the first time it is needed. */
function pictureOf(obstacle: ObstacleType): string | undefined {
  const known = pictures.get(obstacle);
  if (known || typeof document === 'undefined') return known;
  const canvas = document.createElement('canvas');
  canvas.width = ICON_PIXELS;
  canvas.height = ICON_PIXELS;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  paintObstacle(ctx, ICON_PIXELS, obstacle, OBSTACLE_FULL_LAYERS[obstacle]);
  const url = canvas.toDataURL('image/png');
  pictures.set(obstacle, url);
  return url;
}

export const ObstacleIcon: React.FC<{ obstacle: ObstacleType; className?: string }> = ({
  obstacle,
  className = 'h-6 w-6',
}) => (
  <img
    src={pictureOf(obstacle)}
    alt=""
    aria-hidden="true"
    draggable={false}
    data-obstacle={obstacle}
    className={`pointer-events-none object-contain select-none ${className}`}
  />
);
