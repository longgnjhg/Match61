/**
 * How candies drop into the holes a match leaves. The engine only says where each candy ends up;
 * this records the way it took, cell by cell, so candies go around blockers and through portals
 * instead of straight across them, and queue up behind each other instead of overlapping.
 *
 * Times are in game seconds and distances in cells.
 */

export const FALL_GRAVITY = 62;
export const FALL_MAX_SPEED = 19;
/** Candies let go with a little speed, so the drop answers the match without a slow first moment. */
const START_SPEED = 2.5;
/** The matched candies burst before anything drops onto them. */
export const FALL_HOLD_SECONDS = 0.06;
/** A column lets go from the bottom up, one candy after another, but never takes longer than this. */
const STAGGER_SECONDS = 0.022;
const MAX_STAGGER_SECONDS = 0.09;
/** Longer drops, with candies queueing around blockers, play faster so no turn drags on. */
const UNHURRIED_SECONDS = 0.5;

interface FallNode {
  x: number;
  y: number;
  /** Reached through a portal, not by moving there. */
  warp: boolean;
}

interface FallGate {
  /** Distance along the route at which this candy enters the cell. */
  at: number;
  /** The candy that was in the cell before, and its distance when it was there. */
  ahead: FallRoute;
  aheadAt: number;
}

export interface FallRoute {
  /** One node per cell of distance. The first is where the candy starts. */
  nodes: FallNode[];
  gates: FallGate[];
  /** Gates already behind the candy. */
  passed: number;
  delay: number;
  distance: number;
  speed: number;
  /** 0-1 speed of the touchdown once the candy is in its cell; null until then. */
  impact: number | null;
}

export interface FallPose {
  x: number;
  y: number;
  /** Shrinks to 0 in a portal and grows back on the other side. */
  scale: number;
  /** -1 to 1 while sliding left or right. */
  lean: number;
}

/** What the engine reports while it settles the board. */
export interface FallTrace {
  move(id: number, fromRow: number, fromCol: number, toRow: number, toCol: number, warp?: boolean): void;
  spawn(id: number, startY: number, topRow: number, row: number, col: number): void;
  /** Another candy takes over the route, for instance a dragon that enters in a candy's place. */
  replace(id: number, newId: number): void;
}

const lastNode = (route: FallRoute): FallNode => route.nodes[route.nodes.length - 1];
export const fallLength = (route: FallRoute): number => route.nodes.length - 1;

export class FallPlan implements FallTrace {
  readonly routes = new Map<number, FallRoute>();
  private pace = 1;
  private readonly lastThrough = new Map<number, { route: FallRoute; at: number }>();

  private begin(id: number, x: number, y: number): FallRoute {
    const route: FallRoute = {
      nodes: [{ x, y, warp: false }], gates: [], passed: 0, delay: 0, distance: 0, speed: START_SPEED, impact: null,
    };
    this.routes.set(id, route);
    return route;
  }

  /** The candy goes on to a cell, once whoever was there last has made room. */
  private enter(route: FallRoute, row: number, col: number, warp = false): void {
    route.nodes.push({ x: col, y: row, warp });
    this.occupy(route, row, col);
  }

  private occupy(route: FallRoute, row: number, col: number): void {
    const key = row * 64 + col;
    const at = fallLength(route);
    const ahead = this.lastThrough.get(key);
    if (ahead && ahead.route !== route) route.gates.push({ at, ahead: ahead.route, aheadAt: ahead.at });
    this.lastThrough.set(key, { route, at });
  }

  move(id: number, fromRow: number, fromCol: number, toRow: number, toCol: number, warp = false): void {
    let route = this.routes.get(id);
    if (!route) {
      route = this.begin(id, fromCol, fromRow);
      this.occupy(route, fromRow, fromCol);
    }
    if (warp || fromCol !== toCol) this.enter(route, toRow, toCol, warp);
    else for (let row = fromRow + 1; row <= toRow; row++) this.enter(route, row, toCol);
  }

  spawn(id: number, startY: number, topRow: number, row: number, col: number): void {
    // Whole cells above the board, so that every node stays one cell of distance from the next.
    const start = topRow - Math.max(1, Math.round(topRow - startY));
    const route = this.begin(id, col, start);
    this.occupy(route, start, col);
    for (let r = start + 1; r <= row; r++) this.enter(route, r, col);
  }

  replace(id: number, newId: number): void {
    const route = this.routes.get(id);
    if (!route) return;
    this.routes.delete(id);
    this.routes.set(newId, route);
  }

