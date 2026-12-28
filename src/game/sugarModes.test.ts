import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { createBoard, findValidMoves } from './engine';
import {
  applyGraphicsPreset,
  DEFAULT_GRAPHICS_SETTINGS,
  sanitizeGraphicsSettings,
  updateGraphicsSetting,
} from './graphics';
import { GameVfxState } from './renderer';
import { createDefaultProgress, mergeRemotePlayerProfile } from './rewards';
import { resolveGlobalShortcutAction } from './shortcuts';
import {
  applyBossLicoriceCurse,
  BOSS_ATTACK_INTERVAL,
  nextBossCurseCounter,
  pickBossThrows,
  BOSS_COMBO_BURST_DAMAGE,
  BOSS_LEVEL_ID,
  BOSS_MAX_HP,
  BOSS_TOP_HP,
  getBossName,
  computeBossComboBurstDamage,
  computeBossMatchDamage,
  computeDuelLeadMetrics,
  createBossLevelConfig,
  createDuelLevelConfig,
  createSugarModeLevel,
  createZenLevelConfig,
  DUEL_LEVEL_ID,
  DUEL_TOTAL_MOVES,
  DUEL_TURNS_EACH,
  ensureSugarModeStats,
  evaluateDuelOutcome,
  getBossCurseCount,
  getZenHarmonyTier,
  isBossEnraged,
  mergeSugarModeStats,
  pickDuelBotMove,
  recordBossRun,
  recordDuelRun,
  recordZenScore,
  selectBossCurseTargets,
  ZEN_INFINITE_MOVES,
  ZEN_LEVEL_ID,
  duelTurnsLeft,
} from './sugarModes';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('Sugar5 game mode level configs', () => {
  it('builds Licorice King Boss Fight board with 9x7 layout, 29 moves, no starting specials, and valid opening moves', () => {
    const level = createBossLevelConfig();
    assert.equal(level.id, BOSS_LEVEL_ID);
    assert.equal(level.sugarMode, 'boss');
    assert.equal(level.rows, 9);
    assert.equal(level.cols, 7);
    assert.equal(level.moves, 29);
    assert.equal(level.bossMaxHp, BOSS_MAX_HP);
    assert.equal(level.colors.length, 4);

    const grid = createBoard(level, makeSeededRng(42));
    assert.equal(grid.length, 9);
    assert.equal(grid[0].length, 7);
    assert.equal(grid[0][1].candy?.special, 'none');
    assert.equal(grid[1][2].obstacle.cage, 1);
    assert.equal(grid[2][2].obstacle.icing, 2);
    assert.equal(grid[3][3].candy?.special, 'none');
    assert.ok(findValidMoves(grid).length > 0);
  });

  it('builds VS Gummi Bot Duel board with 8x7 layout, 16 shared moves, and no starting specials', () => {
    const level = createDuelLevelConfig();
    assert.equal(level.id, DUEL_LEVEL_ID);
    assert.equal(level.sugarMode, 'duel');
    assert.equal(level.rows, 8);
    assert.equal(level.cols, 7);
    assert.equal(level.duelTurnsEach, DUEL_TURNS_EACH);
    assert.equal(level.moves, DUEL_TOTAL_MOVES);

    const grid = createBoard(level, makeSeededRng(101));
    assert.equal(grid[2][2].obstacle.ice, 1);
    assert.equal(grid[3][2].candy?.special, 'none');
    assert.ok(findValidMoves(grid).length > 0);
  });

  it('builds Zen Sugar Garden with symmetrical underlay, no starting specials, and infinite moves', () => {
    const level = createZenLevelConfig();
    assert.equal(level.id, ZEN_LEVEL_ID);
    assert.equal(level.sugarMode, 'zen');
    assert.equal(level.moves, ZEN_INFINITE_MOVES);
    assert.equal(level.rows, 9);
    assert.equal(level.cols, 7);

    const grid = createBoard(level, makeSeededRng(7));
    assert.equal(grid[1][1].obstacle.glaze, 1);
    assert.equal(grid[2][3].obstacle.jam, 1);
    assert.equal(grid[0][0].candy?.special, 'none');
    assert.ok(findValidMoves(grid).length > 0);
    assert.equal(createSugarModeLevel('zen').id, ZEN_LEVEL_ID);
  });
});

