import {
  computeComboPreviewCells,
  detectCombo,
  findMatches,
  findValidMoves,
  getSolidFrostObstacle,
  isSwappableCell,
  swapCandiesInPlace,
} from './engine';
import type {
  CandyColor,
  ComboKind,
  GridCell,
  GridPos,
  LevelObjective,
  ObstacleType,
} from './types';

export interface SmartMoveSuggestion {
  from: GridPos;
  to: GridPos;
  score: number;
  reason: string;
  combo?: ComboKind;
}

const ADJ_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const COMBO_WEIGHTS: Record<ComboKind, number> = {
  'color-color': 620,
  'color-striped': 520,
  'color-wrapped': 500,
  'color-fish': 470,
  'striped-wrapped': 410,
  'color-normal': 360,
  'wrapped-wrapped': 350,
  'striped-striped': 330,
  'fish-wrapped': 310,
  'fish-striped': 300,
  'fish-fish': 290,
};

/**
 * Evaluates every legal adjacent swap on the board and picks the highest-impact tactical move:
 * prioritizes Special+Special combos, creating Color Bombs/Wrapped/Striped/Fish specials,
 * clearing needed obstacles or tiles beneath Sugar Crowns, collecting needed candy colors,
 * and favoring lower rows to spark natural gravity cascades.
 */
