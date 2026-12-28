import { isShortLandscape, type BoardMetrics, type HudLayoutInsets } from './renderer';
import type { GridPos } from './types';

export interface CanvasViewportBox {
  width: number;
  height: number;
  left: number;
  top: number;
}

export interface RectLike {
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * Resolves the live CSS-pixel viewport box of the game canvas.
 * Prefers the element's actual layout rect so pointer coordinates and backing
 * buffer dimensions stay locked 1:1 across mobile orientation changes, falling
 * back to window dimensions in non-layout environments (e.g. jsdom).
 */
export function resolveCanvasViewportBox(
  rect: RectLike | null | undefined,
  winWidth: number,
  winHeight: number,
): CanvasViewportBox {
  const rectW = rect && Number.isFinite(rect.width) ? rect.width : 0;
  const rectH = rect && Number.isFinite(rect.height) ? rect.height : 0;
  const rectLeft = rect && Number.isFinite(rect.left) ? rect.left : 0;
  const rectTop = rect && Number.isFinite(rect.top) ? rect.top : 0;

  if (rectW >= 1 && rectH >= 1) {
    return {
      width: Math.round(rectW),
      height: Math.round(rectH),
      left: rectLeft,
      top: rectTop,
    };
  }

  const fallbackW = Number.isFinite(winWidth) && winWidth >= 1 ? Math.round(winWidth) : 0;
  const fallbackH = Number.isFinite(winHeight) && winHeight >= 1 ? Math.round(winHeight) : 0;
  return {
    width: fallbackW,
    height: fallbackH,
    left: rectLeft,
    top: rectTop,
  };
}

/**
 * Computes transform-independent top/bottom HUD occupied reserves from layout geometry.
 * Immune to CSS mount animations (.animate-hud-in / .animate-dock-in) and temporary
 * floating tooltips above the booster dock.
 */
export function computeHudInsetsFromGeometry(
  hudPaddingTop: number,
  topRailHeight: number,
  topRailZoom: number,
  hudPaddingBottom: number,
  bottomDockHeight: number,
): HudLayoutInsets | undefined {
  const safePadTop = Number.isFinite(hudPaddingTop) ? Math.max(0, hudPaddingTop) : 0;
  const safeRailH = Number.isFinite(topRailHeight) ? Math.max(0, topRailHeight) : 0;
  const safeZoom = Number.isFinite(topRailZoom) && topRailZoom > 0.2 ? topRailZoom : 1;
  const safePadBottom = Number.isFinite(hudPaddingBottom) ? Math.max(0, hudPaddingBottom) : 0;
  const safeDockH = Number.isFinite(bottomDockHeight) ? Math.max(0, bottomDockHeight) : 0;

  const top = safeRailH > 0 ? Math.ceil(safePadTop + safeRailH * safeZoom) : undefined;
  const bottom = safeDockH > 0 ? Math.ceil(safePadBottom + safeDockH) : undefined;
  if (top === undefined && bottom === undefined) return undefined;
  return { top, bottom };
}

/**
 * Measures the live GameHud top rail bottom and bottom dock occupied height in CSS pixels.
 * Returns undefined in short-landscape mode (where HUD sits in side rails) or when GameHud
 * is not mounted yet.
 */
export function measureHudLayoutInsets(
  viewportW: number,
  viewportH: number,
): HudLayoutInsets | undefined {
  if (typeof document === 'undefined' || typeof window === 'undefined') return undefined;
  if (isShortLandscape(viewportW, viewportH)) return undefined;
  const hudEl = document.querySelector<HTMLElement>('.game-hud');
  if (!hudEl) return undefined;
  const hudStyle = window.getComputedStyle(hudEl);
  if (hudStyle.flexDirection === 'row') return undefined;

  const padTop = Number.parseFloat(hudStyle.paddingTop) || 0;
  const padBottom = Number.parseFloat(hudStyle.paddingBottom) || 0;

  const topRail = hudEl.querySelector<HTMLElement>('.hud-rail');
  const topRailH = topRail ? topRail.offsetHeight : 0;
  let topRailZoom = 1;
  if (topRail) {
    const rawZoom = (window.getComputedStyle(topRail) as CSSStyleDeclaration & { zoom?: string }).zoom;
    const parsedZoom = rawZoom ? Number.parseFloat(rawZoom) : 1;
    if (Number.isFinite(parsedZoom) && parsedZoom > 0.2) {
      topRailZoom = rawZoom && rawZoom.endsWith('%') ? parsedZoom / 100 : parsedZoom;
    }
  }

  const bottomDock = hudEl.querySelector<HTMLElement>('[data-testid="bottom-hud-dock"]');
  const bottomDockH = bottomDock ? bottomDock.offsetHeight : 0;

  return computeHudInsetsFromGeometry(padTop, topRailH, topRailZoom, padBottom, bottomDockH);
}

/**
 * Returns true when the canvas backing buffer or board layout needs a resize
 * because the viewport size or effective DPR changed.
 */
export function needsCanvasResize(
  currentW: number,
  currentH: number,
  currentDpr: number,
  nextBox: CanvasViewportBox,
  nextDpr: number,
): boolean {
  if (nextBox.width < 1 || nextBox.height < 1) return false;
  return (
    nextBox.width !== currentW ||
    nextBox.height !== currentH ||
    Math.abs(nextDpr - currentDpr) > 0.001
  );
}

/**
 * Maps a client-space pointer coordinate onto an active board cell.
 */
export function mapClientPointToCell(
  clientX: number,
  clientY: number,
  canvasRectLeft: number,
  canvasRectTop: number,
  metrics: BoardMetrics,
  isCellActive: (row: number, col: number) => boolean,
): GridPos | null {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(metrics.cellSize) ||
    metrics.cellSize <= 0
  ) {
    return null;
  }
  const x = clientX - canvasRectLeft;
  const y = clientY - canvasRectTop;
  const col = Math.floor((x - metrics.originX) / metrics.cellSize);
  const row = Math.floor((y - metrics.originY) / metrics.cellSize);
  if (row < 0 || row >= metrics.rows || col < 0 || col >= metrics.cols) return null;
  if (!isCellActive(row, col)) return null;
  return { row, col };
}