describe('Licorice King Boss rules', () => {
  it('computes match damage proportional to matched cells and cascade multiplier', () => {
    assert.equal(computeBossMatchDamage(0, 1), 0);
    assert.equal(computeBossMatchDamage(3, 1), 30);
    assert.equal(computeBossMatchDamage(4, 2), 80);
    assert.equal(computeBossMatchDamage(4, 9), 120, 'long cascades stop adding damage');
    assert.equal(BOSS_COMBO_BURST_DAMAGE, 600);
  });

  it('curses only normal non-special uncaged candies on row >= 1', () => {
    const level = createBossLevelConfig();
    const grid = createBoard(level, makeSeededRng(99));

    const targets = selectBossCurseTargets(grid, 2, makeSeededRng(12));
    assert.equal(targets.length, 2);
    for (const t of targets) {
      assert.ok(t.row >= 1, 'should avoid top dispenser row');
      const cell = grid[t.row][t.col];
      assert.equal(cell.candy?.special, 'none');
      assert.equal(cell.obstacle.cage, 0);
    }

    const cursed = applyBossLicoriceCurse(grid, 2, makeSeededRng(12));
    assert.equal(cursed.length, 2);
    for (const pos of cursed) {
      assert.equal(grid[pos.row][pos.col].obstacle.cage, 1);
    }
  });
});

describe('VS Gummi Bot Duel rules', () => {
  it('picks a legal swap for both smart and playful random branches', () => {
    const level = createDuelLevelConfig();
    const grid = createBoard(level, makeSeededRng(55));
    const smartMove = pickDuelBotMove(grid, level.objectives, {}, () => 0.1);
    const randomMove = pickDuelBotMove(grid, level.objectives, {}, () => 0.95);
    assert.ok(smartMove, 'smart bot move should exist');
    assert.ok(randomMove, 'random bot move should exist');
    const valid = findValidMoves(grid);
    const isValid = (mv: { from: { row: number; col: number }; to: { row: number; col: number } }) =>
      valid.some(
        (v) =>
          (v.from.row === mv.from.row &&
            v.from.col === mv.from.col &&
            v.to.row === mv.to.row &&
            v.to.col === mv.to.col) ||
          (v.from.row === mv.to.row &&
            v.from.col === mv.to.col &&
            v.to.row === mv.from.row &&
            v.to.col === mv.from.col),
      );
    assert.ok(isValid(smartMove));
    assert.ok(isValid(randomMove));
  });

  it('evaluates Duel win, tie, and loss outcomes accurately', () => {
    assert.equal(evaluateDuelOutcome(5200, 4800), 'win');
    assert.equal(evaluateDuelOutcome(4800, 4800), 'tie');
    assert.equal(evaluateDuelOutcome(3100, 4800), 'loss');
  });
});

