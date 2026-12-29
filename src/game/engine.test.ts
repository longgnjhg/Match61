import test from 'node:test';
import assert from 'node:assert/strict';
import type { SpecialType } from './types';
import {
  AMBIENT_BACKDROP_MULTIPLIER,
  ANIMATION_SPEED_SCALE,
  AUTO_PLAY_SPEED_SCALE,
  BASE_POPUP_TEXT_SCALE,
  CLEAR_TILE_FLASH_DELAY,
  CLEAR_TILE_FLASH_DURATION,
  CLEAR_TILE_FLASH_OPACITY,
  computeAutoPlayDelay,
  computeBeamSurgeEnvelope,
  computeBoardCascadeGlow,
  computeBoardCornerGlint,
  computeBoardRippleOffset,
  computeBoardWaveDelay,
  computeCameraImpulse,
  computeCandyIdleWave,
  computeColorBombNovaSpoke,
  computeComboPulseEnvelope,
  computeColumnCompressionWave,
  computeDragAnticipation,
  computeDragTargetCell,
  computeEntryDelayStep,
  computeExplosionRippleLayers,
  computeFallMotionStreak,
  computeFantasyParticleColor,
  computeFantasyPracticeAura,
  computeFishJumpState,
  computeFlyerFlightState,
  computeFlyerScale,
  computeHintNudge,
  computeHudRingGlow,
  computeIdleSheenProgress,
  computeJuiceSplashState,
  computeLandingBounce,
  computeLandingMicroBurstScale,
  computeMatchBeamWave,
  computeMovesUrgencyPulse,
  computeNeighborRipple,
  computeObstacleExplosionShockShake,
  computeObstaclePreExplosionShake,
  computeParticleBounceStep,
  computeParticleScaleEnvelope,
  computePoppingTransform,
  computeSwapBurstState,
  computePracticeArcChoreography,
  computePracticeBracketPulse,
  computePracticePointerHalo,
  computePracticeRibbonPulse,
  computePracticeRingPulse,
  computePracticeSparkleOrbit,
  computePracticeTileHalo,
  computeStarProgressPreview,
  computeVfxNovaRays,
  computeVictorySparkleVisual,
  computeWrappedPreExplosionShake,
  createVictoryCannonBurst,
  createVictoryGoldSparkles,
  createVictoryMuzzleFlash,
  EXPLOSION_OBSTACLE_SHAKE_DURATION,
  PRE_EXPLOSION_OBSTACLE_SHAKE_DURATION,
  computeRevertBounceState,
  computeScorePopupArc,
  computeSelectionPulse,
  computeSelectionReticleState,
  computeShockwaveRippleEnvelope,
  computeSpecialIdleBreath,
  computeSwapArcState,
  computeTileFlashProgress,
  computeTileFlashState,
  computeTutorialSwipePhase,
  FANTASY_PRACTICE_PALETTE,
  FISH_STEP1_TARGET_DISTANCE_ITEMS,
  generateLightningBoltPath,
  getLeaderboardRankBadgeMeta,
  POPUP_TEXT_SCALE,
  POPUP_TEXT_SCALE_MULTIPLIER,
  scaleAnimationDt,
  shouldDrawCandyContactShadow,
  stepAnimatedCounter,
  stepDampedSpring,
  stepDiagonalSlide,
  stepGravityFall,
  stepVictoryConfettiPiece,
  VICTORY_CONFETTI_PALETTE,
  VICTORY_GOLD_PALETTE,
  WRAPPED_PRE_EXPLOSION_SHAKE_DURATION,
} from './animation';
import { findSmartBestMove } from './bot';
import {
  applyBooster,
  applyGravityAndRefill,
  applyWinStreakBonuses,
  areObjectivesComplete,
  calculateStars,
  canDetonateSingleSpecial,
  collectObstaclesNearExplosion,
  collectObstaclesThreatenedByExplosion,
  computeBottomActiveRows,
  computeExplosionImpulses,
  computeFeverMultiplier,
  hasCellObstacle,
  computeTopActiveRows,
  countDropTargetsOnBoard,
  countMysteryCandiesOnBoard,
  countRemainingObstacles,
  createBoard,
  detectCombo,
  detonateSingleSpecial,
  findMatches,
  findObjectiveMatchingCells,
  findSpecialComboPairs,
  findValidMoves,
  FISH_FLIGHT_DURATION,
  hasSolidBlocker,
  isSwappableCell,
  isValidSwap,
  previewComboLightningTargets,
  previewSwapOutcome,
  resetPieceIdCounter,
  resolveCombo,
  resolveDropTargets,
  resolveFishStrikes,
  resolveMatches,
  rollMysterySpecial,
  selectCandyUfoTargets,
  selectMagicWandTargets,
  shouldStartWinBonusSequence,
  shuffleBoard,
  spreadChocolateAfterTurn,
  swapCandiesInPlace,
  triggerFeverOverdriveBonus,
  WIN_BONUS_SEQUENCE_ENABLED,
} from './engine';
import {
  applyGraphicsPreset,
  DEFAULT_GRAPHICS_SETTINGS,
  getEffectiveDpr,
  getPostProcessingLabel,
  getResolutionLabel,
  GRAPHICS_PRESETS,
  inferQualityPreset,
  sanitizeGraphicsSettings,
  updateGraphicsSetting,
} from './graphics';
import {
  BASE_LEVEL_COUNT,
  generateProceduralLevel,
  getCampaignSummary,
  getChapterProgress,
  getLevelBonusCoins,
  getLevelById,
  getLevelDifficulty,
  getLevelLayoutPreview,
  getLevelMechanicTags,
  getNextRecommendedLevel,
  LEVEL_CHAPTERS,
  LEVELS,
  MAX_LEVEL_COLS,
  MAX_LEVEL_OBJECTIVE_TARGET,
  MAX_LEVEL_ROWS,
  MIN_LEVEL_COLS,
  MIN_LEVEL_ROWS,
} from './levels';
import {
  applyGameplayQuestDelta,
  canClaimFreeWheelSpin,
  claimDailyQuest,
  claimMasterQuestChest,
  ensureCurrentQuestState,
  executeWheelSpin,
  getClaimableDailyQuestCount,
  getDailyQuestsForDate,
  MASTER_QUEST_CHEST,
  pickWeightedWheelSlice,
  WHEEL_SLICES,
  WHEEL_SPIN_COST,
} from './quests';
import {
  applyDailyRewardClaim,
  calculateCampaignCoins,
  claimStarChest,
  createDefaultProgress,
  evaluateDailyStatus,
  EXTRA_MOVES_COST,
  getClaimableStarChests,
  getWinStreakTier,
  purchaseExtraMoves,
  purchaseShopItem,
} from './rewards';
import {
  ACHIEVEMENTS,
  applyCareerStatDelta,
  claimAchievement,
  getAchievementValue,
  getClaimableAchievementCount,
  isAchievementUnlocked,
} from './achievements';
import {
  DAILY_CHALLENGE_LEVEL_ID,
  DAILY_CHALLENGE_REWARD,
  DAILY_TWISTS,
  getDailyChallengeLevel,
  isDailyChallengeCompletedToday,
  recordDailyChallengeCompletion,
} from './dailyChallenge';
import {
  buildCustomLevelConfig,
  createDraftFromTemplate,
  decodeCustomLevelCode,
  encodeCustomLevelCode,
  fillEntireLayout,
  generateRandomStudioDraft,
  getSymmetryCoords,
  paintLayoutCell,
  sanitizeCustomLevelDraft,
  STUDIO_TEMPLATES,
  validateCustomLevelDraft,
} from './levelStudio';
import {
  COMBO_PREVIEW_META,
  computeRushTimeBonus,
  countRushTumblingObstacles,
  createRushLevelConfig,
  evaluateDynamicRushTimeBonus,
  getRushRankTier,
  getRushWaveForScore,
  recordRushRun,
  RUSH_ARENAS,
  RUSH_CLUTCH_THRESHOLD_SECONDS,
  RUSH_DURATION_SECONDS,
  seedInitialRushTumblingObstacles,
} from './rushMode';
import {
  colToStereoPan,
  computeCascadeChordInterval,
  computeCascadeHarmonicProfile,
  computeObstacleCrackPitch,
  computeStarMilestoneChord,
  isValidSoundProfile,
  MAX_CONCURRENT_AUDIO_EFFECTS,
  SFX_PRIORITY,
  SfxConcurrencyLimiter,
  shouldPlayClickSwapSfx,
  SOUND_PROFILES,
  soundEngine,
} from './sound';
import {
  GameVfxState,
  MAX_CONCURRENT_EXPLOSION_EFFECTS,
  MAX_CONCURRENT_PRACTICAL_EFFECTS,
  renderFlyerOverlay,
} from './renderer';
import {
  BOOSTER_ICON_PATHS,
  FLYER_PROP_PATHS,
  getBackdropImagePath,
  getCandyIconPath,
  getSpriteLoadVersion,
  THEME_BACKGROUND_PATHS,
} from './spriteAtlas';
import {
  cycleVisualTheme,
  DEFAULT_VISUAL_THEME,
  getThemesByCategory,
  getVisualTheme,
  isValidVisualThemeId,
  VISUAL_THEMES,
} from './themes';
import {
  ALL_OBSTACLE_TYPES,
  createEmptyObstacle,
  SOLID_FROST_OBSTACLES,
  type CandyColor,
  type GridCell,
  type LevelConfig,
} from './types';

function makeSeededRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function buildCustomGrid(
  colorRows: string[],
  specials: Record<
    string,
    'striped-h' | 'striped-v' | 'wrapped' | 'fish' | 'color-bomb' | 'mystery' | 'drop-target'
  > = {},
): GridCell[][] {
  const colorMap: Record<string, CandyColor> = {
    R: 'red',
    O: 'orange',
    Y: 'yellow',
    G: 'green',
    B: 'blue',
    P: 'purple',
  };
  let id = 1000;
  return colorRows.map((rowStr, r) =>
    rowStr.split('').map((ch, c) => {
      if (ch === ' ') {
        return { row: r, col: c, active: false, obstacle: createEmptyObstacle(), candy: null };
      }
      const key = `${r},${c}`;
      return {
        row: r,
        col: c,
        active: true,
        obstacle: createEmptyObstacle(),
        candy: {
          id: id++,
          color: colorMap[ch] ?? 'red',
          special: specials[key] ?? 'none',
          row: r,
          col: c,
          x: c,
          y: r,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
          rotation: 0,
          pulsePhase: 0,
        },
      };
    }),
  );
}

test('createBoard builds shaped levels with zero initial matches and >= 1 valid move', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(101);
  assert.equal(MIN_LEVEL_ROWS, 9);
  assert.equal(MIN_LEVEL_COLS, 7);
  assert.equal(MAX_LEVEL_ROWS, 10);
  assert.equal(MAX_LEVEL_COLS, 8);
  for (const level of LEVELS) {
    assert.ok(
      level.rows >= MIN_LEVEL_ROWS &&
        level.cols >= MIN_LEVEL_COLS &&
        level.rows <= MAX_LEVEL_ROWS &&
        level.cols <= MAX_LEVEL_COLS,
      `Level ${level.id} must be between 9×7 and 10×8`,
    );
    assert.equal(level.rows, level.cols + 2, `Level ${level.id} must satisfy rows = cols + 2`);
    const grid = createBoard(level, rng);
    assert.equal(grid.length, level.rows);
    assert.equal(grid[0].length, level.cols);
    assert.equal(findMatches(grid).length, 0, `Level ${level.id} should start with 0 matches`);
    assert.ok(findValidMoves(grid).length > 0, `Level ${level.id} should have >= 1 valid move`);
  }
});

test('findMatches detects 4-in-a-row Striped, 5-in-a-row Color Bomb, L/T Wrapped, and 2x2 Fish', () => {
  // 4-in-a-row horizontal -> striped-v
  const grid4 = buildCustomGrid([
    'RRRRG',
    'BYPYB',
    'GPBRG',
    'YGBPY',
    'PRYGB',
  ]);
  const m4 = findMatches(grid4);
  assert.equal(m4.length, 1);
  assert.equal(m4[0].spawnSpecial, 'striped-v');

  // 5-in-a-row -> color-bomb
  const grid5 = buildCustomGrid([
    'YYYYY',
    'BGRPB',
    'PRBGY',
    'GBYPR',
    'RPBGY',
  ]);
  const m5 = findMatches(grid5);
  assert.equal(m5.length, 1);
  assert.equal(m5[0].spawnSpecial, 'color-bomb');

  // L/T intersection -> wrapped
  const gridT = buildCustomGrid([
    'GGGBY',
    'RGPYR',
    'BGPRB',
    'YRBPY',
    'PYRGB',
  ]);
  const mT = findMatches(gridT);
  assert.equal(mT.length, 1);
  assert.equal(mT[0].spawnSpecial, 'wrapped');

  // 2x2 square -> Swedish Fish
  const gridFish = buildCustomGrid([
    'BBYRG',
    'BBGPY',
    'RYBPG',
    'GPYRB',
    'PRGYB',
  ]);
  const mFish = findMatches(gridFish);
  assert.equal(mFish.length, 1);
  assert.equal(mFish[0].spawnSpecial, 'fish');

  // 2x2 square overlapping a horizontal 3-in-a-row -> merges into 1 fish group of 5 cells
  const gridFishExt = buildCustomGrid([
    'BBBYR',
    'BBGPY',
    'RYBPG',
    'GPYRB',
    'PRGYB',
  ]);
  const mFishExt = findMatches(gridFishExt, [{ row: 1, col: 1 }]);
  assert.equal(mFishExt.length, 1);
  assert.equal(mFishExt[0].spawnSpecial, 'fish');
  assert.equal(mFishExt[0].cells.length, 5);
  assert.deepEqual(mFishExt[0].spawnPos, { row: 1, col: 1 });

  // 2x3 block -> merges both plain 3-matches into 1 fish group of 6 cells (no double fish)
  const gridFish2x3 = buildCustomGrid([
    'BBBYR',
    'BBBPY',
    'RYGPG',
    'GPYRB',
    'PRGYB',
  ]);
  const mFish2x3 = findMatches(gridFish2x3);
  assert.equal(mFish2x3.length, 1);
  assert.equal(mFish2x3[0].spawnSpecial, 'fish');
  assert.equal(mFish2x3[0].cells.length, 6);

  // 2x2 square overlapping a vertical 3-in-a-row -> merges into 1 fish group of 5 cells
  const gridFishVert = buildCustomGrid([
    'BBYRG',
    'BBGPY',
    'BYRPG',
    'GPYRB',
    'PRGYB',
  ]);
  const mFishVert = findMatches(gridFishVert);
  assert.equal(mFishVert.length, 1);
  assert.equal(mFishVert[0].spawnSpecial, 'fish');
  assert.equal(mFishVert[0].cells.length, 5);

  // 4-in-a-row overlapping a 2x2 square still prioritizes striped special
  const gridFourPlusSquare = buildCustomGrid([
    'BBBBR',
    'BBGPY',
    'RYBPG',
    'GPYRB',
    'PRGYB',
  ]);
  const mFourSq = findMatches(gridFourPlusSquare);
  assert.equal(mFourSq.length, 1);
  assert.equal(mFourSq[0].spawnSpecial, 'striped-v');
});

test('power-up combos resolve Striped+Striped Cross Laser and Color Bomb+Color Bomb Prism Storm', () => {
  const rng = makeSeededRng(77);
  const gridCross = buildCustomGrid(
    [
      'RYGBP',
      'GBPRY',
      'PRYGB',
      'YGBPR',
      'BPRYG',
    ],
    { '2,2': 'striped-h', '2,3': 'striped-v' },
  );
  assert.equal(detectCombo(gridCross[2][2].candy, gridCross[2][3].candy), 'striped-striped');
  assert.equal(isValidSwap(gridCross, { row: 2, col: 2 }, { row: 2, col: 3 }), true);

  const progress: Record<string, number> = {};
  const resCross = resolveCombo(
    gridCross,
    { row: 2, col: 2 },
    { row: 2, col: 3 },
    [],
    progress,
    1,
    1,
    rng,
  );
  assert.ok(resCross.effects.some((e) => e.type === 'laser-h'));
  assert.ok(resCross.effects.some((e) => e.type === 'laser-v'));
  assert.ok(resCross.clearedCount >= 9);

  // Color Bomb + Color Bomb wipes entire 5x5 board
  const gridPrism = buildCustomGrid(
    [
      'RYGBP',
      'GBPRY',
      'PRYGB',
      'YGBPR',
      'BPRYG',
    ],
    { '2,2': 'color-bomb', '2,3': 'color-bomb' },
  );
  const resPrism = resolveCombo(
    gridPrism,
    { row: 2, col: 2 },
    { row: 2, col: 3 },
    [],
    {},
    1,
    1.5,
    rng,
  );
  assert.ok(resPrism.effects.some((e) => e.type === 'lightning'));
  assert.equal(resPrism.clearedCount, 25);
  assert.ok(resPrism.pointsEarned >= 3000);
});

test('jam & ice obstacles clear and update level objectives', () => {
  const rng = makeSeededRng(12);
  const grid = buildCustomGrid([
    'RRRGY',
    'BPGYB',
    'GYBPR',
    'PRYBG',
    'YBGPR',
  ]);
  grid[0][0].obstacle.jam = 1;
  grid[0][1].obstacle.ice = 1;
  const objectives: LevelConfig['objectives'] = [
    { id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 1, label: 'Berry Jam' },
    { id: 'ice', kind: { type: 'ice' }, target: 1, label: 'Ice' },
  ];
  const progress: Record<string, number> = {};
  const matches = findMatches(grid);
  const res = resolveMatches(grid, matches, objectives, progress, 1, 1, rng);
  assert.equal(grid[0][0].obstacle.jam, 0);
  assert.equal(grid[0][1].obstacle.ice, 0);
  assert.equal(progress.jam, 1);
  assert.equal(progress.ice, 1);
  assert.equal(areObjectivesComplete(objectives, progress, res.pointsEarned), true);
});

test('gravity and refill populate every active cell on shaped boards', () => {
  const rng = makeSeededRng(55);
  const level = LEVELS[0];
  const grid = createBoard(level, rng);
  // Punch a hole in open candy tiles
  grid[1][3].candy = null;
  grid[1][4].candy = null;
  const moved = applyGravityAndRefill(grid, level, rng);
  assert.equal(moved, true);
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      if (grid[r][c].active && !hasSolidBlocker(grid[r][c])) {
        assert.ok(grid[r][c].candy !== null, `Active cell ${r},${c} must have candy after refill`);
      } else {
        assert.equal(grid[r][c].candy, null);
      }
    }
  }
});

test('boosters, Fever multiplier, star thresholds, and daily reward streaks work accurately', () => {
  const rng = makeSeededRng(99);
  const grid = createBoard(LEVELS[0], rng);
  const resHammer = applyBooster(grid, 'hammer', { row: 3, col: 3 }, LEVELS[0].objectives, {}, 1, rng);
  assert.equal(resHammer.applied, true);
  assert.equal(grid[3][3].candy, null);

  assert.equal(computeFeverMultiplier(0), 1.0);
  assert.equal(computeFeverMultiplier(40), 1.25);
  assert.equal(computeFeverMultiplier(70), 1.5);
  assert.equal(computeFeverMultiplier(100), 2.0);
  assert.equal(calculateStars(8000, [3500, 7500, 12500]), 2);

  // Daily rewards streak test
  const baseProgress = createDefaultProgress();
  const day1Date = new Date('2026-12-07T10:00:00Z');
  const status1 = evaluateDailyStatus(baseProgress.lastClaimDate, baseProgress.dailyStreak, day1Date);
  assert.equal(status1.canClaim, true);
  assert.equal(status1.nextRewardDay, 1);

  const claim1 = applyDailyRewardClaim(baseProgress, day1Date);
  assert.ok(claim1 !== null);
  assert.equal(claim1!.updated.dailyStreak, 1);
  assert.equal(claim1!.updated.boosters.hammer, baseProgress.boosters.hammer + 2);
  assert.equal(claim1!.updated.coins, baseProgress.coins + 100);

  // Cannot claim twice same UTC day
  const statusSameDay = evaluateDailyStatus(
    claim1!.updated.lastClaimDate,
    claim1!.updated.dailyStreak,
    day1Date,
  );
  assert.equal(statusSameDay.canClaim, false);

  // Next consecutive UTC day advances to Day 2
  const day2Date = new Date('2026-12-08T08:00:00Z');
  const status2 = evaluateDailyStatus(
    claim1!.updated.lastClaimDate,
    claim1!.updated.dailyStreak,
    day2Date,
  );
  assert.equal(status2.canClaim, true);
  assert.equal(status2.nextRewardDay, 2);

  // Skipping a day resets to Day 1
  const day4Date = new Date('2026-12-10T08:00:00Z');
  const statusReset = evaluateDailyStatus(
    claim1!.updated.lastClaimDate,
    claim1!.updated.dailyStreak,
    day4Date,
  );
  assert.equal(statusReset.canClaim, true);
  assert.equal(statusReset.nextRewardDay, 1);

  // Silence unused import lint
  assert.equal(typeof swapCandiesInPlace, 'function');
  assert.equal(typeof shuffleBoard, 'function');
});

test('visual themes registry provides 5 neon light backgrounds, category filters, validation, and cycling', () => {
  const neonThemes = getThemesByCategory('neon');
  assert.equal(neonThemes.length, 5);
  assert.deepEqual(
    neonThemes.map((t) => t.id),
    ['neon-pulse', 'neon-prism', 'neon-aurora', 'neon-sunset', 'neon-circuit'],
  );
  for (const nt of neonThemes) {
    assert.equal(nt.isDark, true);
    assert.ok(nt.boardOuterGlow, `${nt.id} should define a luminous neon board outer glow`);
  }

  assert.equal(getThemesByCategory('dark').length, 3);
  const brightThemes = getThemesByCategory('classic');
  assert.equal(brightThemes.length, 3);
  for (const bt of brightThemes) {
    assert.equal(bt.isDark, false, `${bt.id} should be a light/bright theme`);
  }
  assert.equal(getThemesByCategory('all').length, VISUAL_THEMES.length);
  assert.equal(VISUAL_THEMES.length, 11);

  assert.equal(isValidVisualThemeId('neon-pulse'), true);
  assert.equal(isValidVisualThemeId('neon-prism'), true);
  assert.equal(isValidVisualThemeId('neon-aurora'), true);
  assert.equal(isValidVisualThemeId('neon-sunset'), true);
  assert.equal(isValidVisualThemeId('neon-circuit'), true);
  assert.equal(isValidVisualThemeId('mint-sorbet'), false);
  assert.equal(isValidVisualThemeId('sunlit-citrus'), true);
  assert.equal(isValidVisualThemeId('sakura-breeze'), true);
  assert.equal(isValidVisualThemeId('unknown-theme'), false);
  assert.equal(getVisualTheme(DEFAULT_VISUAL_THEME).id, 'classic');

  // Cycling walks cleanly through all themes and wraps back to start
  let cur = VISUAL_THEMES[0].id;
  for (let i = 0; i < VISUAL_THEMES.length; i++) {
    cur = cycleVisualTheme(cur);
  }
  assert.equal(cur, VISUAL_THEMES[0].id);

  // Every theme sets crystal checkerboard item tile opacity to 0.7 and HUD panel backgrounds to 0.7
  for (const theme of VISUAL_THEMES) {
    assert.ok(theme.tileEvenFill.endsWith(', 0.7)'), `${theme.id} tileEvenFill should be 0.7 opacity`);
    assert.ok(theme.tileOddFill.endsWith(', 0.7)'), `${theme.id} tileOddFill should be 0.7 opacity`);
    assert.ok(theme.hudStripClass.includes('/70'), `${theme.id} hudStripClass should use 0.7 background opacity`);
    assert.ok(theme.hudDockClass.includes('/70'), `${theme.id} hudDockClass should use 0.7 background opacity`);
  }
});

test('all 14 obstacles clear properly and update obstacle level targets', () => {
  assert.equal(ALL_OBSTACLE_TYPES.length, 14);
  const rng = makeSeededRng(303);

  for (const obs of ALL_OBSTACLE_TYPES) {
    const grid = buildCustomGrid([
      'RRRGY',
      'BPGYB',
      'GYBPR',
      'PRYBG',
      'YBGPR',
    ]);
    const isSolid = SOLID_FROST_OBSTACLES.includes(obs);
    const targetRow = isSolid ? 1 : 0;
    const targetCol = 0;
    if (isSolid) {
      grid[targetRow][targetCol].candy = null;
    }
    grid[targetRow][targetCol].obstacle[obs] = 1;
    assert.equal(countRemainingObstacles(grid)[obs], 1);

    const objectives: LevelConfig['objectives'] = [
      { id: obs, kind: { type: 'obstacle', obstacle: obs }, target: 1, label: obs },
    ];
    const progress: Record<string, number> = {};
    const matches = findMatches(grid);
    const res = resolveMatches(grid, matches, objectives, progress, 1, 1, rng);

    assert.equal(
      grid[targetRow][targetCol].obstacle[obs],
      0,
      `Obstacle ${obs} should decrement to 0 on match`,
    );
    assert.equal(progress[obs], 1, `Objective progress for ${obs} should increment to 1`);
    assert.ok(
      res.effects.some((ef) => ef.type === 'objective-fly' && ef.obstacle === obs),
      `Should emit objective-fly effect tagged with obstacle ${obs}`,
    );
    assert.equal(areObjectivesComplete(objectives, progress, res.pointsEarned), true);
  }
});

test('100 handcrafted levels cover all 14 obstacles and Lv 101-200 auto-generate endless playable levels', () => {
  assert.equal(BASE_LEVEL_COUNT, 100);
  assert.equal(LEVELS.length, 100);

  const seenObstacles = new Set<string>();
  const seenColorCounts = new Set<number>();
  const rng = makeSeededRng(404);
  for (let i = 0; i < LEVELS.length; i++) {
    const lvl = LEVELS[i];
    assert.equal(lvl.id, i + 1, `Campaign level index ${i} must have id ${i + 1}`);
    assert.ok(
      lvl.colors.length >= 4 && lvl.colors.length <= 5,
      `Level ${lvl.id} must have 4 to 5 colors (got ${lvl.colors.length})`,
    );
    seenColorCounts.add(lvl.colors.length);
    assert.ok(
      lvl.rows >= MIN_LEVEL_ROWS &&
        lvl.cols >= MIN_LEVEL_COLS &&
        lvl.rows <= MAX_LEVEL_ROWS &&
        lvl.cols <= MAX_LEVEL_COLS,
      `Level ${lvl.id} must be between 9×7 and 10×8`,
    );
    assert.equal(lvl.rows, lvl.cols + 2, `Level ${lvl.id} must satisfy rows = cols + 2`);
    assert.equal(lvl.layout.length, lvl.rows, `Level ${lvl.id} layout row count must match rows`);
    for (let r = 0; r < lvl.layout.length; r++) {
      assert.equal(
        lvl.layout[r].length,
        lvl.cols,
        `Level ${lvl.id} row ${r} length (${lvl.layout[r].length}) must equal cols (${lvl.cols})`,
      );
      if (lvl.id <= 5) {
        assert.ok(
          !/[-|PBF*?]/.test(lvl.layout[r]),
          `Tutorial Level ${lvl.id} row ${r} must not pre-place special candies`,
        );
      }
    }
    if (lvl.underlayLayout) {
      assert.equal(lvl.underlayLayout.length, lvl.rows, `Level ${lvl.id} underlayLayout row count must match rows`);
      for (let r = 0; r < lvl.rows; r++) {
        assert.equal(lvl.underlayLayout[r].length, lvl.cols, `Level ${lvl.id} underlayLayout row ${r} must match cols`);
      }
    }
    if (lvl.glassLayout) {
      assert.equal(lvl.glassLayout.length, lvl.rows, `Level ${lvl.id} glassLayout row count must match rows`);
      for (let r = 0; r < lvl.rows; r++) {
        assert.equal(lvl.glassLayout[r].length, lvl.cols, `Level ${lvl.id} glassLayout row ${r} must match cols`);
      }
    }
    if (lvl.portals) {
      for (const p of lvl.portals) {
        assert.ok(
          p.from.row >= 0 && p.from.row < lvl.rows && p.from.col >= 0 && p.from.col < lvl.cols,
          `Level ${lvl.id} portal from endpoint must be in bounds`,
        );
        assert.ok(
          p.to.row >= 0 && p.to.row < lvl.rows && p.to.col >= 0 && p.to.col < lvl.cols,
          `Level ${lvl.id} portal to endpoint must be in bounds`,
        );
        assert.notEqual(lvl.layout[p.from.row][p.from.col], ' ', `Level ${lvl.id} portal from must be active`);
        assert.notEqual(lvl.layout[p.to.row][p.to.col], ' ', `Level ${lvl.id} portal to must be active`);
      }
    }
    assert.ok(lvl.moves > 0, `Level ${lvl.id} must have moves > 0`);
    assert.ok(lvl.objectives.length >= 1, `Level ${lvl.id} must have >= 1 objective`);
    const grid = createBoard(lvl, rng);
    assert.equal(findMatches(grid).length, 0, `Level ${lvl.id} must start with 0 matches`);
    assert.ok(findValidMoves(grid).length > 0, `Level ${lvl.id} must start with >= 1 valid move`);
    const counts = countRemainingObstacles(grid);
    for (const obs of ALL_OBSTACLE_TYPES) {
      if (counts[obs] > 0) seenObstacles.add(obs);
    }
    for (const obj of lvl.objectives) {
      assert.ok(obj.target > 0, `Objective ${obj.id} in Level ${lvl.id} must have target > 0`);
      if (obj.kind.type !== 'score') {
        assert.ok(obj.target <= 30, `Objective ${obj.id} in Level ${lvl.id} must be <= 30 (got ${obj.target})`);
      }
      if (obj.kind.type === 'candy') {
        assert.ok(
          lvl.colors.includes(obj.kind.color),
          `Level ${lvl.id} candy objective ${obj.kind.color} must exist in level colors`,
        );
      }
      if (obj.kind.type === 'ice') {
        assert.ok(counts.ice >= obj.target, `Level ${lvl.id} ice board count (${counts.ice}) >= target (${obj.target})`);
      } else if (obj.kind.type === 'obstacle') {
        assert.ok(
          counts[obj.kind.obstacle] >= obj.target,
          `Level ${lvl.id} ${obj.kind.obstacle} board count (${counts[obj.kind.obstacle]}) >= target (${obj.target})`,
        );
      } else if (obj.kind.type === 'drop') {
        assert.ok(
          countDropTargetsOnBoard(grid) >= 1,
          `Level ${lvl.id} dragon drop count >= 1`,
        );
      }
    }
  }
  assert.equal(seenObstacles.size, 14, 'All 14 obstacle types must appear across the 100 handcrafted levels');
  assert.ok(seenColorCounts.has(4) && seenColorCounts.has(5), 'Campaign levels must feature both 4-color and 5-color boards');

  // Next 100 auto-generated endless levels (Lv 101–200)
  const genColorCounts = new Set<number>();
  for (let id = BASE_LEVEL_COUNT + 1; id <= BASE_LEVEL_COUNT + 100; id++) {
    const gen = getLevelById(id);
    assert.equal(gen.id, id);
    assert.equal(gen.isGenerated, true);
    assert.ok(
      gen.colors.length >= 4 && gen.colors.length <= 5,
      `Generated level ${id} must have 4 to 5 colors (got ${gen.colors.length})`,
    );
    genColorCounts.add(gen.colors.length);
    for (const obj of gen.objectives) {
      if (obj.kind.type === 'candy') {
        assert.ok(
          gen.colors.includes(obj.kind.color),
          `Generated level ${id} candy objective ${obj.kind.color} must exist in level colors`,
        );
      }
    }
    assert.ok(
      gen.rows >= MIN_LEVEL_ROWS &&
        gen.cols >= MIN_LEVEL_COLS &&
        gen.rows <= MAX_LEVEL_ROWS &&
        gen.cols <= MAX_LEVEL_COLS,
      `Generated level ${id} must be between 9×7 and 10×8`,
    );
    assert.equal(gen.rows, gen.cols + 2, `Generated level ${id} must satisfy rows = cols + 2`);
    assert.ok(gen.objectives.length >= 1);
    const grid = createBoard(gen, rng);
    assert.equal(findMatches(grid).length, 0, `Generated level ${id} starts with 0 matches`);
    assert.ok(findValidMoves(grid).length > 0, `Generated level ${id} starts with >= 1 valid move`);
    if (id <= BASE_LEVEL_COUNT + 10 || id % 25 === 0) {
      assert.deepEqual(generateProceduralLevel(id).layout, gen.layout);
    }
  }
  assert.ok(genColorCounts.has(4) && genColorCounts.has(5), 'Generated levels must feature both 4-color and 5-color boards');
});

