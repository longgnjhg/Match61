import type { LevelObjective } from './types';

/** Where one goal stood when the run ended. */
export interface GoalResult {
  id: string;
  label: string;
  done: number;
  target: number;
  left: number;
}

export function summarizeGoals(
  objectives: readonly LevelObjective[],
  progress: Readonly<Record<string, number>>,
  score: number,
): GoalResult[] {
  return objectives.map((obj) => {
    const raw = obj.kind.type === 'score' ? score : progress[obj.id] ?? 0;
    const target = Math.max(1, obj.target);
    const done = Math.max(0, Math.min(target, Math.floor(Number.isFinite(raw) ? raw : 0)));
    return { id: obj.id, label: obj.label, done, target, left: target - done };
  });
}

/** Close enough that five more moves would usually finish it: one goal left, most of it done. */
export function isNearMiss(goals: readonly GoalResult[]): boolean {
  const open = goals.filter((goal) => goal.left > 0);
  return open.length === 1 && (open[0].left <= 3 || open[0].done / open[0].target >= 0.8);
}