describe('Sugar mode stats & rewards persistence', () => {
  it('records Boss wins, Duel wins, and Zen best scores with monotonic high scores', () => {
    const b1 = recordBossRun(undefined, { won: true, score: 12400 });
    assert.equal(b1.stats.bossWins, 1);
    assert.equal(b1.stats.bossBestScore, 12400);
    assert.equal(b1.isNewBest, true);
    assert.ok(b1.coinsEarned >= 70);

    const d1 = recordDuelRun(b1.stats, { result: 'win', youScore: 6800 });
    assert.equal(d1.stats.duelWins, 1);
    assert.equal(d1.stats.duelGamesPlayed, 1);
    assert.equal(d1.stats.duelBestScore, 6800);

    const d2 = recordDuelRun(d1.stats, { result: 'loss', youScore: 3200 });
    assert.equal(d2.stats.duelWins, 1);
    assert.equal(d2.stats.duelGamesPlayed, 2);
    assert.equal(d2.stats.duelBestScore, 6800);
    assert.equal(d2.isNewBest, false);

    const z1 = recordZenScore(d2.stats, 9400);
    assert.equal(z1.stats.zenBestScore, 9400);
    assert.equal(z1.isNewBest, true);
    assert.ok(z1.coinsEarned > 0);
  });

  it('triggers Boss Enraged phase at <= 40% HP with escalated curses and combo burst bonus', () => {
    assert.equal(isBossEnraged(BOSS_MAX_HP * 0.41, BOSS_MAX_HP), false);
    assert.equal(isBossEnraged(BOSS_MAX_HP * 0.4, BOSS_MAX_HP), true);
    assert.equal(isBossEnraged(0, BOSS_MAX_HP), false);
    assert.equal(getBossCurseCount(BOSS_MAX_HP * 0.6, BOSS_MAX_HP), 2);
    assert.equal(getBossCurseCount(BOSS_MAX_HP * 0.3, BOSS_MAX_HP), 3);
    assert.equal(computeBossComboBurstDamage(false), 600);
    assert.equal(computeBossComboBurstDamage(true), 750);
  });

  it('computes Duel tug-of-war share clamped for readable HUD bars and accurate lead status', () => {
    assert.deepEqual(computeDuelLeadMetrics(0, 0), {
      youSharePct: 50,
      botSharePct: 50,
      leadDelta: 0,
      status: 'tied',
    });
    const leading = computeDuelLeadMetrics(9000, 1000);
    assert.equal(leading.status, 'leading');
    assert.equal(leading.leadDelta, 8000);
    assert.equal(leading.youSharePct, 88);
    assert.equal(leading.botSharePct, 12);

    const trailing = computeDuelLeadMetrics(1200, 3600);
    assert.equal(trailing.status, 'trailing');
    assert.equal(trailing.leadDelta, -2400);
    assert.equal(trailing.youSharePct, 25);
    assert.equal(trailing.botSharePct, 75);
  });

  it('evaluates serene Zen Harmony tiers monotonically', () => {
    assert.equal(getZenHarmonyTier(0).name, 'Petal Breeze');
    assert.equal(getZenHarmonyTier(3000).name, 'Honey Dew');
    assert.equal(getZenHarmonyTier(8200).name, 'Lotus Bloom');
    assert.equal(getZenHarmonyTier(16000).name, 'Starlight Drift');
    const maxTier = getZenHarmonyTier(32000);
    assert.equal(maxTier.name, 'Crystal Nirvana');
    assert.equal(maxTier.nextThreshold, null);
    assert.equal(maxTier.pointsToNext, 0);
  });

  it('merges SugarModeStats and levelBestScores monotonically during cloud profile sync', () => {
    const mergedDirect = mergeSugarModeStats(
      { bossWins: 3, bossBestScore: 15000, duelWins: 1, zenBestScore: 4000 },
      { bossWins: 1, bossBestScore: 18500, duelWins: 4, duelBestScore: 9200, zenBestScore: 11200 },
    );
    assert.equal(mergedDirect.bossWins, 3);
    assert.equal(mergedDirect.bossBestScore, 18500);
    assert.equal(mergedDirect.duelWins, 4);
    assert.equal(mergedDirect.duelBestScore, 9200);
    assert.equal(mergedDirect.zenBestScore, 11200);

    const local = {
      ...createDefaultProgress(),
      levelBestScores: { '1': 4200, '2': 6100 },
      sugarModeStats: {
        bossWins: 2,
        bossGamesPlayed: 3,
        bossBestScore: 14000,
        duelWins: 1,
        duelGamesPlayed: 2,
        duelBestScore: 5500,
        zenBestScore: 8000,
      },
    };
    const synced = mergeRemotePlayerProfile(local, {
      levelBestScores: { '1': 5900, '3': 7800 },
      sugarModeStats: {
        bossWins: 1,
        bossGamesPlayed: 4,
        bossBestScore: 19200,
        duelWins: 3,
        duelGamesPlayed: 5,
        duelBestScore: 7100,
        zenBestScore: 6000,
      },
    });
    assert.equal(synced.levelBestScores['1'], 5900);
    assert.equal(synced.levelBestScores['2'], 6100);
    assert.equal(synced.levelBestScores['3'], 7800);
    assert.equal(synced.sugarModeStats?.bossWins, 2);
    assert.equal(synced.sugarModeStats?.bossBestScore, 19200);
    assert.equal(synced.sugarModeStats?.duelWins, 3);
    assert.equal(synced.sugarModeStats?.zenBestScore, 8000);
  });

  it('binds both N and B to toggle-music and preserves Colorblind Candy Symbols across presets', () => {
    const baseInput = {
      repeat: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      isEditableTarget: false,
      shellState: 'title' as const,
      modalOpen: false,
      hasArmedBooster: false,
    };
    assert.deepEqual(resolveGlobalShortcutAction({ ...baseInput, key: 'n' }), {
      type: 'toggle-music',
    });
    assert.deepEqual(resolveGlobalShortcutAction({ ...baseInput, key: 'N' }), {
      type: 'toggle-music',
    });
    assert.deepEqual(resolveGlobalShortcutAction({ ...baseInput, key: 'b' }), {
      type: 'toggle-music',
    });

    assert.equal(DEFAULT_GRAPHICS_SETTINGS.colorblindSymbols, false);
    const enabled = updateGraphicsSetting(DEFAULT_GRAPHICS_SETTINGS, 'colorblindSymbols', true);
    assert.equal(enabled.colorblindSymbols, true);
    assert.equal(enabled.quality, 'high', 'toggling accessibility symbols preserves quality preset');

    const switchedLow = applyGraphicsPreset('low', enabled.colorblindSymbols);
    assert.equal(switchedLow.quality, 'low');
    assert.equal(switchedLow.colorblindSymbols, true);

    const sanitized = sanitizeGraphicsSettings({ colorblindSymbols: true });
    assert.equal(sanitized.colorblindSymbols, true);

    const vfx = new GameVfxState();
    assert.equal(vfx.colorblindSymbolsEnabled, false);
    vfx.applyGraphicsSettings(enabled);
    assert.equal(vfx.colorblindSymbolsEnabled, true);
  });
});