test('computeExplosionImpulses applies exact x3 outward radial forces to surrounding items and lightning helpers target priorities', () => {
  const grid = buildCustomGrid(
    [
      'RYGBP',
      'GBPRY',
      'PRYGB',
      'YGBPR',
      'BPRYG',
    ],
    { '2,2': 'color-bomb' },
  );

  const impulses1x = computeExplosionImpulses(grid, 2, 2, 1.7, 1);
  const impulses3x = computeExplosionImpulses(grid, 2, 2, 1.7, 3);
  assert.ok(impulses3x.length > 0);
  assert.equal(impulses3x.length, impulses1x.length);

  for (let i = 0; i < impulses3x.length; i++) {
    const a = impulses1x[i];
    const b = impulses3x[i];
    assert.equal(b.id, a.id);
    assert.ok(Math.abs(b.dvx - a.dvx * 3) < 1e-6, 'dvx must scale by exact 3x');
    assert.ok(Math.abs(b.dvy - a.dvy * 3) < 1e-6, 'dvy must scale by exact 3x');
    // Outward direction check
    const dx = b.col - 2;
    const dy = b.row - 2;
    assert.ok(b.dvx * dx + b.dvy * dy > 0, 'Blast impulse must push radially outward');
  }

  // Lightning preview + Magic Wand priority targeting
  const rng = makeSeededRng(77);
  const wandTargets = selectMagicWandTargets(grid, [], {}, rng, 3);
  assert.equal(wandTargets.length, 3);
  const comboPreview = previewComboLightningTargets(
    grid,
    { row: 2, col: 2 },
    { row: 2, col: 3 },
    [],
    {},
    rng,
  );
  assert.ok(comboPreview !== null && comboPreview.targets.length > 0);
  assert.deepEqual(comboPreview.origin, { row: 2, col: 2 }, 'Color Bomb lightning origin must anchor to Color Bomb cell');
  assert.equal(comboPreview.combo, 'color-normal');
});

test('resolveMatches and resolveCombo do not emit sweet/delicious or combo text callout popups', () => {
  resetPieceIdCounter();
  const level = getLevelById(1);

  // Trigger a cascade >= 3 (previously emitted DELICIOUS!) and a 4-match special (previously emitted SWEET!)
  const grid = buildCustomGrid([
    'RGYBP',
    'YBRGY',
    'RRRRP',
    'BPGYR',
    'GYBPG',
  ]);
  const matches = findMatches(grid);
  const matchRes = resolveMatches(grid, matches, level.objectives, {}, 3, 1);
  assert.equal(
    matchRes.effects.some((e) => e.type === 'callout'),
    false,
    'Cascade/special match should not emit SWEET!/DELICIOUS!/DIVINE! callout popups',
  );

  // Trigger a striped + striped combo (previously emitted CROSS LASER! / SWEET COMBO!)
  const comboGrid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'GRYBP',
      'BPGYR',
      'GYBPG',
    ],
    { '2,1': 'striped-h', '2,2': 'striped-v' },
  );
  const comboRes = resolveCombo(comboGrid, { row: 2, col: 1 }, { row: 2, col: 2 }, level.objectives, {}, 1, 1);
  assert.equal(
    comboRes.effects.some((e) => e.type === 'callout'),
    false,
    'Combo resolution should not emit combo text callout popups',
  );
});

test('deferred fish launch keeps target item intact during swim and explodes it right after fish hits', () => {
  resetPieceIdCounter();
  const level = getLevelById(1);
  const grid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'RRRYP',
      'BPGYR',
      'GYBPG',
    ],
    { '2,1': 'fish' },
  );

  const matches = findMatches(grid);
  const launchRes = resolveMatches(grid, matches, level.objectives, {}, 1, 1, () => 0.1, true);
  assert.ok(launchRes.pendingFishStrikes && launchRes.pendingFishStrikes.length === 1);
  const strike = launchRes.pendingFishStrikes[0];

  // Target item MUST still be intact on the board while the fish is swimming toward it!
  assert.ok(
    grid[strike.targetRow][strike.targetCol].candy !== null,
    'Target candy must stay on the board until the fish arrives',
  );

  // Now the fish hits the target -> target item explodes and clears!
  const hitRes = resolveFishStrikes(grid, [strike], level.objectives, {}, 1, 1, () => 0.1, true);
  assert.equal(grid[strike.targetRow][strike.targetCol].candy, null, 'Target candy clears right on fish hit');
  assert.ok(
    hitRes.effects.some(
      (e) => e.type === 'explosion' && e.row === strike.targetRow && e.col === strike.targetCol,
    ),
    'Explosion effect triggers at the exact cell hit by the fish',
  );
});

test('falling-down Sugar Crown targets resist matches/boosters, drop via gravity, spawn replacements, and collect at bottom exits', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(707);

  // Handcrafted beginner dragon rescue stages + procedural Lv 23 (tier 3) include falling-down dragon targets
  for (const id of [10, 18, 20, 23]) {
    const lvl = getLevelById(id);
    assert.ok(
      lvl.objectives.some((o) => o.kind.type === 'drop'),
      `Level ${id} must define a falling-down Gummi Dragon objective`,
    );
    const board = createBoard(lvl, rng);
    assert.ok(countDropTargetsOnBoard(board) >= 2, `Level ${id} must spawn initial Gummi Dragons`);
  }

  // Indestructibility, non-matching, hammer immunity, downward priority targeting, gravity & bottom exit collection
  const grid = buildCustomGrid(
    [
      'RGYBP',
      'RYGBP',
      'RRRGY',
      'BPGYB',
      'GYBPR',
    ],
    { '0,0': 'drop-target' },
  );
  const objectives: LevelConfig['objectives'] = [
    { id: 'drop', kind: { type: 'drop' }, target: 2, label: 'Sugar Crowns' },
  ];
  const progress: Record<string, number> = {};

  // Crown does not match by color and cannot be hammered directly
  const matches = findMatches(grid);
  assert.ok(matches.length > 0);
  const hammerRes = applyBooster(grid, 'hammer', { row: 0, col: 0 }, objectives, progress, 1, rng);
  assert.equal(hammerRes.applied, false);
  assert.equal(grid[0][0].candy?.special, 'drop-target');

  // Magic Wand prioritizes blasting directly below the Sugar Crown
  const wandTargets = selectMagicWandTargets(grid, objectives, progress, rng, 1);
  assert.equal(wandTargets[0].col, 0);
  assert.ok(wandTargets[0].row > 0);

  // Match on row 2 clears (2,0) below crown; crown stays intact and falls on gravity
  resolveMatches(grid, matches, objectives, progress, 1, 1, rng);
  assert.equal(grid[0][0].candy?.special, 'drop-target');
  // Clear rows 1..4 in col 0 so crown falls directly onto bottomActiveRows[0] (row 4)
  for (let r = 1; r <= 4; r++) {
    grid[r][0].candy = null;
  }
  const dummyLevel: LevelConfig = {
    id: 999,
    name: 'Drop Test',
    world: 'sky-caramel',
    worldTitle: 'Test',
    rows: 5,
    cols: 5,
    moves: 20,
    colors: ['red', 'yellow', 'green', 'blue', 'purple'],
    starThresholds: [1000, 2000, 3000],
    layout: ['.....', '.....', '.....', '.....', '.....'],
    objectives,
  };
  applyGravityAndRefill(grid, dummyLevel, rng, objectives, progress);
  const bottomRows = computeBottomActiveRows(grid);
  assert.equal(bottomRows[0], 4);
  assert.equal(grid[4][0].candy?.special, 'drop-target', 'Crown must fall onto bottom-most active cell');

  // Collect at bottom exit + fly animation + refill spawns second crown needed
  const collectRes = resolveDropTargets(grid, objectives, progress, 1, 1);
  assert.equal(collectRes.clearedCount, 1);
  assert.equal(progress.drop, 1);
  assert.equal(grid[4][0].candy, null);
  assert.ok(
    collectRes.effects.some((e) => e.type === 'objective-fly' && e.dropTarget === true),
    'Collecting a Sugar Crown must emit objective-fly with dropTarget: true',
  );
  assert.equal(areObjectivesComplete(objectives, progress, collectRes.pointsEarned), false);

  // Refill spawns the remaining 2nd crown at the top of a column since target=2 and 1 remains needed
  applyGravityAndRefill(grid, dummyLevel, rng, objectives, progress);
  assert.equal(countDropTargetsOnBoard(grid), 1, 'Gravity refill should spawn remaining needed Sugar Crown');
});

test('soundEngine handles mute toggles and every procedural SFX cue safely', () => {
  const prevMuted = soundEngine.isMuted();
  soundEngine.setMuted(true);
  assert.equal(soundEngine.isMuted(), true);
  soundEngine.setMuted(false);
  assert.equal(soundEngine.isMuted(), false);

  assert.doesNotThrow(() => {
    soundEngine.playClick();
    soundEngine.playBoosterArm();
    soundEngine.playSwap();
    soundEngine.playInvalidSwap();
    soundEngine.playMatch(1);
    soundEngine.playMatch(4);
    soundEngine.playSpecialCreate('striped-h');
    soundEngine.playSpecialCreate('color-bomb');
    soundEngine.playObstacleCrack();
    soundEngine.playDropCollect();
    soundEngine.playLaser();
    soundEngine.playLightning();
    soundEngine.playExplosion();
    soundEngine.playColorBombCharge(1.34);
    soundEngine.playColorBombDetonate();
    soundEngine.playFishLaunch();
    soundEngine.playFishImpact();
    soundEngine.playShuffle();
    soundEngine.playSugarCrush();
    soundEngine.playVictory();
    soundEngine.playDefeat();
    soundEngine.playReward();
    soundEngine.playFeverOverdrive();
    soundEngine.playStarEarned(1);
    soundEngine.playStarEarned(3);
    soundEngine.setMusicEnabled(true);
    assert.equal(soundEngine.isMusicEnabled(), true);
    soundEngine.setFeverMode(true);
    soundEngine.setMusicPaused(true);
    soundEngine.setMusicEnabled(false);
    assert.equal(soundEngine.isMusicEnabled(), false);
  });

  soundEngine.setMuted(prevMuted);
});

test('computeTopActiveRows, findSpecialComboPairs, and triggerFeverOverdriveBonus work accurately', () => {
  const rng = makeSeededRng(808);
  const shaped = buildCustomGrid(
    [
      ' RRR ',
      'RGBPY',
      'BPGYR',
      'YRBGP',
      ' GPY ',
    ],
    {
      '1,1': 'striped-h',
      '1,2': 'wrapped',
      '2,2': 'fish',
    },
  );

  // Top active rows reflect shaped cutouts (cols 0 and 4 start at row 1)
  assert.deepEqual(computeTopActiveRows(shaped), [1, 0, 0, 0, 1]);

  // Adjacent special pairs detected without duplicates: (1,1)-(1,2) and (1,2)-(2,2)
  const links = findSpecialComboPairs(shaped);
  assert.equal(links.length, 2);
  assert.ok(links.some((l) => l.combo === 'striped-wrapped'));
  assert.ok(links.some((l) => l.combo === 'fish-wrapped'));

  // Fever Overdrive upgrades one normal unblocked candy into a striped or fish special
  const bonus = triggerFeverOverdriveBonus(shaped, rng);
  assert.ok(bonus !== null);
  const upgraded = shaped[bonus!.pos.row][bonus!.pos.col].candy;
  assert.ok(upgraded !== null);
  assert.ok(
    upgraded!.special === 'striped-h' ||
      upgraded!.special === 'striped-v' ||
      upgraded!.special === 'fish',
    'Fever Overdrive must upgrade a normal candy to Striped or Fish',
  );
});

test('Booster Shop purchases and +5 Extra Moves continue validate coins and update inventory', () => {
  const start = createDefaultProgress(); // 500 coins, 3 hammers
  const boughtHammer = purchaseShopItem(start, 'hammer');
  assert.ok(boughtHammer !== null);
  assert.equal(boughtHammer!.updated.coins, 300);
  assert.equal(boughtHammer!.updated.boosters.hammer, start.boosters.hammer + 1);

  // Royal bundle costs 1290 coins -> rejected when only 300 coins left
  assert.equal(purchaseShopItem(boughtHammer!.updated, 'royalBundle'), null);

  // With 1500 coins, Royal bundle grants +1 of all 5 boosters
  const rich = { ...start, coins: 1500 };
  const boughtBundle = purchaseShopItem(rich, 'royalBundle');
  assert.ok(boughtBundle !== null);
  assert.equal(boughtBundle!.updated.coins, 210);
  assert.equal(boughtBundle!.updated.boosters.hammer, start.boosters.hammer + 1);
  assert.equal(boughtBundle!.updated.boosters.colorBomb, start.boosters.colorBomb + 1);
  assert.equal(boughtBundle!.updated.boosters.stripeBrush, start.boosters.stripeBrush + 1);
  assert.equal(boughtBundle!.updated.boosters.shuffle, start.boosters.shuffle + 1);
  assert.equal(boughtBundle!.updated.boosters.magicWand, start.boosters.magicWand + 1);

  // Extra moves purchase deducts EXTRA_MOVES_COST and rejects when insufficient
  const cont = purchaseExtraMoves(start);
  assert.ok(cont !== null);
  assert.equal(cont!.coins, start.coins - EXTRA_MOVES_COST);
  assert.equal(purchaseExtraMoves(cont!), null);
});

test('Crown Win-Streak tiers track prestige without auto-generating starting specials', () => {
  const rng = makeSeededRng(909);
  assert.equal(getWinStreakTier(0).tier, 0);
  assert.equal(getWinStreakTier(0).specials.length, 0);
  assert.equal(getWinStreakTier(1).tier, 1);
  assert.equal(getWinStreakTier(1).specials.length, 0);
  assert.equal(getWinStreakTier(2).tier, 2);
  assert.equal(getWinStreakTier(2).specials.length, 0);
  const tier3 = getWinStreakTier(5);
  assert.equal(tier3.tier, 3);
  assert.equal(tier3.specials.length, 0);

  const grid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'GRYBP',
      'BPGYR',
      'GYBPG',
    ],
    { '0,0': 'drop-target' },
  );
  // Explicit helper still places requested specials safely without touching drop-target
  const placed = applyWinStreakBonuses(grid, ['color-bomb', 'striped-h', 'wrapped'], rng);
  assert.equal(placed.length, 3);
  assert.equal(grid[0][0].candy?.special, 'drop-target');
  const uniqueKeys = new Set(placed.map((p) => `${p.pos.row},${p.pos.col}`));
  assert.equal(uniqueKeys.size, 3);
});

test('Star Chest milestones unlock at thresholds, grant rewards, and prevent double claims', () => {
  const base = createDefaultProgress();
  assert.equal(getClaimableStarChests(base.totalStars, base.claimedStarChests).length, 0);
  assert.equal(claimStarChest(base, 5), null);

  // With 14 total stars, both the 5-star and 12-star chests become claimable
  const progressed = { ...base, totalStars: 14 };
  const ready = getClaimableStarChests(progressed.totalStars, progressed.claimedStarChests);
  assert.deepEqual(
    ready.map((c) => c.id),
    [5, 12],
  );

  // Claim 5-star chest (+300 coins, +1 hammer)
  const claimed5 = claimStarChest(progressed, 5);
  assert.ok(claimed5 !== null);
  assert.equal(claimed5!.updated.coins, progressed.coins + 300);
  assert.equal(claimed5!.updated.boosters.hammer, progressed.boosters.hammer + 1);
  assert.deepEqual(claimed5!.updated.claimedStarChests, [5]);

  // Double-claim rejected; only 12-star chest remains ready
  assert.equal(claimStarChest(claimed5!.updated, 5), null);
  assert.deepEqual(
    getClaimableStarChests(claimed5!.updated.totalStars, claimed5!.updated.claimedStarChests).map(
      (c) => c.id,
    ),
    [12],
  );
});

test('Daily Quests rotate deterministically, track gameplay progress, and unlock Daily Master Chest', () => {
  const dayA = new Date('2026-12-08T12:00:00Z');
  const dayB = new Date('2026-12-09T12:00:00Z');
  const questsA = getDailyQuestsForDate('2026-12-08');
  const questsARepeat = getDailyQuestsForDate('2026-12-08');
  assert.equal(questsA.length, 3);
  assert.deepEqual(
    questsA.map((q) => q.id),
    questsARepeat.map((q) => q.id),
    'Daily quests must be deterministic for the same UTC date',
  );
  assert.equal(new Set(questsA.map((q) => q.id)).size, 3, 'All 3 daily quests must be unique');

  let prog = createDefaultProgress();
  assert.equal(getClaimableDailyQuestCount(prog.dailyQuests, dayA), 0);
  // Cannot claim incomplete quest or master chest early
  assert.equal(claimDailyQuest(prog, questsA[0].id, dayA), null);
  assert.equal(claimMasterQuestChest(prog, dayA), null);

  // Apply gameplay deltas to complete all 3 quests for Day A
  const fullDelta = {
    candiesCleared: 200,
    specialsCreated: 20,
    combosTriggered: 10,
    obstaclesCleared: 50,
    highCascades: 10,
    levelsWon: 5,
  };
  const step1 = applyGameplayQuestDelta(prog, fullDelta, dayA);
  assert.equal(step1.newlyCompleted.length, 3);
  prog = step1.updated;
  assert.equal(getClaimableDailyQuestCount(prog.dailyQuests, dayA), 3);

  // Applying another delta does not re-trigger newlyCompleted
  const stepRepeat = applyGameplayQuestDelta(prog, fullDelta, dayA);
  assert.equal(stepRepeat.newlyCompleted.length, 0);

  // Claim all 3 individual quests
  for (const q of questsA) {
    const beforeCoins = prog.coins;
    const beforeBooster = prog.boosters[q.booster.id];
    const claimed = claimDailyQuest(prog, q.id, dayA);
    assert.ok(claimed !== null, `Quest ${q.id} should be claimable`);
    assert.equal(claimed!.updated.coins, beforeCoins + q.coins);
    assert.equal(claimed!.updated.boosters[q.booster.id], beforeBooster + q.booster.amount);
    prog = claimed!.updated;
    // Double-claim rejected
    assert.equal(claimDailyQuest(prog, q.id, dayA), null);
  }

  // Master chest is now claimable (count === 1)
  assert.equal(getClaimableDailyQuestCount(prog.dailyQuests, dayA), 1);
  const beforeMasterCoins = prog.coins;
  const beforeHammers = prog.boosters.hammer;
  const beforeWands = prog.boosters.magicWand;
  const masterRes = claimMasterQuestChest(prog, dayA);
  assert.ok(masterRes !== null);
  prog = masterRes!.updated;
  assert.equal(prog.coins, beforeMasterCoins + MASTER_QUEST_CHEST.coins);
  assert.equal(prog.boosters.hammer, beforeHammers + 1);
  assert.equal(prog.boosters.magicWand, beforeWands + 1);
  // Master chest cannot be claimed twice
  assert.equal(claimMasterQuestChest(prog, dayA), null);
  assert.equal(getClaimableDailyQuestCount(prog.dailyQuests, dayA), 0);

  // Next UTC day resets quest state cleanly
  const nextDayState = ensureCurrentQuestState(prog.dailyQuests, dayB);
  assert.equal(nextDayState.dateKey, '2026-12-09');
  assert.deepEqual(nextDayState.claimedIds, []);
  assert.equal(nextDayState.masterClaimed, false);
});

test('Lucky Sugar Wheel grants 1 free daily spin, paid 250-coin spins, prize rewards, and new SFX cues', () => {
  assert.equal(WHEEL_SLICES.length, 8);
  const day1 = new Date('2026-12-08T10:00:00Z');
  const day2 = new Date('2026-12-09T10:00:00Z');

  // Verify deterministic weighted selection lands on slice 0 at 0.0 and jackpot slice at 0.99
  assert.equal(pickWeightedWheelSlice(() => 0.0).index, 0);
  const jackpotPick = pickWeightedWheelSlice(() => 0.999);
  assert.equal(jackpotPick.slice.id, 'jackpot-600');
  assert.equal(jackpotPick.slice.jackpot, true);

  let prog = createDefaultProgress(); // 500 coins
  assert.equal(canClaimFreeWheelSpin(prog.lastWheelSpinDate, day1), true);

  // 1st spin of the day is FREE and lands on 600-coin jackpot (rng = 0.999)
  const spin1 = executeWheelSpin(prog, () => 0.999, day1);
  assert.ok(spin1 !== null);
  assert.equal(spin1!.wasFree, true);
  assert.equal(spin1!.slice.coins, 600);
  assert.equal(spin1!.updated.coins, prog.coins + 600);
  assert.equal(spin1!.updated.lastWheelSpinDate, '2026-12-08');
  prog = spin1!.updated;

  // Same day is no longer free; next spin costs WHEEL_SPIN_COST (250) and grants a Hammer (rng = 0.2)
  assert.equal(canClaimFreeWheelSpin(prog.lastWheelSpinDate, day1), false);
  const beforeCoins = prog.coins;
  const beforeHammers = prog.boosters.hammer;
  const spin2 = executeWheelSpin(prog, () => 0.2, day1);
  assert.ok(spin2 !== null);
  assert.equal(spin2!.wasFree, false);
  assert.equal(spin2!.slice.id, 'hammer-1');
  assert.equal(spin2!.updated.coins, beforeCoins - WHEEL_SPIN_COST);
  assert.equal(spin2!.updated.boosters.hammer, beforeHammers + 1);

  // Paid spin rejected when insufficient coins
  const broke = { ...spin2!.updated, coins: WHEEL_SPIN_COST - 1 };
  assert.equal(executeWheelSpin(broke, () => 0.2, day1), null);

  // Next UTC day unlocks free spin again even with 0 coins
  assert.equal(canClaimFreeWheelSpin(broke.lastWheelSpinDate, day2), true);
  const freeNextDay = executeWheelSpin({ ...broke, coins: 0 }, () => 0.0, day2);
  assert.ok(freeNextDay !== null);
  assert.equal(freeNextDay!.wasFree, true);
  assert.equal(freeNextDay!.updated.coins, 150);

  // New procedural SFX cues execute safely without throwing
  assert.doesNotThrow(() => {
    soundEngine.playWheelTick(0);
    soundEngine.playWheelTick(15);
    soundEngine.playQuestComplete();
  });
});

test('Daily Blitz Challenge builds deterministic solvable boards with twists, awards first-clear trophy bonus, and tracks daily streaks', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(1208);

  assert.equal(DAILY_TWISTS.length, 4);
  const dailyA = getDailyChallengeLevel('2026-12-08');
  const dailyARepeat = getDailyChallengeLevel('2026-12-08');
  assert.equal(dailyA.id, DAILY_CHALLENGE_LEVEL_ID);
  assert.equal(dailyA.isDailyChallenge, true);
  assert.equal(dailyA.dailyDateKey, '2026-12-08');
  assert.ok(dailyA.dailyTwist && dailyA.dailyTwist.specials.length === 0);
  assert.deepEqual(dailyA.layout, dailyARepeat.layout);
  assert.deepEqual(dailyA.objectives, dailyARepeat.objectives);

  // Verify multiple UTC dates generate valid, playable boards with achievable obstacle targets
  for (const dateKey of ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']) {
    const level = getDailyChallengeLevel(dateKey);
    assert.equal(level.cols, 8, `Daily ${dateKey} must have 8 cols`);
    assert.equal(level.rows, 10, `Daily ${dateKey} must have 10 rows (cols + 2)`);
    const board = createBoard(level, rng);
    assert.equal(findMatches(board).length, 0, `Daily ${dateKey} must start with 0 matches`);
    assert.ok(findValidMoves(board).length > 0, `Daily ${dateKey} must have valid moves`);

    // Obstacle targets must never exceed actual board counts
    const obsCounts = countRemainingObstacles(board);
    for (const obj of level.objectives) {
      if (obj.kind.type === 'ice') {
        assert.ok(obj.target <= obsCounts.ice);
      } else if (obj.kind.type === 'obstacle') {
        assert.ok(obj.target <= obsCounts[obj.kind.obstacle]);
      }
    }

    // Daily Challenge twists do not auto-place starting specials
    assert.equal(level.dailyTwist!.specials.length, 0);
  }

  // First clear grants +400 Coins, +1 Magic Wand, +1 Color Bomb and sets streak = 1
  let prog = createDefaultProgress();
  const day1 = new Date('2026-12-08T12:00:00Z');
  assert.equal(isDailyChallengeCompletedToday(prog.dailyChallenge, day1), false);

  const clear1 = recordDailyChallengeCompletion(prog, 14500, '2026-12-08');
  assert.equal(clear1.firstClearBonus, true);
  assert.equal(clear1.updated.coins, prog.coins + DAILY_CHALLENGE_REWARD.coins);
  assert.equal(clear1.updated.boosters.magicWand, prog.boosters.magicWand + 1);
  assert.equal(clear1.updated.boosters.colorBomb, prog.boosters.colorBomb + 1);
  assert.equal(clear1.updated.dailyChallenge?.streak, 1);
  assert.equal(clear1.updated.dailyChallenge?.totalCompleted, 1);
  assert.equal(clear1.updated.dailyChallenge?.bestScores['2026-12-08'], 14500);
  assert.equal(isDailyChallengeCompletedToday(clear1.updated.dailyChallenge, day1), true);
  prog = clear1.updated;

  // Same-day replay updates high score without double-granting bonus rewards or streak
  const replay = recordDailyChallengeCompletion(prog, 18900, '2026-12-08');
  assert.equal(replay.firstClearBonus, false);
  assert.equal(replay.updated.coins, prog.coins);
  assert.equal(replay.updated.boosters.magicWand, prog.boosters.magicWand);
  assert.equal(replay.updated.dailyChallenge?.streak, 1);
  assert.equal(replay.updated.dailyChallenge?.totalCompleted, 1);
  assert.equal(replay.updated.dailyChallenge?.bestScores['2026-12-08'], 18900);
  prog = replay.updated;

  // Consecutive UTC day increments streak to 2 and awards first-clear bonus again
  const clear2 = recordDailyChallengeCompletion(prog, 16200, '2026-12-09');
  assert.equal(clear2.firstClearBonus, true);
  assert.equal(clear2.updated.coins, prog.coins + DAILY_CHALLENGE_REWARD.coins);
  assert.equal(clear2.updated.dailyChallenge?.streak, 2);
  assert.equal(clear2.updated.dailyChallenge?.totalCompleted, 2);
});