export function findSmartBestMove(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
): SmartMoveSuggestion | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const neededObstacles = new Set<ObstacleType>();
  const neededColors = new Set<CandyColor>();
  let needsDrop = false;
  let needsCombo = false;
  let needsSpecial = false;

  for (const obj of objectives) {
    if (obj.kind.type === 'score') continue;
    if ((progress[obj.id] ?? 0) >= obj.target) continue;
    if (obj.kind.type === 'ice') neededObstacles.add('ice');
    else if (obj.kind.type === 'obstacle') neededObstacles.add(obj.kind.obstacle);
    else if (obj.kind.type === 'candy') neededColors.add(obj.kind.color);
    else if (obj.kind.type === 'drop') needsDrop = true;
    else if (obj.kind.type === 'combo') needsCombo = true;
    else if (obj.kind.type === 'special') needsSpecial = true;
  }

  // Locate tiles directly below Sugar Crowns (high value when drop objectives are active)
  const dropSupportKeys = new Set<number>();
  if (needsDrop) {
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].active && grid[r][c].candy?.special === 'drop-target') {
          for (let below = r + 1; below < rows; below++) {
            if (grid[below][c].active && grid[below][c].candy?.special !== 'drop-target') {
              dropSupportKeys.add(below * 32 + c);
              break;
            }
          }
        }
      }
    }
  }

  let best: SmartMoveSuggestion | null = null;
  const touched = new Set<number>();
  const probeFrom: GridPos = { row: 0, col: 0 };
  const probeTo: GridPos = { row: 0, col: 0 };
  const probePair: GridPos[] = [probeFrom, probeTo];
  const hasNeededObstacles = neededObstacles.size > 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellA = grid[r][c];
      if (!isSwappableCell(cellA)) continue;

      probeFrom.row = r;
      probeFrom.col = c;

      for (let dir = 0; dir < 2; dir++) {
        const tr = dir === 0 ? r : r + 1;
        const tc = dir === 0 ? c + 1 : c;
        if (tr >= rows || tc >= cols) continue;
        const cellB = grid[tr][tc];
        if (!isSwappableCell(cellB)) continue;

        probeTo.row = tr;
        probeTo.col = tc;
        const combo = detectCombo(cellA.candy, cellB.candy);

        if (combo) {
          let score = COMBO_WEIGHTS[combo] + (needsCombo ? 300 : 0) + (r + tr) * 2;
          let reason = `Combo: ${combo}`;

          // For Color Bomb + normal candy, evaluate the actual impact of clearing that specific color
          if (combo === 'color-normal') {
            const targetColor =
              cellA.candy?.special === 'color-bomb' ? cellB.candy?.color : cellA.candy?.color;
            if (targetColor) {
              let colorCount = 0;
              let obsHits = 0;
              let dropHits = 0;
              for (let br = 0; br < rows; br++) {
                for (let bc = 0; bc < cols; bc++) {
                  const bCell = grid[br][bc];
                  if (!bCell.active || !bCell.candy) continue;
                  if (bCell.candy.color !== targetColor) continue;
                  colorCount++;
                  if (hasNeededObstacles) {
                    for (const obs of neededObstacles) {
                      if (bCell.obstacle[obs] > 0) obsHits++;
                    }
                  }
                  if (needsDrop && dropSupportKeys.has(br * 32 + bc)) {
                    dropHits++;
                  }
                }
              }
              score += colorCount * 9;
              if (neededColors.has(targetColor)) score += colorCount * 18;
              score += obsHits * 42 + dropHits * 75;
              reason = `Color Bomb (${targetColor} ×${colorCount})`;
            }
          }

          // Direction matters for blasts centered on the destination. Prefer the
          // end that removes more needed layers or opens a dragon's path.
          let reverse = false;
          if ((hasNeededObstacles || needsDrop) && (combo === 'striped-striped' ||
              combo === 'striped-wrapped' || combo === 'wrapped-wrapped')) {
            const value = (from: GridPos, to: GridPos) => {
              let impact = 0;
              for (const p of computeComboPreviewCells(grid, from, to)?.cells ?? []) {
                const tile = grid[p.row][p.col];
                for (const key of neededObstacles) {
                  if (tile.obstacle[key] > 0) impact += tile.obstacle[key] === 1 ? 2 : 1;
                }
                if (dropSupportKeys.has(p.row * 32 + p.col)) impact += 3;
              }
              return impact;
            };
            const forwardHits = value(probeFrom, probeTo);
            const reverseHits = value(probeTo, probeFrom);
            reverse = reverseHits > forwardHits;
            score += Math.max(forwardHits, reverseHits) * 12;
          }
          if (!best || score > best.score) {
            best = {
              from: reverse ? { row: tr, col: tc } : { row: r, col: c },
              to: reverse ? { row: r, col: c } : { row: tr, col: tc },
              score,
              reason,
              combo,
            };
          }
          continue;
        }

        swapCandiesInPlace(grid, probeFrom, probeTo);
        const matches = findMatches(grid, probePair);
        swapCandiesInPlace(grid, probeFrom, probeTo);

        if (matches.length === 0) continue;

        let score = 0;
        let reason = 'Match';
        touched.clear();

        for (let mi = 0; mi < matches.length; mi++) {
          const m = matches[mi];
          score += m.cells.length * 14;
          if (m.spawnSpecial === 'color-bomb') {
            score += needsSpecial ? 390 : 260;
            reason = 'Forge Color Bomb';
          } else if (m.spawnSpecial === 'wrapped') {
            score += needsSpecial ? 310 : 180;
            if (reason === 'Match') reason = 'Forge Wrapped';
          } else if (m.spawnSpecial === 'striped-h' || m.spawnSpecial === 'striped-v') {
            score += needsSpecial ? 275 : 145;
            if (reason === 'Match') reason = 'Forge Striped';
          } else if (m.spawnSpecial === 'fish') {
            score += needsSpecial ? 265 : 135;
            if (reason === 'Match') reason = 'Forge Fish';
          }

          if (neededColors.has(m.color)) {
            score += m.cells.length * 24;
            if (reason === 'Match') reason = `Collect ${m.color}`;
          }

          for (let ci = 0; ci < m.cells.length; ci++) {
            const p = m.cells[ci];
            const key = p.row * 32 + p.col;
            if (touched.has(key)) continue;
            touched.add(key);

            const targetCell = grid[p.row][p.col];
            const postSwapCandy =
              p.row === probeFrom.row && p.col === probeFrom.col
                ? cellB.candy
                : p.row === probeTo.row && p.col === probeTo.col
                  ? cellA.candy
                  : targetCell.candy;
            // Triggering an existing special or popping a Mystery Candy inside a normal match is awesome!
            if (postSwapCandy && postSwapCandy.special === 'mystery') {
              score += 105;
              if (reason === 'Match') reason = 'Pop Mystery';
            } else if (postSwapCandy && postSwapCandy.special !== 'none') {
              score += 115;
              if (reason === 'Match') reason = 'Trigger Special';
              // Inspect the blast footprint of triggered Striped / Wrapped specials for real tactical impact
              if (
                postSwapCandy.special === 'striped-h' ||
                postSwapCandy.special === 'striped-v' ||
                postSwapCandy.special === 'wrapped'
              ) {
                let footprintObsHits = 0;
                let footprintColorHits = 0;
                let footprintDropHits = 0;
                let footprintChainSpecials = 0;
                const evalBlastCell = (br: number, bc: number) => {
                  if (br < 0 || br >= rows || bc < 0 || bc >= cols) return;
                  if (br === p.row && bc === p.col) return;
                  const bCell = grid[br][bc];
                  if (!bCell.active) return;
                  if (hasNeededObstacles) {
                    for (const obs of neededObstacles) {
                      if (bCell.obstacle[obs] > 0) footprintObsHits++;
                    }
                  }
                  if (needsDrop && dropSupportKeys.has(br * 32 + bc)) {
                    footprintDropHits++;
                  }
                  if (bCell.candy) {
                    if (neededColors.has(bCell.candy.color)) footprintColorHits++;
                    if (bCell.candy.special !== 'none' && bCell.candy.special !== 'drop-target') {
                      footprintChainSpecials++;
                    }
                  }
                };
                if (postSwapCandy.special === 'striped-h') {
                  for (let bc = 0; bc < cols; bc++) evalBlastCell(p.row, bc);
                } else if (postSwapCandy.special === 'striped-v') {
                  for (let br = 0; br < rows; br++) evalBlastCell(br, p.col);
                } else {
                  for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) evalBlastCell(p.row + dr, p.col + dc);
                  }
                }
                score +=
                  footprintObsHits * 46 +
                  footprintDropHits * 65 +
                  footprintColorHits * 16 +
                  footprintChainSpecials * 55;
              }
            }

            // Freeing a caged candy opens up board mobility even when cage isn't a direct objective
            if (targetCell.obstacle.cage > 0) {
              score += neededObstacles.has('cage') ? 95 : 48;
              if (reason === 'Match') reason = 'Unlock Cage';
            }

            // Clearing a tile with a needed obstacle or Rush tumbling obstacle candy
            if (targetCell.candy?.rushObstacle === 'frost') {
              score += 78;
              if (reason === 'Match') reason = 'Shatter Frost';
            } else if (targetCell.candy?.rushObstacle === 'caramel') {
              score += 92;
              if (reason === 'Match') reason = 'Crack Caramel';
            }
            if (hasNeededObstacles) {
              for (const obs of neededObstacles) {
                if (targetCell.obstacle[obs] > 0) {
                  score += 85;
                  if (reason === 'Match') reason = `Clear ${obs}`;
                }
              }
            }

            // Clearing support directly under a Gummi Dragon
            if (needsDrop && dropSupportKeys.has(key)) {
              score += 120;
              if (reason === 'Match') reason = 'Drop Dragon';
            }

            // Orthogonally adjacent damage to solid Frosting, Licorice Swirls, Chocolate, Wafer, Caramel-Lock Candies, or caged Gummi Dragons!
            for (let di = 0; di < ADJ_DIRS.length; di++) {
              const nr = p.row + ADJ_DIRS[di][0];
              const nc = p.col + ADJ_DIRS[di][1];
              if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
              const nCell = grid[nr][nc];
              if (!nCell.active) continue;
              if (nCell.obstacle.cage > 0 && nCell.candy?.special === 'drop-target' && needsDrop) {
                score += 155;
                if (reason === 'Match') reason = 'Free Dragon';
              } else if (nCell.candy?.rushObstacle === 'caramel') {
                score += 88;
                if (reason === 'Match') reason = 'Crack Caramel';
              } else if (getSolidFrostObstacle(nCell)) {
                const frostObs = getSolidFrostObstacle(nCell)!;
                score += neededObstacles.has(frostObs) || needsDrop ? 95 : 44;
                if (reason === 'Match') reason = 'Crack Frosting';
              } else if (nCell.obstacle.chocolate > 0) {
                score += neededObstacles.has('chocolate') ? 88 : 38;
                if (reason === 'Match') reason = 'Melt Chocolate';
              } else if (nCell.obstacle.soda > 0) {
                score += neededObstacles.has('soda') ? 80 : 32;
                if (reason === 'Match') reason = 'Pop Soda';
              } else if (nCell.obstacle.bubblegum > 0) {
                score += neededObstacles.has('bubblegum') ? 85 : 32;
                if (reason === 'Match') reason = 'Pop Bubblegum';
              }
            }

            // Slight preference for lower rows to encourage bigger gravity cascades
            score += p.row * 2.5;
          }
        }

        // Bonus for simultaneous double/triple matches in one swap
        if (matches.length > 1) {
          score += (matches.length - 1) * 55;
        }

        if (!best || score > best.score) {
          best = {
            from: { row: r, col: c },
            to: { row: tr, col: tc },
            score,
            reason,
          };
        }
      }
    }
  }

  return best;
}