  /** Decides when each candy lets go: lowest first in every column. */
  schedule(hold = FALL_HOLD_SECONDS, stagger = STAGGER_SECONDS, maxStagger = MAX_STAGGER_SECONDS): void {
    const columns = new Map<number, FallRoute[]>();
    for (const route of this.routes.values()) {
      const column = columns.get(route.nodes[0].x);
      if (column) column.push(route);
      else columns.set(route.nodes[0].x, [route]);
    }
    for (const column of columns.values()) {
      column.sort((a, b) => b.nodes[0].y - a.nodes[0].y);
      const step = Math.min(stagger, maxStagger / Math.max(1, column.length - 1));
      column.forEach((route, rank) => { route.delay = hold + rank * step; });
    }
    this.pace = 1;
    const seconds = this.rehearse();
    if (seconds > UNHURRIED_SECONDS) this.pace = (seconds / UNHURRIED_SECONDS) ** 0.7;
  }

  /** How long the whole drop takes at the normal pace. */
  private rehearse(): number {
    const start = [...this.routes.values()].map((route) => ({ route, delay: route.delay }));
    let seconds = 0;
    while (this.falling && seconds < 8) {
      this.step(1 / 60);
      seconds += 1 / 60;
    }
    for (const { route, delay } of start) {
      route.delay = delay;
      route.distance = route.passed = 0;
      route.speed = START_SPEED;
      route.impact = null;
    }
    return seconds;
  }

  get falling(): boolean {
    for (const route of this.routes.values()) if (route.impact === null) return true;
    return false;
  }

  step(dt: number): void {
    if (!(dt > 0)) return;
    const time = dt * this.pace;
    for (const route of this.routes.values()) if (route.impact === null) stepRoute(route, time);
  }
}

function stepRoute(route: FallRoute, dt: number): void {
  let time = dt;
  if (route.delay > 0) {
    route.delay -= dt;
    if (route.delay > 0) return;
    time = -route.delay;
    route.delay = 0;
    if (time <= 0) return;
  }
  const accelerating = Math.min(time, (FALL_MAX_SPEED - route.speed) / FALL_GRAVITY);
  let speed = route.speed + FALL_GRAVITY * accelerating;
  let next = route.distance + speed * time - 0.5 * FALL_GRAVITY * accelerating * accelerating;

  // One cell behind whoever is in the way, moving up as they move on.
  let blocked = false;
  while (route.passed < route.gates.length && route.gates[route.passed].at <= route.distance) route.passed++;
  for (let i = route.passed; i < route.gates.length && route.gates[i].at - 1 < next; i++) {
    const { at, ahead, aheadAt } = route.gates[i];
    const gone = ahead.distance - aheadAt;
    if (gone >= 1) continue;
    const room = at - 1 + Math.max(0, gone);
    if (next > room) {
      next = Math.max(route.distance, room);
      blocked = true;
    }
  }
  if (blocked) speed = Math.min(speed, (next - route.distance) / time);

  const length = fallLength(route);
  if (next >= length) {
    route.distance = length;
    route.impact = Math.max(0.18, Math.min(1, speed / FALL_MAX_SPEED));
    route.speed = 0;
    return;
  }
  route.distance = next;
  route.speed = speed;
}

const sideways = (route: FallRoute, step: number): number => {
  const to = route.nodes[step + 1];
  return !to || step < 0 || to.warp ? 0 : to.x - route.nodes[step].x;
};

export function fallPose(route: FallRoute): FallPose {
  const step = Math.min(fallLength(route) - 1, Math.floor(route.distance));
  if (step < 0 || route.impact !== null) {
    const { x, y } = lastNode(route);
    return { x, y, scale: 1, lean: 0 };
  }
  const from = route.nodes[step];
  const to = route.nodes[step + 1];
  const u = route.distance - step;
  if (to.warp) {
    // Sink into one slit, rise out of the other.
    return u < 0.5
      ? { x: from.x, y: from.y + u, scale: 1 - 2 * u, lean: 0 }
      : { x: to.x, y: to.y - (1 - u), scale: 2 * u - 1, lean: 0 };
  }
  const dx = to.x - from.x;
  // Ease into and out of a slide, but run straight through a staircase of them.
  const enter = sideways(route, step - 1) === dx ? dx : 0;
  const leave = sideways(route, step + 1) === dx ? dx : 0;
  const u2 = u * u;
  const u3 = u2 * u;
  return {
    x: from.x + dx * (3 * u2 - 2 * u3) + enter * (u3 - 2 * u2 + u) + leave * (u3 - u2),
    y: from.y + (to.y - from.y) * u,
    scale: 1,
    lean: dx * Math.max(Math.sin(u * Math.PI), u < 0.5 ? Math.abs(enter) : Math.abs(leave)),
  };
}