test('Career Stats and Trophy Room track all 8 achievements, detect unlocks once, grant rewards, and prevent double claims', () => {
  assert.equal(ACHIEVEMENTS.length, 8);
  let prog = createDefaultProgress();
  assert.equal(getClaimableAchievementCount(prog), 0);
  assert.equal(claimAchievement(prog, 'sweet-beginnings'), null);

  // Accumulate partial stats (no unlocks yet)
  const step1 = applyCareerStatDelta(prog, {
    candiesCleared: 60,
    specialsCreated: 4,
    combosTriggered: 2,
    obstaclesCleared: 15,
    maxCascade: 3,
    wheelSpins: 1,
  });
  assert.equal(step1.newlyUnlocked.length, 0);
  assert.equal(step1.updated.careerStats?.candiesCleared, 60);
  assert.equal(step1.updated.careerStats?.maxCascade, 3);
  assert.equal(step1.updated.careerStats?.wheelSpins, 1);
  prog = step1.updated;

  // Cross thresholds for sweet-beginnings, cascade-legend, lucky-spinner, and daily-champion
  const step2 = applyCareerStatDelta(prog, {
    candiesCleared: 50,
    maxCascade: 5,
    wheelSpins: 2,
    dailyChallengesWon: 1,
  });
  const unlockedIds = step2.newlyUnlocked.map((a) => a.id).sort();
  assert.deepEqual(unlockedIds, [
    'cascade-legend',
    'daily-champion',
    'lucky-spinner',
    'sweet-beginnings',
  ]);
  prog = step2.updated;
  assert.equal(getClaimableAchievementCount(prog), 4);

  // Subsequent delta must NOT re-emit already unlocked achievements
  const step3 = applyCareerStatDelta(prog, { candiesCleared: 20, maxCascade: 2 });
  assert.equal(step3.newlyUnlocked.length, 0);
  assert.equal(step3.updated.careerStats?.maxCascade, 5, 'maxCascade must keep career high');
  prog = step3.updated;

  // Star Collector uses totalStars directly
  const starAch = ACHIEVEMENTS.find((a) => a.id === 'star-collector')!;
  assert.equal(isAchievementUnlocked(starAch, prog), false);
  prog = { ...prog, totalStars: 16 };
  assert.equal(getAchievementValue(starAch, prog), 16);
  assert.equal(isAchievementUnlocked(starAch, prog), true);
  assert.equal(getClaimableAchievementCount(prog), 5);

  // Claim Daily Champion (+500 coins, +1 magicWand) and verify double-claim is rejected
  const beforeCoins = prog.coins;
  const beforeWands = prog.boosters.magicWand;
  const claimed = claimAchievement(prog, 'daily-champion');
  assert.ok(claimed !== null);
  assert.equal(claimed!.updated.coins, beforeCoins + 500);
  assert.equal(claimed!.updated.boosters.magicWand, beforeWands + 1);
  assert.ok(claimed!.updated.claimedAchievements?.includes('daily-champion'));
  assert.equal(claimAchievement(claimed!.updated, 'daily-champion'), null);
  assert.equal(getClaimableAchievementCount(claimed!.updated), 4);
});

test('pure animation helpers produce bounded wave delays, opposing hint nudges, periodic sheen, special implosion, and monotonic score roll-up', () => {
  // 1. Diagonal wave deal-in delay increases monotonically from top-left to bottom-right
  const d00 = computeBoardWaveDelay(0, 0, 8, 8);
  const d33 = computeBoardWaveDelay(3, 3, 8, 8);
  const d77 = computeBoardWaveDelay(7, 7, 8, 8);
  assert.equal(d00, 0);
  assert.ok(d33 > d00 && d77 > d33 && d77 <= 0.3);

  // 2. Hint nudge pushes the two candies symmetrically toward each other along swap axis
  const nudge = computeHintNudge(0.32, { row: 2, col: 3 }, { row: 2, col: 4 });
  assert.ok(nudge.fromDx > 0, 'from candy should lean right toward col 4');
  assert.ok(nudge.toDx < 0, 'to candy should lean left toward col 3');
  assert.ok(Math.abs(nudge.fromDx + nudge.toDx) < 1e-9, 'nudges must be symmetric');
  assert.equal(nudge.fromDy, 0);
  assert.equal(nudge.toDy, 0);
  assert.ok(nudge.scaleBoost > 0);

  // 3. Diagonal idle sheen sweep across resting candies is disabled so no glint wave crosses all items
  assert.equal(computeIdleSheenProgress(0.05, 0, 0), -1);
  assert.equal(computeIdleSheenProgress(0.55, 0, 0), -1);
  assert.equal(computeIdleSheenProgress(1.8, 4, 5), -1);
  assert.equal(computeIdleSheenProgress(3.9, 7, 7), -1);

  // 4. Special-forge implosion moves popping candy smoothly toward target center
  const startPop = computePoppingTransform(0.05, 100, 200, 220, 200);
  const midPop = computePoppingTransform(0.6, 100, 200, 220, 200);
  const endPop = computePoppingTransform(1.0, 100, 200, 220, 200);
  assert.equal(startPop.x, 100);
  assert.ok(midPop.x > 100 && midPop.x < 220);
  assert.equal(endPop.x, 220);
  assert.equal(endPop.alpha, 0);

  // Normal pop stays centered and swells before fading
  const peakNormal = computePoppingTransform(0.33, 150, 180);
  assert.equal(peakNormal.x, 150);
  assert.ok(peakNormal.scaleX > 1.25);

  // 5. Score counter rolls up monotonically to target and resets immediately on level restart
  let val = 0;
  for (let i = 0; i < 40; i++) {
    const next = stepAnimatedCounter(val, 1250, 0.016);
    assert.ok(next >= val && next <= 1250);
    val = next;
  }
  assert.equal(val, 1250);
  assert.equal(stepAnimatedCounter(1250, 0, 0.016), 0);
});

test('Candy Workshop symmetry painting, validation, share codes, and board generation work end-to-end', () => {
  // 1. Symmetry coordinate expansion (none, horizontal, vertical, quad)
  assert.equal(getSymmetryCoords(1, 2, 'none').length, 1);
  assert.equal(getSymmetryCoords(1, 2, 'horizontal').length, 2);
  assert.equal(getSymmetryCoords(1, 2, 'vertical').length, 2);
  assert.equal(getSymmetryCoords(1, 2, 'quad').length, 4);

  const blank = fillEntireLayout('.');
  const painted = paintLayoutCell(blank, 1, 2, 'J', 'quad');
  assert.equal(painted[1][2], 'J');
  assert.equal(painted[1][6], 'J');
  assert.equal(painted[7][2], 'J');
  assert.equal(painted[7][6], 'J');

  // 2. Every starter template builds a valid, playable board with 0 initial matches and >= 1 valid move
  const rng = makeSeededRng(777);
  for (const tpl of STUDIO_TEMPLATES) {
    const draft = createDraftFromTemplate(tpl);
    const val = validateCustomLevelDraft(draft);
    assert.equal(val.valid, true, `Starter template ${tpl.id} must be valid`);
    const cfg = buildCustomLevelConfig(draft);
    assert.equal(cfg.isCustomLevel, true);
    const grid = createBoard(cfg, rng);
    assert.equal(findMatches(grid).length, 0);
    assert.ok(findValidMoves(grid).length > 0);
  }

  // 3. Random studio generator produces valid boards
  const randomDraft = generateRandomStudioDraft(makeSeededRng(2026));
  const randomVal = validateCustomLevelDraft(randomDraft);
  assert.equal(randomVal.valid, true);
  assert.ok(randomVal.objectives.length >= 1);

  // 4. Share code round-trip preserves layout, name, moves, world, colorCount & bonusColor (also via URL)
  const original = createDraftFromTemplate(STUDIO_TEMPLATES[1]);
  original.name = 'Prism Arcade!';
  original.moves = 19;
  const code = encodeCustomLevelCode(original);
  assert.ok(code.startsWith('SC1-'));

  const decoded = decodeCustomLevelCode(code);
  assert.ok(decoded !== null);
  assert.equal(decoded!.name, 'Prism Arcade!');
  assert.equal(decoded!.moves, 19);
  assert.equal(decoded!.world, original.world);
  assert.equal(decoded!.colorCount, original.colorCount);
  assert.equal(decoded!.bonusColor, original.bonusColor);
  assert.deepEqual(decoded!.layout, original.layout);

  const decodedFromUrl = decodeCustomLevelCode(`https://sugarcrest.app/?custom=${code}`);
  assert.ok(decodedFromUrl !== null);
  assert.deepEqual(decodedFromUrl!.layout, original.layout);

  // Malformed codes must cleanly return null
  assert.equal(decodeCustomLevelCode(''), null);
  assert.equal(decodeCustomLevelCode('SC1-not-valid-json'), null);
  assert.equal(decodeCustomLevelCode('INVALID-12345'), null);

  // Legacy 7x7 and 8x8 SC1 share codes cleanly migrate into 9x9 drafts
  const legacyPayload = {
    n: 'Legacy 7x7',
    w: 's',
    m: 20,
    k: 5,
    b: 'r',
    t: 20,
    g: '.'.repeat(49),
  };
  const legacyCode = 'SC1-' + Buffer.from(JSON.stringify(legacyPayload), 'utf8').toString('base64url');
  const legacyDecoded = decodeCustomLevelCode(legacyCode);
  assert.ok(legacyDecoded !== null);
  assert.equal(legacyDecoded!.layout.length, 9);
  assert.equal(legacyDecoded!.layout[0].length, 9);

  const legacy8Payload = {
    ...legacyPayload,
    n: 'Legacy 8x8',
    g: '.'.repeat(64),
  };
  const legacy8Code = 'SC1-' + Buffer.from(JSON.stringify(legacy8Payload), 'utf8').toString('base64url');
  const legacy8Decoded = decodeCustomLevelCode(legacy8Code);
  assert.ok(legacy8Decoded !== null);
  assert.equal(legacy8Decoded!.layout.length, 9);
  assert.equal(legacy8Decoded!.layout[0].length, 9);

  // 5. Validation rejects boards with too few active tiles
  const tiny = createDraftFromTemplate(STUDIO_TEMPLATES[4]);
  tiny.layout = fillEntireLayout(' ');
  const tinyVal = validateCustomLevelDraft(tiny);
  assert.equal(tinyVal.valid, false);
  assert.ok(tinyVal.errors.length > 0);
});

test('Sugar Rush 60s Arcade mode arenas, time bonuses, rank tiers, combo previews, and stats work accurately', () => {
  const rng = makeSeededRng(404);
  assert.equal(RUSH_ARENAS.length, 5);
  for (let variant = 0; variant < RUSH_ARENAS.length; variant++) {
    const rushLvl = createRushLevelConfig(variant);
    assert.equal(rushLvl.isRushMode, true);
    assert.equal(rushLvl.rows, 7);
    assert.equal(rushLvl.cols, 7);
    assert.equal(rushLvl.layout.length, 7);
    assert.ok(rushLvl.layout.every((row) => row.length === 7));
    assert.equal(rushLvl.rushDurationSeconds, RUSH_DURATION_SECONDS);
    const grid = createBoard(rushLvl, rng);
    assert.equal(grid.length, 7);
    assert.equal(grid[0].length, 7);
    assert.equal(findMatches(grid).length, 0);
    assert.ok(findValidMoves(grid).length > 0);
  }

  // Time extension bonuses scale with combos, color bombs, cascades, and fever overdrive (capped at +6s)
  assert.equal(computeRushTimeBonus({}), 0);
  assert.equal(computeRushTimeBonus({ isCombo: true }), 3);
  assert.equal(computeRushTimeBonus({ spawnedSpecials: ['color-bomb'] }), 2.5);
  assert.equal(computeRushTimeBonus({ spawnedSpecials: ['striped-h'] }), 1);
  assert.equal(computeRushTimeBonus({ cascade: 4 }), 3);
  assert.equal(computeRushTimeBonus({ isCombo: true, feverOverdrive: true, cascade: 5 }), 6);

  // Rank tiers progress monotonically
  assert.equal(getRushRankTier(1200).current.id, 'starter');
  assert.equal(getRushRankTier(30000).current.id, 'bronze');
  assert.equal(getRushRankTier(90000).current.id, 'silver');
  assert.equal(getRushRankTier(200000).current.id, 'gold');
  assert.equal(getRushRankTier(400000).current.id, 'prism');
  assert.equal(getRushRankTier(400000).next, null);

  // All 11 combos have preview metadata
  assert.equal(Object.keys(COMBO_PREVIEW_META).length, 11);

  // Recording runs updates best score, new-record coin bonus, and cumulative stats
  const startProg = createDefaultProgress();
  const r1 = recordRushRun(startProg, 95000, 4, 8.5);
  assert.equal(r1.isNewBest, true);
  assert.equal(r1.tier.id, 'silver');
  assert.equal(r1.coinsEarned, r1.tier.coins + 25);
  assert.equal(r1.updated.rushStats?.bestScore, 95000);
  assert.equal(r1.updated.rushStats?.gamesPlayed, 1);

  const r2 = recordRushRun(r1.updated, 27000, 3, 4);
  assert.equal(r2.isNewBest, false);
  assert.equal(r2.tier.id, 'bronze');
  assert.equal(r2.updated.rushStats?.bestScore, 95000);
  assert.equal(r2.updated.rushStats?.gamesPlayed, 2);
  assert.equal(r2.updated.rushStats?.totalBonusSeconds, 12.5);

  // Moves made by Auto earn a quarter of the coins, in proportion.
  const rushCoins = (autoShare: number) =>
    recordRushRun(startProg, 400000, 5, 60, 20, 100, autoShare).coinsEarned;
  const full = 320 + 19 * 8 + 25;
  assert.equal(rushCoins(0), full);
  assert.equal(rushCoins(1), Math.round(full * 0.25));
  assert.equal(rushCoins(0.5), Math.round(full * 0.625));

  // New countdown & time-bonus SFX cues run safely headlessly
  soundEngine.playCountdownTick(5);
  soundEngine.playCountdownTick(2);
  soundEngine.playTimeBonus();
  soundEngine.setRushMode(true);
  soundEngine.setRushMode(false);
});

test('Sugar Bot findSmartBestMove prioritizes Special combos and needed obstacles over plain matches', () => {
  // 1. Special + Special combo beats a regular 3-match elsewhere on the board
  const comboGrid = buildCustomGrid(
    [
      'RRYGB',
      'GBYPR',
      'PRGBR',
      'YBPGR',
      'RGBYP',
    ],
    {
      '0,0': 'color-bomb',
      '0,1': 'striped-h',
    },
  );
  const comboPick = findSmartBestMove(comboGrid, [], {});
  assert.ok(comboPick !== null);
  assert.equal(comboPick!.combo, 'color-striped');
  assert.equal(comboPick!.from.row, 0);
  assert.equal(comboPick!.from.col, 0);

  // 2. Clearing needed Berry Jam obstacle on top row beats a plain 3-match on the bottom row
  const obsGrid = buildCustomGrid([
    'RRYRP',
    'GPBYG',
    'PYGPY',
    'YGPBG',
    'BBYBP',
  ]);
  obsGrid[0][0].obstacle.jam = 1;
  obsGrid[0][1].obstacle.jam = 1;
  const obsPick = findSmartBestMove(
    obsGrid,
    [{ id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 2, label: 'Berry Jam' }],
    { jam: 0 },
  );
  assert.ok(obsPick !== null);
  assert.equal(obsPick!.from.row, 0);
  assert.equal(obsPick!.to.row, 0);
  assert.equal(obsPick!.reason, 'Clear jam');
});

test('Candy UFO booster targets priority tiles safely, drops & detonates 3 Wrapped Bombs, and integrates with Shop & Audio', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(2026);
  const grid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'GRYBP',
      'BPGYR',
      'GYBPG',
    ],
    {
      '0,0': 'drop-target',
      '0,4': 'color-bomb',
    },
  );
  grid[2][2].obstacle.jam = 1;

  const targets = selectCandyUfoTargets(
    grid,
    [{ id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 1, label: 'Berry Jam' }],
    { jam: 0 },
    rng,
    3,
  );
  assert.equal(targets.length, 3);
  assert.equal(
    targets.some((t) => (t.row === 0 && t.col === 0) || (t.row === 0 && t.col === 4)),
    false,
    'Candy UFO must never overwrite drop-targets or existing Color Bombs',
  );
  assert.ok(
    targets.some((t) => t.row === 2 && t.col === 2),
    'Candy UFO should prioritize needed obstacle cells',
  );

  const progress: Record<string, number> = {};
  const ufoRes = applyBooster(
    grid,
    'candyUfo',
    null,
    [{ id: 'jam', kind: { type: 'obstacle', obstacle: 'jam' }, target: 1, label: 'Berry Jam' }],
    progress,
    1.5,
    rng,
    targets,
  );
  assert.equal(ufoRes.applied, true);
  assert.ok(ufoRes.result.clearedCount >= 9, 'Triple 3x3 Wrapped detonations should clear a wide swath');
  assert.ok(ufoRes.result.effects.filter((e) => e.type === 'explosion').length >= 3);
  assert.equal(progress.jam, 1);
  assert.equal(grid[0][0].candy?.special, 'drop-target', 'Sugar Crown remains indestructible');

  // Shop + default inventory + sprite paths
  const start = createDefaultProgress();
  assert.equal(start.boosters.candyUfo, 2);
  const boughtUfo = purchaseShopItem(start, 'candyUfo');
  assert.ok(boughtUfo !== null);
  assert.equal(boughtUfo!.updated.coins, start.coins - 420);
  assert.equal(boughtUfo!.updated.boosters.candyUfo, start.boosters.candyUfo + 1);

  const rich = { ...start, coins: 1500 };
  const bundle = purchaseShopItem(rich, 'royalBundle');
  assert.equal(bundle!.updated.boosters.candyUfo, start.boosters.candyUfo + 1);

  assert.ok(BOOSTER_ICON_PATHS.candyUfo.endsWith('/booster-candy-ufo.webp'));
  assert.ok(FLYER_PROP_PATHS.ufo.endsWith('/flyer-ufo.webp'));
  assert.ok(FLYER_PROP_PATHS.hammer.endsWith('/flyer-hammer.webp'));
  assert.ok(FLYER_PROP_PATHS.brush.endsWith('/flyer-brush.webp'));

  assert.doesNotThrow(() => {
    soundEngine.playUfoSwoop();
    soundEngine.playUfoBeam();
    soundEngine.playMysteryPop();
    soundEngine.playMascotChirp(2);
  });
});

test('Mystery Candy spawns from layouts/Workshop, bursts into surprise Specials on match, and is prioritized by Sugar Bot', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(314);

  // Verify deterministic roll distribution spans all 5 special types
  assert.equal(rollMysterySpecial(() => 0.1), 'striped-h');
  assert.equal(rollMysterySpecial(() => 0.4), 'striped-v');
  assert.equal(rollMysterySpecial(() => 0.65), 'wrapped');
  assert.equal(rollMysterySpecial(() => 0.85), 'fish');
  assert.equal(rollMysterySpecial(() => 0.95), 'color-bomb');

  // Matching a Mystery Candy bursts it into a surprise Special right on its tile
  const grid = buildCustomGrid(
    [
      'RRRGY',
      'BPGYB',
      'GYBPR',
      'PRYBG',
      'YBGPR',
    ],
    { '0,1': 'mystery' },
  );
  assert.equal(countMysteryCandiesOnBoard(grid), 1);
  const matches = findMatches(grid);
  assert.equal(matches.length, 1);

  const res = resolveMatches(grid, matches, [], {}, 1, 1, () => 0.95);
  assert.ok(
    res.effects.some((e) => e.type === 'mystery-reveal' && e.row === 0 && e.col === 1 && e.revealedSpecial === 'color-bomb'),
    'Mystery Candy should emit mystery-reveal with the rolled special',
  );
  assert.equal(
    grid[0][1].candy?.special,
    'color-bomb',
    'Revealed special should stay on the board ready to combo',
  );
  assert.equal(grid[0][0].candy, null);
  assert.equal(grid[0][2].candy, null);

  // Sugar Bot prioritizes popping a Mystery Candy over a plain 3-match
  const botGrid = buildCustomGrid(
    [
      'RRYRP',
      'GPBYG',
      'PYGPY',
      'YGPBG',
      'BBYBP',
    ],
    { '0,0': 'mystery' },
  );
  const botPick = findSmartBestMove(botGrid, [], {});
  assert.ok(botPick !== null);
  assert.equal(botPick!.from.row, 0);
  assert.equal(botPick!.reason, 'Pop Mystery');

  // Mystery Vault Workshop template builds valid playable boards without pre-generated starting specials
  const mysteryTpl = STUDIO_TEMPLATES.find((t) => t.id === 'mystery-vault');
  assert.ok(mysteryTpl !== undefined);
  const draft = createDraftFromTemplate(mysteryTpl!);
  assert.equal(validateCustomLevelDraft(draft).valid, true);
  const cfg = buildCustomLevelConfig(draft);
  const studioBoard = createBoard(cfg, rng);
  assert.equal(countMysteryCandiesOnBoard(studioBoard), 0);
  assert.equal(findMatches(studioBoard).length, 0);
  assert.ok(findValidMoves(studioBoard).length > 0);

  const encoded = encodeCustomLevelCode(draft);
  const decoded = decodeCustomLevelCode(encoded);
  assert.ok(decoded !== null);
  assert.deepEqual(decoded!.layout, draft.layout);

  assert.ok(getCandyIconPath('purple', 'mystery').endsWith('/candy-mystery-purple.webp'));
});

test('upgraded soundEngine provides stereo column panning, clamped SFX/Music volume controls, world music palettes, and 7 obstacle audio cues', () => {
  // Stereo column pan symmetry and bounds
  assert.ok(colToStereoPan(0, 7) < -0.5 && colToStereoPan(0, 7) >= -0.62);
  assert.equal(colToStereoPan(3, 7), 0);
  assert.ok(colToStereoPan(6, 7) > 0.5 && colToStereoPan(6, 7) <= 0.62);
  assert.ok(Math.abs(colToStereoPan(0, 7) + colToStereoPan(6, 7)) < 1e-9);
  assert.equal(colToStereoPan(0, 1), 0);

  // Volume controls clamp cleanly to [0, 1]
  const prevSfx = soundEngine.getSfxVolume();
  const prevMusic = soundEngine.getMusicVolume();
  soundEngine.setSfxVolume(1.5);
  assert.equal(soundEngine.getSfxVolume(), 1);
  soundEngine.setSfxVolume(-0.2);
  assert.equal(soundEngine.getSfxVolume(), 0);
  soundEngine.setSfxVolume(0.75);
  assert.equal(soundEngine.getSfxVolume(), 0.75);

  soundEngine.setMusicVolume(2.0);
  assert.equal(soundEngine.getMusicVolume(), 1);
  soundEngine.setMusicVolume(-1.0);
  assert.equal(soundEngine.getMusicVolume(), 0);
  soundEngine.setMusicVolume(0.45);
  assert.equal(soundEngine.getMusicVolume(), 0.45);

  // Every upgraded spatial SFX, obstacle material cue, combo signature, and world theme runs safely
  assert.doesNotThrow(() => {
    soundEngine.setWorldTheme('sky-caramel');
    soundEngine.setWorldTheme('lotus-honey');
    soundEngine.setWorldTheme('frost-berry');
    soundEngine.playCandySelect(2, 7);
    soundEngine.playCandyLand(4, 7, 0.7);
    soundEngine.playComboPreview();
    soundEngine.playComboSignature('striped-wrapped', 0.2);
    soundEngine.playComboSignature('wrapped-wrapped', -0.2);
    soundEngine.playComboSignature('fish-striped', 0);
    for (const obs of ALL_OBSTACLE_TYPES) {
      soundEngine.playObstacleCrack(obs, colToStereoPan(3, 7));
    }
    soundEngine.playMatch(8, -0.4, 5);
    soundEngine.playExplosion(0.3, 1.2);
    soundEngine.playLaser(-0.3);
    soundEngine.playObjectiveCollect(0.25);
    soundEngine.playObstacleBurst(
      [
        { obstacle: 'ice', col: 1 },
        { obstacle: 'jam', col: 5 },
      ],
      7,
    );
  });

  // Sound tone profiles validate and switch cleanly
  assert.equal(SOUND_PROFILES.length, 3);
  assert.equal(isValidSoundProfile('juicy'), true);
  assert.equal(isValidSoundProfile('crystal'), true);
  assert.equal(isValidSoundProfile('cozy'), true);
  assert.equal(isValidSoundProfile('invalid'), false);
  const prevProfile = soundEngine.getSoundProfile();
  soundEngine.setSoundProfile('crystal');
  assert.equal(soundEngine.getSoundProfile(), 'crystal');
  soundEngine.setSoundProfile('cozy');
  assert.equal(soundEngine.getSoundProfile(), 'cozy');
  soundEngine.setSoundProfile(prevProfile);

  // Partial 2-HP obstacle hits emit 'obstacle-hit' with damagedObstacle so crack audio fires on every hit
  const iceGrid = buildCustomGrid([
    'RRRGY',
    'BPGYB',
    'GYBPR',
    'PRYBG',
    'YBGPR',
  ]);
  iceGrid[0][0].obstacle.ice = 2;
  const hitRes = resolveMatches(iceGrid, findMatches(iceGrid), [], {}, 1, 1);
  assert.equal(iceGrid[0][0].obstacle.ice, 1);
  assert.ok(
    hitRes.effects.some((ef) => ef.type === 'obstacle-hit' && ef.damagedObstacle === 'ice'),
    '2-HP Ice hit should emit obstacle-hit audio event even before full clear',
  );

  soundEngine.setSfxVolume(prevSfx);
  soundEngine.setMusicVolume(prevMusic);
});

test('solid multi-layer icing blocks swaps/falls, melts on adjacent matches, and enables diagonal gravity refill', () => {
  const rng = makeSeededRng(701);
  const grid = buildCustomGrid([
    'RRRGY',
    'BPGYB',
    'GYBPR',
    'PRYBG',
    'YBGPR',
  ]);
  // Put 2-layer solid icing directly beneath (0,1)
  grid[1][1].candy = null;
  grid[1][1].obstacle.icing = 2;
  assert.equal(hasSolidBlocker(grid[1][1]), true);
  assert.equal(isSwappableCell(grid[1][1]), false);
  assert.equal(isValidSwap(grid, { row: 1, col: 0 }, { row: 1, col: 1 }), false);

  // Adjacent match at row 0 (0,0)-(0,2) hits icing once (2 -> 1)
  const matches = findMatches(grid);
  const res = resolveMatches(grid, matches, [], {}, 1, 1, rng);
  assert.equal(grid[1][1].obstacle.icing, 1);
  assert.equal(grid[1][1].candy, null);
  assert.ok(res.effects.some((ef) => ef.type === 'obstacle-hit' && ef.damagedObstacle === 'icing'));

  // Empty pocket directly below solid icing fills via diagonal slide from adjacent columns
  grid[2][1].candy = null;
  const miniLevel: LevelConfig = {
    id: 9001,
    name: 'Diag Test',
    world: 'sky-caramel',
    worldTitle: 'Test',
    rows: 5,
    cols: 5,
    moves: 20,
    colors: ['red', 'yellow', 'green', 'blue', 'purple'],
    starThresholds: [1000, 2000, 3000],
    layout: ['.....', '.2...', '.....', '.....', '.....'],
    objectives: [{ id: 's', kind: { type: 'score' }, target: 1000, label: 'Score' }],
  };
  applyGravityAndRefill(grid, miniLevel, rng);
  assert.equal(grid[1][1].obstacle.icing, 1, 'Solid icing must stay fixed in place');
  assert.equal(grid[1][1].candy, null);
  assert.ok(grid[2][1].candy !== null, 'Empty cell below solid icing must fill via diagonal slide');
});