function sameSwapPair(
  aFrom: GridPos,
  aTo: GridPos,
  bFrom: GridPos,
  bTo: GridPos,
): boolean {
  return (
    (aFrom.row === bFrom.row &&
      aFrom.col === bFrom.col &&
      aTo.row === bTo.row &&
      aTo.col === bTo.col) ||
    (aFrom.row === bTo.row &&
      aFrom.col === bTo.col &&
      aTo.row === bFrom.row &&
      aTo.col === bFrom.col)
  );
}

/**
 * Picks the top smart hint move, or advances to the next distinct legal move
 * when the player taps Hint / presses [H] repeatedly while a hint is already active.
 */
export function findNextHintMove(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  currentHint: { from: GridPos; to: GridPos } | null,
): { from: GridPos; to: GridPos } | null {
  const ordered: Array<{ from: GridPos; to: GridPos }> = [];
  const smart = findSmartBestMove(grid, objectives, progress);
  if (smart) {
    ordered.push({ from: smart.from, to: smart.to });
  }
  const allValid = findValidMoves(grid);
  for (const mv of allValid) {
    if (!ordered.some((existing) => sameSwapPair(existing.from, existing.to, mv.from, mv.to))) {
      ordered.push({ from: mv.from, to: mv.to });
    }
  }
  if (ordered.length === 0) return null;
  if (!currentHint) return ordered[0];
  const curIdx = ordered.findIndex((mv) =>
    sameSwapPair(mv.from, mv.to, currentHint.from, currentHint.to),
  );
  if (curIdx < 0) return ordered[0];
  return ordered[(curIdx + 1) % ordered.length];
}