describe('Licorice King stun', () => {
  it('starts the curse countdown over after a combo, and counts down otherwise', () => {
    assert.equal(nextBossCurseCounter(1, true), BOSS_ATTACK_INTERVAL);
    assert.equal(nextBossCurseCounter(3, false), 2);
    assert.equal(nextBossCurseCounter(1, false), 0);
  });

  it('throws a few of the cleared candies at him, spread over the clear', () => {
    const clears = Array.from({ length: 12 }, (_, col) => ({ type: 'clear' as const, row: 2, col, color: 'blue' as const }));
    const thrown = pickBossThrows(clears);
    assert.equal(thrown.length, 5);
    assert.equal(new Set(thrown.map((ef) => ef.col)).size, 5);
    assert.ok(thrown.every((ef) => ef.objectiveId === 'boss-hp'));
    assert.deepEqual(pickBossThrows([]), []);
  });
});

it('the Licorice King returns stronger after each defeat, up to a limit', () => {
  const hp = (wins: number) => createBossLevelConfig(wins).bossMaxHp;
  assert.deepEqual([0, 1, 2, 3, 4, 99].map(hp), [BOSS_MAX_HP, 17000, 19000, BOSS_TOP_HP, BOSS_TOP_HP, BOSS_TOP_HP]);
  assert.equal(getBossName(BOSS_MAX_HP), 'Licorice King');
  assert.equal(getBossName(BOSS_TOP_HP), 'Licorice King IV');
  // Beating a stronger King pays a little more.
  const coins = (bossWins: number) =>
    recordBossRun({ ...ensureSugarModeStats(), bossWins, bossBestScore: 99999 }, { won: true, score: 20000 }).coinsEarned;
  assert.equal(coins(1) - coins(0), 10);
  assert.equal(coins(50) - coins(0), 30);
});

describe('duel turn counter', () => {
  it('counts down only the player\'s own turns', () => {
    // The player moves on even counts; the number drops on their move and holds through Camila's
    for (let left = DUEL_TOTAL_MOVES; left >= 0; left--) {
      const used = DUEL_TOTAL_MOVES - left;
      assert.equal(duelTurnsLeft(left, left % 2 === 0), DUEL_TURNS_EACH - Math.ceil(used / 2));
    }
    assert.equal(duelTurnsLeft(DUEL_TOTAL_MOVES, true), DUEL_TURNS_EACH);
  });
});