test('licorice cages lock candies & dragons, unlock intact, and exitCols gate dragon rescues', () => {
  const rng = makeSeededRng(702);
  const grid = buildCustomGrid([
    'RRRGY',
    'BPGYB',
    'GYBPR',
    'PRYBG',
    'YBGPR',
  ]);
  // Lock candy at (0,0) in a cage
  grid[0][0].obstacle.cage = 1;
  assert.equal(isSwappableCell(grid[0][0]), false);
  assert.equal(isValidSwap(grid, { row: 0, col: 0 }, { row: 0, col: 1 }), false);

  // Matching (0,0)-(0,2) unlocks the cage and preserves the candy underneath
  const beforeId = grid[0][0].candy!.id;
  const res = resolveMatches(grid, findMatches(grid), [], {}, 1, 1, rng);
  assert.equal(grid[0][0].obstacle.cage, 0);
  assert.ok(grid[0][0].candy !== null && grid[0][0].candy.id === beforeId, 'Unlocked candy should survive intact');
  assert.ok(res.effects.some((ef) => ef.type === 'obstacle-hit' && ef.damagedObstacle === 'cage'));

  // Caged dragon on bottom row cannot escape until unlocked, and only escapes on allowed exitCols
  const dragonGrid = buildCustomGrid(
    [
      'GYBPR',
      'PRYBG',
      'YBGPR',
      'RRRGY',
      'BPGYB',
    ],
    { '4,1': 'drop-target' },
  );
  dragonGrid[4][1].obstacle.cage = 1;
  const dropObjs: LevelConfig['objectives'] = [
    { id: 'd', kind: { type: 'drop' }, target: 1, label: 'Dragons' },
  ];
  const prog: Record<string, number> = {};

  // Locked dragon does NOT rescue
  const lockedRescue = resolveDropTargets(dragonGrid, dropObjs, prog, 1, 1, [1, 3]);
  assert.equal(lockedRescue.clearedCount, 0);
  assert.equal(dragonGrid[4][1].candy?.special, 'drop-target');

  // Adjacent match at row 3 cols 0..2 unlocks caged dragon at (4,1)
  resolveMatches(dragonGrid, findMatches(dragonGrid), dropObjs, prog, 1, 1, rng);
  assert.equal(dragonGrid[4][1].obstacle.cage, 0);
  assert.equal(dragonGrid[4][1].candy?.special, 'drop-target');

  // Does not rescue if column 1 is NOT in exitCols
  const blockedCol = resolveDropTargets(dragonGrid, dropObjs, prog, 1, 1, [3]);
  assert.equal(blockedCol.clearedCount, 0);
  assert.equal(dragonGrid[4][1].candy?.special, 'drop-target');

  // Rescues immediately when column 1 IS in exitCols
  const okRescue = resolveDropTargets(dragonGrid, dropObjs, prog, 1, 1, [1, 3]);
  assert.equal(okRescue.clearedCount, 1);
  assert.equal(dragonGrid[4][1].candy, null);
  assert.equal(prog.d, 1);
});

test('gravity refills do not automatically generate special items even with dispensers or Rush/Endless flags', () => {
  const rng = makeSeededRng(704);
  const dispenserLevel: LevelConfig = {
    id: 9003,
    name: 'No Auto Special Refill Test',
    world: 'sky-caramel',
    worldTitle: 'Test',
    isRushMode: true,
    isGenerated: true,
    rows: 5,
    cols: 5,
    moves: 20,
    colors: ['red', 'yellow', 'green', 'blue'],
    starThresholds: [1000, 2000, 3000],
    layout: ['.....', '.....', '.....', '.....', '.....'],
    dispensers: [{ col: 2, special: 'striped-v', interval: 1, maxOnBoard: 5 }],
    objectives: [{ id: 's', kind: { type: 'score' }, target: 1000, label: 'Score' }],
  };
  const grid = createBoard(dispenserLevel, rng);
  const dispenserCounts: Record<number, number> = {};

  for (let pass = 0; pass < 4; pass++) {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        grid[r][c].candy = null;
      }
    }
    applyGravityAndRefill(grid, dispenserLevel, rng, undefined, undefined, dispenserCounts);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        assert.equal(
          grid[r][c].candy?.special,
          'none',
          'Gravity refill must spawn only normal candies without automatic special items',
        );
      }
    }
  }
});

test('beginner Level 1 (9x7 Match-3), Level 6 (Combo Spark Lab), and Level 20 (Graduation Crown) build cleanly without dispensers', () => {
  const rng = makeSeededRng(705);

  const lv1 = getLevelById(1);
  assert.equal(lv1.rows, 9);
  assert.equal(lv1.cols, 7);
  assert.equal(lv1.dispensers, undefined);
  const g1 = createBoard(lv1, rng);
  assert.equal(findMatches(g1).length, 0);
  assert.equal(g1[3][1].candy?.color, 'red');
  assert.equal(g1[3][3].candy?.color, 'red');
  assert.equal(g1[4][2].candy?.color, 'red');

  const lv19 = getLevelById(19);
  assert.equal(lv19.rows, 10);
  assert.equal(lv19.cols, 8);
  assert.equal(lv19.portals?.length, 2);
  const g19 = createBoard(lv19, rng);
  assert.equal(countDropTargetsOnBoard(g19), 3);
  assert.equal(countRemainingObstacles(g19).cage, 4);
  assert.equal(countRemainingObstacles(g19).glaze, 9);
  assert.equal(countRemainingObstacles(g19).nougat, 2);
  assert.equal(countRemainingObstacles(g19).meringue, 2);

  const lv20 = getLevelById(20);
  assert.equal(lv20.rows, 10);
  assert.equal(lv20.cols, 8);
  assert.deepEqual(lv20.exitCols, [0, 1, 2, 3, 4, 5, 6, 7]);
  const g20 = createBoard(lv20, rng);
  assert.equal(countDropTargetsOnBoard(g20), 4);
  assert.equal(countRemainingObstacles(g20).meringue, 4);
  assert.equal(countRemainingObstacles(g20).crystal, 4);
  assert.equal(countRemainingObstacles(g20).ice, 4);
  assert.equal(g20[3][3].candy?.special, 'none');
  assert.equal(g20[3][4].candy?.special, 'none');

  // Every Gummi Dragon (drop) level fills all columns with exit markers
  for (let id = 1; id <= 40; id++) {
    const lvl = getLevelById(id);
    if (lvl.objectives.some((o) => o.kind.type === 'drop')) {
      assert.deepEqual(
        lvl.exitCols,
        Array.from({ length: lvl.cols }, (_, c) => c),
        `Level ${id} with Gummi Dragon objective must fill all columns with exit markers`,
      );
    }
  }

  // Verify no base level configures automatic dispensers and every level starts cleanly without pre-placed specials
  for (let id = 1; id <= 30; id++) {
    const lvl = getLevelById(id);
    assert.equal(lvl.dispensers, undefined, `Level ${id} must not configure automatic dispensers`);
    const board = createBoard(lvl, makeSeededRng(705 + id));
    for (const row of board) {
      for (const cell of row) {
        if (!cell.candy || cell.candy.special === 'drop-target') continue;
        assert.equal(
          cell.candy.special,
          'none',
          `Level ${id} must start without pre-placed special items`,
        );
      }
    }
  }
});

test('graphics settings presets, custom detection, DPR scaling, and sanitization', () => {
  const low = applyGraphicsPreset('low');
  assert.equal(low.quality, 'low');
  assert.equal(low.targetFps, 30);
  assert.equal(low.resolutionScale, 0.75);
  assert.equal(low.postProcessing, 'off');
  assert.equal(low.screenShake, false);
  assert.equal(low.ambientEffects, false);

  const med = applyGraphicsPreset('medium');
  assert.equal(med.quality, 'medium');
  assert.equal(med.targetFps, 60);
  assert.equal(med.resolutionScale, 1);
  assert.equal(med.postProcessing, 'bloom');

  const high = applyGraphicsPreset('high');
  assert.deepEqual(high, DEFAULT_GRAPHICS_SETTINGS);
  assert.equal(high.postProcessing, 'off');
  assert.equal(DEFAULT_GRAPHICS_SETTINGS.postProcessing, 'off');
  assert.equal(high.particleLevel, 'reduced');
  assert.equal(DEFAULT_GRAPHICS_SETTINGS.particleLevel, 'reduced');
  assert.equal(inferQualityPreset(GRAPHICS_PRESETS.high.settings), 'high');

  const customized = updateGraphicsSetting(high, 'postProcessing', 'cinematic');
  assert.equal(customized.quality, 'custom');
  assert.equal(customized.postProcessing, 'cinematic');

  const restored = updateGraphicsSetting(customized, 'postProcessing', 'off');
  assert.equal(restored.quality, 'high');

  assert.equal(getEffectiveDpr(3, 'auto'), 2);
  assert.equal(getEffectiveDpr(1, 'auto'), 1);
  assert.equal(getEffectiveDpr(2, 0.75), 0.75);
  assert.equal(getEffectiveDpr(1, 1.5), 1.5);
  assert.equal(getEffectiveDpr(NaN, 'auto'), 1);
  assert.equal(getResolutionLabel('auto'), 'Auto HD');
  assert.equal(getResolutionLabel(0.75), '0.75x');
  assert.equal(getPostProcessingLabel('off'), 'Off');
  assert.equal(getPostProcessingLabel('bloom'), 'Soft Bloom');
  assert.equal(getPostProcessingLabel('cinematic'), 'Cinematic');

  const sanitized = sanitizeGraphicsSettings({
    resolutionScale: 99 as unknown as 1,
    particleLevel: 'ultra' as unknown as 'full',
    postProcessing: 'hdr' as unknown as 'cinematic',
    targetFps: 30,
    screenShake: false,
    ambientEffects: true,
  });
  assert.equal(sanitized.resolutionScale, DEFAULT_GRAPHICS_SETTINGS.resolutionScale);
  assert.equal(sanitized.particleLevel, DEFAULT_GRAPHICS_SETTINGS.particleLevel);
  assert.equal(sanitized.postProcessing, DEFAULT_GRAPHICS_SETTINGS.postProcessing);
  assert.equal(sanitized.targetFps, 30);
  assert.equal(sanitized.screenShake, false);
  assert.equal(sanitized.quality, 'custom');
});

test('computeDragTargetCell predicts cardinal neighbor only above pull threshold and within bounds', () => {
  // Below minimum pull distance -> null
  assert.equal(computeDragTargetCell({ row: 3, col: 3 }, 4, 2, 10, 7, 7), null);

  // Clear horizontal and vertical pulls
  assert.deepEqual(computeDragTargetCell({ row: 3, col: 3 }, 14, 3, 10, 7, 7), { row: 3, col: 4 });
  assert.deepEqual(computeDragTargetCell({ row: 3, col: 3 }, -16, -2, 10, 7, 7), { row: 3, col: 2 });
  assert.deepEqual(computeDragTargetCell({ row: 3, col: 3 }, 2, 15, 10, 7, 7), { row: 4, col: 3 });
  assert.deepEqual(computeDragTargetCell({ row: 3, col: 3 }, -1, -18, 10, 7, 7), { row: 2, col: 3 });

  // Pulling off the board edge returns null
  assert.equal(computeDragTargetCell({ row: 0, col: 0 }, -15, 0, 10, 7, 7), null);
  assert.equal(computeDragTargetCell({ row: 0, col: 0 }, 0, -15, 10, 7, 7), null);
  assert.equal(computeDragTargetCell({ row: 6, col: 6 }, 15, 0, 10, 7, 7), null);
  assert.equal(computeDragTargetCell({ row: 6, col: 6 }, 0, 15, 10, 7, 7), null);
});

test('calculateCampaignCoins rewards victory stars and consolation coins consistently, and sprite load version is safe in Node', () => {
  assert.equal(calculateCampaignCoins(false, 0), 10);
  assert.equal(calculateCampaignCoins(false, 3), 10);
  assert.equal(calculateCampaignCoins(true, 0), 60);
  assert.equal(calculateCampaignCoins(true, 1), 80);
  assert.equal(calculateCampaignCoins(true, 2), 100);
  assert.equal(calculateCampaignCoins(true, 3), 120);
  // Clamps out-of-range star inputs
  assert.equal(calculateCampaignCoins(true, -2), 60);
  assert.equal(calculateCampaignCoins(true, 9), 120);

  const v = getSpriteLoadVersion();
  assert.equal(Number.isInteger(v) && v >= 0, true);
});

test('getBackdropImagePath maps every visual theme and classic world to an illustrated background asset', () => {
  const uniquePaths = new Set<string>();
  for (const themeSpec of VISUAL_THEMES) {
    const directUrl = THEME_BACKGROUND_PATHS[themeSpec.id];
    assert.ok(directUrl.startsWith('/src/assets/images/bg_') && directUrl.endsWith('.webp'));
    const resolved = getBackdropImagePath(themeSpec.id);
    assert.equal(resolved, directUrl);
    uniquePaths.add(resolved);
  }
  const skyPath = getBackdropImagePath('classic', 'sky-caramel');
  const honeyPath = getBackdropImagePath('classic', 'lotus-honey');
  const frostPath = getBackdropImagePath('classic', 'frost-berry');
  assert.notEqual(skyPath, honeyPath);
  assert.ok(frostPath.startsWith('/src/assets/images/bg_'));
  uniquePaths.add(honeyPath);
  uniquePaths.add(frostPath);
  assert.equal(uniquePaths.size >= 10, true, 'All theme panel themes and worlds should map across dedicated backdrop artworks');
});

test('all levels across campaign, generated stages, Daily Blitz, and Sugar Rush configure 4 to 5 distinct candy colors', () => {
  for (let id = 1; id <= 8; id++) {
    const lv = getLevelById(id);
    assert.equal(lv.colors.length, 4, `Beginner Level ${id} (${lv.name}) must have 4 gentle colors`);
    assert.equal(new Set(lv.colors).size, 4, `Level ${id} colors must be distinct`);
  }
  for (let id = 9; id <= 200; id++) {
    const lv = getLevelById(id);
    assert.ok(
      lv.colors.length >= 4 && lv.colors.length <= 5,
      `Level ${id} (${lv.name}) must have 4 to 5 colors (got ${lv.colors.length})`,
    );
    assert.equal(new Set(lv.colors).size, lv.colors.length, `Level ${id} colors must be distinct`);
  }
  const daily = getDailyChallengeLevel('2026-12-10');
  assert.ok(
    daily.colors.length >= 4 && daily.colors.length <= 5,
    `Daily Blitz Challenge must have 4 to 5 colors (got ${daily.colors.length})`,
  );
  assert.equal(new Set(daily.colors).size, daily.colors.length, 'Daily Blitz colors must be distinct');

  const rush = createRushLevelConfig(0);
  assert.ok(
    rush.colors.length >= 4 && rush.colors.length <= 5,
    `Sugar Rush Arcade must have 4 to 5 colors (got ${rush.colors.length})`,
  );
  assert.equal(new Set(rush.colors).size, rush.colors.length, 'Sugar Rush colors must be distinct');
});

test('upgraded physics and animation solvers converge smoothly without divergence', () => {
  // 1. Symplectic damped spring settles cleanly from stretched state even at 30fps (dt=0.033)
  let val = 1.45;
  let vel = 4.2;
  let settled = false;
  for (let i = 0; i < 60; i++) {
    const res = stepDampedSpring(val, vel, 1, 360, 19.5, 0.033, 0.2, 1.62);
    val = res.value;
    vel = res.velocity;
    assert.ok(val >= 0.2 && val <= 1.62, 'Spring stays clamped');
    if (res.settled) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true, 'Damped spring must settle cleanly');
  assert.equal(val, 1);

  // 2. Gravity fall accelerates smoothly, stretches vertically while airborne, and reports impact on landing
  let y = 0;
  let fallVel = 0;
  let landedImpact = 0;
  for (let i = 0; i < 40; i++) {
    const step = stepGravityFall(y, 4, fallVel, 0.016);
    y = step.y;
    fallVel = step.velocity;
    if (step.landed) {
      landedImpact = step.impactNorm;
      break;
    }
    assert.ok(step.stretchY > 1 && step.stretchX < 1, 'Airborne candy exhibits volume-preserving stretch');
  }
  assert.equal(y, 4, 'Falling candy lands cleanly on target row');
  assert.ok(landedImpact > 0.3 && landedImpact <= 1, 'Landing impact strength is normalized');

  // 3. Over-under swap arc lifts lead candy and tucks partner at midpoint
  const midSwap = computeSwapArcState(0.5, { row: 2, col: 2 }, { row: 2, col: 3 });
  assert.ok(midSwap.lead.scaleX > 1.1, 'Lead candy lifts forward along foreground arc');
  assert.ok(midSwap.partner.scaleX < 0.95, 'Partner candy tucks along counter-arc');
  const endSwap = computeSwapArcState(1, { row: 2, col: 2 }, { row: 2, col: 3 });
  assert.equal(endSwap.lead.x, 2);
  assert.equal(endSwap.partner.x, 3);

  // 4. Revert bounce triggers impact flag at collision peak and settles near home
  const preImpact = computeRevertBounceState(0.2, { row: 2, col: 2 }, { row: 2, col: 3 });
  const atImpact = computeRevertBounceState(0.45, { row: 2, col: 2 }, { row: 2, col: 3 });
  assert.equal(preImpact.justImpacted, false);
  assert.equal(atImpact.justImpacted, true);

  // 5. Special idle breathing keeps regular candies still and gently animates specials/dragons
  const plainBreath = computeSpecialIdleBreath(1.2, 2, 3, 'none');
  assert.deepEqual(plainBreath, { bobY: 0, scaleX: 1, scaleY: 1, tilt: 0 });
  const dragonBreath = computeSpecialIdleBreath(1.2, 2, 3, 'drop-target');
  assert.ok(Math.abs(dragonBreath.bobY) <= 0.04 && Math.abs(dragonBreath.tilt) <= 0.05);
});

test('computeFishJumpState models 2-step parabolic jumps with midway bounce touchdown and target splashdown', () => {
  assert.equal(FISH_FLIGHT_DURATION, 1.34, 'Fish flight duration keeps 2-step hops crisp and readable');

  const fromX = 120;
  const fromY = 360;
  const toX = 440;
  const toY = 220;
  const cellSize = 64;

  // Phase 1: Pre-jump crouch at origin
  const crouch = computeFishJumpState(0.04, fromX, fromY, toX, toY, cellSize, 0.2, 16);
  assert.equal(crouch.phase, 'crouch');
  assert.equal(crouch.hopStep, 1);
  assert.equal(crouch.jumpHeight, 0);
  assert.ok(crouch.scaleX > 1.0 && crouch.scaleY < 1.0, 'Crouch squashes elastically before Step 1 takeoff');

  // Phase 2: Step 1 Jump rises to a clear parabolic apex between origin and midway point
  const hop1Apex = computeFishJumpState(0.265, fromX, fromY, toX, toY, cellSize, 0.265, 16);
  assert.equal(hop1Apex.phase, 'leap');
  assert.equal(hop1Apex.hopStep, 1);
  assert.ok(
    hop1Apex.jumpHeight > cellSize * 0.75,
    `Step 1 jump lifts clearly above the board (${hop1Apex.jumpHeight.toFixed(1)}px)`,
  );
  assert.ok(
    hop1Apex.shadowScale < 0.8 && hop1Apex.shadowAlpha < 0.26,
    'Shadow shrinks and softens at Step 1 jump apex',
  );

  // Phase 3: Midway bounce lands back on the board plane at (midX, midY) before Step 2
  const midBounce = computeFishJumpState(0.495, fromX, fromY, toX, toY, cellSize, 0.495, 16);
  assert.equal(midBounce.phase, 'bounce');
  assert.equal(midBounce.jumpHeight, 0, 'Midway bounce touches down on the board plane');
  assert.equal(midBounce.x, midBounce.midX);
  assert.equal(midBounce.shadowX, midBounce.midX);
  assert.ok(
    midBounce.scaleX > 1.15 && midBounce.scaleY < 0.86,
    'Midway bounce squashes elastically on touchdown before Step 2 rebound',
  );
  assert.ok(
    midBounce.shadowScale > 1.05,
    'Ground shadow tightens back under the fish on midway bounce',
  );

  // Step 1 lands at 3 items from start position AND final step launches at 3 items from target
  assert.equal(FISH_STEP1_TARGET_DISTANCE_ITEMS, 3);
  const midDistFromOrigin = Math.hypot(midBounce.midX - fromX, midBounce.midY - fromY);
  const midDistToTarget = Math.hypot(toX - midBounce.midX, toY - midBounce.midY);
  const totalDist = Math.hypot(toX - fromX, toY - fromY);
  assert.ok(
    Math.abs(midDistFromOrigin - cellSize * 3) < 1e-6,
    `Step 1 lands exactly 3 items (${cellSize * 3}px) from start position, got ${midDistFromOrigin.toFixed(2)}px`,
  );
  assert.ok(
    Math.abs(midDistToTarget - cellSize * 3) < 1e-6,
    `Step 1 lands exactly 3 items (${cellSize * 3}px) from target, got ${midDistToTarget.toFixed(2)}px`,
  );
  assert.ok(
    midDistFromOrigin > totalDist * 0.35 && midDistToTarget > totalDist * 0.35,
    'Midway bounce splits the flight into two genuine jumping steps',
  );

  // Even for a short-range jump (< 3 items), the bounce sits 3 items from start AND 3 items from target
  const shortBounce = computeFishJumpState(0.495, 200, 200, 264, 200, cellSize, 0.495, -18);
  const shortDistFromStart = Math.hypot(shortBounce.midX - 200, shortBounce.midY - 200);
  const shortDistToTarget = Math.hypot(264 - shortBounce.midX, 200 - shortBounce.midY);
  assert.ok(
    Math.abs(shortDistFromStart - cellSize * 3) < 1e-6,
    `Short-range Step 1 bounce keeps 3-item distance from start (${shortDistFromStart.toFixed(2)}px)`,
  );
  assert.ok(
    Math.abs(shortDistToTarget - cellSize * 3) < 1e-6,
    `Short-range Step 1 bounce also keeps 3-item distance to target (${shortDistToTarget.toFixed(2)}px)`,
  );

  // For long cross-board jumps (> 6 items), wp1 is 3 items from start and wp2 is 3 items from target
  const longStart = computeFishJumpState(0.37, 80, 80, 620, 480, cellSize, 0.37, 16);
  assert.equal(longStart.phase, 'bounce');
  assert.ok(Math.abs(Math.hypot(longStart.wp1X - 80, longStart.wp1Y - 80) - cellSize * 3) < 1e-6);
  assert.ok(Math.abs(Math.hypot(620 - longStart.wp2X, 480 - longStart.wp2Y) - cellSize * 3) < 1e-6);

  // Phase 4: Step 2 Jump vaults from midway bounce to target with an even punchier arc
  const hop2Apex = computeFishJumpState(0.725, fromX, fromY, toX, toY, cellSize, 0.725, 16);
  assert.equal(hop2Apex.phase, 'leap');
  assert.equal(hop2Apex.hopStep, 2);
  assert.ok(
    hop2Apex.jumpHeight > hop1Apex.jumpHeight,
    `Step 2 vaults higher (${hop2Apex.jumpHeight.toFixed(1)}px) than Step 1 (${hop1Apex.jumpHeight.toFixed(1)}px)`,
  );
  assert.ok(
    hop2Apex.shadowScale < 0.75 && hop2Apex.shadowAlpha < 0.24,
    'Shadow shrinks and softens at Step 2 jump apex',
  );

  // Rhythmic tail-fin flutter oscillates across both hops
  const wags = [0.16, 0.26, 0.36, 0.62, 0.74, 0.84].map(
    (u) => computeFishJumpState(u, fromX, fromY, toX, toY, cellSize, u, 16).tailWag,
  );
  assert.ok(
    Math.max(...wags) - Math.min(...wags) > 0.7,
    'Jumping fish tail-fin flutters lively across both hops',
  );

  // Phase 5: Final splashdown lands cleanly on target tile
  const splash = computeFishJumpState(0.955, fromX, fromY, toX, toY, cellSize, 0.955, 16);
  assert.equal(splash.phase, 'splashdown');
  assert.equal(splash.hopStep, 2);
  assert.equal(splash.x, toX);
  assert.equal(splash.jumpHeight, 0);
  assert.ok(splash.scaleX > 1.08 && splash.scaleY < 0.96, 'Splashdown squashes elastically on impact');

  // Hop SFX is Node-safe when Web Audio is unavailable
  soundEngine.playFishHop(0.15);

  // Selection pulse animation stays bounded & lively
  const sel = computeSelectionPulse(0.45);
  assert.ok(sel.scaleX > 1.02 && sel.scaleY > 1.02 && sel.bobY < 0.02);
  assert.ok(sel.glowAlpha > 0.3 && sel.glowAlpha <= 1.0);
});

test('level tiers, endless Hard/Boss milestones, signature obstacles, special/combo targets, double-tap detonation, and objective spotlighting work cleanly', () => {
  const rng = makeSeededRng(2026);

  // 1. Difficulty tiers & milestone bonus coins
  const lv1 = getLevelById(1);
  const lv6 = getLevelById(6);
  const lv20 = getLevelById(20);
  const lv25 = getLevelById(25);
  const lv30 = getLevelById(30);
  assert.equal(getLevelDifficulty(lv1), 'easy');
  assert.equal(getLevelBonusCoins(lv1), 0);
  assert.ok(lv6.objectives.some((o) => o.kind.type === 'combo'), 'Level 6 includes a Special Combo objective');
  assert.equal(getLevelDifficulty(lv20), 'boss');
  assert.equal(getLevelBonusCoins(lv20), 120);
  assert.equal(getLevelDifficulty(lv25), 'hard');
  assert.equal(getLevelBonusCoins(lv25), 50);
  assert.ok(lv25.objectives.some((o) => o.kind.type === 'special'), 'Endless Hard milestone features a Special forge target');
  assert.equal(getLevelDifficulty(lv30), 'boss');
  assert.equal(getLevelBonusCoins(lv30), 120);
  assert.ok(lv30.objectives.some((o) => o.kind.type === 'combo'), 'Endless Boss milestone features a Special Combo target');

  // 2. Signature obstacle mechanics: Chocolate spread (suppressed when damaged), Fizzy Soda splash, Berry Jam bonus fever, Bubblegum adjacent pop
  const chocGrid = buildCustomGrid([
    'RGYBP',
    'YBRGY',
    'GRYBP',
    'BPGYR',
    'GYBPG',
  ]);
  chocGrid[2][2].obstacle.chocolate = 1;
  const blockedSpread = spreadChocolateAfterTurn(chocGrid, true, rng);
  assert.equal(blockedSpread.spreadTo, null, 'Chocolate must NOT spread on turns when chocolate was damaged');
  const didSpread = spreadChocolateAfterTurn(chocGrid, false, rng);
  assert.ok(didSpread.spreadTo !== null, 'Undamaged chocolate spreads onto 1 adjacent candy');
  assert.equal(chocGrid[didSpread.spreadTo!.row][didSpread.spreadTo!.col].obstacle.chocolate, 1);
  assert.equal(
    didSpread.effects.some((e) => e.type === 'callout' || e.type === 'popup'),
    false,
    'Chocolate spread must not emit a popup/callout banner',
  );

  // Fizzy Soda splash damages adjacent frosting when cleared + Berry Jam grants extra Fever
  const sodaGrid = buildCustomGrid([
    'RRRYP',
    'GBPRY',
    'PRYGB',
    'YGBPR',
    'BPRYG',
  ]);
  sodaGrid[0][0].obstacle.soda = 1;
  sodaGrid[1][0].obstacle.icing = 1;
  sodaGrid[1][0].candy = null;
  sodaGrid[0][1].obstacle.jam = 1;
  sodaGrid[1][1].obstacle.bubblegum = 1;
  const sodaMatches = findMatches(sodaGrid);
  const sodaRes = resolveMatches(sodaGrid, sodaMatches, [], {}, 1, 1, rng);
  assert.equal(sodaGrid[0][0].obstacle.soda, 0);
  assert.equal(sodaGrid[1][0].obstacle.icing, 0, 'Fizzy Soda splash clears adjacent 1-HP Frosting');
  assert.equal(sodaGrid[0][1].obstacle.jam, 0);
  assert.equal(sodaGrid[1][1].obstacle.bubblegum, 0, 'Bubblegum pops from orthogonally adjacent match');
  assert.ok(sodaGrid[1][1].candy !== null, 'Adjacent bubblegum pop leaves underlying candy intact');
  assert.ok(sodaRes.feverGain >= 6, 'Berry Jam contributes bonus Fever energy');

  // 3. Special & Combo objectives + HUD Objective cell spotlighting
  const forgeGrid = buildCustomGrid([
    'RRRRG',
    'BYPYB',
    'GPBRG',
    'YGBPY',
    'PRYGB',
  ]);
  const specialObj: LevelConfig['objectives'] = [
    { id: 'sp', kind: { type: 'special', special: 'striped' }, target: 1, label: 'Striped' },
  ];
  const spProg: Record<string, number> = {};
  resolveMatches(forgeGrid, findMatches(forgeGrid), specialObj, spProg, 1, 1, rng);
  assert.equal(spProg.sp, 1, 'Forging a Striped candy advances Striped special objective');

  const comboGrid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'GRYBP',
      'BPGYR',
      'GYBPG',
    ],
    { '2,1': 'striped-h', '2,2': 'wrapped' },
  );
  const comboObj: LevelConfig['objectives'] = [
    { id: 'cb', kind: { type: 'combo' }, target: 1, label: 'Special Combo' },
  ];
  const cbProg: Record<string, number> = {};
  const comboSpotlight = findObjectiveMatchingCells(comboGrid, comboObj[0]);
  assert.equal(comboSpotlight.length, 2, 'Combo objective spotlight locates active specials on board');
  resolveCombo(comboGrid, { row: 2, col: 1 }, { row: 2, col: 2 }, comboObj, cbProg, 1, 1, rng);
  assert.equal(cbProg.cb, 1, 'Triggering a special combo advances Combo objective');

  // 4. Double-tap single-special activation
  const detGrid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'GRYBP',
      'BPGYR',
      'GYBPG',
    ],
    { '2,2': 'striped-h', '0,0': 'color-bomb' },
  );
  assert.equal(canDetonateSingleSpecial(detGrid[2][2]), true, 'Uncaged Striped candy supports single detonation');
  assert.equal(canDetonateSingleSpecial(detGrid[0][0]), false, 'Color Bomb requires swap rather than double-tap');
  const detRes = detonateSingleSpecial(detGrid, { row: 2, col: 2 }, [], {}, 1, 1, rng, false);
  assert.ok(detRes.effects.some((ef) => ef.type === 'laser-h'), 'Detonating Striped-H fires horizontal laser');
  assert.equal(detGrid[2][0].candy, null, 'Row cleared by single-detonated Striped-H');
  assert.equal(detGrid[2][4].candy, null, 'Full row cleared by single-detonated Striped-H');
});

test('previewSwapOutcome predicts match-3, Striped, Color Bomb, and Special Combos without mutating the board, and playTileHover is safe', () => {
  // 1. 4-in-a-row Striped prediction + immutability check
  const stripeGrid = buildCustomGrid([
    'RRYRY',
    'GGRGB',
    'YBPYG',
    'BGYPB',
    'PGBYR',
  ]);
  const idBeforeA = stripeGrid[1][2].candy!.id;
  const idBeforeB = stripeGrid[0][2].candy!.id;
  const stripePrev = previewSwapOutcome(stripeGrid, { row: 1, col: 2 }, { row: 0, col: 2 });
  assert.equal(stripePrev.valid, true, 'Swapping R up forms a 4-in-a-row match');
  assert.equal(stripePrev.isCombo, false);
  assert.equal(stripePrev.matchedCells.length, 4);
  assert.ok(
    stripePrev.spawnSpecial === 'striped-h' || stripePrev.spawnSpecial === 'striped-v',
    '4-in-a-row swap predicts a Striped Candy creation',
  );
  assert.equal(stripeGrid[1][2].candy!.id, idBeforeA, 'previewSwapOutcome never mutates source cell');
  assert.equal(stripeGrid[0][2].candy!.id, idBeforeB, 'previewSwapOutcome never mutates target cell');

  // 2. 5-in-a-line Color Bomb prediction
  const bombGrid = buildCustomGrid([
    'RRYRR',
    'GGRGB',
    'YBPYG',
    'BGYPB',
    'PGBYR',
  ]);
  const bombPrev = previewSwapOutcome(bombGrid, { row: 1, col: 2 }, { row: 0, col: 2 });
  assert.equal(bombPrev.valid, true);
  assert.equal(bombPrev.spawnSpecial, 'color-bomb');
  assert.equal(bombPrev.matchedCells.length, 5);

  // 3. Special + Special combo prediction
  const comboGrid = buildCustomGrid(
    [
      'RGYBP',
      'YBRGY',
      'GRYBP',
      'BPGYR',
      'GYBPG',
    ],
    { '2,1': 'striped-h', '2,2': 'wrapped' },
  );
  const comboPrev = previewSwapOutcome(comboGrid, { row: 2, col: 1 }, { row: 2, col: 2 });
  assert.equal(comboPrev.valid, true);
  assert.equal(comboPrev.isCombo, true);
  assert.equal(comboPrev.combo, 'striped-wrapped');

  // 4. Invalid swap and locked cage return valid=false
  const invalidPrev = previewSwapOutcome(comboGrid, { row: 0, col: 0 }, { row: 0, col: 1 });
  assert.equal(invalidPrev.valid, false);
  comboGrid[2][1].obstacle.cage = 1;
  const cagedPrev = previewSwapOutcome(comboGrid, { row: 2, col: 1 }, { row: 2, col: 2 });
  assert.equal(cagedPrev.valid, false, 'Caged candy cannot preview a valid swap');

  // 5. Sound engine hover tick runs cleanly in headless Node
  assert.doesNotThrow(() => {
    soundEngine.playTileHover(2, 7, false);
    soundEngine.playTileHover(5, 7, true);
  });
});

test('global animation speed runs at 0.8x and Auto Play speed runs at 0.5x with non-stalling wave deal-in', () => {
  assert.equal(ANIMATION_SPEED_SCALE, 0.8);
  assert.equal(AUTO_PLAY_SPEED_SCALE, 0.5);
  assert.ok(Math.abs(scaleAnimationDt(0.05) - 0.04) < 1e-6);
  assert.ok(Math.abs(computeAutoPlayDelay(false) - 0.68) < 1e-6);
  assert.ok(Math.abs(computeAutoPlayDelay(true) - 0.44) < 1e-6);

  // Entry delay completes cleanly even on slow frames without stalling
  let delay = computeBoardWaveDelay(5, 5, 6, 6);
  assert.ok(delay > 0 && delay <= 0.21);
  for (let i = 0; i < 4; i++) {
    delay = computeEntryDelayStep(delay, 0.12);
  }
  assert.equal(delay, 0);
});

test('objective flyers smoothly scale from 1.2 down to 0.7 and ambient backdrop multiplier is 3x', () => {
  assert.equal(AMBIENT_BACKDROP_MULTIPLIER, 3);
  assert.equal(computeFlyerScale(0), 1.2);
  assert.equal(computeFlyerScale(-0.2), 1.2);
  assert.ok(Math.abs(computeFlyerScale(0.5) - 0.95) < 1e-6);
  assert.equal(computeFlyerScale(1), 0.7);
  assert.equal(computeFlyerScale(1.4), 0.7);

  let prev = computeFlyerScale(0);
  for (let step = 1; step <= 20; step++) {
    const cur = computeFlyerScale(step / 20);
    assert.ok(cur < prev, 'Flyer scale must decrease monotonically from 1.2 to 0.7');
    prev = cur;
  }

  // Landing bounce preserves volume (widens X, compresses Y) and scales with impact
  const softLand = computeLandingBounce(0.25);
  const hardLand = computeLandingBounce(0.95);
  assert.ok(softLand.scaleX > 1 && softLand.scaleY < 1);
  assert.ok(hardLand.scaleX > softLand.scaleX && hardLand.scaleY < softLand.scaleY);
  assert.ok(hardLand.dipVy < softLand.dipVy);

  // Neighbor jelly ripple pushes outward smoothly and vanishes past maxRadius
  const nearRip = computeNeighborRipple(1, 0, 1.85, 0.34);
  const farRip = computeNeighborRipple(3, 0, 1.85, 0.34);
  assert.ok(nearRip !== null && nearRip.dvx > 0 && nearRip.scaleKick > 0);
  assert.equal(farRip, null);

  // Selection pulse exposes haloScale breathing
  const sel = computeSelectionPulse(0.5);
  assert.ok(sel.haloScale > 0.95 && sel.haloScale < 1.15);
});

test('harmonic camera impulse, fall motion streaks, and magnetic drag anticipation stay smooth and bounded', () => {
  // Disabled shake yields exact zero camera impulse
  const disabled = computeCameraImpulse(0.9, 1.2, 10, -8, false);
  assert.deepEqual(disabled, { offsetX: 0, offsetY: 0, tiltRad: 0 });

  // Enabled shake + directional kick yields smooth bounded recoil & micro-tilt
  const active = computeCameraImpulse(0.75, 0.42, 8, -4, true);
  assert.ok(Math.abs(active.offsetX) > 0 && Math.abs(active.offsetX) < 25);
  assert.ok(Math.abs(active.tiltRad) <= 0.012);

  // Resting candies produce zero motion streak; fast-falling stretched candies produce a visible wake
  assert.deepEqual(computeFallMotionStreak(3.95, 4, 1.0), { alpha: 0, lengthCells: 0 });
  const fastFall = computeFallMotionStreak(2.2, 4, 1.12);
  assert.ok(fastFall.alpha > 0.35 && fastFall.alpha <= 0.56);
  assert.ok(fastFall.lengthCells > 0.4 && fastFall.lengthCells <= 0.76);

  // Magnetic drag anticipation pulls selected & neighbor toward each other with counter-tilt
  const drag = computeDragAnticipation({ row: 2, col: 2 }, { row: 2, col: 3 }, 0.3);
  assert.ok(drag.leadDx > 0 && drag.partnerDx < 0);
  assert.equal(drag.leadDy, 0);
  assert.equal(drag.partnerDy, 0);
  assert.ok(drag.leadTilt > 0 && drag.partnerTilt < 0);
  assert.ok(drag.tetherAlpha >= 0.45 && drag.tetherAlpha <= 0.85);

  // Particle scale envelope pops in smoothly and tapers gracefully without snapping to zero
  const starStart = computeParticleScaleEnvelope(0, 'star-burst');
  const starPeak = computeParticleScaleEnvelope(0.16, 'star-burst');
  const starEnd = computeParticleScaleEnvelope(1, 'star-burst');
  assert.ok(starPeak > starStart && starPeak > starEnd && starEnd > 0);
  assert.equal(computeParticleScaleEnvelope(0.5, 'shockwave-ring'), 1);

  // Resting candy idle wave stays subtle and volume-balanced
  const idle = computeCandyIdleWave(1.1, 2, 3);
  assert.ok(Math.abs(idle.scaleX - 1) <= 0.015 && Math.abs(idle.scaleY - 1) <= 0.015);
  assert.ok(Math.abs(idle.bobY) <= 0.01);

  // Practice/tutorial swipe phase progresses cleanly across press -> glide -> release
  const press = computeTutorialSwipePhase(0.1);
  const mid = computeTutorialSwipePhase(0.65);
  const release = computeTutorialSwipePhase(1.18);
  assert.equal(press.glideU, 0);
  assert.ok(press.pressRing > 0);
  assert.ok(mid.glideU > 0.2 && mid.glideU < 0.85);
  assert.equal(release.glideU, 1);
  assert.ok(release.releaseRing > 0);

  // Selection reticle, HUD ring spark coordinates, and board cascade aura stay bounded & accurate
  const reticle = computeSelectionReticleState(0.45);
  assert.ok(reticle.bracketInset >= 0.7 && reticle.bracketInset <= 2.3);
  assert.ok(reticle.pulseAlpha >= 0.6 && reticle.pulseAlpha <= 1);
  assert.ok(reticle.glintPhase >= 0 && reticle.glintPhase < 1);

  const ringStart = computeHudRingGlow(0, 20);
  const ringQuarter = computeHudRingGlow(0.25, 20);
  const ringFull = computeHudRingGlow(1, 20);
  assert.equal(ringStart.showTip, false);
  assert.equal(ringQuarter.showTip, true);
  assert.ok(Math.abs(ringQuarter.tipX - 44) < 0.01 && Math.abs(ringQuarter.tipY - 24) < 0.01);
  assert.equal(ringFull.showTip, false);

  const idleBoardGlow = computeBoardCascadeGlow(0, 0, 1.0);
  const hotBoardGlow = computeBoardCascadeGlow(0.95, 0.8, 1.0);
  assert.equal(idleBoardGlow.alpha, 0);
  assert.ok(hotBoardGlow.alpha > 0.18 && hotBoardGlow.alpha <= 0.46);
  assert.ok(hotBoardGlow.spreadScale > 1 && hotBoardGlow.spreadScale < 1.1);

  // Board corner crystal glint stays smoothly bounded across all 4 corners
  const glint0 = computeBoardCornerGlint(0.8, 0);
  const glint2 = computeBoardCornerGlint(0.8, 2);
  assert.ok(glint0.scale >= 0.7 && glint0.scale <= 1.35);
  assert.ok(glint0.alpha >= 0.35 && glint0.alpha <= 1);
  assert.notEqual(glint0.alpha, glint2.alpha);

  // Score popup elastic arc pops in, overshoots cleanly, settles near 1, and fades at end
  const popStart = computeScorePopupArc(0, false);
  const popPeak = computeScorePopupArc(0.14, true);
  const popMid = computeScorePopupArc(0.5, false);
  const popEnd = computeScorePopupArc(1, false);
  assert.equal(popStart.alpha, 0);
  assert.ok(popPeak.scaleX > 1.15 && popPeak.alpha === 1);
  assert.ok(Math.abs(popMid.scaleX - 1) < 0.04 && popMid.alpha === 1);
  assert.equal(popEnd.alpha, 0);
  assert.equal(BASE_POPUP_TEXT_SCALE, 0.5);
  assert.equal(POPUP_TEXT_SCALE_MULTIPLIER, 1.5);
  assert.equal(POPUP_TEXT_SCALE, 0.75);
});

test('diagonal slide physics, 3-tier column compression, particle floor bounce, petal-spark, practice glints, and new sound cues stay bounded and safe', () => {
  // Diagonal slide converges smoothly with bounded banking tilt
  let sx = 1.0;
  let svx = 0;
  let maxTilt = 0;
  for (let i = 0; i < 45; i++) {
    const res = stepDiagonalSlide(sx, 2.0, svx, 0.016);
    sx = res.x;
    svx = res.vx;
    maxTilt = Math.max(maxTilt, Math.abs(res.tiltRad));
  }
  assert.ok(Math.abs(sx - 2.0) < 0.01, `expected diagonal slide to settle near 2.0, got ${sx}`);
  assert.ok(maxTilt > 0.02 && maxTilt <= 0.22);

  // 3-tier column compression decays monotonically with depth and returns null outside tiers 1..3
  const t1 = computeColumnCompressionWave(0.85, 1);
  const t2 = computeColumnCompressionWave(0.85, 2);
  const t3 = computeColumnCompressionWave(0.85, 3);
  assert.ok(t1 && t2 && t3);
  assert.ok(t1.scaleXDelta > t2.scaleXDelta && t2.scaleXDelta > t3.scaleXDelta);
  assert.ok(t1.scaleYDelta < 0 && t2.scaleYDelta < 0);
  assert.equal(computeColumnCompressionWave(0.85, 4), null);

  // Particle board-floor bounce reflects downward velocity with restitution & friction
  const noBounce = computeParticleBounceStep(480, 140, 60, 500);
  assert.equal(noBounce.bounced, false);
  const bounced = computeParticleBounceStep(504, 220, 80, 500, 0.44, 0.78);
  assert.equal(bounced.bounced, true);
  assert.ok(bounced.vy < 0 && Math.abs(bounced.vy) < 220);
  assert.ok(bounced.vx > 0 && bounced.vx < 80);
  assert.ok(bounced.y <= 500);

  // Petal-spark envelope pops in cleanly and stays positive
  const petalIn = computeParticleScaleEnvelope(0.14, 'petal-spark');
  const petalTail = computeParticleScaleEnvelope(0.92, 'petal-spark');
  assert.ok(petalIn > 1.05 && petalTail >= 0.18 && petalTail < petalIn);

  // Practice focus ring pulse and low-moves urgency pulse stay bounded
  const pr0 = computePracticeRingPulse(0.6, 0);
  const pr1 = computePracticeRingPulse(0.6, 1);
  assert.ok(pr0.ringScale >= 0.95 && pr0.ringScale <= 1.05);
  assert.notEqual(pr0.orbitAngle, pr1.orbitAngle);

  assert.equal(computeMovesUrgencyPulse(8, 1.0).active, false);
  const lowMoves = computeMovesUrgencyPulse(2, 1.0);
  assert.equal(lowMoves.active, true);
  assert.ok(lowMoves.intensity > 0 && lowMoves.intensity <= 1);
  assert.ok(lowMoves.scale >= 1 && lowMoves.scale <= 1.07);

  // Upgraded Web Audio methods execute safely in headless Node without throwing
  soundEngine.playCascadeMilestone(4, 0.25);
  soundEngine.playBoosterUse('hammer', -0.2);
  soundEngine.playBoosterUse('stripeBrush', 0.1);
  soundEngine.playBoosterUse('candyUfo', 0);
  soundEngine.playTargetComplete();
});

test('fantasy practice aura and iridescent particle colors produce colorful, bounded multi-wisp states', () => {
  assert.ok(FANTASY_PRACTICE_PALETTE.length >= 6);

  const aura0 = computeFantasyPracticeAura(1.25, 0);
  const aura1 = computeFantasyPracticeAura(1.25, 1);

  // Distinct jewel colors per cell and non-identical gradient stops
  assert.notEqual(aura0.primaryColor, aura0.secondaryColor);
  assert.notEqual(aura0.secondaryColor, aura0.accentColor);
  assert.notEqual(aura0.primaryColor, aura1.primaryColor);

  // Bounded aura scale, hue, and shimmer alpha
  assert.ok(aura0.hueDeg >= 0 && aura0.hueDeg < 360);
  assert.ok(aura0.auraScale >= 0.95 && aura0.auraScale <= 1.05);
  assert.ok(aura0.shimmerAlpha > 0.4 && aura0.shimmerAlpha <= 1);

  // 3 staggered multi-color fairy wisps per practice cell
  assert.equal(aura0.wisps.length, 3);
  const wispColors = new Set(aura0.wisps.map((w) => w.color));
  assert.equal(wispColors.size, 3);
  for (const w of aura0.wisps) {
    assert.ok(w.radiusScale > 0.35 && w.radiusScale < 0.7);
    assert.ok(w.sizeScale > 0.6 && w.sizeScale < 1.5);
    assert.ok(w.alpha > 0.4 && w.alpha <= 1);
  }

  // Fantasy particle color helper covers the full jewel spectrum cleanly even for negative seeds
  const sampled = new Set<string>();
  for (let s = -3; s < 9; s++) {
    const col = computeFantasyParticleColor(s, 0.5);
    assert.ok((FANTASY_PRACTICE_PALETTE as readonly string[]).includes(col));
    sampled.add(col);
  }
  assert.equal(sampled.size, FANTASY_PRACTICE_PALETTE.length);

  // Explosion smoke-puff expands monotonically outward while lightning-bolt snaps in and tapers
  const smokeStart = computeParticleScaleEnvelope(0.05, 'smoke-puff');
  const smokeMid = computeParticleScaleEnvelope(0.5, 'smoke-puff');
  const smokeEnd = computeParticleScaleEnvelope(0.95, 'smoke-puff');
  assert.ok(smokeStart < smokeMid && smokeMid < smokeEnd && smokeEnd > 1.7);

  const boltPeak = computeParticleScaleEnvelope(0.14, 'lightning-bolt');
  const boltEnd = computeParticleScaleEnvelope(0.95, 'lightning-bolt');
  assert.ok(boltPeak >= 1.15 && boltEnd >= 0.24 && boltEnd < boltPeak);

  // Branching lightning bolt generator starts at (0,0), ends at (length,0), and forks cleanly
  const bolt = generateLightningBoltPath(64, 5, 10, 42);
  assert.equal(bolt.main.length, 6);
  assert.deepEqual(bolt.main[0], { x: 0, y: 0 });
  assert.deepEqual(bolt.main[bolt.main.length - 1], { x: 64, y: 0 });
  assert.ok(bolt.branch !== null && bolt.branch.length === 3);
  assert.ok(bolt.main.slice(1, -1).some((pt) => Math.abs(pt.y) > 0.5));

  // Explosion ripple layers produce staggered, bounded multi-band shockwaves
  const layersEarly = computeExplosionRippleLayers(0.24, 3);
  const layersLate = computeExplosionRippleLayers(0.9, 3);
  assert.equal(layersEarly.length, 3);
  assert.ok(layersEarly[0].radiusScale > layersEarly[2].radiusScale);
  assert.ok(layersLate[0].radiusScale > layersEarly[0].radiusScale);
  for (const l of [...layersEarly, ...layersLate]) {
    assert.ok(l.alpha >= 0 && l.alpha <= 1);
    assert.ok(l.blurSpreadScale >= 0.28 && l.blurSpreadScale <= 1);
  }
});

test('concurrent audio effects cap at 3 and concurrent practical effects cap at 7', () => {
  assert.equal(MAX_CONCURRENT_AUDIO_EFFECTS, 3);
  assert.equal(MAX_CONCURRENT_PRACTICAL_EFFECTS, 7);
  assert.equal(MAX_CONCURRENT_EXPLOSION_EFFECTS, 7);

  // 1. Audio concurrency limiter never exceeds its cap (3 here keeps the scenario short)
  const limiter = new SfxConcurrencyLimiter(3);
  const cancelled: string[] = [];

  const s1 = limiter.acquire('candy-land', 200, SFX_PRIORITY.AMBIENT, 100, () => cancelled.push('s1'));
  const s2 = limiter.acquire('match-a', 300, SFX_PRIORITY.MATCH, 100, () => cancelled.push('s2'));
  const s3 = limiter.acquire('match-b', 310, SFX_PRIORITY.MATCH, 100, () => cancelled.push('s3'));
  assert.ok(s1 && s2 && s3);
  assert.equal(limiter.getActiveCount(120), 3);

  // Lower-priority 4th SFX is rejected while 3 are active
  const rejectedLow = limiter.acquire('tile-hover', 100, SFX_PRIORITY.AMBIENT, 120);
  assert.equal(rejectedLow, null);
  assert.equal(limiter.getActiveCount(120), 3);

  // Strictly higher-priority SFX smoothly steals lowest-priority slot (s1) while keeping count <= 3
  const stolen = limiter.acquire('match-c', 300, SFX_PRIORITY.MATCH, 130, () => cancelled.push('s4'));
  assert.ok(stolen);
  assert.deepEqual(cancelled, ['s1']);
  assert.equal(limiter.getActiveCount(130), 3);

  // Now all 3 active slots are MATCH (6); an equal-or-lower priority SFX is rejected
  const rejectedEqual = limiter.acquire('match-d', 300, SFX_PRIORITY.MATCH, 135);
  assert.equal(rejectedEqual, null);
  assert.equal(limiter.getActiveCount(135), 3);

  // Expired slots prune cleanly once time advances past endMs (s2 expires at 400ms, s3 at 410ms, s4 at 430ms)
  assert.equal(limiter.getActiveCount(405), 2);
  assert.equal(limiter.getActiveCount(420), 1);
  assert.equal(limiter.getActiveCount(440), 0);

  // 2. Explosion particle effects enforce max 7 concurrent explosions at any time
  const vfx = new GameVfxState();
  const metrics = {
    originX: 100,
    originY: 160,
    cellSize: 56,
    boardWidth: 392,
    boardHeight: 392,
    rows: 7,
    cols: 7,
  };

  // Trigger 12 simultaneous explosions in a single frame
  const burstEffects = Array.from({ length: 12 }, (_, idx) => ({
    type: 'explosion' as const,
    row: Math.floor(idx / 3),
    col: (idx * 2) % 7,
    color: 'red' as const,
    radius: 1.7,
  }));
  vfx.ingestEffects(burstEffects, metrics, 52);

  assert.equal(vfx.getActiveExplosionCount(), 7);
  assert.equal(vfx.explosionBlooms.length, 7);
  const activeExplosionIds = new Set(
    vfx.particles.filter((p) => p.active && p.explosionId > 0).map((p) => p.explosionId),
  );
  assert.equal(activeExplosionIds.size, 7);

  // An immediate extra explosion within the same 0.22s window cannot push active count past 7
  vfx.ingestEffects([{ type: 'explosion', row: 6, col: 6, color: 'blue', radius: 1.7 }], metrics, 52);
  assert.equal(vfx.getActiveExplosionCount(), 7);

  // After 0.26s, a new explosion retires the oldest wave while staying <= 7 active explosions
  vfx.step(0.26, metrics);
  vfx.ingestEffects([{ type: 'explosion', row: 3, col: 3, color: 'yellow', radius: 1.8 }], metrics, 52);
  assert.ok(vfx.getActiveExplosionCount() <= 7);
  assert.ok(vfx.explosionBlooms.length <= 7);

  // Stepping past full explosion particle lifetime clears all active explosions
  vfx.step(1.4, metrics);
  assert.equal(vfx.getActiveExplosionCount(), 0);
  assert.equal(vfx.explosionBlooms.length, 0);

  // 3. Striped lasers, lightning bolts, color bomb novas, and match beams also cap at MAX_CONCURRENT_PRACTICAL_EFFECTS (7)
  const beamEffects = Array.from({ length: 11 }, (_, idx) => ({
    type: (idx % 2 === 0 ? 'laser-h' : 'laser-v') as 'laser-h' | 'laser-v',
    row: idx % 7,
    col: (idx * 2) % 7,
    color: 'blue' as const,
  }));
  vfx.ingestEffects(beamEffects, metrics, 52);
  assert.equal(vfx.lasers.length, 7);

  for (let i = 0; i < 10; i++) {
    vfx.spawnChargedLightning({ row: 3, col: 3 }, [{ row: i % 7, col: (i + 2) % 7 }], metrics, 0.4, 0.8, 'red');
  }
  assert.equal(vfx.lightnings.length, 7);
  assert.equal(vfx.colorBombNovas.length, 7);

  const manyMatches = Array.from({ length: 10 }, (_, idx) => ({
    cells: [
      { row: idx % 7, col: 0 },
      { row: idx % 7, col: 1 },
      { row: idx % 7, col: 2 },
    ],
    color: 'green' as const,
    spawnSpecial: 'none' as const,
    spawnPos: { row: idx % 7, col: 1 },
  }));
  vfx.spawnMatchBeams(manyMatches, metrics);
  assert.equal(vfx.matchBeams.length, 7);
});

test('pre-explosion obstacle shake detects threatened obstacles and computes escalating multi-axis tremor', () => {
  assert.ok(PRE_EXPLOSION_OBSTACLE_SHAKE_DURATION >= 0.25 && PRE_EXPLOSION_OBSTACLE_SHAKE_DURATION <= 0.6);

  const grid = buildCustomGrid(['RBYGR', 'BYGRB', 'YGRBY', 'GRBYG', 'RBYGR']);

  assert.equal(hasCellObstacle(grid[2][2].obstacle), false);
  grid[1][2].obstacle.icing = 2;
  grid[2][3].obstacle.chocolate = 1;
  grid[4][4].obstacle.ice = 1; // outside 3x3 around (2,2)
  grid[0][4].obstacle.jam = 1; // outside 3x3 around (2,2)

  assert.equal(hasCellObstacle(grid[1][2].obstacle), true);
  assert.equal(hasCellObstacle(grid[2][3].obstacle), true);

  const local3x3 = collectObstaclesThreatenedByExplosion(grid, [{ row: 2, col: 2, radiusCells: 1 }]);
  assert.equal(local3x3.length, 2);
  assert.ok(local3x3.some((p) => p.row === 1 && p.col === 2));
  assert.ok(local3x3.some((p) => p.row === 2 && p.col === 3));

  const crossBlast = collectObstaclesThreatenedByExplosion(grid, [
    { row: 1, col: 2, radiusCells: 1, crossLines: true },
  ]);
  assert.ok(crossBlast.some((p) => p.row === 0 && p.col === 4));

  const zeroShake = computeObstaclePreExplosionShake(1.2, 1, 2, 0, 60);
  assert.deepEqual(zeroShake, { dx: 0, dy: 0, rot: 0, pulseAlpha: 0 });

  const early = computeObstaclePreExplosionShake(0.45, 1, 2, 0.25, 60);
  const peak = computeObstaclePreExplosionShake(0.45, 1, 2, 0.95, 60);
  assert.ok(Math.abs(peak.dx) <= 6 && Math.abs(peak.dy) <= 6 && Math.abs(peak.rot) <= 0.1);
  assert.ok(peak.pulseAlpha > early.pulseAlpha && peak.pulseAlpha <= 1);
  assert.ok(Math.hypot(peak.dx, peak.dy) > Math.hypot(early.dx, early.dy));
});

test('explosions leave smoke, embers and shockwaves but no lightning bolts, and pops leave no smoke', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  const metrics = {
    originX: 100,
    originY: 160,
    cellSize: 56,
    boardWidth: 392,
    boardHeight: 392,
    rows: 7,
    cols: 7,
  };

  vfx.ingestEffects(
    [
      { type: 'clear', row: 2, col: 2, color: 'red' },
      { type: 'explosion', row: 3, col: 3, color: 'yellow', radius: 1.6 },
    ],
    metrics,
    52,
  );

  const activeParticles = vfx.particles.filter((p) => p.active);
  // Neither effect spawns lightning bolts, and only the explosion smokes
  assert.equal(
    activeParticles.filter((p) => p.kind === 'lightning-bolt').length,
    0,
  );
  const smoke = activeParticles.filter((p) => p.kind === 'smoke-puff');
  assert.equal(smoke.length, 10);
  assert.ok(smoke.every((p) => p.explosionId > 0 && p.life < 0 && p.alpha === 0), 'smoke follows the flash');

  const smokeCount = (setup: (v: GameVfxState) => void, blasts = 1) => {
    const v = new GameVfxState();
    setup(v);
    v.ingestEffects(
      Array.from({ length: blasts }, (_, i) => ({ type: 'explosion' as const, row: i, col: 3, radius: 1.6 })),
      metrics,
      52,
    );
    return v.particles.filter((p) => p.active && p.kind === 'smoke-puff').length;
  };
  assert.equal(smokeCount((v) => { v.particleLevel = 'reduced'; }), 5);
  assert.equal(smokeCount((v) => { v.particleLevel = 'off'; }), 0);
  assert.equal(smokeCount((v) => { v.reducedMotion = true; }), 0);
  assert.ok(smokeCount((v) => { v.particleLevel = 'full'; }, 4) < 40, 'each of several blasts at once smokes less');

  // Glowing embers, shockwave rings, and explosion blooms still spawn cleanly
  assert.ok(activeParticles.some((p) => p.kind === 'glow-ember' && p.explosionId > 0));
  assert.ok(activeParticles.some((p) => p.kind === 'shockwave-ring' && p.explosionId > 0));
  assert.equal(vfx.explosionBlooms.length, 1);

  // Stepping past full particle lifetime clears all active particles cleanly
  vfx.step(1.2, metrics);
  assert.equal(
    vfx.particles.filter((p) => p.active).length,
    0,
  );
  assert.equal(vfx.explosionBlooms.length, 0);
});

test('obstacles near explosions shake dynamically both in proximity radius and during live blast shockwaves', () => {
  assert.ok(EXPLOSION_OBSTACLE_SHAKE_DURATION >= 0.35 && EXPLOSION_OBSTACLE_SHAKE_DURATION <= 0.8);

  const grid = buildCustomGrid(['RBYGR', 'BYGRB', 'YGRBY', 'GRBYG', 'RBYGR']);
  grid[1][2].obstacle.icing = 2; // distance 1 from (2,2)
  grid[4][2].obstacle.jam = 1; // distance 2 from (2,2) — outside 3x3, inside near-explosion ring
  grid[0][0].obstacle.ice = 1;   // distance sqrt(8) ~ 2.83 — included within radiusCells=1+1

  const nearList = collectObstaclesNearExplosion(grid, [{ row: 2, col: 2, radiusCells: 1 }], 1);
  assert.equal(nearList.length, 3);
  assert.ok(nearList.some((p) => p.row === 4 && p.col === 2));

  // Shock-wave tremor peaks shortly after impact, attenuates with distance, and stops at progress = 1
  const closeShock = computeObstacleExplosionShockShake(0.32, 1, 2, 0.14, 60, 1);
  const farShock = computeObstacleExplosionShockShake(0.32, 1, 2, 0.14, 60, 2.5);
  const lateShock = computeObstacleExplosionShockShake(0.32, 1, 2, 0.85, 60, 1);
  const doneShock = computeObstacleExplosionShockShake(0.32, 1, 2, 1, 60, 1);

  assert.ok(Math.hypot(closeShock.dx, closeShock.dy) > Math.hypot(farShock.dx, farShock.dy));
  assert.ok(Math.hypot(closeShock.dx, closeShock.dy) > Math.hypot(lateShock.dx, lateShock.dy));
  assert.ok(Math.abs(closeShock.dx) <= 6.5 && Math.abs(closeShock.dy) <= 6.5);
  assert.deepEqual(doneShock, { dx: 0, dy: 0, rot: 0, pulseAlpha: 0 });

  // Live explosion effect automatically triggers shock zone shaking nearby obstacles
  const vfx = new GameVfxState();
  const metrics = {
    originX: 100,
    originY: 160,
    cellSize: 56,
    boardWidth: 280,
    boardHeight: 280,
    rows: 5,
    cols: 5,
  };
  vfx.ingestEffects([{ type: 'explosion', row: 2, col: 2, color: 'yellow', radius: 1.8 }], metrics, 52);
  assert.equal(vfx.explosionShockZones.length, 1);
  assert.equal(vfx.explosionShockZones[0].reachCells, 3);
  assert.equal(vfx.explosionShockZones[0].duration, EXPLOSION_OBSTACLE_SHAKE_DURATION);

  vfx.step(0.25, metrics);
  assert.equal(vfx.explosionShockZones.length, 1);

  vfx.step(0.4, metrics);
  assert.equal(vfx.explosionShockZones.length, 0);
});

test('win bonus sequence is disabled so level completion finishes directly without Sugar Crush playback', () => {
  assert.equal(WIN_BONUS_SEQUENCE_ENABLED, false);
  assert.equal(shouldStartWinBonusSequence(), false);
});

test('flying objective items never draw contact shadows and follow smooth eased Bezier flight kinematics', () => {
  // 1. Contact shadow helper explicitly disables shadows for flying items while keeping them on resting board items
  assert.equal(shouldDrawCandyContactShadow(true), false);
  assert.equal(shouldDrawCandyContactShadow(false), true);

  // 2. Smooth Bezier flight kinematics start at launch (scale 1.2), stretch subtly mid-arc, and shrink cleanly to 0.7 at HUD target
  const start = computeFlyerFlightState(0, 120, 480, 210, 260, 420, 72);
  const mid = computeFlyerFlightState(0.5, 120, 480, 210, 260, 420, 72);
  const end = computeFlyerFlightState(1, 120, 480, 210, 260, 420, 72);

  assert.ok(Math.abs(start.x - 120) < 1e-6 && Math.abs(start.y - 480) < 1e-6);
  assert.ok(Math.abs(start.baseScale - 1.2) < 1e-6);
  assert.ok(Math.abs(end.x - 420) < 1e-6 && Math.abs(end.y - 72) < 1e-6);
  assert.ok(Math.abs(end.baseScale - 0.7) < 1e-6);
  assert.ok(mid.scaleX > mid.baseScale, 'mid-flight candy should stretch slightly along travel axis');
  assert.ok(mid.scaleY < mid.baseScale, 'mid-flight candy should compress slightly perpendicular to travel');
  assert.ok(Math.abs(mid.bankRotation) <= 0.4, 'mid-flight bank rotation should remain subtle and bounded');
  assert.ok(mid.trailAlpha > 0.7 && start.trailAlpha < 0.05 && end.trailAlpha < 0.05);

  // 3. Rendering flying candy & drop-target items via renderFlyerOverlay emits zero dark contact-shadow ellipses
  const vfx = new GameVfxState();
  vfx.time = 1.25;
  vfx.flyers.push(
    {
      fromX: 160,
      fromY: 420,
      ctrlX: 220,
      ctrlY: 240,
      toX: 360,
      toY: 64,
      color: '#ef4444',
      lightColor: '#fecaca',
      candyColor: 'red',
      cellSize: 56,
      life: 0.25,
      maxLife: 0.62,
    },
    {
      fromX: 240,
      fromY: 420,
      ctrlX: 280,
      ctrlY: 220,
      toX: 440,
      toY: 64,
      color: '#facc15',
      lightColor: '#fef08a',
      dropTarget: true,
      cellSize: 56,
      life: 0.54,
      maxLife: 0.62,
    },
  );

  const shadowEllipses: string[] = [];
  let currentFillStyle: unknown = '';
  const mockGradient = { addColorStop() {} };
  const mockCtx = {
    get fillStyle() {
      return currentFillStyle;
    },
    set fillStyle(val: unknown) {
      currentFillStyle = val;
    },
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    clearRect() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    arcTo() {},
    ellipse() {
      if (
        typeof currentFillStyle === 'string' &&
        (currentFillStyle.includes('15, 23, 42') || currentFillStyle.includes('30, 41, 59'))
      ) {
        shadowEllipses.push(currentFillStyle);
      }
    },
    rect() {},
    fill() {},
    stroke() {},
    drawImage() {},
    createRadialGradient() {
      return mockGradient;
    },
    createLinearGradient() {
      return mockGradient;
    },
  } as unknown as CanvasRenderingContext2D;

  let fillCalls = 0;
  const countCtx = {
    ...mockCtx,
    fill() {
      fillCalls += 1;
    },
  } as unknown as CanvasRenderingContext2D;

  vfx.particleLevel = 'full';
  fillCalls = 0;
  renderFlyerOverlay(countCtx, 900, 700, vfx);
  const fullFillCalls = fillCalls;
  assert.equal(shadowEllipses.length, 0, 'Flying target items must never draw dark contact-shadow ellipses');

  vfx.particleLevel = 'reduced';
  fillCalls = 0;
  renderFlyerOverlay(countCtx, 900, 700, vfx);
  const reducedFillCalls = fillCalls;

  vfx.particleLevel = 'off';
  fillCalls = 0;
  renderFlyerOverlay(countCtx, 900, 700, vfx);
  const offFillCalls = fillCalls;

  assert.equal(
    fullFillCalls,
    reducedFillCalls,
    'Flying target items must not draw comet ribbon or stardust trails behind flying objects',
  );
  assert.ok(
    fullFillCalls <= offFillCalls + 2,
    `Flying target items should emit no flight trail fills (got full=${fullFillCalls}, off=${offFillCalls})`,
  );
});

test('GameVfxState activeParticleCount stays synchronized with particle pool lifecycle for O(1) idle skipping', () => {
  const vfx = new GameVfxState();
  const metrics = {
    originX: 100,
    originY: 160,
    cellSize: 56,
    boardWidth: 392,
    boardHeight: 392,
    rows: 7,
    cols: 7,
  };

  assert.equal(vfx.activeParticleCount, 0);
  assert.equal(vfx.hasActiveAnimation(), false);

  vfx.ingestEffects(
    [
      { type: 'clear', row: 2, col: 2, color: 'blue' },
      { type: 'explosion', row: 4, col: 4, color: 'red', radius: 1.7 },
    ],
    metrics,
    56,
  );

  const expectedInitial = vfx.particles.filter((p) => p.active).length;
  assert.ok(expectedInitial > 0);
  assert.equal(vfx.activeParticleCount, expectedInitial);
  assert.equal(vfx.hasActiveAnimation(), true);

  // Mid-lifetime step keeps activeParticleCount exact
  vfx.step(0.28, metrics);
  assert.equal(
    vfx.activeParticleCount,
    vfx.particles.filter((p) => p.active).length,
  );

  // Triggering >7 explosions retires older waves while keeping activeParticleCount exact
  for (let i = 0; i < 10; i++) {
    vfx.step(0.05, metrics);
    vfx.ingestEffects(
      [{ type: 'explosion', row: i % 7, col: (i * 2) % 7, color: 'yellow', radius: 1.6 }],
      metrics,
      56,
    );
  }
  assert.equal(
    vfx.activeParticleCount,
    vfx.particles.filter((p) => p.active).length,
  );

  // Advancing past full lifetime brings activeParticleCount and hasActiveAnimation back to idle
  vfx.step(2.0, metrics);
  assert.equal(vfx.activeParticleCount, 0);
  assert.equal(vfx.particles.filter((p) => p.active).length, 0);
  assert.equal(vfx.hasActiveAnimation(), false);

  // clearDynamic resets activeParticleCount to 0 immediately
  vfx.ingestEffects([{ type: 'clear', row: 1, col: 1, color: 'green' }], metrics, 56);
  assert.ok(vfx.activeParticleCount > 0);
  vfx.clearDynamic();
  assert.equal(vfx.activeParticleCount, 0);
  assert.equal(vfx.hasActiveAnimation(), false);
});

test('practice sparkle orbit, combo pulse envelope, and diatonic cascade audio profile stay smooth, musical, and bounded', () => {
  // 1. Practice sparkle orbits alternate counter-harmonic rotation directions with bounded scale & alpha
  const orb0a = computePracticeSparkleOrbit(0.5, 0, 4);
  const orb0b = computePracticeSparkleOrbit(1.0, 0, 4);
  const orb1a = computePracticeSparkleOrbit(0.5, 1, 4);
  const orb1b = computePracticeSparkleOrbit(1.0, 1, 4);
  assert.ok(orb0b.angle > orb0a.angle, 'even practice sparkle orbits counter-clockwise');
  assert.ok(orb1b.angle < orb1a.angle, 'odd practice sparkle orbits clockwise');
  assert.ok(orb0a.radiusScale >= 0.42 && orb0a.radiusScale <= 0.55);
  assert.ok(orb0a.alpha > 0.4 && orb0a.alpha <= 1);
  assert.ok(orb0a.scale >= 0.65 && orb0a.scale <= 1.2);
  assert.ok((FANTASY_PRACTICE_PALETTE as readonly string[]).includes(orb0a.color));

  // 2. Combo pulse envelope escalates cleanly from cascade 1 to high cascades while staying bounded
  const lowPulse = computeComboPulseEnvelope(1, 0.4);
  const midPulse = computeComboPulseEnvelope(4, 0.4);
  const highPulse = computeComboPulseEnvelope(9, 0.4);
  assert.ok(highPulse.intensity > midPulse.intensity && midPulse.intensity > lowPulse.intensity);
  assert.ok(highPulse.scaleBoost > lowPulse.scaleBoost && highPulse.scaleBoost <= 1.25);
  assert.ok(highPulse.shimmerAlpha <= 1 && lowPulse.shimmerAlpha > 0);

  // 3. Diatonic cascade harmonic profile ascends smoothly, transposes cleanly by world scale, and keeps stereo spread bounded
  const c1 = computeCascadeHarmonicProfile(1, 1.0);
  const c4 = computeCascadeHarmonicProfile(4, 1.0);
  const c4Transposed = computeCascadeHarmonicProfile(4, 1.12246);
  assert.ok(c1.harmonyFreq > c1.rootFreq && c1.shimmerFreq > c1.harmonyFreq);
  assert.ok(c4.rootFreq > c1.rootFreq);
  assert.ok(c4.reverbSend > c1.reverbSend && c4.reverbSend <= 0.48);
  assert.ok(c4.panSpread > c1.panSpread && c4.panSpread <= 0.42);
  assert.ok(Math.abs(c4Transposed.rootFreq / c4.rootFreq - 1.12246) < 1e-4);

  // 4. In-place SfxConcurrencyLimiter pruning drops expired entries while keeping live slots intact
  const limiter = new SfxConcurrencyLimiter(3);
  assert.ok(limiter.acquire('swap', 100, SFX_PRIORITY.GAMEPLAY, 0));
  assert.ok(limiter.acquire('match', 300, SFX_PRIORITY.MATCH, 20));
  assert.ok(limiter.acquire('blast', 500, SFX_PRIORITY.BLAST, 40));
  assert.equal(limiter.getActiveCount(50), 3);
  limiter.prune(150);
  assert.equal(limiter.getActiveCount(150), 2);
  assert.deepEqual(
    limiter.getActiveSlots(150).map((s) => s.kind),
    ['match', 'blast'],
  );
  limiter.prune(600);
  assert.equal(limiter.getActiveCount(600), 0);

  // 5. All upgraded sound effects remain Node-safe without throwing
  assert.doesNotThrow(() => {
    soundEngine.playSwap(0.2);
    soundEngine.playMatch(3, -0.2, 4);
    soundEngine.playObjectiveCollect(0.1);
    soundEngine.playObjectiveCollect(0.2);
    soundEngine.playObjectiveCollect(0.3);
    soundEngine.playLaser(0);
    soundEngine.playExplosion(0.1, 1.1);
  });
});

test('practice target brackets, beam surge envelope, landing micro-burst, and layer-escalating obstacle crack audio stay smooth and bounded', () => {
  // 1. Practice target brackets breathe smoothly inside the tile bounds
  const b0 = computePracticeBracketPulse(0.0, 0);
  const b1 = computePracticeBracketPulse(0.27, 0);
  assert.ok(b0.insetRatio >= 0.03 && b0.insetRatio <= 0.08);
  assert.ok(b0.lengthRatio >= 0.2 && b0.lengthRatio <= 0.27);
  assert.ok(b0.alpha >= 0.6 && b0.alpha <= 1);
  assert.ok(b1.alpha !== b0.alpha, 'bracket pulse should animate over time');

  // 2. Dual counter-phased striped beam surges stay normalized in [0, 1) and spin in opposite directions by ray side
  const sPos = computeBeamSurgeEnvelope(0.42, 3.1, 1);
  const sNeg = computeBeamSurgeEnvelope(0.42, 3.1, -1);
  assert.ok(sPos.primaryU >= 0 && sPos.primaryU < 1);
  assert.ok(sPos.secondaryU >= 0 && sPos.secondaryU < 1);
  assert.ok(sPos.surgeScale >= 0.85 && sPos.surgeScale <= 1.2);
  assert.ok(sPos.glintAlpha >= 0.5 && sPos.glintAlpha <= 1);
  assert.ok(sPos.starRotation !== sNeg.starRotation);

  // 3. Landing micro-burst activates only on tall drops and scales cleanly with impact
  const softDrop = computeLandingMicroBurstScale(0.35);
  const midDrop = computeLandingMicroBurstScale(0.7);
  const tallDrop = computeLandingMicroBurstScale(1.0);
  assert.equal(softDrop.active, false);
  assert.equal(midDrop.active, true);
  assert.equal(tallDrop.active, true);
  assert.ok(tallDrop.scale > midDrop.scale && tallDrop.alpha > midDrop.alpha);

  // 4. Obstacle crack pitch rises as remaining layers approach 0 (final shatter) and varies by material
  const iceThick = computeObstacleCrackPitch('ice', 2, 1);
  const iceCrack = computeObstacleCrackPitch('ice', 1, 1);
  const iceShatter = computeObstacleCrackPitch('ice', 0, 1);
  const chocoShatter = computeObstacleCrackPitch('chocolate', 0, 1);
  assert.ok(iceShatter > iceCrack && iceCrack > iceThick);
  assert.ok(iceShatter > chocoShatter, 'crystalline ice cracks brighter than rich chocolate');

  // 5. Upgraded special creation, obstacle crack layers, tall drop land, and combo signature SFX are Node-safe
  assert.doesNotThrow(() => {
    soundEngine.playSpecialCreate('striped-h', -0.2);
    soundEngine.playSpecialCreate('striped-v', 0.2);
    soundEngine.playSpecialCreate('wrapped', 0);
    soundEngine.playSpecialCreate('fish', 0.15);
    soundEngine.playSpecialCreate('color-bomb', 0);
    soundEngine.playObstacleCrack('icing', 0, 2);
    soundEngine.playObstacleCrack('ice', 0.2, 0);
    soundEngine.playCandyLand(3, 7, 0.9);
    soundEngine.playComboSignature('wrapped-wrapped', 0);
    soundEngine.playComboSignature('fish-wrapped', -0.2);
  });
});

test('levels system chapter mastery, layout previews, Endless anti-repetition, practice ribbon beads, shockwave ripples, and cascade chord SFX work cleanly', () => {
  // 1. Unified LEVEL_CHAPTERS cover all 100 campaign levels contiguously across 12 chapters
  assert.equal(LEVEL_CHAPTERS.length, 12);
  assert.equal(LEVEL_CHAPTERS[0].startId, 1);
  assert.equal(LEVEL_CHAPTERS[LEVEL_CHAPTERS.length - 1].endId, BASE_LEVEL_COUNT);
  for (let i = 1; i < LEVEL_CHAPTERS.length; i++) {
    assert.equal(
      LEVEL_CHAPTERS[i].startId,
      LEVEL_CHAPTERS[i - 1].endId + 1,
      `Chapter ${LEVEL_CHAPTERS[i].id} must start immediately after Chapter ${LEVEL_CHAPTERS[i - 1].id}`,
    );
  }

  const chapter1Mastered = getChapterProgress(LEVEL_CHAPTERS[0], 6, {
    '1': 3,
    '2': 3,
    '3': 3,
    '4': 3,
    '5': 3,
  });
  assert.equal(chapter1Mastered.earnedStars, 15);
  assert.equal(chapter1Mastered.pct, 100);
  assert.equal(chapter1Mastered.mastered, true);

  const summary = getCampaignSummary(4, { '1': 3, '2': 2, '3': 1 });
  assert.equal(summary.handcraftedStars, 6);
  assert.equal(summary.threeStarCampaignLevels, 1);
  assert.equal(summary.nextNeedsThreeStarLevelId, 2);
  assert.equal(summary.endlessUnlocked, false);

  // 2. Layout preview silhouettes match board dimensions and detect obstacles/dragons/specials
  const lv6Preview = getLevelLayoutPreview(getLevelById(6));
  assert.equal(lv6Preview.rows, 9);
  assert.equal(lv6Preview.cols, 7);
  assert.equal(lv6Preview.cells.length, 63);
  assert.ok(!lv6Preview.cells.includes('special'), 'Level 6 preview contains no pre-placed starting specials');
  assert.ok(lv6Preview.obstacleTileCount >= 8, 'Level 6 preview counts crystal ice tiles');

  const lv20Preview = getLevelLayoutPreview(getLevelById(20));
  assert.ok(lv20Preview.cells.includes('dragon'), 'Level 20 preview detects Gummi Dragons');

  // 3. Auto-Generated Endless Mode (Lv 101-200) rotates across varied architectural shapes with zero consecutive identical shapes
  let prevShapeMask = '';
  const distinctShapeMasks = new Set<string>();
  for (let id = BASE_LEVEL_COUNT + 1; id <= BASE_LEVEL_COUNT + 100; id++) {
    const lvl = generateProceduralLevel(id);
    const shapeMask = lvl.layout.map((row) => row.replace(/[^ ]/g, '.')).join('|');
    distinctShapeMasks.add(shapeMask);
    if (prevShapeMask) {
      assert.notEqual(shapeMask, prevShapeMask, `Endless Lv ${id} should not repeat Lv ${id - 1}'s exact board shape`);
    }
    prevShapeMask = shapeMask;
  }
  assert.ok(distinctShapeMasks.size >= 8, `Endless Lv 101-200 should explore >= 8 distinct architectural shapes (got ${distinctShapeMasks.size})`);

  // 4. Practice swap ribbon comet beads flow smoothly in [0, 1) with symmetric endpoint fade
  const beadMid = computePracticeRibbonPulse(0.45, 0, 3);
  const beadAlt = computePracticeRibbonPulse(0.45, 1, 3);
  assert.ok(beadMid.u >= 0 && beadMid.u < 1);
  assert.ok(beadMid.alpha >= 0.25 && beadMid.alpha <= 1);
  assert.ok(beadMid.u !== beadAlt.u, 'Multiple practice ribbon beads are spaced along the bridge');

  // 5. Triple-layer shockwave ripple envelope and sympathetic board bounce stay smooth and bounded
  const ripEarly = computeShockwaveRippleEnvelope(0.15);
  const ripLate = computeShockwaveRippleEnvelope(0.85);
  assert.ok(ripLate.outerRadiusScale > ripEarly.outerRadiusScale);
  assert.ok(ripEarly.outerRadiusScale > ripEarly.innerRadiusScale);
  assert.ok(ripEarly.innerRadiusScale > ripEarly.coreRadiusScale);
  assert.ok(ripEarly.fade > ripLate.fade);

  const onWave = computeBoardRippleOffset(1.0, 1.0, 1.0);
  const farWave = computeBoardRippleOffset(3.5, 1.0, 1.0);
  assert.ok(onWave > 0.4 && onWave <= 1);
  assert.equal(farWave, 0);

  // 6. High-cascade chord interval activates at 4x+ and map/filter SFX remain Node-safe
  assert.equal(computeCascadeChordInterval(2).sparkleGain, 0);
  const chord4 = computeCascadeChordInterval(4);
  const chord7 = computeCascadeChordInterval(7);
  assert.ok(chord4.sparkleGain > 0 && chord7.sparkleGain > chord4.sparkleGain);
  assert.ok(chord7.sparkleRatio > chord4.sparkleRatio);
  assert.doesNotThrow(() => {
    soundEngine.playFilterSwitch();
    soundEngine.playLevelSelect();
    soundEngine.playMatch(5, 0.1, 4);
  });
});

test('practice tile halos, star progress preview, VFX nova rays, star unlock chimes, mechanic tags, and smart level recommendations work accurately', () => {
  // 1. Practice tile halo distinguishes source (floating invite) vs target (anchored converging beacon)
  const srcHalo = computePracticeTileHalo(0.65, 'source');
  const tgtHalo = computePracticeTileHalo(0.65, 'target');
  assert.ok(srcHalo.scale >= 0.9 && srcHalo.scale <= 1.25);
  assert.ok(tgtHalo.scale >= 0.9 && tgtHalo.scale <= 1.25);
  assert.ok(srcHalo.glowAlpha > 0.3 && srcHalo.glowAlpha <= 1);
  assert.ok(tgtHalo.glowAlpha > 0.3 && tgtHalo.glowAlpha <= 1);
  assert.ok(srcHalo.liftPx >= 0 && srcHalo.liftPx <= 5);
  assert.equal(tgtHalo.liftPx, 0, 'Target practice tile stays anchored with zero upward lift');
  assert.ok(srcHalo.sweepAngle > 0 && tgtHalo.sweepAngle < 0, 'Source and target practice arcs rotate in counter-phase');

  // 2. Live HUD star progress preview computes earned stars, remaining points, and near-threshold state
  const thresholds: [number, number, number] = [1800, 3600, 5600];
  const s0 = computeStarProgressPreview(0, thresholds);
  assert.equal(s0.earnedStars, 0);
  assert.equal(s0.nextStarIndex, 1);
  assert.equal(s0.pointsToNextStar, 1800);
  assert.equal(s0.nearNextStar, false);

  const sNear1 = computeStarProgressPreview(1620, thresholds);
  assert.equal(sNear1.earnedStars, 0);
  assert.equal(sNear1.nextStarIndex, 1);
  assert.equal(sNear1.pointsToNextStar, 180);
  assert.equal(sNear1.nearNextStar, true, 'Within 18% of next star marks nearNextStar true');

  const s1 = computeStarProgressPreview(1800, thresholds);
  assert.equal(s1.earnedStars, 1);
  assert.equal(s1.nextStarIndex, 2);
  assert.equal(s1.pointsToNextStar, 1800);

  const s2 = computeStarProgressPreview(5400, thresholds);
  assert.equal(s2.earnedStars, 2);
  assert.equal(s2.nextStarIndex, 3);
  assert.equal(s2.pointsToNextStar, 200);
  assert.equal(s2.nearNextStar, true);

  const s3 = computeStarProgressPreview(6100, thresholds);
  assert.equal(s3.earnedStars, 3);
  assert.equal(s3.nextStarIndex, null);
  assert.equal(s3.pointsToNextStar, 0);
  assert.equal(s3.nearNextStar, false);
  assert.equal(s3.pct, 100);

  // 3. VFX prismatic nova rays stay bounded, clamp rayCount, and peak cleanly mid-bloom
  const novaStart = computeVfxNovaRays(1.2, 0.01, 2);
  const novaMid = computeVfxNovaRays(1.2, 0.25, 8);
  const novaEnd = computeVfxNovaRays(1.2, 0.99, 20);
  assert.equal(novaStart.rayCount, 4, 'rayCount clamps to minimum 4');
  assert.equal(novaMid.rayCount, 8);
  assert.equal(novaEnd.rayCount, 12, 'rayCount clamps to maximum 12');
  assert.ok(novaMid.alpha > novaStart.alpha && novaMid.alpha > novaEnd.alpha);
  assert.ok(novaMid.outerRadiusScale > novaMid.innerRadiusScale);

  // 4. Star milestone chord ascends in richness from 1★ to 3★ and new audio cues are Node-safe
  const c1 = computeStarMilestoneChord(1);
  const c2 = computeStarMilestoneChord(2);
  const c3 = computeStarMilestoneChord(3);
  assert.ok(c1.notesHz.length < c2.notesHz.length && c2.notesHz.length < c3.notesHz.length);
  assert.ok(c1.gain < c2.gain && c2.gain < c3.gain);
  assert.ok(c1.brightness < c2.brightness && c2.brightness < c3.brightness);
  assert.doesNotThrow(() => {
    soundEngine.playStarUnlock(1);
    soundEngine.playStarUnlock(2);
    soundEngine.playStarUnlock(3);
    soundEngine.playObjectiveSpotlight();
  });

  // 5. Level mechanic tags summarize level gameplay accurately and cache by level ID
  const lv1Tags = getLevelMechanicTags(getLevelById(1));
  const lv1TagsAgain = getLevelMechanicTags(getLevelById(1));
  assert.equal(lv1Tags, lv1TagsAgain, 'Cached mechanic tags return stable array identity');
  assert.ok(lv1Tags.includes('Tutorial'));

  const lv4Tags = getLevelMechanicTags(getLevelById(4));
  assert.ok(lv4Tags.includes('Berry Jam'));

  const lv10Tags = getLevelMechanicTags(getLevelById(10));
  assert.ok(lv10Tags.includes('Dragons'));

  const lv13Tags = getLevelMechanicTags(getLevelById(13));
  assert.ok(lv13Tags.includes('Chocolate'));

  // 6. Smart level recommendation covers next-unlocked, improve-stars, endless, and continue paths
  const recNext = getNextRecommendedLevel(5, 2, { '1': 3, '2': 3, '3': 3, '4': 3 });
  assert.equal(recNext.reason, 'next-unlocked');
  assert.equal(recNext.levelId, 5);

  const recStars = getNextRecommendedLevel(5, 5, { '1': 3, '2': 2, '3': 3, '4': 3, '5': 3 });
  assert.equal(recStars.reason, 'improve-stars');
  assert.equal(recStars.levelId, 2);

  const allThreeStars: Record<string, number> = {};
  for (let i = 1; i <= BASE_LEVEL_COUNT; i++) allThreeStars[String(i)] = 3;
  const recEndless = getNextRecommendedLevel(BASE_LEVEL_COUNT + 1, 20, allThreeStars);
  assert.equal(recEndless.reason, 'endless');
  assert.equal(recEndless.levelId, BASE_LEVEL_COUNT + 1);

  const recContinue = getNextRecommendedLevel(3, 3, { '1': 3, '2': 3, '3': 3 });
  assert.equal(recContinue.reason, 'continue');
  assert.equal(recContinue.levelId, 3);
});

test('Endless Rush wave escalation scales endlessly with multipliers, spawn rates, obstacle pools, and safe board caps', () => {
  const w1 = getRushWaveForScore(0);
  assert.equal(w1.wave, 1);
  assert.equal(w1.scoreMultiplier, 1);
  assert.deepEqual(w1.obstaclePool, ['frost']);
  assert.ok(w1.spawnChance > 0 && w1.maxOnBoard >= 4);

  const w2 = getRushWaveForScore(w1.nextWaveScore);
  assert.equal(w2.wave, 2);
  assert.ok(w2.scoreMultiplier > w1.scoreMultiplier);
  assert.ok(w2.obstaclePool.includes('frost') && w2.obstaclePool.includes('caramel'));

  const w3 = getRushWaveForScore(w2.nextWaveScore);
  assert.equal(w3.wave, 3);
  assert.ok(w3.scoreMultiplier > w2.scoreMultiplier);
  assert.ok(w3.obstaclePool.includes('frost') && w3.obstaclePool.includes('caramel'));

  // Endless Wave 6+ keeps escalating score multiplier while respecting safe board cap <= 11
  const wHigh = getRushWaveForScore(120000);
  assert.ok(wHigh.wave >= 6, `High score reaches Wave 6+ (got W${wHigh.wave})`);
  assert.ok(wHigh.scoreMultiplier >= 2.0);
  assert.ok(wHigh.maxOnBoard <= 11, 'Tumbling obstacle cap must stay safe against board deadlock');
  // Bonuses fade to nothing, or a good player would never run out of time.
  assert.ok(w2.waveClearBonusSec > w3.waveClearBonusSec);
  assert.equal(getRushWaveForScore(5_000_000).waveClearBonusSec, 0);
  const bestMove = { isCombo: true, feverOverdrive: true, cascade: 9, timeLeftSeconds: 5 };
  assert.equal(evaluateDynamicRushTimeBonus({ ...bestMove, wave: 1 }).seconds, 7);
  assert.equal(evaluateDynamicRushTimeBonus({ ...bestMove, wave: 24 }).seconds, 0);
});

test('Tumbling obstacle candies seed, spawn under Rush gravity within cap, block/crack properly, and emit Rush clear tags', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(909);
  const rushLvl = createRushLevelConfig(0);
  const grid = createBoard(rushLvl, rng);

  // 1. Seed initial Frost-Shell candies into upper rows
  const seeded = seedInitialRushTumblingObstacles(grid, rng);
  assert.equal(seeded, 2);
  assert.equal(countRushTumblingObstacles(grid), 2);

  // 2. Rush gravity spawns tumbling frost/caramel obstacles up to maxOnBoard cap
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < rushLvl.cols; c++) {
      grid[r][c].candy = null;
    }
  }
  applyGravityAndRefill(grid, rushLvl, rng, rushLvl.objectives, {}, {}, {
    spawnChance: 0.9,
    maxOnBoard: 6,
    obstaclePool: ['frost', 'caramel'],
  });
  const countAfterRefill = countRushTumblingObstacles(grid);
  assert.ok(countAfterRefill >= 3 && countAfterRefill <= 6, `Expected 3..6 tumbling obstacles, got ${countAfterRefill}`);

  // 3. Frost-Shell candy is swappable, shatters on match, and emits rushObstacleCleared='frost'
  const frostGrid = buildCustomGrid([
    'RRRGY',
    'BPGYB',
    'GYBPR',
    'PRYBG',
    'YBGPR',
  ]);
  frostGrid[0][1].candy!.rushObstacle = 'frost';
  assert.equal(isSwappableCell(frostGrid[0][1]), true, 'Frost-Shell candy remains swappable');
  const frostRes = resolveMatches(frostGrid, findMatches(frostGrid), [], {}, 1, 1, rng);
  assert.equal(frostGrid[0][1].candy, null, 'Matched Frost-Shell candy clears cleanly');
  assert.ok(
    frostRes.effects.some((ef) => ef.rushObstacleCleared === 'frost'),
    'Clearing Frost-Shell candy emits rushObstacleCleared=frost',
  );

  // 4. Caramel-Lock candy blocks direct swaps, cracks free on adjacent match keeping candy intact, and emits rushObstacleCleared='caramel'
  const caramelGrid = buildCustomGrid([
    'RRRGY',
    'BPGYB',
    'GYBPR',
    'PRYBG',
    'YBGPR',
  ]);
  caramelGrid[1][1].candy!.rushObstacle = 'caramel';
  const lockedCandyId = caramelGrid[1][1].candy!.id;
  assert.equal(isSwappableCell(caramelGrid[1][1]), false, 'Caramel-Lock candy blocks direct swaps');
  assert.equal(isValidSwap(caramelGrid, { row: 1, col: 1 }, { row: 1, col: 2 }), false);
  const caramelRes = resolveMatches(caramelGrid, findMatches(caramelGrid), [], {}, 1, 1, rng);
  assert.equal(caramelGrid[1][1].candy?.rushObstacle, undefined, 'Adjacent match cracks Caramel-Lock');
  assert.equal(caramelGrid[1][1].candy?.id, lockedCandyId, 'Cracked Caramel-Lock preserves underlying candy');
  assert.ok(
    caramelRes.effects.some((ef) => ef.rushObstacleCleared === 'caramel'),
    'Cracking Caramel-Lock emits rushObstacleCleared=caramel',
  );
});

test('Dynamic Rush time bonuses reward tumbling obstacle clears, Clutch Surge (<=15s), wave-up surges, and record bestWave/obstaclesCleared', () => {
  // 1. Tumbling obstacle clears grant dynamic time bonuses
  const obsBonus = evaluateDynamicRushTimeBonus({
    tumblingObstaclesCleared: 2,
    timeLeftSeconds: 45,
    wave: 1,
  });
  assert.equal(obsBonus.seconds, 1.5);
  assert.equal(obsBonus.isClutch, false);
  assert.equal(obsBonus.reason, '2 HAZARDS');

  // 2. Clutch Surge (<= 15s remaining) boosts earned time bonuses by 1.35x and labels CLUTCH
  const normalCombo = evaluateDynamicRushTimeBonus({
    isCombo: true,
    timeLeftSeconds: 40,
    wave: 1,
  });
  const clutchCombo = evaluateDynamicRushTimeBonus({
    isCombo: true,
    timeLeftSeconds: RUSH_CLUTCH_THRESHOLD_SECONDS - 3,
    wave: 1,
  });
  assert.equal(normalCombo.isClutch, false);
  assert.equal(clutchCombo.isClutch, true);
  assert.ok(
    clutchCombo.seconds > normalCombo.seconds,
    `Clutch combo (${clutchCombo.seconds}s) must exceed normal combo (${normalCombo.seconds}s)`,
  );
  assert.ok(clutchCombo.reason.includes('CLUTCH'));

  // 3. Wave Advance surge awards full waveClearBonusSec
  const waveSurge = evaluateDynamicRushTimeBonus({
    wave: 2,
    waveUpBonusSec: 5,
    timeLeftSeconds: 32,
  });
  assert.equal(waveSurge.seconds, 5);
  assert.equal(waveSurge.reason, 'WAVE 2!');

  // 4. recordRushRun persists bestWave and cumulative totalObstaclesCleared
  const startProg = createDefaultProgress();
  const run1 = recordRushRun(startProg, 14500, 4, 11.5, 3, 9);
  assert.equal(run1.updated.rushStats?.bestWave, 3);
  assert.equal(run1.updated.rushStats?.totalObstaclesCleared, 9);
  const run2 = recordRushRun(run1.updated, 9000, 3, 5.0, 2, 6);
  assert.equal(run2.updated.rushStats?.bestWave, 3);
  assert.equal(run2.updated.rushStats?.totalObstaclesCleared, 15);

  // 5. New Clutch & Wave Advance audio cues are Node-safe
  assert.doesNotThrow(() => {
    soundEngine.playClutchTimeBonus();
    soundEngine.playWaveAdvance(2);
    soundEngine.playWaveAdvance(5);
  });
});

test('upgraded match beam wave, color-bomb nova spoke, and guided practice choreography helpers remain smooth and bounded', () => {
  // 1. Match beam wave produces counter-flowing beads and activates forge ring only for special creation
  const beamNormal = computeMatchBeamWave(0.42, 0, false);
  const beamForge = computeMatchBeamWave(0.42, 0, true);
  assert.ok(beamNormal.forwardU >= 0 && beamNormal.forwardU <= 1);
  assert.ok(beamNormal.reverseU >= 0 && beamNormal.reverseU <= 1);
  assert.ok(beamNormal.widthScale >= 0.95 && beamNormal.widthScale <= 1.45);
  assert.ok(beamNormal.sparkleAlpha >= 0 && beamNormal.sparkleAlpha <= 1);
  assert.equal(beamNormal.forgeRingScale, 0, 'Standard match does not emit a forge ring');
  assert.ok(beamForge.forgeRingScale > 0.2 && beamForge.forgeRingScale <= 1.3, 'Special forge emits expanding ring');
  assert.ok(beamForge.widthScale > beamNormal.widthScale, 'Special forge beam breathes fuller');

  // Non-finite inputs clamp cleanly
  const beamSafe = computeMatchBeamWave(Number.NaN, -3, true);
  assert.ok(Number.isFinite(beamSafe.forwardU) && Number.isFinite(beamSafe.reverseU));
  assert.ok(Number.isFinite(beamSafe.widthScale) && Number.isFinite(beamSafe.forgeRingScale));

  // 2. Color-bomb nova spoke expands outward smoothly and distributes angles evenly
  const spokeA = computeColorBombNovaSpoke(0.15, 0, 8);
  const spokeB = computeColorBombNovaSpoke(0.65, 0, 8);
  const spokeOpp = computeColorBombNovaSpoke(0.65, 4, 8);
  assert.ok(spokeB.orbitRadiusScale > spokeA.orbitRadiusScale, 'Spoke starlets expand outward as nova progresses');
  assert.ok(Math.abs(Math.abs(spokeOpp.orbitAngle - spokeB.orbitAngle) - Math.PI) < 1e-6, 'Opposite spokes separate by PI');
  assert.ok(spokeB.starScale > 0 && spokeB.shimmerAlpha > 0 && spokeB.shimmerAlpha <= 1);
  const spokeEnd = computeColorBombNovaSpoke(1, 2, 0);
  assert.ok(Number.isFinite(spokeEnd.orbitAngle) && spokeEnd.shimmerAlpha >= 0);

  // 3. Guided practice arc choreography and pointer halo stay bounded and animated over time
  const arc0 = computePracticeArcChoreography(0);
  const arc1 = computePracticeArcChoreography(0.6);
  assert.ok(arc0.arcLiftRatio >= 0.14 && arc0.arcLiftRatio <= 0.24);
  assert.ok(arc0.cornerGemScale >= 0.8 && arc0.cornerGemScale <= 1.25);
  assert.ok(arc0.cornerGemAlpha >= 0.5 && arc0.cornerGemAlpha <= 1);
  assert.notEqual(arc0.filigreeRotation, arc1.filigreeRotation, 'Corner filigree rotates continuously');
  assert.ok(arc1.shimmerSweepU >= 0 && arc1.shimmerSweepU <= 1);

  const haloStart = computePracticePointerHalo(0.5, 0);
  const haloMid = computePracticePointerHalo(0.5, 0.5);
  assert.ok(haloMid.haloScale > haloStart.haloScale, 'Pointer halo peaks cleanly during mid-glide');
  assert.ok(haloMid.glintIntensity >= haloStart.glintIntensity);
  assert.ok(haloMid.haloAlpha > 0 && haloMid.haloAlpha <= 1);

  const haloSafe = computePracticePointerHalo(Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(Number.isFinite(haloSafe.haloScale) && Number.isFinite(haloSafe.haloAlpha));
});

test('getLeaderboardRankBadgeMeta and computeWrappedPreExplosionShake return accurate bounded results', () => {
  assert.deepEqual(getLeaderboardRankBadgeMeta(1), {
    tier: 'royal-gold',
    isTopRank: true,
    hasCrown: true,
    sparkleCount: 6,
  });
  assert.deepEqual(getLeaderboardRankBadgeMeta(2), {
    tier: 'silver',
    isTopRank: true,
    hasCrown: false,
    sparkleCount: 3,
  });
  assert.deepEqual(getLeaderboardRankBadgeMeta(3), {
    tier: 'bronze',
    isTopRank: true,
    hasCrown: false,
    sparkleCount: 3,
  });

  for (const invalidOrLowerRank of [4, 10, 0, -1, Number.NaN]) {
    assert.deepEqual(getLeaderboardRankBadgeMeta(invalidOrLowerRank), {
      tier: 'standard',
      isTopRank: false,
      hasCrown: false,
      sparkleCount: 0,
    });
  }

  assert.equal(
    WRAPPED_PRE_EXPLOSION_SHAKE_DURATION,
    PRE_EXPLOSION_OBSTACLE_SHAKE_DURATION,
    'Wrapped item pre-explosion shake duration is halved to 1x (0.36s)',
  );

  const idleWrapped = computeWrappedPreExplosionShake(1.0, 2, 3, 0, 56);
  assert.deepEqual(idleWrapped, { dx: 0, dy: 0, rot: 0, scale: 1, pulseAlpha: 0 });

  const earlyWrapped = computeWrappedPreExplosionShake(0.65, 2, 3, 0.2, 56);
  const peakWrapped = computeWrappedPreExplosionShake(0.65, 2, 3, 0.96, 56);
  assert.ok(Math.hypot(peakWrapped.dx, peakWrapped.dy) > Math.hypot(earlyWrapped.dx, earlyWrapped.dy));
  assert.ok(peakWrapped.scale > 1.08 && peakWrapped.scale <= 1.2);
  assert.ok(Math.abs(peakWrapped.rot) > 0 && Math.abs(peakWrapped.rot) <= 0.14);

  const safeWrapped = computeWrappedPreExplosionShake(Number.NaN, Number.NaN, 1, Number.POSITIVE_INFINITY, 0);
  assert.ok(Number.isFinite(safeWrapped.dx) && Number.isFinite(safeWrapped.scale) && Number.isFinite(safeWrapped.rot));
});

test('all non-score level objectives across campaign, endless, daily challenge, and studio are capped at 30', () => {
  assert.equal(MAX_LEVEL_OBJECTIVE_TARGET, 30);

  for (const lvl of LEVELS) {
    for (const obj of lvl.objectives) {
      if (obj.kind.type !== 'score') {
        assert.ok(
          obj.target >= 1 && obj.target <= 30,
          `Campaign Level ${lvl.id} objective ${obj.id} target ${obj.target} must be <= 30`,
        );
      }
    }
  }

  for (let id = BASE_LEVEL_COUNT + 1; id <= BASE_LEVEL_COUNT + 150; id++) {
    const gen = generateProceduralLevel(id);
    for (const obj of gen.objectives) {
      if (obj.kind.type !== 'score') {
        assert.ok(
          obj.target >= 1 && obj.target <= 30,
          `Generated Level ${id} objective ${obj.id} target ${obj.target} must be <= 30`,
        );
      }
    }
  }

  for (let day = 1; day <= 30; day++) {
    const dateKey = `2026-12-${String(day).padStart(2, '0')}`;
    const daily = getDailyChallengeLevel(dateKey);
    for (const obj of daily.objectives) {
      if (obj.kind.type !== 'score') {
        assert.ok(
          obj.target >= 1 && obj.target <= 30,
          `Daily ${dateKey} objective ${obj.id} target ${obj.target} must be <= 30`,
        );
      }
    }
  }

  for (const tpl of STUDIO_TEMPLATES) {
    assert.ok(tpl.bonusColorTarget <= 30);
    const customCfg = buildCustomLevelConfig(createDraftFromTemplate(tpl));
    for (const obj of customCfg.objectives) {
      if (obj.kind.type !== 'score') {
        assert.ok(obj.target <= 30, `Studio template ${tpl.id} target ${obj.target} <= 30`);
      }
    }
  }

  const sanitizedHigh = sanitizeCustomLevelDraft({
    bonusColor: 'red',
    bonusColorTarget: 60,
    layout: fillEntireLayout('J'),
  });
  assert.equal(sanitizedHigh.bonusColorTarget, 30);

  const highVal = validateCustomLevelDraft({
    ...sanitizedHigh,
    bonusColorTarget: 55,
  });
  for (const obj of highVal.objectives) {
    if (obj.kind.type !== 'score') {
      assert.ok(obj.target <= 30, `Custom draft objective ${obj.id} target ${obj.target} must be <= 30`);
    }
  }

  const highCfg = buildCustomLevelConfig({ ...sanitizedHigh, bonusColorTarget: 48 });
  for (const obj of highCfg.objectives) {
    if (obj.kind.type !== 'score') {
      assert.ok(obj.target <= 30);
    }
  }
});

test('computeJuiceSplashState, computeSwapBurstState, and GameVfxState produce vibrant bounded swap bursts and juice splashes', () => {
  const splashStart = computeJuiceSplashState(0, 7, 8);
  const splashPeak = computeJuiceSplashState(0.22, 7, 8);
  const splashEnd = computeJuiceSplashState(1, 7, 8);

  assert.equal(splashPeak.lobes.length, 8);
  assert.ok(splashPeak.coreRadiusScale > splashStart.coreRadiusScale);
  assert.ok(splashPeak.ringRadiusScale > splashStart.ringRadiusScale);
  assert.ok(splashPeak.glowAlpha > 0.6 && splashPeak.syrupAlpha > 0.6);
  assert.equal(splashEnd.glowAlpha, 0);
  assert.equal(splashEnd.syrupAlpha, 0);

  const safeSplash = computeJuiceSplashState(Number.NaN, Number.POSITIVE_INFINITY, 6);
  assert.equal(safeSplash.lobes.length, 6);
  assert.ok(Number.isFinite(safeSplash.coreRadiusScale) && Number.isFinite(safeSplash.glowAlpha));

  const swapMid = computeSwapBurstState(0.5);
  const swapSettle = computeSwapBurstState(0.91);
  assert.ok(swapMid.trailIntensity > 0.99);
  assert.ok(swapMid.crossingFlash > 0.99);
  assert.ok(swapSettle.settleBurst > 0.9);

  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  const metrics = { originX: 40, originY: 80, cellSize: 56, boardWidth: 336, boardHeight: 336, rows: 6, cols: 6 };
  vfx.spawnSwapArc({ row: 2, col: 2 }, { row: 3, col: 2 }, 'red', 'yellow', metrics);
  assert.equal(vfx.swapArcs.length, 1);
  assert.ok(vfx.activeParticleCount >= 10, 'Swap emits vibrant launch particles for both candies');

  vfx.step(0.14, metrics);
  assert.equal(vfx.swapArcs[0]?.midBurstSpawned, true, 'Swap midpoint triggers crossing burst particles');

  vfx.ingestEffects(
    [
      { type: 'clear', row: 2, col: 1, color: 'red' },
      { type: 'clear', row: 2, col: 2, color: 'red' },
      { type: 'clear', row: 2, col: 3, color: 'red' },
    ],
    metrics,
    52,
  );
  assert.equal(vfx.juiceSplashes.length, 3, 'Each cleared candy spawns a glowing juice splash');
  assert.ok(vfx.hasActiveAnimation());

  // Off particle density suppresses splashes & particles cleanly
  vfx.clearDynamic();
  vfx.particleLevel = 'off';
  vfx.spawnJuiceSplash(100, 100, 56, 'blue');
  assert.equal(vfx.juiceSplashes.length, 0);
});

test('CLEAR_TILE_FLASH_DELAY is 0.14s, CLEAR_TILE_FLASH_DURATION is 0.5s, CLEAR_TILE_FLASH_OPACITY is 0.2, computeTileFlashState starts at 0.2 opacity and pulses smoothly, and pushTileFlash deduplicates cells', () => {
  assert.equal(CLEAR_TILE_FLASH_DELAY, 0.14);
  assert.equal(CLEAR_TILE_FLASH_DURATION, 0.5);
  assert.equal(CLEAR_TILE_FLASH_OPACITY, 0.2);

  assert.equal(computeTileFlashProgress(0), -1, 'Flash stays hidden at t=0 during 0.14s delay');
  assert.equal(computeTileFlashProgress(0.13), -1, 'Flash stays hidden just before 0.14s delay elapses');
  assert.equal(computeTileFlashProgress(0.14), 0, 'Flash starts at u=0 right at 0.14s');
  assert.ok(Math.abs(computeTileFlashProgress(0.39) - 0.5) < 1e-6);
  assert.ok(Math.abs(computeTileFlashProgress(0.64) - 1) < 1e-6);

  const flashStart = computeTileFlashState(0);
  const flashEarly = computeTileFlashState(0.08);
  const flashMid = computeTileFlashState(0.5);
  const flashEnd = computeTileFlashState(1);

  assert.equal(flashStart.fillAlpha, 0.2, 'Crystal flash starts at exact 0.2 fill opacity at u=0');
  assert.equal(flashStart.rimAlpha, 0.2, 'Crystal flash starts at exact 0.2 rim opacity at u=0');
  assert.ok(flashEarly.fillAlpha > 0.12 && flashEarly.fillAlpha <= 0.2, 'Early fill alpha respects 0.2 start opacity cap');
  assert.ok(flashEarly.rimAlpha > 0.14 && flashEarly.rimAlpha <= 0.2, 'Early rim alpha respects 0.2 start opacity cap');
  assert.ok(flashMid.fillAlpha > 0.05 && flashMid.fillAlpha <= 0.2 && flashMid.glintProgress > 0 && flashMid.glintProgress <= 1);
  assert.equal(flashEnd.fillAlpha, 0);
  assert.equal(flashEnd.rimAlpha, 0);
  assert.equal(flashEnd.glintProgress, -1);

  const safeFlash = computeTileFlashState(Number.NaN);
  assert.ok(Number.isFinite(safeFlash.fillAlpha) && Number.isFinite(safeFlash.rimAlpha));

  const vfx = new GameVfxState();
  const metrics = { originX: 40, originY: 80, cellSize: 56, boardWidth: 336, boardHeight: 336, rows: 6, cols: 6 };
  vfx.ingestEffects([{ type: 'clear', row: 2, col: 1, color: 'blue' }], metrics, 52);

  assert.equal(vfx.tileFlashes.length, 1);
  assert.equal(vfx.tileFlashes[0].delay, 0.14);
  assert.equal(vfx.tileFlashes[0].maxLife, 0.5);
  assert.equal(vfx.tileFlashes[0].opacity, 0.2);

  vfx.step(0.1, metrics);
  assert.equal(vfx.tileFlashes.length, 1);
  assert.equal(
    computeTileFlashProgress(vfx.tileFlashes[0].life, vfx.tileFlashes[0].delay, vfx.tileFlashes[0].maxLife),
    -1,
    'Tile flash remains dormant during the initial 0.14s delay',
  );

  vfx.step(0.3, metrics);
  assert.equal(vfx.tileFlashes.length, 1, 'Cleared tile flash stays visible at 0.4s during its delayed [0.14s, 0.64s] window');
  assert.ok(Math.abs(vfx.tileFlashes[0].life - 0.4) < 1e-6);

  // Refreshing the same cell restarts its timer cleanly without stacking duplicates
  vfx.pushTileFlash(2, 1, '#38bdf8');
  assert.equal(vfx.tileFlashes.length, 1);
  assert.equal(vfx.tileFlashes[0].life, 0);
  assert.equal(vfx.tileFlashes[0].delay, 0.14);
  assert.equal(vfx.tileFlashes[0].maxLife, 0.5);
  assert.equal(vfx.tileFlashes[0].opacity, 0.2);

  vfx.step(0.66, metrics);
  assert.equal(vfx.tileFlashes.length, 0, 'Tile flash expires cleanly after 0.14s delay + 0.5s duration');
});

test('click and swap SFX toggle gates menu clicks and candy swaps independently of master mute', () => {
  assert.equal(shouldPlayClickSwapSfx(false, true), true);
  assert.equal(shouldPlayClickSwapSfx(false, false), false);
  assert.equal(shouldPlayClickSwapSfx(true, true), false);
  assert.equal(shouldPlayClickSwapSfx(true, false), false);

  const prevMuted = soundEngine.isMuted();
  const prevClickSwap = soundEngine.isClickSwapSfxEnabled();

  soundEngine.setMuted(false);
  soundEngine.setClickSwapSfxEnabled(true);
  assert.equal(soundEngine.isClickSwapSfxEnabled(), true);
  assert.equal(soundEngine.canPlayClickSwapSfx(), true);

  soundEngine.setClickSwapSfxEnabled(false);
  assert.equal(soundEngine.isClickSwapSfxEnabled(), false);
  assert.equal(soundEngine.canPlayClickSwapSfx(), false);
  assert.equal(soundEngine.isMuted(), false, 'Disabling clicks & swaps must not mute master audio');

  assert.doesNotThrow(() => {
    soundEngine.playClick();
    soundEngine.playFilterSwitch();
    soundEngine.playLevelSelect();
    soundEngine.playCandySelect(2, 6);
    soundEngine.playTileHover(3, 6, true);
    soundEngine.playSwap(0.1);
    soundEngine.playInvalidSwap(-0.1);
    soundEngine.playMatch(2, 0, 3);
  });

  soundEngine.setMuted(true);
  soundEngine.setClickSwapSfxEnabled(true);
  assert.equal(soundEngine.canPlayClickSwapSfx(), false);

  soundEngine.setMuted(prevMuted);
  soundEngine.setClickSwapSfxEnabled(prevClickSwap);
});

test('victory celebration confetti cannons, muzzle flashes, air-drag physics, and gold sparkles are bounded and physically realistic', () => {
  assert.ok(VICTORY_CONFETTI_PALETTE.length >= 6);
  assert.ok(VICTORY_GOLD_PALETTE.length >= 4);

  const leftVolley = createVictoryCannonBurst(1280, 800, 'left', 0, undefined, 7);
  const rightVolley = createVictoryCannonBurst(1280, 800, 'right', 0, undefined, 7);
  assert.equal(leftVolley.length, 24);
  assert.equal(rightVolley.length, 24);

  // Left corner cannon aims inward (+x) and upward (-y); right corner cannon aims inward (-x) and upward (-y)
  for (const p of leftVolley) {
    assert.ok(p.vx > 0 && p.vy < 0, 'Left cannon piece must launch inward and upward');
    assert.ok(p.x < 200 && p.y > 600);
    assert.ok(p.width >= 3.5 && p.width <= 9.2, 'Confetti pieces stay compact and refined');
  }
  for (const p of rightVolley) {
    assert.ok(p.vx < 0 && p.vy < 0, 'Right cannon piece must launch inward and upward');
    assert.ok(p.x > 1080 && p.y > 600);
    assert.ok(p.width >= 3.5 && p.width <= 9.2);
  }

  const goldRatio = leftVolley.filter((p) => p.isGoldFoil).length / leftVolley.length;
  assert.ok(goldRatio >= 0.15 && goldRatio <= 0.65, `Gold foil ratio (${goldRatio}) should keep metallic sheen balanced`);

  // Drag slows horizontal speed and gravity pulls upward piece down toward terminal drift
  const sample = { ...leftVolley[0] };
  const initialVx = sample.vx;
  const initialVy = sample.vy;
  for (let i = 0; i < 60; i++) {
    stepVictoryConfettiPiece(sample, 0.03, i * 0.03);
  }
  assert.ok(sample.vx < initialVx * 0.35, 'Air drag should rapidly bleed off horizontal launch speed');
  assert.ok(sample.vy > initialVy && sample.vy <= sample.terminalVy + 1e-6, 'Gravity should pull piece into downward drift capped near terminalVy');
  assert.ok(Number.isFinite(sample.x) && Number.isFinite(sample.y));

  // NaN / non-finite guard on cannon & step helpers
  const safeBurst = createVictoryCannonBurst(Number.NaN, -100, 'left', Number.NaN, 12, Number.NaN);
  assert.equal(safeBurst.length, 12);
  stepVictoryConfettiPiece(safeBurst[0], Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(safeBurst[0].x) && Number.isFinite(safeBurst[0].y));

  const leftFlash = createVictoryMuzzleFlash(1280, 800, 'left', 0);
  const rightFlash = createVictoryMuzzleFlash(1280, 800, 'right', 1);
  assert.ok(leftFlash.x < 100 && rightFlash.x > 1180);
  assert.ok(leftFlash.maxRadius >= 60 && rightFlash.maxRadius <= 115);

  const sparkles = createVictoryGoldSparkles(1280, 800, undefined, 29);
  assert.equal(sparkles.length, 22);
  assert.ok(sparkles.some((s) => s.kind === 'star4'));
  assert.ok(sparkles.some((s) => s.kind === 'diamond'));
  assert.ok(sparkles.some((s) => s.kind === 'mote'));

  for (let i = 0; i < sparkles.length; i++) {
    assert.ok(sparkles[i].size <= 9.5, 'Victory sparkles stay delicate and compact');
    const vis = computeVictorySparkleVisual(sparkles[i], 1.25 + i * 0.1, 1280, 800);
    assert.ok(vis.x >= 0 && vis.x <= 1280);
    assert.ok(vis.y >= 0 && vis.y <= 800);
    assert.ok(vis.alpha >= 0.08 && vis.alpha <= 1);
    assert.ok(vis.size > 0 && Number.isFinite(vis.rotation));
  }
});

test('milestone levels (5..100 handcrafted and 105..200 auto-generated) feature sculpted battlements, pillar lanes, vaults, and valid boards', () => {
  const rng = makeSeededRng(51015);
  // Handcrafted campaign milestones
  for (const id of [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100]) {
    const lvl = getLevelById(id);
    assert.equal(lvl.rows, 10, `Milestone Lv ${id} must be 10 rows`);
    assert.equal(lvl.cols, 8, `Milestone Lv ${id} must be 8 cols`);
    assert.ok(lvl.layout.some((r) => r.includes(' ')), `Milestone Lv ${id} must have sculpted cutouts`);
    assert.ok(lvl.objectives.length >= 2 && lvl.objectives.length <= 3, `Milestone Lv ${id} must have 2-3 crisp objectives`);

    const grid = createBoard(lvl, rng);
    assert.equal(findMatches(grid).length, 0, `Milestone Lv ${id} starts with 0 initial matches`);
    assert.ok(findValidMoves(grid).length > 0, `Milestone Lv ${id} starts with valid moves`);
  }

  // Auto-generated Endless milestones (Lv 105, 110, 115, 120, 150, 200)
  for (const id of [105, 110, 115, 120, 150, 200]) {
    const lvl = getLevelById(id);
    assert.equal(lvl.isGenerated, true);
    assert.equal(lvl.rows, 10, `Endless milestone Lv ${id} must be 10 rows`);
    assert.equal(lvl.cols, 8, `Endless milestone Lv ${id} must be 8 cols`);
    assert.ok(lvl.layout[0].includes(' '), `Endless milestone Lv ${id} row 0 must carve top castle battlements`);
    for (const r of [5, 6]) {
      for (const c of [0, 2, 5, 7]) {
        assert.notEqual(lvl.layout[r][c], '.', `Endless milestone Lv ${id} (${r},${c}) forms vertical castle pillar`);
      }
    }
    if (id % 10 === 0) {
      assert.ok(lvl.objectives.some((o) => o.kind.type === 'drop'), `Endless Boss Lv ${id} includes Gummi Dragons`);
      assert.ok(lvl.objectives.some((o) => o.kind.type === 'combo'), `Endless Boss Lv ${id} includes Special Combos`);
    } else {
      assert.ok(lvl.objectives.some((o) => o.kind.type === 'special'), `Endless Hard Lv ${id} includes Forge Specials`);
    }
    const grid = createBoard(lvl, rng);
    assert.equal(findMatches(grid).length, 0, `Endless milestone Lv ${id} starts with 0 initial matches`);
    assert.ok(findValidMoves(grid).length > 0, `Endless milestone Lv ${id} starts with valid moves`);
  }

  const lv10 = getLevelById(10);
  assert.equal(lv10.objectives.find((o) => o.kind.type === 'drop')?.target, 4);
  assert.equal(lv10.objectives.find((o) => o.kind.type === 'ice')?.target, 4);

  const lv15 = getLevelById(15);
  assert.equal(lv15.objectives.find((o) => o.id === 'nougat')?.target, 4);
  assert.ok((lv15.objectives.find((o) => o.id === 'soda')?.target ?? 0) >= 8);

  const castleTpl = STUDIO_TEMPLATES.find((t) => t.id === 'castle-fortress');
  assert.ok(castleTpl, 'Castle Fortress template exists in STUDIO_TEMPLATES');

  for (const id of [12, 16, 17, 18, 19, 20]) {
    const lvl = getLevelById(id);
    const expectedCols = id === 18 ? 7 : 8;
    const expectedRows = expectedCols + 2;
    assert.equal(lvl.rows, expectedRows);
    assert.equal(lvl.cols, expectedCols);
    const grid = createBoard(lvl, rng);
    assert.equal(findMatches(grid).length, 0, `Level ${id} starts with 0 initial matches`);
    assert.ok(findValidMoves(grid).length > 0, `Level ${id} starts with valid moves`);
  }

  // Every single one of the 100 handcrafted levels has a sculpted cutout shape with wide architectural variety
  const allCampaignShapes = new Set<string>();
  const beginnerShapes = new Set<string>();
  for (const lvl of LEVELS) {
    assert.ok(
      lvl.layout.some((row) => row.includes(' ')),
      `Level ${lvl.id} (${lvl.name}) must have a sculpted non-rectangular board shape`,
    );
    const mask = lvl.layout.map((r) => r.replace(/[^ ]/g, '.')).join('|');
    allCampaignShapes.add(mask);
    if (lvl.id <= 20) beginnerShapes.add(mask);
  }
  assert.equal(
    beginnerShapes.size,
    20,
    `First 20 beginner levels must each have a unique sculpted silhouette (got ${beginnerShapes.size})`,
  );
  assert.equal(
    allCampaignShapes.size,
    100,
    `All 100 handcrafted levels must each have a unique sculpted silhouette (got ${allCampaignShapes.size})`,
  );

  // Every Boss and Hard level in Lv 1–100 has its own unique architectural silhouette,
  // zero voids sit underneath Gummi Dragon columns across Lv 1–200, and no handcrafted board is choked (>45% solid)
  const SOLID_CHARS = new Set(['1', '2', '3', 'N', 'E', 'C', 'S']);
  const bossMasks = new Set<string>();
  const hardMasks = new Set<string>();
  for (let id = 1; id <= 200; id++) {
    const lvl = getLevelById(id);
    const mask = lvl.layout.map((r) => r.replace(/[^ ]/g, '.')).join('|');
    if (id <= 100 && lvl.difficulty === 'boss') bossMasks.add(mask);
    if (id <= 100 && lvl.difficulty === 'hard') hardMasks.add(mask);
    let active = 0;
    let solid = 0;
    for (let r = 0; r < lvl.rows; r++) {
      for (let c = 0; c < lvl.cols; c++) {
        const ch = lvl.layout[r][c];
        if (ch === ' ') continue;
        active++;
        if (SOLID_CHARS.has(ch)) solid++;
        if (ch === 'D' || ch === 'L') {
          for (let rr = r + 1; rr < lvl.rows; rr++) {
            assert.notEqual(
              lvl.layout[rr][c],
              ' ',
              `Level ${id} (${lvl.name}) must not have a void cutout below Gummi Dragon at (${r},${c})`,
            );
          }
        }
      }
    }
    if (id <= 100) {
      assert.ok(
        solid / active <= 0.45,
        `Level ${id} (${lvl.name}) solid blocker ratio ${(solid / active * 100).toFixed(1)}% exceeds 45%`,
      );
    }
  }
  assert.equal(bossMasks.size, 9, `All 9 Boss levels (20..100) should have unique silhouettes (got ${bossMasks.size})`);
  assert.equal(hardMasks.size, 8, `All 8 Hard levels (25..95) should have unique silhouettes (got ${hardMasks.size})`);

  for (const tplId of [
    'ziggurat-wings',
    'twin-towers',
    'ice-chalice',
    'quadrant-cross',
    'licorice-l-vault',
    'frosting-medallion',
    'dragon-chevron',
    'central-pillar',
  ]) {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === tplId);
    assert.ok(tpl, `Template ${tplId} exists in STUDIO_TEMPLATES`);
    const cfg = buildCustomLevelConfig(createDraftFromTemplate(tpl));
    const grid = createBoard(cfg, rng);
    assert.equal(findMatches(grid).length, 0, `Template ${tplId} starts with 0 initial matches`);
    assert.ok(findValidMoves(grid).length > 0, `Template ${tplId} starts with valid moves`);
  }
});

test('frost-like solid obstacles (nougat, meringue) parse, block, crack on adjacent match, and play foley safely', () => {
  const specs: Array<{
    char: string;
    obstacle: 'nougat' | 'meringue';
    layers: number;
  }> = [
    { char: 'N', obstacle: 'nougat', layers: 2 },
    { char: 'E', obstacle: 'meringue', layers: 3 },
  ];

  const rng = makeSeededRng(9515);
  for (const { char, obstacle, layers } of specs) {
    const cfg: LevelConfig = {
      id: 900,
      name: `Test ${obstacle}`,
      world: 'frost-berry',
      worldTitle: 'Test',
      rows: 5,
      cols: 5,
      moves: 15,
      colors: ['red', 'yellow', 'green', 'blue'],
      starThresholds: [1000, 2000, 3000],
      layout: ['.....', `..${char}..`, '.....', '.....', '.....'],
      objectives: [{ id: obstacle, kind: { type: 'obstacle', obstacle }, target: 1, label: obstacle }],
    };

    const board = createBoard(cfg, rng);
    const cell = board[1][2];
    assert.equal(cell.obstacle[obstacle], layers, `${char} parses to ${layers} layers of ${obstacle}`);
    assert.equal(cell.candy, null, `${obstacle} is a solid blocker with no candy inside`);
    assert.equal(hasSolidBlocker(cell), true);
    assert.equal(isSwappableCell(cell), false);
    assert.equal(hasCellObstacle(cell.obstacle), true);

    // Adjacent match reduces layer count one step at a time and clears when reaching 0
    const progress: Record<string, number> = {};
    for (let hit = 1; hit <= layers; hit++) {
      // Build a 3-match directly above (1,2) along row 0 cols 1..3
      board[0][1].candy = { ...board[0][1].candy!, color: 'red', special: 'none' };
      board[0][2].candy = { ...board[0][2].candy!, color: 'red', special: 'none' };
      board[0][3].candy = { ...board[0][3].candy!, color: 'red', special: 'none' };
      board[0][0].candy = { ...board[0][0].candy!, color: 'blue', special: 'none' };
      board[0][4].candy = { ...board[0][4].candy!, color: 'green', special: 'none' };
      const matches = findMatches(board);
      assert.ok(matches.length >= 1);
      resolveMatches(board, matches, cfg.objectives, progress, 1, 1, rng);
      assert.equal(
        board[1][2].obstacle[obstacle],
        layers - hit,
        `${obstacle} HP should be ${layers - hit} after adjacent hit ${hit}`,
      );
      applyGravityAndRefill(board, cfg, rng);
    }
    assert.equal(progress[obstacle], 1, `${obstacle} objective should complete once fully shattered`);
    assert.equal(hasSolidBlocker(board[1][2]), false);

    // Sound foley & pitch helper are safe headlessly
    assert.ok(computeObstacleCrackPitch(obstacle, 1) > 0);
    assert.doesNotThrow(() => soundEngine.playObstacleCrack(obstacle, 1, 0));
  }
});

test('patisserie obstacles (truffle, peppermint) parse, clear, and validate in Level Studio', () => {
  const rng = makeSeededRng(2026);

  // 1. Solid blockers: T (truffle 2 HP), Y (peppermint 3 HP)
  const solidSpecs: Array<{
    char: string;
    obstacle: 'truffle' | 'peppermint';
    layers: number;
  }> = [
    { char: 'T', obstacle: 'truffle', layers: 2 },
    { char: 'Y', obstacle: 'peppermint', layers: 3 },
  ];

  for (const { char, obstacle, layers } of solidSpecs) {
    assert.equal(SOLID_FROST_OBSTACLES.includes(obstacle), true);
    const cfg: LevelConfig = {
      id: 920,
      name: `Patisserie ${obstacle}`,
      world: 'sky-caramel',
      worldTitle: 'Test',
      rows: 5,
      cols: 5,
      moves: 18,
      colors: ['red', 'yellow', 'green', 'blue'],
      starThresholds: [1000, 2000, 3000],
      layout: ['.....', `..${char}..`, '.....', '.....', '.....'],
      objectives: [{ id: obstacle, kind: { type: 'obstacle', obstacle }, target: 1, label: obstacle }],
    };

    const board = createBoard(cfg, rng);
    const cell = board[1][2];
    assert.equal(cell.obstacle[obstacle], layers);
    assert.equal(cell.candy, null);
    assert.equal(hasSolidBlocker(cell), true);
    assert.equal(isSwappableCell(cell), false);
    assert.equal(hasCellObstacle(cell.obstacle), true);

    const progress: Record<string, number> = {};
    for (let hit = 1; hit <= layers; hit++) {
      board[0][1].candy = { ...board[0][1].candy!, color: 'red', special: 'none' };
      board[0][2].candy = { ...board[0][2].candy!, color: 'red', special: 'none' };
      board[0][3].candy = { ...board[0][3].candy!, color: 'red', special: 'none' };
      board[0][0].candy = { ...board[0][0].candy!, color: 'blue', special: 'none' };
      board[0][4].candy = { ...board[0][4].candy!, color: 'green', special: 'none' };
      const matches = findMatches(board);
      assert.ok(matches.length >= 1);
      resolveMatches(board, matches, cfg.objectives, progress, 1, 1, rng);
      assert.equal(board[1][2].obstacle[obstacle], layers - hit);
      applyGravityAndRefill(board, cfg, rng);
    }
    assert.equal(progress[obstacle], 1);
    assert.equal(hasSolidBlocker(board[1][2]), false);
    assert.ok(computeObstacleCrackPitch(obstacle, 1) > 0);
    assert.doesNotThrow(() => soundEngine.playObstacleCrack(obstacle, 1, 0));
  }

  // 2. Patisserie Showcase Level Studio template unites meringue, truffle, peppermint, and soda and validates cleanly
  const patisserie = STUDIO_TEMPLATES.find((t) => t.id === 'patisserie-showcase');
  assert.ok(patisserie, 'Patisserie Showcase studio template should exist');
  const draft = {
    id: 'test-patisserie',
    name: patisserie.name,
    world: patisserie.world,
    moves: patisserie.moves,
    colorCount: patisserie.colorCount,
    bonusColor: null,
    bonusColorTarget: 0,
    layout: [...patisserie.layout],
    createdAt: 1,
    updatedAt: 1,
  };
  const validation = validateCustomLevelDraft(draft);
  assert.equal(validation.valid, true, `Patisserie template should validate: ${validation.errors.join(', ')}`);
  assert.ok(validation.obstacleCounts.meringue > 0);
  assert.ok(validation.obstacleCounts.truffle > 0);
  assert.ok(validation.obstacleCounts.peppermint > 0);
  assert.ok(validation.obstacleCounts.soda > 0);
});

test('grand confectionery obstacles (cupcake, crystal, glaze) parse, block/underlay, crack layer-by-layer, award Fever surges, and validate in Workshop', () => {
  resetPieceIdCounter();
  const rng = makeSeededRng(2030);

  // 1. Solid blockers (k=cupcake 3HP, c=crystal 3HP)
  const solidCases: Array<{
    char: string;
    obstacle: 'cupcake' | 'crystal';
    layers: number;
  }> = [
    { char: 'k', obstacle: 'cupcake', layers: 3 },
    { char: 'c', obstacle: 'crystal', layers: 3 },
  ];

  for (const { char, obstacle, layers } of solidCases) {
    assert.ok(SOLID_FROST_OBSTACLES.includes(obstacle), `${obstacle} must be in SOLID_FROST_OBSTACLES`);
    const cfg: LevelConfig = {
      id: 930,
      name: `Test ${obstacle}`,
      world: 'sky-caramel',
      worldTitle: 'Test',
      rows: 5,
      cols: 5,
      moves: 15,
      colors: ['red', 'yellow', 'green', 'blue'],
      starThresholds: [1000, 2000, 3000],
      layout: ['.....', `..${char}..`, '.....', '.....', '.....'],
      objectives: [{ id: obstacle, kind: { type: 'obstacle', obstacle }, target: 1, label: obstacle }],
    };
    const board = createBoard(cfg, rng);
    assert.equal(board[1][2].obstacle[obstacle], layers, `${obstacle} should spawn with ${layers} HP`);
    assert.equal(board[1][2].candy, null, `${obstacle} solid blocker holds no candy`);
    assert.equal(hasSolidBlocker(board[1][2]), true);
    assert.equal(isSwappableCell(board[1][2]), false);

    const progress: Record<string, number> = {};
    for (let hit = 1; hit <= layers; hit++) {
      // Force an adjacent match directly above (1,2) along row 0 cols 1,2,3
      board[0][1].candy = { ...board[0][1].candy!, color: 'red', special: 'none' };
      board[0][2].candy = { ...board[0][2].candy!, color: 'red', special: 'none' };
      board[0][3].candy = { ...board[0][3].candy!, color: 'red', special: 'none' };
      board[0][0].candy = { ...board[0][0].candy!, color: 'blue', special: 'none' };
      board[0][4].candy = { ...board[0][4].candy!, color: 'green', special: 'none' };
      const matches = findMatches(board);
      assert.ok(matches.length >= 1);
      resolveMatches(board, matches, cfg.objectives, progress, 1, 1, rng);
      assert.equal(board[1][2].obstacle[obstacle], layers - hit);
      applyGravityAndRefill(board, cfg, rng);
    }
    assert.equal(progress[obstacle], 1);
    assert.equal(hasSolidBlocker(board[1][2]), false);
    assert.ok(computeObstacleCrackPitch(obstacle, 1) > 0);
    assert.doesNotThrow(() => soundEngine.playObstacleCrack(obstacle, 1, 0));
  }

  // 2. Galaxy Glaze underlay (g=glaze 1HP +6 Fever)
  const underlayCases: Array<{
    char: string;
    obstacle: 'glaze';
    layers: number;
    minFever: number;
  }> = [
    { char: 'g', obstacle: 'glaze', layers: 1, minFever: 6 },
  ];

  for (const { char, obstacle, layers, minFever } of underlayCases) {
    const cfg: LevelConfig = {
      id: 940,
      name: `Test ${obstacle}`,
      world: 'sky-caramel',
      worldTitle: 'Test',
      rows: 5,
      cols: 5,
      moves: 15,
      colors: ['red', 'yellow', 'green', 'blue'],
      starThresholds: [1000, 2000, 3000],
      layout: [`..${char}..`, '.....', '.....', '.....', '.....'],
      objectives: [{ id: obstacle, kind: { type: 'obstacle', obstacle }, target: 1, label: obstacle }],
    };
    const board = createBoard(cfg, rng);
    assert.equal(board[0][2].obstacle[obstacle], layers, `${obstacle} should spawn with ${layers} HP`);
    assert.ok(board[0][2].candy !== null, `${obstacle} is an underlay holding a candy`);
    assert.equal(isSwappableCell(board[0][2]), true);

    const progress: Record<string, number> = {};
    for (let hit = 1; hit <= layers; hit++) {
      board[0][1].candy = { ...board[0][1].candy!, color: 'yellow', special: 'none' };
      board[0][2].candy = { ...board[0][2].candy!, color: 'yellow', special: 'none' };
      board[0][3].candy = { ...board[0][3].candy!, color: 'yellow', special: 'none' };
      board[0][0].candy = { ...board[0][0].candy!, color: 'blue', special: 'none' };
      board[0][4].candy = { ...board[0][4].candy!, color: 'green', special: 'none' };
      const res = resolveMatches(board, findMatches(board), cfg.objectives, progress, 1, 1, rng);
      assert.equal(board[0][2].obstacle[obstacle], layers - hit);
      if (hit === layers) {
        assert.ok(
          res.feverGain >= minFever,
          `Clearing ${obstacle} should grant at least +${minFever} Fever bonus (got ${res.feverGain})`,
        );
      }
      applyGravityAndRefill(board, cfg, rng);
    }
    assert.equal(progress[obstacle], 1);
    assert.ok(computeObstacleCrackPitch(obstacle, 1) > 0);
    assert.doesNotThrow(() => soundEngine.playObstacleCrack(obstacle, 1, 0));
  }

  // 3. Grand Confectionery Level Studio template unites the confectionery obstacles and validates cleanly
  const grandTpl = STUDIO_TEMPLATES.find((t) => t.id === 'grand-confectionery');
  assert.ok(grandTpl, 'Grand Confectionery studio template should exist');
  const draft = {
    id: 'test-grand-confectionery',
    name: grandTpl.name,
    world: grandTpl.world,
    moves: grandTpl.moves,
    colorCount: grandTpl.colorCount,
    bonusColor: null,
    bonusColorTarget: 0,
    layout: [...grandTpl.layout],
    createdAt: 1,
    updatedAt: 1,
  };
  const validation = validateCustomLevelDraft(draft);
  assert.equal(validation.valid, true, `Grand Confectionery template should validate: ${validation.errors.join(', ')}`);
  for (const obs of ['nougat', 'truffle', 'cupcake', 'crystal', 'peppermint', 'bubblegum', 'glaze', 'jam'] as const) {
    assert.ok(validation.obstacleCounts[obs] > 0, `Grand Confectionery template must contain ${obs}`);
  }
});



test('gravity and touchdown speed agree at 30, 60 and 120 fps', () => {
  for (const fps of [30, 60, 120]) {
    for (const distance of [1, 2, 6]) {
      let y = 0;
      let speed = 2.8;
      let hits = 0;
      for (let frame = 1; frame <= fps; frame++) {
        const fall = stepGravityFall(y, distance, speed, 1 / fps);
        if (frame === fps / 10) {
          assert.ok(Math.abs(fall.y - (2.8 * 0.1 + 0.5 * 28.5 * 0.01)) < 1e-8);
        }
        if (frame === fps / 2 && distance === 6) {
          const accelerating = (13.5 - 2.8) / 28.5;
          assert.ok(Math.abs(fall.y - (13.5 * 0.5 - 0.5 * 28.5 * accelerating ** 2)) < 1e-8);
        }
        if (fall.landed) {
          hits++;
          const impact = Math.min(1, Math.sqrt(2.8 ** 2 + 2 * 28.5 * distance) / 13.5);
          assert.ok(Math.abs(fall.impactNorm - impact) < 1e-8);
        }
        y = fall.y;
        speed = fall.velocity;
      }
      assert.equal(hits, 1);
      assert.equal(y, distance);
    }
  }
  assert.equal(stepGravityFall(1, 4, 6, 0).y, 1);
});

test('fall trails follow speed and taper to zero at contact', () => {
  const slow = computeFallMotionStreak(0, 6, 1, 2.8);
  const fast = computeFallMotionStreak(5, 6, 1, 12);
  const near = computeFallMotionStreak(5.8, 6, 1, 12);
  assert.equal(slow.alpha, 0);
  assert.ok(fast.alpha > near.alpha && near.alpha > 0);
  assert.ok(fast.lengthCells > near.lengthCells);
  assert.equal(computeFallMotionStreak(6, 6, 1, 12).alpha, 0);
});

test('Sugar5 Warp Portals teleport candies across split-island void chasms and 3-layer tiles compose cleanly', () => {
  const lv9 = getLevelById(9);
  assert.equal(lv9.name, 'Starlight Portals');
  assert.equal(lv9.portals?.length, 2);
  assert.ok(getLevelMechanicTags(lv9).includes('Portals'), 'Level 9 mechanic tags include Portals');
  const preview9 = getLevelLayoutPreview(lv9);
  assert.ok(preview9.cellTones.includes('portal'), 'Level 9 silhouette marks Warp Portal cells');

  const rng = makeSeededRng(909);
  const grid = createBoard(lv9, rng);
  // Track the exact candy sitting at portal exit (2,1) -> warps across row-3 void chasm to (4,5)
  const sourceCandyId = grid[2][1].candy?.id;
  assert.ok(sourceCandyId, 'Portal exit (2,1) starts occupied');
  // Clear entry cell (4,5) and verify gravity warps (2,1)'s candy right into (4,5)
  grid[4][5].candy = null;
  applyGravityAndRefill(grid, lv9, rng);
  const landedCell = grid[4][5];
  assert.equal(
    landedCell.candy?.id,
    sourceCandyId,
    'Candy at portal exit (2,1) must teleport through Warp Portal to entry (4,5)',
  );
  // Every active non-solid cell must remain filled after portal gravity + refill
  for (let r = 0; r < lv9.rows; r++) {
    for (let c = 0; c < lv9.cols; c++) {
      const cell = grid[r][c];
      if (!cell.active) continue;
      if (cell.obstacle.meringue > 0 || cell.obstacle.icing > 0 || cell.obstacle.nougat > 0) continue;
      assert.ok(cell.candy !== null, `Active cell (${r},${c}) must be filled after portal gravity`);
    }
  }

  // Verify 3-layer tile composition on Sugar5 Level 30 (underlay Galaxy Glaze + glass Crystal Ice + candies)
  const lv21 = getLevelById(21);
  const g21 = createBoard(lv21, makeSeededRng(2121));
  assert.equal(g21[0][0].candy?.special, 'none', 'Level 21 starts without pre-generated special items');
  assert.equal(g21[0][1].candy?.special, 'none', 'Level 21 starts without pre-generated special items');

  const lv30 = getLevelById(30);
  assert.equal(lv30.name, 'Boss · Starlight Prism Finale');
  const g30 = createBoard(lv30, makeSeededRng(3030));
  assert.equal(g30[3][3].candy?.special, 'none');
  assert.equal(g30[3][4].candy?.special, 'none');
  assert.equal(lv30.objectives.find((o) => o.id === 'ice')?.target, 8);
  assert.ok(
    g30[2][2].obstacle.glaze > 0 && g30[2][2].obstacle.ice > 0,
    'Cell (2,2) layers Galaxy Glaze underlay beneath Crystal Ice glass',
  );
});


test('Sugar5 Warp Portals teleport candies across split-island void chasms and 3-layer tiles compose cleanly', () => {
  const lv9 = getLevelById(9);
  assert.equal(lv9.name, 'Starlight Portals');
  assert.equal(lv9.portals?.length, 2);
  assert.ok(getLevelMechanicTags(lv9).includes('Portals'), 'Level 9 mechanic tags include Portals');
  const preview9 = getLevelLayoutPreview(lv9);
  assert.ok(preview9.cellTones.includes('portal'), 'Level 9 silhouette marks Warp Portal cells');

  const rng = makeSeededRng(909);
  const grid = createBoard(lv9, rng);
  // Track the exact candy sitting at portal exit (2,1) -> warps across row-3 void chasm to (4,5)
  const sourceCandyId = grid[2][1].candy?.id;
  assert.ok(sourceCandyId, 'Portal exit (2,1) starts occupied');
  // Clear entry cell (4,5) and verify gravity warps (2,1)'s candy right into (4,5)
  grid[4][5].candy = null;
  applyGravityAndRefill(grid, lv9, rng);
  const landedCell = grid[4][5];
  assert.equal(
    landedCell.candy?.id,
    sourceCandyId,
    'Candy at portal exit (2,1) must teleport through Warp Portal to entry (4,5)',
  );
  // Every active non-solid cell must remain filled after portal gravity + refill
  for (let r = 0; r < lv9.rows; r++) {
    for (let c = 0; c < lv9.cols; c++) {
      const cell = grid[r][c];
      if (!cell.active) continue;
      if (cell.obstacle.meringue > 0 || cell.obstacle.icing > 0 || cell.obstacle.nougat > 0) continue;
      assert.ok(cell.candy !== null, `Active cell (${r},${c}) must be filled after portal gravity`);
    }
  }

  // Verify 3-layer tile composition on Sugar5 Level 30 (underlay Galaxy Glaze + glass Crystal Ice + candies)
  const lv21 = getLevelById(21);
  const g21 = createBoard(lv21, makeSeededRng(2121));
  assert.equal(g21[0][0].candy?.special, 'none', 'Level 21 starts without pre-generated special items');
  assert.equal(g21[0][1].candy?.special, 'none', 'Level 21 starts without pre-generated special items');

  const lv30 = getLevelById(30);
  assert.equal(lv30.name, 'Boss · Starlight Prism Finale');
  const g30 = createBoard(lv30, makeSeededRng(3030));
  assert.equal(g30[3][3].candy?.special, 'none');
  assert.equal(g30[3][4].candy?.special, 'none');
  assert.equal(lv30.objectives.find((o) => o.id === 'ice')?.target, 8);
  assert.ok(
    g30[2][2].obstacle.glaze > 0 && g30[2][2].obstacle.ice > 0,
    'Cell (2,2) layers Galaxy Glaze underlay beneath Crystal Ice glass',
  );
});


test('fever multiplies combo, fish and detonation points once, not twice', () => {
  const level = { ...getLevelById(1), presetColors: undefined };
  const at = { row: 4, col: 3 };
  const next = { row: 4, col: 4 };

  const boardWith = (first: SpecialType, second: SpecialType = 'none') => {
    const grid = createBoard(level, () => 0.3);
    grid[at.row][at.col].candy!.special = first;
    grid[next.row][next.col].candy!.special = second;
    return grid;
  };
  const strike = (payload: 'normal' | 'wrapped') => ({
    fromRow: 0,
    fromCol: 0,
    targetRow: at.row,
    targetCol: at.col,
    color: 'red' as const,
    payload,
  });

  const cases: Record<string, (fever: number) => number> = {
    'striped + wrapped combo': (fever) =>
      resolveCombo(boardWith('striped-h', 'wrapped'), at, next, [], {}, 1, fever, () => 0.1).pointsEarned,
    'color bomb combo': (fever) =>
      resolveCombo(boardWith('color-bomb'), at, next, [], {}, 1, fever, () => 0.1).pointsEarned,
    'wrapped fish strike': (fever) =>
      resolveFishStrikes(boardWith('none'), [strike('wrapped')], [], {}, 1, fever, () => 0.1).pointsEarned,
    'wrapped detonation': (fever) =>
      detonateSingleSpecial(boardWith('wrapped'), at, [], {}, 1, fever, () => 0.1).pointsEarned,
  };
  for (const [name, points] of Object.entries(cases)) {
    assert.ok(points(1) > 0, `${name} should score`);
    assert.equal(points(2), points(1) * 2, `${name} at 2x fever`);
  }
});
