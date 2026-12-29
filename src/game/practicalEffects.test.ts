import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMatchBoltSegments,
  collectSugarCrushStripedBlastCells,
  computeBoosterPanelLaunchState,
  computeCalloutSheenState,
  computeColorBombChainLinks,
  computeFloorBounceSquash,
  computeHammerHeadDeform,
  computeHammerPracticalState,
  computeLandingContactRipple,
  computeMagicWandHueOffset,
  computeMagicWandStripedArms,
  computeObstaclePracticalProfile,
  computePanelLandingReticleState,
  computePanelToBoardArcControl,
  computePanelToBoardFlightState,
  computePoppingRimBurst,
  computeStripedActiveSpanBounds,
  computeStripedCellStrikeNodes,
  computeStripedChevronRibbons,
  computeStripedCorridorSparkles,
  computeStripedCrossIntersections,
  computeStripedItemExplosionDelay,
  computeStripedKineticRibs,
  computeStripedOriginFlareSpec,
  computeStripedPinchDissolve,
  computeStripedProjectileState,
  computeStripedSideForks,
  computeStripedSliceFlashes,
  computeSugarCrushFlightPlan,
  computeSwapCrossingGlint,
  computeUfoPracticalState,
  computeWrappedCandyAuraState,
  MAX_TOP_PANEL_FLYERS,
  selectMagicWandNovaIndices,
  STRIPED_CELL_RIPPLE_DELAY,
  STRIPED_ITEM_EXPLOSION_DELAY,
  STRIPED_MAX_RIPPLE_DELAY,
} from './practicalEffects';
import { CREAM_RELEASE, jamJetPose, shellChipPose, shellFragmentPose, shellRelease } from './obstacleMotion';
import {
  CANDY_PALETTE,
  GameVfxState,
  renderFlyerOverlay,
  SHOW_BOARD_BORDER_EFFECTS,
  SHOW_CANDY_IDLE_SPARKLES,
  SHOW_CANDY_LANDING_EFFECTS,
  type BoardMetrics,
} from './renderer';
import { computeStripedBeamState, renderRoyalEffects, renderRoyalParticles } from './royalEffects';
import {
  applyJumpArcToPolyline,
  buildElectricBoltPath,
  COLOR_BOMB_LIGHTNING_THICKNESS_SCALE,
  computeCrispElectricArc,
  computeLightningBoltDotState,
  computeLightningBoltHeadProgress,
  computeLightningJumpOffset,
  computeLightningJumpTip,
  createLightningBolt,
  drawLightningBolt,
  drawNeedles,
  LIGHTNING_BOLT_THICKNESS_SCALE,
  LightningBoltSystem,
  slicePolylineToProgress,
  strokeElectricBolt,
} from './lightningBolt';
import {
  buildNeonElectricBoltPath,
  createNeonLightningBolt,
  drawNeonLightningBolt,
  sliceNeonPolylineToProgress,
  strokeNeonElectricBolt,
} from './lightningNeon';

function makeMockCtx() {
  const counts = {
    fills: 0,
    strokes: 0,
    arcs: 0,
    ellipses: 0,
    gradients: 0,
    scales: 0,
    nanArgs: 0,
  };
  const checkArgs = (...args: unknown[]) => {
    for (const arg of args) {
      if (typeof arg === 'number' && !Number.isFinite(arg)) {
        counts.nanArgs++;
      }
    }
  };
  const gradient = {
    addColorStop: (offset: number) => checkArgs(offset),
  };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    save: () => {},
    restore: () => {},
    translate: (x: number, y: number) => checkArgs(x, y),
    rotate: (a: number) => checkArgs(a),
    scale: (x: number, y: number) => {
      counts.scales++;
      checkArgs(x, y);
    },
    beginPath: () => {},
    closePath: () => {},
    moveTo: (x: number, y: number) => checkArgs(x, y),
    lineTo: (x: number, y: number) => checkArgs(x, y),
    quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => checkArgs(cpx, cpy, x, y),
    bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => checkArgs(a, b, c, d, e, f),
    arc: (x: number, y: number, r: number, s: number, e: number) => {
      counts.arcs++;
      checkArgs(x, y, r, s, e);
    },
    ellipse: (x: number, y: number, rx: number, ry: number, rot: number, s: number, e: number) => {
      counts.ellipses++;
      checkArgs(x, y, rx, ry, rot, s, e);
    },
    rect: (x: number, y: number, w: number, h: number) => checkArgs(x, y, w, h),
    clearRect: (x: number, y: number, w: number, h: number) => checkArgs(x, y, w, h),
    fillRect: (x: number, y: number, w: number, h: number) => checkArgs(x, y, w, h),
    clip: () => {},
    fill: () => {
      counts.fills++;
    },
    stroke: () => {
      counts.strokes++;
    },
    drawImage: (...args: unknown[]) => checkArgs(...args),
    createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => {
      counts.gradients++;
      checkArgs(x0, y0, x1, y1);
      return gradient;
    },
    createRadialGradient: (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
      counts.gradients++;
      checkArgs(x0, y0, r0, x1, y1, r1);
      return gradient;
    },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, counts };
}

const TEST_METRICS: BoardMetrics = {
  originX: 100,
  originY: 80,
  cellSize: 56,
  boardWidth: 56 * 8,
  boardHeight: 56 * 8,
  rows: 8,
  cols: 8,
};

test('computeFloorBounceSquash compresses then settles cleanly back to 1,1', () => {
  assert.equal(computeFloorBounceSquash(-1).active, false);
  assert.equal(computeFloorBounceSquash(0.2).active, false);

  const impact = computeFloorBounceSquash(0.045);
  assert.equal(impact.active, true);
  assert.ok(impact.scaleX > 1.05, 'horizontal spread on floor impact');
  assert.ok(impact.scaleY < 0.95, 'vertical compression on floor impact');
  assert.ok(Math.abs(impact.scaleX * impact.scaleY - 1) < 0.02, 'area-preserving squash');
});

test('computeHammerPracticalState syncs swing smear and impact crater with smash phase', () => {
  const windup = computeHammerPracticalState(0.15);
  assert.equal(windup.showSwingArc, false);
  assert.equal(windup.impactFlash, 0);
  assert.equal(windup.craterRingAlpha, 0);

  const swing = computeHammerPracticalState(0.42);
  assert.equal(swing.showSwingArc, true);
  assert.ok(swing.arcAlpha > 0.4);

  const strike = computeHammerPracticalState(0.46);
  assert.ok(strike.impactFlash > 0.7, 'impact flash peaks immediately after strike');
  assert.ok(strike.craterRingAlpha > 0.6);
  assert.ok(strike.craterRingScale > 0.2);

  const end = computeHammerPracticalState(0.95);
  assert.equal(end.showSwingArc, false);
  assert.equal(end.impactFlash, 0);
  assert.equal(end.craterRingAlpha, 0);
});

test('computeObstaclePracticalProfile distinguishes powdery frosting vs brittle hard candy/ice', () => {
  const icing = computeObstaclePracticalProfile('icing');
  assert.equal(icing.emitPowderPuff, true);
  assert.equal(icing.emitHardShards, false);

  const ice = computeObstaclePracticalProfile('ice');
  assert.equal(ice.emitPowderPuff, true);
  assert.equal(ice.emitHardShards, true);

  const peppermint = computeObstaclePracticalProfile('peppermint');
  assert.equal(peppermint.emitPowderPuff, false);
  assert.equal(peppermint.emitHardShards, true);
});

test('GameVfxState emits candy-shard on clears/explosions without lightning-bolt, smokes only from explosions, and emits puffs on frosting obstacles', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';

  vfx.ingestEffects(
    [
      { type: 'clear', row: 2, col: 3, color: 'red' },
      { type: 'clear', row: 2, col: 4, color: 'red' },
      { type: 'explosion', row: 4, col: 4, color: 'yellow', radius: 1.8 },
    ],
    TEST_METRICS,
    1,
  );

  const active = vfx.particles.filter((p) => p.active);
  const shardCount = active.filter((p) => p.kind === 'candy-shard').length;
  const smoke = active.filter((p) => p.kind === 'smoke-puff');
  const boltCount = active.filter((p) => p.kind === 'lightning-bolt').length;
  assert.ok(shardCount >= 1, `expected candy-shard particles on clear/explosion, got ${shardCount}`);
  assert.ok(smoke.length > 0 && smoke.every((p) => p.explosionId > 0), 'explosions smoke, clears do not');
  assert.equal(boltCount, 0, 'clears/explosions must never spawn lightning-bolt particles');

  vfx.clearDynamic();
  vfx.spawnObstacleDebris(3, 3, 'icing', TEST_METRICS);
  const icingActive = vfx.particles.filter((p) => p.active);
  assert.ok(icingActive.some((p) => p.kind === 'smoke-puff'), 'icing debris should puff frosting cloudlets');

  vfx.clearDynamic();
  vfx.spawnObstacleDebris(3, 3, 'peppermint', TEST_METRICS);
  const pepActive = vfx.particles.filter((p) => p.active);
  assert.ok(pepActive.some((p) => p.kind === 'candy-shard'), 'peppermint debris should shatter hard shards');
});

test('shell quarters fit the original tile at impact, spin apart and fall away', () => {
  const corners = [[0.25, 0.25], [-0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]];
  for (const [i, [x, y]] of corners.entries()) {
    const start = shellFragmentPose(i, 0);
    const mid = shellFragmentPose(i, 0.45);
    const end = shellFragmentPose(i, 0.9);
    assert.deepEqual([start.x, start.y, start.scale, start.alpha], [x, y, 1, 1]);
    assert.ok(Math.abs(mid.x) > Math.abs(start.x));
    assert.ok(mid.scale < 1 && mid.alpha > 0 && Math.abs(mid.rotation) > 0);
    assert.ok(end.y > mid.y && end.alpha === 0);
  }
  assert.equal(shellFragmentPose(0, 0.3).rotation, -shellFragmentPose(1, 0.3).rotation);
});

test('a delayed shatter releases chips from the rotating shell corners at both densities', () => {
  const { originX, originY, cellSize } = TEST_METRICS;
  for (const level of ['full', 'reduced'] as const) {
    const vfx = new GameVfxState();
    vfx.particleLevel = level;
    vfx.impactDelay = 0.13;
    vfx.ingestEffects([{ type: 'obstacle-hit', row: 2, col: 3, damagedObstacle: 'crystal' }], TEST_METRICS, 0);
    const hit = vfx.obstacleHits[0];
    const chips = vfx.particles.filter(p => p.active && p.kind === 'sugar-crystal' && p.life < hit.life);
    const corners = level === 'full' ? [0, 1, 2, 3] : [0, 2];
    assert.equal(chips.length, corners.length);
    for (const [index, corner] of corners.entries()) {
      const release = shellRelease(corner);
      const tip = shellChipPose(corner, shellFragmentPose(corner, release));
      const chip = chips[index];
      assert.equal(chip.x, originX + 3.5 * cellSize + tip.x * cellSize);
      assert.equal(chip.y, originY + 2.5 * cellSize + tip.y * cellSize);
      assert.equal(chip.life, hit.life - hit.maxLife * release);
      assert.equal(chip.alpha, 0);
    }
    vfx.step(-chips[0].life + 0.004, TEST_METRICS);
    assert.ok(chips[0].alpha > 0 && chips[1].alpha === 0);
  }
});

test('jam droplets continue along the jet tangent without jumping at release', () => {
  for (const cellSize of [36, 72]) {
    for (const level of ['full', 'reduced'] as const) {
      const board = { ...TEST_METRICS, cellSize, boardWidth: cellSize * 8, boardHeight: cellSize * 8 };
      const vfx = new GameVfxState();
      vfx.particleLevel = level;
      vfx.step(0.37, board);
      vfx.ingestEffects([{ type: 'obstacle-hit', row: 3, col: 4, damagedObstacle: 'jam' }], board, 0);
      const hit = vfx.obstacleHits[0];
      const drops = vfx.particles.filter(p => p.active && p.kind === 'jelly-droplet');
      assert.equal(drops.length, level === 'full' ? 9 : 5);
      assert.equal(vfx.activeParticleCount, level === 'full' ? 15 : 6);
      for (const [i, drop] of drops.entries()) {
        const index = level === 'full' ? i : 2 * i;
        const u = -drop.life / hit.maxLife;
        const tip = jamJetPose(hit.seed, index, u);
        const previous = jamJetPose(hit.seed, index, u - 1e-6);
        assert.ok(Math.abs(drop.x - board.originX - cellSize * (4.5 + tip.x)) < 1e-6);
        assert.ok(Math.abs(drop.y - board.originY - cellSize * (3.5 + tip.y)) < 1e-6);
        assert.ok(Math.abs(drop.vx * hit.maxLife / cellSize - (tip.x - previous.x) / 1e-6) < 1e-5);
        assert.ok(Math.abs(drop.vy * hit.maxLife / cellSize - (tip.y - previous.y) / 1e-6) < 1e-5);
      }
      vfx.step(1, board);
      assert.equal(vfx.activeParticleCount, 0);
    }
  }
});

test('soft fillings eject two drops on compression and stay quiet with reduced motion', () => {
  const { originX, cellSize } = TEST_METRICS;
  for (const damagedObstacle of ['icing', 'nougat', 'meringue', 'cupcake'] as const) {
    const hit = { type: 'obstacle-hit', row: 3, col: 3, damagedObstacle } as const;
    const vfx = new GameVfxState();
    vfx.particleLevel = 'reduced';
    vfx.ingestEffects([hit], TEST_METRICS, 0);
    const drops = vfx.particles.filter(p => p.active && p.kind === 'jelly-droplet');
    assert.equal(drops.length, 2);
    const center = originX + 3.5 * cellSize;
    assert.ok(drops[0].x < center && drops[0].vx < 0);
    assert.ok(drops[1].x > center && drops[1].vx > 0);
    assert.ok(drops.every(p => p.life === -CREAM_RELEASE * vfx.obstacleHits[0].maxLife));
    assert.equal(vfx.activeParticleCount, 9);
    vfx.clearDynamic();
    vfx.reducedMotion = true;
    vfx.ingestEffects([hit], TEST_METRICS, 0);
    assert.equal(vfx.activeParticleCount, 0);
    assert.equal(vfx.tileFlashes.length, 1);
  }
});

test('only the final layer breaks apart and delayed hits stay on the hammer strike', () => {
  const vfx = new GameVfxState();
  const hit = { type: 'obstacle-hit', row: 2, col: 3, damagedObstacle: 'ice' } as const;
  vfx.impactDelay = 0.15;
  vfx.ingestEffects([{ ...hit, remainingLayers: 1 }], TEST_METRICS, 0);
  const chips = vfx.particles.filter(p => p.active);
  assert.ok(chips.length > 0 && chips.every(p => p.kind === 'sugar-crystal' && p.vy < 0));
  vfx.ingestEffects([{ ...hit, remainingLayers: 0 }], TEST_METRICS, 0);
  assert.equal(vfx.obstacleHits.length, 1);
  assert.equal(vfx.obstacleHits[0].life, -0.15);
  assert.ok(vfx.particles.filter(p => p.active).every(p => p.life <= -0.15));
  vfx.step(0.16, TEST_METRICS);
  assert.ok(vfx.particles.some(p => p.active && p.kind === 'candy-shard' && p.life > 0));
  assert.ok(vfx.particles.some(p => p.active && p.kind === 'smoke-puff' && p.life < 0));
});

test('obstacle chips rebound according to the material at identical impact speeds', () => {
  for (const obstacle of ['meringue', 'chocolate', 'crystal'] as const) {
    const vfx = new GameVfxState();
    vfx.spawnObstacleDebris(3, 3, obstacle, TEST_METRICS);
    const chip = vfx.particles.find(p => p.active && (p.kind === 'crumb' || p.kind === 'candy-shard'));
    assert.ok(chip);
    chip.y = TEST_METRICS.originY + TEST_METRICS.boardHeight - 4;
    chip.vy = 200;
    chip.gravity = 0;
    chip.drag = 1;
    vfx.step(1 / 60, TEST_METRICS);
    assert.equal(chip.bounceCount, 1);
    assert.equal(chip.vy, -200 * computeObstaclePracticalProfile(obstacle).restitution);
  }
});

test('jam, gum and soda use distinct sprays and respect particle and motion settings', () => {
  for (const damagedObstacle of ['jam', 'bubblegum', 'soda'] as const) {
    const vfx = new GameVfxState();
    const hit = { type: 'obstacle-hit', row: 2, col: 3, damagedObstacle, remainingLayers: 0 } as const;
    vfx.particleLevel = 'full';
    vfx.ingestEffects([hit], TEST_METRICS, 0);
    const spray = vfx.particles.filter(p => p.active);
    assert.ok(spray.every(p => p.kind !== 'candy-shard'));
    if (damagedObstacle === 'jam') {
      assert.ok(spray.some(p => p.kind === 'jelly-droplet' && p.gravity > 0));
    } else if (damagedObstacle === 'bubblegum') {
      assert.ok(spray.some(p => p.kind === 'bubble') && spray.some(p => p.kind === 'confetti-ribbon'));
    } else {
      assert.ok(spray.length > 0 && spray.every(p => p.gravity < 0 && p.vy < 0));
    }
    vfx.clearDynamic();
    vfx.particleLevel = 'reduced';
    vfx.ingestEffects([hit], TEST_METRICS, 0);
    assert.ok(vfx.activeParticleCount > 0 && vfx.activeParticleCount < spray.length);
    for (const reducedMotion of [false, true]) {
      vfx.clearDynamic();
      vfx.reducedMotion = reducedMotion;
      vfx.particleLevel = reducedMotion ? 'full' : 'off';
      vfx.ingestEffects([hit], TEST_METRICS, 0);
      assert.equal(vfx.activeParticleCount, 0);
      assert.equal(vfx.tileFlashes.length, 1);
    }
  }
});

test('GameVfxState floor bounce records lastBounceLife, spawns contact spark, and renders cleanly', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  const floorY = TEST_METRICS.originY + TEST_METRICS.boardHeight - 4;
  vfx.spawnParticle(
    TEST_METRICS.originX + 120,
    floorY - 2,
    40,
    240,
    8,
    '#ef233c',
    0.8,
    'jelly-droplet',
    { keepAll: true },
  );
  const beforeCount = vfx.activeParticleCount;
  vfx.step(0.03, TEST_METRICS);

  const bounced = vfx.particles.find((p) => p.active && p.lastBounceLife !== undefined);
  assert.ok(bounced, 'falling droplet should bounce off board floor and record lastBounceLife');
  assert.ok(vfx.activeParticleCount > beforeCount, 'hard first bounce should spawn a micro contact spark');

  const { ctx, counts } = makeMockCtx();
  renderRoyalParticles(ctx, vfx);
  assert.ok(counts.scales >= 1, 'bounced jelly-droplet should apply elastic squash scale');
  assert.equal(counts.nanArgs, 0);
});

test('Lollipop Hammer toolProp triggers practical impact burst at smash frame', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  vfx.toolProps.push({
    kind: 'hammer',
    x: TEST_METRICS.originX + 140,
    y: TEST_METRICS.originY + 140,
    cellSize: TEST_METRICS.cellSize,
    color: '#ec4899',
    life: 0,
    maxLife: 0.6,
  });

  vfx.step(0.12, TEST_METRICS);
  assert.equal(vfx.activeParticleCount, 0, 'no impact burst during wind-up');

  vfx.step(0.18, TEST_METRICS); // total life 0.30 -> u = 0.50 >= 0.44
  const active = vfx.particles.filter((p) => p.active);
  assert.ok(active.some((p) => p.kind === 'shockwave-ring'), 'hammer smash emits impact shockwave');
  assert.ok(active.some((p) => p.kind === 'candy-shard'), 'hammer smash scatters glazed shards');
});

test('computePoppingRimBurst handles rupture cracks and special-forge magnetic pull', () => {
  const early = computePoppingRimBurst(0.1, false);
  assert.equal(early.active, false);

  const rupture = computePoppingRimBurst(0.45, false);
  assert.equal(rupture.active, true);
  assert.ok(rupture.crackAlpha > 0.6);
  assert.ok(rupture.crackOuterRatio > rupture.crackInnerRatio);
  assert.equal(rupture.forgePullAlpha, 0);

  const forge = computePoppingRimBurst(0.48, true);
  assert.equal(forge.active, true);
  assert.ok(forge.forgePullAlpha > 0.7);
  assert.equal(forge.crackAlpha, 0);
});

test('computeLandingContactRipple expands smoothly and flashes specular contact glint at touchdown', () => {
  const touch = computeLandingContactRipple(0.05, 0.9);
  const mid = computeLandingContactRipple(0.45, 0.9);
  const late = computeLandingContactRipple(0.9, 0.9);
  assert.ok(touch.flashAlpha > 0.5, 'touchdown flashes specular contact glint');
  assert.equal(mid.flashAlpha, 0);
  assert.ok(mid.ringRxRatio > touch.ringRxRatio, 'contact ripple expands outward');
  assert.equal(late.ringAlpha, 0);
});

test('computeSwapCrossingGlint fires around midpoint u=0.5 with combo amplification', () => {
  assert.equal(computeSwapCrossingGlint(0.15, false).active, false);
  assert.equal(computeSwapCrossingGlint(0.88, false).active, false);
  const std = computeSwapCrossingGlint(0.5, false);
  const combo = computeSwapCrossingGlint(0.5, true);
  assert.equal(std.active, true);
  assert.ok(combo.alpha > std.alpha && combo.ringRadiusRatio > std.ringRadiusRatio);
});

test('computeHammerHeadDeform produces anticipation coil, swing stretch, impact squash, and clean settle', () => {
  const coil = computeHammerHeadDeform(0.24);
  const swing = computeHammerHeadDeform(0.39);
  const impact = computeHammerHeadDeform(0.47);
  const end = computeHammerHeadDeform(0.88);
  assert.ok(coil.scaleY > 1.03 && coil.scaleX < 1);
  assert.ok(swing.scaleY > 1.1 && swing.scaleX < 0.95);
  assert.ok(impact.scaleX > 1.1 && impact.scaleY < 0.92, 'hammer head squashes horizontally on strike');
  assert.equal(end.scaleX, 1);
  assert.equal(end.scaleY, 1);
});

test('computeUfoPracticalState returns bounded thruster flicker and 3 evenly staggered scanlines', () => {
  const st = computeUfoPracticalState(0.5, 1.25);
  assert.ok(st.thrusterFlameScale >= 0.65 && st.thrusterFlameScale <= 1.35);
  assert.ok(st.thrusterAlpha > 0.4 && st.thrusterAlpha <= 0.96);
  assert.equal(st.scanlinePositions.length, 3);
  for (const pos of st.scanlinePositions) {
    assert.ok(pos >= 0 && pos < 1);
  }
});

test('GameVfxState emits laser board-edge rebound bursts and UFO thruster sparks', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';

  vfx.lasers.push({
    orientation: 'h',
    row: 3,
    col: 3,
    color: '#ef233c',
    seed: 1,
    life: 0,
    maxLife: 0.4,
  });
  vfx.step(0.12, TEST_METRICS); // The comet nose reaches the edge at 29% of beam life.
  assert.ok(
    vfx.particles.some((p) => p.active && p.kind === 'lightning-bolt'),
    'Magic Wand-style striped beam hitting board edges emits rebound lightning bolts',
  );
  assert.ok(
    vfx.particles.some((p) => p.active && p.kind === 'shockwave-ring'),
    'Magic Wand-style striped beam hitting board edges emits shockwave pops',
  );

  vfx.clearDynamic();
  vfx.toolProps.push({
    kind: 'ufo',
    x: TEST_METRICS.originX + 180,
    y: TEST_METRICS.originY + 180,
    cellSize: TEST_METRICS.cellSize,
    color: '#67e8f9',
    targets: [{ x: TEST_METRICS.originX + 140, y: TEST_METRICS.originY + 140 }],
    boardOriginX: TEST_METRICS.originX,
    boardWidth: TEST_METRICS.boardWidth,
    life: 0.1,
    maxLife: 1.0,
  });
  vfx.step(0.05, TEST_METRICS);
  assert.ok(vfx.activeParticleCount > 0, 'flying UFO emits thruster plasma sparks');
});

test('Magic Wand hue offsets, bidirectional striped arms, and nova target sampling stay bounded and NaN-safe', () => {
  const red0 = computeMagicWandHueOffset('red', 0);
  const red1 = computeMagicWandHueOffset('red', 1);
  const blue0 = computeMagicWandHueOffset('blue', 0);
  assert.ok(red0 >= 0 && red0 < 360 && blue0 >= 0 && blue0 < 360);
  assert.notEqual(red0, red1);
  assert.notEqual(red0, blue0);
  assert.ok(Number.isFinite(computeMagicWandHueOffset(undefined, Number.NaN)));

  const hArms = computeMagicWandStripedArms(260, 220, 100, 548, 80, 528, 'h', 0.5, 4.2, 'blue');
  assert.equal(hArms[0].dir, -1);
  assert.equal(hArms[1].dir, 1);
  assert.equal(hArms[0].tipY, 220);
  assert.equal(hArms[1].tipY, 220);
  assert.equal(hArms[0].tipX, 180);
  assert.equal(hArms[1].tipX, 404);
  assert.equal(hArms[0].active, true);
  assert.equal(hArms[1].active, true);

  const vArms = computeMagicWandStripedArms(260, 220, 100, 548, 80, 528, 'v', 1, 2.5, 'red');
  assert.equal(vArms[0].tipX, 260);
  assert.equal(vArms[0].tipY, 80);
  assert.equal(vArms[1].tipY, 528);

  const nanArms = computeMagicWandStripedArms(Number.NaN, 10, 0, 100, 0, 100, 'h', Number.NaN, Number.NaN);
  assert.ok(nanArms.every((a) => Number.isFinite(a.tipX) && Number.isFinite(a.tipY) && Number.isFinite(a.length)));

  assert.deepEqual(selectMagicWandNovaIndices(4, 6), [0, 1, 2, 3]);
  assert.equal(selectMagicWandNovaIndices(18, 6).length, 6);
  assert.deepEqual(selectMagicWandNovaIndices(0, 6), []);
  assert.deepEqual(selectMagicWandNovaIndices(Number.NaN, 6), []);
});

test('Color Bomb and Striped Candy render Magic Wand rainbow fractal lightning and shockwave novas cleanly', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';

  // Single-color Color Bomb charge + detonation should produce Magic Wand rainbow lightning & shockwave novas
  const targets = [
    { row: 0, col: 1 },
    { row: 1, col: 5 },
    { row: 4, col: 2 },
    { row: 6, col: 6 },
    { row: 7, col: 0 },
  ];
  vfx.spawnChargedLightning({ row: 3, col: 3 }, targets, TEST_METRICS, 0.5, 1.0, 'blue');
  assert.ok(
    vfx.colorBombNovas.some((n) => n.isSupernova && n.accompaniesStrike),
    'Color Bomb charge launches Magic Wand segmented rainbow collar at origin',
  );
  vfx.spawnColorBombDetonation({ row: 3, col: 3 }, targets, TEST_METRICS, 'blue');
  assert.ok(
    vfx.colorBombNovas.filter((n) => n.isSupernova).length >= 5,
    'Single-color Color Bomb detonation triggers Magic Wand rainbow supernova at origin and struck targets',
  );
  assert.equal(
    vfx.particles.filter((p) => p.active && p.kind === 'shockwave-ring').length,
    0,
    'Color Bomb effects preserve zero giant solid shockwave-ring circles',
  );

  // Striped Candy H & V should render Magic Wand rainbow HSL lightning strokes
  vfx.ingestEffects(
    [
      { type: 'laser-h', row: 3, col: 3, color: 'red' },
      { type: 'laser-v', row: 3, col: 3, color: 'blue' },
    ],
    TEST_METRICS,
    56,
  );
  assert.ok(
    vfx.particles.some((p) => p.active && p.kind === 'lightning-bolt'),
    'Striped Candy ingestion emits Magic Wand lightning-bolt sparks',
  );

  const strokeStyles: string[] = [];
  const { ctx, counts } = makeMockCtx();
  const spyCtx = new Proxy(ctx as unknown as Record<string, unknown>, {
    set(target, prop, value) {
      if (prop === 'strokeStyle' && typeof value === 'string') {
        strokeStyles.push(value);
      }
      target[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  vfx.step(0.14, TEST_METRICS);
  renderRoyalEffects(spyCtx, vfx, TEST_METRICS, CANDY_PALETTE);
  vfx.step(0.45, TEST_METRICS);
  renderRoyalEffects(spyCtx, vfx, TEST_METRICS, CANDY_PALETTE);

  assert.equal(counts.nanArgs, 0, 'Magic Wand Color Bomb & Striped rendering must never emit NaN');
  assert.ok(
    strokeStyles.includes(CANDY_PALETTE.blue.glow) && strokeStyles.includes('#4ade80'),
    "Color Bomb bolts take the candy's colour, and every third one breaks from it",
  );
  assert.ok(counts.strokes >= 30 && counts.fills >= 20, `expected rich layered Magic Wand draws, got strokes=${counts.strokes} fills=${counts.fills}`);
});

test('upgraded striped sequential strike wave, bounded side-forks, and directional origin flare stay finite and NaN-safe', () => {
  // 1. Sequential cell strike nodes progress outward from origin and never duplicate origin
  const earlyNodes = computeStripedCellStrikeNodes(3, 8, 0.08, 0.45);
  const fullNodes = computeStripedCellStrikeNodes(3, 8, 0.24, 1.0);
  assert.ok(earlyNodes.every((n) => n.cellIndex !== 3 && n.alpha > 0 && n.alpha <= 1));
  assert.ok(fullNodes.length >= earlyNodes.length && fullNodes.length >= 4, 'full sweep should ignite cells across the corridor');
  assert.ok(fullNodes.every((n) => Number.isFinite(n.ringRadiusRatio) && n.ringRadiusRatio > 0.15 && n.ringRadiusRatio <= 0.55));
  assert.deepEqual(computeStripedCellStrikeNodes(Number.NaN, 0, Number.NaN, Number.NaN), []);

  // 2. Side-fork spurs stay strictly inside +/-0.42 * cellSize perpendicular margin
  const cellSize = 60;
  const forksH = computeStripedSideForks(240, 200, 540, 200, cellSize, 1.35, 7.2, 4);
  assert.equal(forksH.length, 4);
  for (const fk of forksH) {
    assert.ok(Math.abs(fk.p2y - 200) <= cellSize * 0.42 + 0.01, `fork exceeded corridor bound: ${Math.abs(fk.p2y - 200)}`);
    assert.ok(Number.isFinite(fk.p1x) && Number.isFinite(fk.p2x) && fk.alpha > 0.5);
  }
  assert.deepEqual(computeStripedSideForks(100, 100, 110, 100, cellSize, 0.5, 1, 4), [], 'short arms skip side forks cleanly');
  const nanForks = computeStripedSideForks(Number.NaN, 0, 300, 0, Number.NaN, Number.NaN, Number.NaN, 4);
  assert.ok(nanForks.every((f) => Number.isFinite(f.p0x) && Number.isFinite(f.p2y)));

  // 3. Directional origin flare is strongly elongated along firing axis and decays smoothly
  const peakFlare = computeStripedOriginFlareSpec(0.14, 60);
  const lateFlare = computeStripedOriginFlareSpec(0.85, 60);
  assert.ok(peakFlare.axisHalfLen > peakFlare.perpHalfWidth * 3, 'origin flare should elongate strongly along blast axis');
  assert.ok(peakFlare.alpha > 0.9 && lateFlare.alpha < 0.2);
  const nanFlare = computeStripedOriginFlareSpec(Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanFlare.axisHalfLen) && Number.isFinite(nanFlare.alpha));

  // 4. Striped start bolt scale = 0.7, board border effects disabled, and layer='striped'|'overlay' split works cleanly
  assert.equal(SHOW_BOARD_BORDER_EFFECTS, false);
  const startBeamState = computeStripedBeamState(0);
  assert.equal(startBeamState.originWidthScale, 0.7);

  const vfx = new GameVfxState();
  vfx.ingestEffects([{ type: 'laser-h', row: 3, col: 3, color: 'blue' }], TEST_METRICS, 56);
  vfx.spawnChargedLightning({ row: 2, col: 2 }, [{ row: 5, col: 5 }], TEST_METRICS, 0.4, 1.0, 'red');
  vfx.step(0.02, TEST_METRICS);

  const { ctx: stripedCtx, counts: stripedCounts } = makeMockCtx();
  renderRoyalEffects(stripedCtx, vfx, TEST_METRICS, CANDY_PALETTE, 'striped');
  assert.ok(stripedCounts.strokes > 0 && stripedCounts.fills > 0);

  const { ctx: overlayCtx, counts: overlayCounts } = makeMockCtx();
  renderRoyalEffects(overlayCtx, vfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
  assert.ok(overlayCounts.strokes > 0 && overlayCounts.fills > 0);

  // 5. Corridor fairy-dust sparkles stay inside +/-0.44 * cellSize margins and handle NaN safely
  const sparkles = computeStripedCorridorSparkles(240, 200, 540, 200, cellSize, 0.28, 1.4, 9.2, 7);
  assert.ok(sparkles.length >= 4);
  for (const sp of sparkles) {
    assert.ok(Math.abs(sp.y - 200) <= cellSize * 0.44 + 0.01, `sparkle exceeded lane margin: ${Math.abs(sp.y - 200)}`);
    assert.ok(Math.abs(sp.y - 200) >= cellSize * 0.25, 'sparkle should frame candy rim outside center');
    assert.ok(Number.isFinite(sp.x) && Number.isFinite(sp.radius) && sp.alpha > 0 && sp.alpha <= 1);
  }
  assert.deepEqual(computeStripedCorridorSparkles(100, 100, 110, 100, cellSize, 0.2, 0.5, 1, 7), []);
  const nanSparkles = computeStripedCorridorSparkles(Number.NaN, 0, 300, 0, Number.NaN, Number.NaN, Number.NaN, Number.NaN, 5);
  assert.ok(nanSparkles.every((sp) => Number.isFinite(sp.x) && Number.isFinite(sp.y)));

  // 6. Active span bounds align shaped-board beams strictly inside active tiles
  const shapedSpan = computeStripedActiveSpanBounds(2, 5, 8, 100, 56);
  assert.equal(shapedSpan.minIdx, 2);
  assert.equal(shapedSpan.maxIdx, 5);
  assert.ok(shapedSpan.startPx > 100 + 2 * 56 && shapedSpan.startPx < 100 + 2 * 56 + 4);
  assert.ok(shapedSpan.endPx < 100 + 6 * 56 && shapedSpan.endPx > 100 + 6 * 56 - 4);
  const nanSpan = computeStripedActiveSpanBounds(Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanSpan.startPx) && Number.isFinite(nanSpan.endPx) && nanSpan.endPx > nanSpan.startPx);
});

test('idle sparkles & landing droplet flags disabled, match connections use lightning bolts, and end-level moves fly then detonate striped effects', () => {
  // 1. Removed practical artifacts remain disabled
  assert.equal(SHOW_CANDY_LANDING_EFFECTS, false);
  assert.equal(SHOW_CANDY_IDLE_SPARKLES, false);

  // 2. Match lightning bolt segment builder links orthogonal neighbors without diagonal jumps
  const linePts = [
    { x: 100, y: 100 },
    { x: 156, y: 100 },
    { x: 212, y: 100 },
  ];
  const lineSegs = buildMatchBoltSegments(linePts, 56);
  assert.equal(lineSegs.length, 2);
  assert.ok(lineSegs.every((s) => Math.abs(s.length - 56) < 0.01));

  const lShapePts = [
    { x: 100, y: 100 },
    { x: 156, y: 100 },
    { x: 212, y: 100 },
    { x: 100, y: 156 },
    { x: 100, y: 212 },
  ];
  const lSegs = buildMatchBoltSegments(lShapePts, 56);
  assert.equal(lSegs.length, 4);
  assert.ok(lSegs.every((s) => s.length <= 56 * 1.1), 'L-shape lightning segments must only link orthogonal neighbors');
  assert.deepEqual(buildMatchBoltSegments([], 56), []);

  // Render matchBeams through renderRoyalEffects to ensure lightning bolt strokes execute cleanly
  const vfx = new GameVfxState();
  vfx.spawnMatchBeams(
    [
      {
        cells: [
          { row: 2, col: 1 },
          { row: 2, col: 2 },
          { row: 2, col: 3 },
          { row: 3, col: 1 },
          { row: 4, col: 1 },
        ],
        spawnPos: { row: 2, col: 1 },
        spawnSpecial: 'wrapped',
        color: 'blue',
      },
    ],
    TEST_METRICS,
  );
  vfx.step(0.06, TEST_METRICS);
  const { ctx: matchCtx, counts: matchCounts } = makeMockCtx();
  renderRoyalEffects(matchCtx, vfx, TEST_METRICS, CANDY_PALETTE);
  assert.ok(matchCounts.strokes >= 12, 'expected multi-layer lightning bolt strokes for matched items');
  assert.equal(matchCounts.nanArgs, 0);

  // 3. End-of-level Sugar Crush flight plan launches moves from Moves HUD to board tiles, then fires striped effects
  const targets = [
    { row: 1, col: 2, x: 240, y: 220 },
    { row: 3, col: 4, x: 352, y: 332 },
    { row: 5, col: 1, x: 184, y: 444 },
  ];
  const plan = computeSugarCrushFlightPlan(3, 640, 64, targets, 56);
  assert.equal(plan.items.length, 3);
  assert.equal(plan.items[0].stripedType, 'striped-h');
  assert.equal(plan.items[1].stripedType, 'striped-v');
  assert.equal(plan.items[2].stripedType, 'striped-h');
  assert.equal(plan.launchInterval, 0.22);
  assert.equal(plan.detonateStartDelay, 0.44);
  assert.equal(plan.detonateInterval, 0.33);
  assert.ok(plan.items[1].launchDelay > plan.items[0].launchDelay);
  for (const item of plan.items) {
    assert.equal(item.flightDuration, 0.72);
    assert.ok(Number.isFinite(item.ctrlX) && Number.isFinite(item.ctrlY));
  }

  // Spawn a move-bonus flyer and render overlay cleanly
  const first = plan.items[0];
  vfx.spawnMoveBonusFlyer(
    first.fromX,
    first.fromY,
    first.ctrlX,
    first.ctrlY,
    first.toX,
    first.toY,
    'red',
    first.stripedType,
    56,
    first.flightDuration,
  );
  assert.equal(vfx.flyers.length, 1);
  assert.equal(vfx.flyers[0].isMoveBonus, true);
  vfx.step(0.12, TEST_METRICS);
  const { ctx: flyCtx, counts: flyCounts } = makeMockCtx();
  renderFlyerOverlay(flyCtx, 1280, 800, vfx);
  assert.equal(flyCounts.nanArgs, 0);

  // 4. Striped detonation explodes every candy in the blasted row/column while protecting pending striped candies
  const miniGrid = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (_, c) => ({
      active: true,
      candy: {
        color: (['red', 'blue', 'yellow', 'green'] as const)[(r + c) % 4],
        special: (r === 1 && c === 1 ? 'striped-h' : r === 1 && c === 3 ? 'striped-v' : 'none') as
          | 'none'
          | 'striped-h'
          | 'striped-v',
      },
    })),
  );
  const blastedRow = collectSugarCrushStripedBlastCells(miniGrid, 1, 1, 'striped-h', new Set(['1,3']));
  assert.equal(blastedRow.length, 3);
  assert.deepEqual(
    blastedRow.map((b) => `${b.row},${b.col}`),
    ['1,1', '1,0', '1,2'],
    'row explosion starts at origin and protects un-detonated striped candy at (1,3)',
  );
  const blastedCol = collectSugarCrushStripedBlastCells(miniGrid, 1, 3, 'striped-v');
  assert.equal(blastedCol.length, 4);
  assert.equal(blastedCol[0].row, 1);
  assert.equal(blastedCol[0].col, 3);
  assert.deepEqual(collectSugarCrushStripedBlastCells([], 0, 0, 'striped-h'), []);
});



test('effects spawned with an impact delay stay still and hidden until contact', () => {
  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  vfx.impactDelay = 0.2;
  vfx.spawnParticle(100, 100, 50, 0, 6, '#ffffff', 0.3, 'candy-shard', { keepAll: true });
  vfx.spawnPoppingCandy(100, 100, 52, 'red', 'none');
  vfx.impactDelay = 0;
  const particle = vfx.particles.find((p) => p.active)!;

  vfx.step(0.15, TEST_METRICS);
  assert.equal(particle.x, 100, 'no motion before contact');
  assert.equal(particle.alpha, 0, 'not visible before contact');
  assert.ok(vfx.poppingCandies[0]!.life < 0, 'the candy is still intact');

  vfx.step(0.1, TEST_METRICS);
  assert.ok(particle.x > 100 && particle.alpha > 0, 'released on contact');
});

test('a hammer strike fractures the tile and the crack heals', () => {
  const vfx = new GameVfxState();
  vfx.spawnHammerProp(2, 2, TEST_METRICS);
  vfx.step(0.1, TEST_METRICS);
  assert.equal(vfx.impactCracks.length, 0, 'no crack during wind-up');
  vfx.step(0.15, TEST_METRICS);
  assert.equal(vfx.impactCracks.length, 1);
  vfx.step(1, TEST_METRICS);
  assert.equal(vfx.impactCracks.length, 0);
});

test('a callout banner sits clear of the tile it announces', () => {
  const tileCentre = (row: number) => TEST_METRICS.originY + (row + 0.5) * TEST_METRICS.cellSize;
  for (const row of [0, 4]) {
    const vfx = new GameVfxState();
    vfx.ingestEffects([{ type: 'callout', row, col: 2, text: 'STRIPED!' }], TEST_METRICS, TEST_METRICS.cellSize);
    const banner = vfx.popups.find((p) => p.isCallout)!;
    assert.ok(Math.abs(banner.y - tileCentre(row)) >= TEST_METRICS.cellSize);
    assert.ok(banner.y > TEST_METRICS.originY, 'stays on the board, even from the top row');
  }
});

test('upgraded striped kinetic ribs, foreground slash, and color bomb chain-lightning & vortex stay bounded and NaN-safe', () => {
  // 1. Striped kinetic plasma ribs travel cleanly within +/-0.42 * cellSize and handle NaN
  const ribs = computeStripedKineticRibs(240, 200, 520, 200, 0.25, 56, 4);
  assert.ok(ribs.length >= 2 && ribs.length <= 4);
  for (const rib of ribs) {
    assert.ok(rib.halfWidth <= 56 * 0.42 && rib.thickness > 0);
    assert.ok(rib.x > 240 && rib.x < 520 && rib.alpha > 0 && rib.alpha <= 1);
  }
  assert.deepEqual(computeStripedKineticRibs(100, 100, 110, 100, 0.2, 56, 4), []);
  const nanRibs = computeStripedKineticRibs(Number.NaN, 0, 300, 0, Number.NaN, Number.NaN, 4);
  assert.ok(nanRibs.every((r) => Number.isFinite(r.x) && Number.isFinite(r.halfWidth) && Number.isFinite(r.alpha)));

  // 2. Color Bomb chain-lightning links connect nearby arrived targets only and cap degree cleanly
  const targets = [
    { row: 1, col: 1 },
    { row: 1, col: 2 },
    { row: 2, col: 2 },
    { row: 7, col: 7 },
  ];
  const links = computeColorBombChainLinks(targets, [true, true, true, true], 6, 3.2);
  assert.ok(links.length >= 2, 'nearby arrived targets should form chain-lightning links');
  assert.ok(links.every((l) => l.fromIdx !== 3 && l.toIdx !== 3), 'distant target should not link beyond maxDistCells');
  assert.deepEqual(computeColorBombChainLinks(targets, [false, false, false, false]), []);

  // 4. Full Striped (behind items in striped layer only) and Color Bomb (flight -> charge -> detonation) render with zero NaN and zero shockwave-ring on Color Bomb
  const vfx = new GameVfxState();
  vfx.ingestEffects([{ type: 'laser-h', row: 3, col: 3, color: 'green' }], TEST_METRICS, TEST_METRICS.cellSize);
  vfx.step(0.08, TEST_METRICS);
  const { ctx: bgCtx, counts: bgCounts } = makeMockCtx();
  renderRoyalEffects(bgCtx, vfx, TEST_METRICS, CANDY_PALETTE, 'striped');
  assert.ok(bgCounts.fills > 0 && bgCounts.strokes > 0, 'Striped effects should draw behind items in striped pass');
  assert.equal(bgCounts.nanArgs, 0);
  const { ctx: fgCtx, counts: fgCounts } = makeMockCtx();
  renderRoyalEffects(fgCtx, vfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
  assert.equal(fgCounts.fills, 0, 'Striped effects should not draw above items in overlay pass');
  assert.equal(fgCounts.strokes, 0, 'Striped effects should not draw above items in overlay pass');
  assert.equal(fgCounts.nanArgs, 0);

  const cbVfx = new GameVfxState();
  cbVfx.spawnChargedLightning({ row: 3, col: 3 }, targets, TEST_METRICS, 0.45, 1.0, 'purple');
  const { ctx: cbCtx, counts: cbCounts } = makeMockCtx();
  // Mid-flight frame + arrived charge frame + supernova detonation frame
  cbVfx.step(0.18, TEST_METRICS);
  renderRoyalEffects(cbCtx, cbVfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
  cbVfx.step(0.55, TEST_METRICS);
  renderRoyalEffects(cbCtx, cbVfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
  cbVfx.spawnColorBombDetonation({ row: 3, col: 3 }, targets, TEST_METRICS, 'purple', undefined);
  cbVfx.step(0.14, TEST_METRICS);
  renderRoyalEffects(cbCtx, cbVfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
  assert.equal(cbCounts.nanArgs, 0);
  assert.ok(cbCounts.strokes > 20 && cbCounts.fills > 10);
  const cbRings = cbVfx.particles.filter((p) => p.active && p.kind === 'shockwave-ring');
  assert.equal(cbRings.length, 0, 'Color Bomb must never spawn shockwave-ring particles');
});

test('panel-to-board flight choreography, landing reticles, and dock-launched boosters render cleanly without NaN', () => {
  // 1. Arc control handles top HUD downward launches and bottom dock upward lofts cleanly
  const topArc = computePanelToBoardArcControl(640, 64, 300, 360, 56, 0, 3);
  const bottomArc = computePanelToBoardArcControl(380, 720, 300, 360, 56, 0, 1);
  assert.ok(Number.isFinite(topArc.ctrlX) && Number.isFinite(topArc.ctrlY));
  assert.ok(bottomArc.ctrlY < 360, 'bottom dock launches should loft cleanly above destination tile');

  // 2. Panel-to-board flight pops compactly from panel, crests at heroic apex, and lands at full opacity & 1:1 scale
  const start = computePanelToBoardFlightState(0, 640, 64, topArc.ctrlX, topArc.ctrlY, 300, 360, 56);
  const apex = computePanelToBoardFlightState(0.42, 640, 64, topArc.ctrlX, topArc.ctrlY, 300, 360, 56);
  const landing = computePanelToBoardFlightState(1, 640, 64, topArc.ctrlX, topArc.ctrlY, 300, 360, 56);
  assert.ok(start.baseScale < 0.65, 'item emerges compactly from panel badge');
  assert.ok(apex.baseScale > 1.2 && apex.altitude > 0.7, 'item crests dramatically in mid-air');
  assert.equal(landing.alpha, 1, 'panel-to-board flyer must never fade out before touching down');
  assert.ok(Math.abs(landing.baseScale - 1) < 0.02, 'item lands at exact 1:1 board tile scale');
  assert.ok(Math.abs(landing.x - 300) < 0.01 && Math.abs(landing.y - 360) < 0.01);

  const nanFlight = computePanelToBoardFlightState(Number.NaN, Number.NaN, 0, Number.NaN, 0, 100, 200, Number.NaN);
  assert.ok(Number.isFinite(nanFlight.x) && Number.isFinite(nanFlight.scaleX) && Number.isFinite(nanFlight.alpha));

  // 3. Landing reticle stays hidden early and contracts tightly around tile on final descent
  const earlyReticle = computePanelLandingReticleState(0.2, 56);
  const midReticle = computePanelLandingReticleState(0.55, 56);
  const lateReticle = computePanelLandingReticleState(0.95, 56);
  assert.equal(earlyReticle.visible, false);
  assert.equal(midReticle.visible, true);
  assert.ok(lateReticle.ringRadius < midReticle.ringRadius, 'landing reticle tightens as item descends');
  assert.ok(lateReticle.lockFlash > 0, 'lock-on flash fires right before touchdown');

  // 4. Booster dock launch swoops smoothly into ready pose and hands off cleanly at flightEndU
  const swoop = computeBoosterPanelLaunchState(0.16, 360, 740, 280, 300, 56, 0.32);
  const arrived = computeBoosterPanelLaunchState(0.32, 360, 740, 280, 300, 56, 0.32);
  assert.equal(swoop.inFlight, true);
  assert.ok(swoop.trailAlpha > 0.5);
  assert.equal(arrived.inFlight, false);
  assert.equal(arrived.x, 280);
  assert.equal(arrived.y, 300);

  // 5. Full overlay pass with panel-to-board flyers + board-landing arrivals + dock-launched hammer/brush/UFO
  const vfx = new GameVfxState();
  vfx.spawnPanelToBoardFlyer(380, 740, 2, 3, TEST_METRICS, 'purple', 'color-bomb', { duration: 0.44 });
  vfx.spawnHammerProp(2, 2, TEST_METRICS, { x: 260, y: 740 });
  vfx.spawnBrushProp(3, 4, 'blue', TEST_METRICS, { x: 420, y: 740 });
  vfx.spawnCandyUfoFlight([{ row: 1, col: 1 }, { row: 4, col: 4 }], TEST_METRICS, 0.96, { x: 520, y: 740 });

  const { ctx, counts } = makeMockCtx();
  // Launch frame, mid-air reticle frame, and post-touchdown board arrival shock-ring frame
  vfx.step(0.08, TEST_METRICS);
  renderFlyerOverlay(ctx, 1280, 800, vfx);
  vfx.step(0.24, TEST_METRICS);
  renderFlyerOverlay(ctx, 1280, 800, vfx);
  vfx.step(0.2, TEST_METRICS);
  renderFlyerOverlay(ctx, 1280, 800, vfx);

  assert.equal(counts.nanArgs, 0, 'overlay rendering must stay 100% NaN-free');
  assert.ok(counts.strokes > 15 && counts.fills > 5, 'launch rings, trails, reticles, and landing bursts should draw');
  assert.ok(
    vfx.flyerArrivals.some((a) => a.isBoardLanding === true),
    'completed panel-to-board flyers should spawn board-landing arrival bursts',
  );
});

test('lightning bolt flight and impact rendering stay bounded and NaN-safe', () => {
  // 1. Jagged path with two forks
  const geom = buildElectricBoltPath(40, 80, 360, 240, 0.65, 56, 9.2, 1);
  assert.ok(geom.main.length >= 12);
  assert.equal(geom.branches.length, 3);

  // 2. drawLightningBolt renders the flying head and the landed glow cleanly without NaN
  const { ctx, counts } = makeMockCtx();
  const flyingBolt = createLightningBolt(40, 80, 360, 240, {
    flyDuration: 0.3,
    flyElapsed: 0.14,
    duration: 0.9,
    rainbow: true,
    seed: 12.3,
  });
  drawLightningBolt(ctx, flyingBolt, 450);

  const arrivedBolt = createLightningBolt(40, 80, 360, 240, {
    flyDuration: 0.3,
    flyElapsed: 0.48,
    duration: 0.9,
    life: 0.52,
    maxLife: 0.9,
    color: '#00f5ff',
    seed: 12.3,
  });
  drawLightningBolt(ctx, arrivedBolt, 780);

  assert.equal(LIGHTNING_BOLT_THICKNESS_SCALE, 0.6, 'lightning bolts should be 40% thinner (0.6x thickness scale)');
  assert.equal(counts.nanArgs, 0, 'upgraded lightning bolt drawing must stay 100% NaN-free');
  assert.ok(
    counts.strokes >= 18 && counts.fills >= 4,
    'expected 3-layer trunk and fork strokes, plus a pulse and a head glow for each bolt',
  );
});

test('wrapped candy aura and callout sheen envelopes stay bounded, smooth, and NaN-safe', () => {
  const auraA = computeWrappedCandyAuraState(0);
  const auraB = computeWrappedCandyAuraState(0.28);
  const auraNan = computeWrappedCandyAuraState(Number.NaN);

  for (const aura of [auraA, auraB, auraNan]) {
    assert.ok(aura.glowAlpha >= 0.2 && aura.glowAlpha <= 0.45);
    assert.ok(aura.frameAlpha >= 0.45 && aura.frameAlpha <= 0.85);
    assert.ok(aura.bracketInsetRatio >= 0.43 && aura.bracketInsetRatio <= 0.49);
    assert.ok(aura.bracketArmRatio >= 0.15 && aura.bracketArmRatio <= 0.19);
    assert.ok(aura.bracketAlpha >= 0.6 && aura.bracketAlpha <= 1);
    assert.ok(aura.shimmerProgress >= 0 && aura.shimmerProgress < 1);
  }
  assert.notEqual(auraA.frameAlpha, auraB.frameAlpha, 'wrapped aura should animate smoothly over time');

  const pre = computeCalloutSheenState(0.02);
  const mid = computeCalloutSheenState(0.26);
  const post = computeCalloutSheenState(0.6);
  const nanSheen = computeCalloutSheenState(Number.NaN);
  assert.equal(pre.active, false);
  assert.equal(mid.active, true);
  assert.ok(mid.alpha > 0.4 && mid.progress > 0.35 && mid.progress < 0.65);
  assert.equal(post.active, false);
  assert.equal(nanSheen.active, false);
});

test('objects flying from top panel cap at 3, emit zero trails, and jump along a parabolic gravity arc', () => {
  assert.equal(MAX_TOP_PANEL_FLYERS, 3);

  // 1. Sugar Crush flight plan caps top-panel objects at 3 even with 8 remaining moves
  const manyTargets = Array.from({ length: 8 }, (_, i) => ({
    row: i % 8,
    col: (i * 2) % 8,
    x: 160 + ((i * 2) % 8) * 56,
    y: 180 + (i % 8) * 56,
  }));
  const cappedPlan = computeSugarCrushFlightPlan(8, 420, 56, manyTargets, 56);
  assert.equal(cappedPlan.items.length, 3, 'Sugar Crush must cap top-panel jumpers at 3');

  // 2. GameVfxState enforces max 3 active top-panel flyers across both spawn helpers
  const capVfx = new GameVfxState();
  for (let i = 0; i < 6; i++) {
    capVfx.spawnPanelToBoardFlyer(320, 56, i % 6, i % 6, TEST_METRICS, 'red', 'striped-h', {
      duration: 0.6,
      index: i,
      total: 6,
    });
  }
  assert.equal(capVfx.flyers.length, 3, 'spawnPanelToBoardFlyer must cap active top-panel flyers at 3');

  capVfx.spawnMoveBonusFlyer(320, 56, 300, -60, 260, 320, 'blue', 'striped-v', 56, 0.72);
  assert.equal(capVfx.flyers.length, 3, 'spawnMoveBonusFlyer must respect the 3 top-panel flyer cap');

  // Bottom-panel booster launch is unaffected by the top-panel cap
  capVfx.spawnPanelToBoardFlyer(320, 740, 2, 3, TEST_METRICS, 'purple', 'color-bomb', { duration: 0.44 });
  assert.equal(capVfx.flyers.length, 4, 'bottom-dock booster launch should not be blocked by top-panel cap');

  // 3. Top-panel parabolic jump kinematics: leaps upward above fromY, constant gravity, zero trail, jump squash-and-stretch
  const fromX = 420;
  const fromY = 64;
  const toX = 240;
  const toY = 360;
  const arc = computePanelToBoardArcControl(fromX, fromY, toX, toY, 56, 0, 3);
  assert.ok(arc.ctrlY < fromY, 'top-panel jump control point must be strictly above fromY');
  assert.ok(Math.abs(arc.ctrlX - (fromX + toX) * 0.5) < 1e-6, 'horizontal jump carry should be straight/ballistic');

  const samples = [0, 0.14, 0.25, 0.42, 0.5, 0.75, 0.98, 1].map((u) =>
    computePanelToBoardFlightState(u, fromX, fromY, arc.ctrlX, arc.ctrlY, toX, toY, 56),
  );
  for (const s of samples) {
    assert.equal(s.trailAlpha, 0, 'top-panel jumpers must have zero trailAlpha at all times');
    assert.equal(s.glowIntensity, 0, 'top-panel jumpers must not emit trailing head glow');
  }

  const [p0, pTakeoff, pPeak, pApexScale, pMid, , pTouch, pEnd] = samples;
  assert.ok(pPeak.y < fromY, `top-panel object must visibly jump UP above panel (y=${pPeak.y}, fromY=${fromY})`);
  assert.ok(pPeak.y >= 10, `top-panel jump peak must stay cleanly inside viewport (y=${pPeak.y})`);
  assert.ok(p0.y - 2 * pMid.y + pEnd.y > 0, 'jump vertical trajectory must have positive downward gravity curvature');
  assert.ok(Math.abs(pMid.x - (fromX + toX) * 0.5) < 0.01, 'horizontal position advances linearly under jump momentum');
  assert.ok(pTakeoff.scaleY > pTakeoff.scaleX, 'takeoff should stretch vertically like a springy jump');
  assert.ok(pApexScale.baseScale > 1.2, 'mid-jump apex should swell for 3D jump height readability');
  assert.ok(pTouch.scaleX > pTouch.scaleY, 'touchdown should squash horizontally right before impact');
  assert.equal(pEnd.alpha, 1);
  assert.ok(Math.abs(pEnd.baseScale - 1) < 0.01 && Math.abs(pEnd.x - toX) < 0.01 && Math.abs(pEnd.y - toY) < 0.01);

  // 4. Mid-air rendering of top-panel jumper emits ZERO trail strokes/fills (identical counts for full vs off particles)
  const renderVfx = new GameVfxState();
  renderVfx.spawnMoveBonusFlyer(fromX, fromY, arc.ctrlX, arc.ctrlY, toX, toY, 'red', 'striped-h', 56, 0.72);
  // Advance to u = 0.25 (after 0.16 takeoff ring and before 0.34 landing reticle)
  renderVfx.flyers[0].life = 0.72 * 0.25;

  renderVfx.particleLevel = 'full';
  const fullRun = makeMockCtx();
  renderFlyerOverlay(fullRun.ctx, 1280, 800, renderVfx);

  renderVfx.particleLevel = 'off';
  const offRun = makeMockCtx();
  renderFlyerOverlay(offRun.ctx, 1280, 800, renderVfx);

  assert.equal(fullRun.counts.nanArgs, 0);
  assert.equal(
    fullRun.counts.fills,
    offRun.counts.fills,
    'mid-air top-panel jumper must not draw any trail ribbons or stardust fills',
  );
  assert.equal(
    fullRun.counts.strokes,
    offRun.counts.strokes,
    'mid-air top-panel jumper must not draw any trail strokes',
  );
});

test('lightning bolt renders additive bloom, straight-edged HSL strokes, and zero dark outlines', () => {
  // 1. Default bolts match lightning-boltxxx defaults (rainbow: true when no color passed, false when color provided)
  const defaultBolt = createLightningBolt(100, 120, 340, 300, {
    flyDuration: 0.28,
    flyElapsed: 0.35,
    duration: 0.9,
    life: 0.65,
    maxLife: 0.9,
    seed: 5.4,
  });
  assert.equal(defaultBolt.rainbow, true, 'createLightningBolt should default to rainbow: true when no color is specified');
  assert.equal(defaultBolt.color, '#00f5ff');

  const coloredBolt = createLightningBolt(100, 120, 340, 300, { color: '#38bdf8' });
  assert.equal(coloredBolt.rainbow, false, 'createLightningBolt should default to rainbow: false when color is specified');
  assert.equal(coloredBolt.color, '#38bdf8');

  const rainbowBolt = createLightningBolt(100, 120, 340, 300, {
    flyDuration: 0.28,
    flyElapsed: 0.35,
    duration: 0.9,
    life: 0.65,
    maxLife: 0.9,
    rainbow: true,
    hueOffset: 45,
    seed: 5.4,
  });
  assert.equal(rainbowBolt.rainbow, true);

  // 2. drawLightningBolt traces smooth quadratic neon curves, adds its bloom, and has no miter joins
  const { ctx, counts } = makeMockCtx();
  const seenStrokeStrings: string[] = [];
  const seenComposites: string[] = [];
  let lineSegments = 0;
  let miterJoins = 0;
  const spyCtx = new Proxy(ctx as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (prop === 'lineTo') {
        return (...args: unknown[]) => {
          lineSegments += 1;
          return (target.lineTo as (...a: unknown[]) => unknown)(...args);
        };
      }
      return target[prop as string];
    },
    set(target, prop, value) {
      if (prop === 'strokeStyle' && typeof value === 'string') {
        seenStrokeStrings.push(value);
      }
      if (prop === 'globalCompositeOperation' && typeof value === 'string') {
        seenComposites.push(value);
      }
      if (prop === 'lineJoin' && value === 'miter') {
        miterJoins += 1;
      }
      target[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  drawLightningBolt(spyCtx, rainbowBolt, 640);

  assert.equal(counts.nanArgs, 0, 'rainbow neon lightning draw must stay 100% NaN-free');
  assert.ok(lineSegments > 0, `expected jagged lightning polyline segments, got ${lineSegments}`);
  assert.equal(miterJoins, 0, 'lightning must never use sharp miter lineJoins');
  assert.ok(seenComposites.includes('lighter'), 'drawLightningBolt should use additive lighter composite operation');
  assert.ok(
    seenStrokeStrings.some((s) => s.startsWith('hsl(')),
    'rainbow neon lightning should emit vivid hsl() spectrum filament strokes',
  );
  assert.ok(
    seenStrokeStrings.includes('#ffffff'),
    'neon lightning core stroke should be crisp white #ffffff',
  );
});

test('computeCrispElectricArc keeps endpoints pinned, offsets bounded, and NaN inputs safe', () => {
  const geom = buildElectricBoltPath(40, 80, 320, 220, 0.85, 56, 5.4, 1);
  const snap = computeCrispElectricArc(geom.main, 0.85, 5.4, 9);
  assert.equal(snap.length, geom.main.length);
  assert.deepEqual(snap[0], geom.main[0]);
  assert.deepEqual(snap[snap.length - 1], geom.main[geom.main.length - 1]);
  for (let i = 0; i < geom.main.length; i++) {
    const dev = Math.hypot(snap[i].x - geom.main[i].x, snap[i].y - geom.main[i].y);
    assert.ok(Number.isFinite(dev) && dev <= 9.01, `crisp snap offset ${dev} exceeded 9px bound`);
  }
  const nanSnap = computeCrispElectricArc(geom.main, Number.NaN, Number.NaN, Number.NaN);
  assert.ok(nanSnap.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
  assert.deepEqual(computeCrispElectricArc([], 0, 1, 8), []);
});

test('Color Bomb lightning bolts use LightningNeon (1.0x thickness) without affecting global or Magic Wand bolts', () => {
  assert.equal(COLOR_BOMB_LIGHTNING_THICKNESS_SCALE, 1.0);
  assert.equal(LIGHTNING_BOLT_THICKNESS_SCALE, 0.6);

  const cbVfx = new GameVfxState();
  cbVfx.ingestEffects(
    [{ type: 'lightning', row: 3, col: 3, color: 'blue', targets: [{ row: 0, col: 0 }, { row: 6, col: 6 }], source: 'color-bomb' }],
    TEST_METRICS,
    0,
  );
  assert.equal(cbVfx.lightnings[0].thicknessScale, 1.0);
  assert.equal(cbVfx.lightnings[0].source, 'color-bomb');

  const cbCharged = new GameVfxState();
  cbCharged.spawnChargedLightning(
    { row: 3, col: 3 },
    [{ row: 0, col: 0 }, { row: 6, col: 6 }],
    TEST_METRICS,
    0.5,
    1.0,
    'blue',
    COLOR_BOMB_LIGHTNING_THICKNESS_SCALE,
    'color-bomb',
  );
  assert.equal(cbCharged.lightnings[0].source, 'color-bomb');
  assert.equal(cbCharged.lightnings[0].thicknessScale, 1.0);

  const wandVfx = new GameVfxState();
  wandVfx.spawnChargedLightning({ row: 3, col: 3 }, [{ row: 0, col: 0 }, { row: 6, col: 6 }], TEST_METRICS, 0.5, 1.0);
  assert.equal(wandVfx.lightnings[0].thicknessScale, 1);
  assert.equal(wandVfx.lightnings[0].source, undefined);

  const measureStrokeRatios = (vfx: GameVfxState): { maxW: number; compositeModes: string[] } => {
    const { ctx } = makeMockCtx();
    let maxW = 0;
    const compositeModes: string[] = [];
    const spyCtx = new Proxy(ctx as unknown as Record<string, unknown>, {
      get(target, prop) {
        return target[prop as string];
      },
      set(target, prop, value) {
        if (prop === 'lineWidth' && typeof value === 'number' && value > maxW) {
          maxW = value;
        }
        if (prop === 'globalCompositeOperation' && typeof value === 'string') {
          compositeModes.push(value);
        }
        target[prop as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    vfx.time = 0.25;
    vfx.lightnings[0].life = 0.25;
    renderRoyalEffects(spyCtx, vfx, TEST_METRICS, CANDY_PALETTE);
    return { maxW, compositeModes };
  };

  cbVfx.lightnings[0].seed = 12.3;
  wandVfx.lightnings[0].seed = 12.3;
  const cbStats = measureStrokeRatios(cbVfx);
  const wandStats = measureStrokeRatios(wandVfx);
  assert.ok(cbStats.maxW > 5 && cbStats.maxW < TEST_METRICS.cellSize * 0.3, `expected a bolt much slimmer than a candy, got ${cbStats.maxW.toFixed(2)}`);
  assert.ok(Math.abs(cbStats.maxW - wandStats.maxW) < 4, `expected Color Bomb (${cbStats.maxW.toFixed(2)}) and Magic Wand (${wandStats.maxW.toFixed(2)}) to share stroke widths`);
  assert.ok(cbStats.compositeModes.includes('lighter'), 'Color Bomb lightning uses additive lighter neon glow');
  assert.ok(wandStats.compositeModes.includes('lighter'), 'Magic Wand lightning uses additive lighter neon glow');
});

test('Color Bomb LightningNeon stroke ratios, parabolic arc, flight & impact geometry stay exact and NaN-safe', () => {
  const { ctx: ratioCtx } = makeMockCtx();
  const lineWidths: number[] = [];
  const alphas: number[] = [];
  let curLw = 0;
  let curAlpha = 1;
  const ratioSpy = new Proxy(ratioCtx as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (prop === 'stroke') {
        return () => {
          lineWidths.push(curLw);
          alphas.push(curAlpha);
        };
      }
      return target[prop as string];
    },
    set(target, prop, value) {
      if (prop === 'lineWidth' && typeof value === 'number') curLw = value;
      if (prop === 'globalAlpha' && typeof value === 'number') curAlpha = value;
      target[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  const pts = [
    { x: 20, y: 40 },
    { x: 100, y: 80 },
    { x: 220, y: 120 },
  ];
  strokeNeonElectricBolt(ratioSpy, pts, '#00f5ff', '#99f6ff', 0, 4, 1, 0);
  assert.equal(lineWidths.length, 4);
  assert.ok(Math.abs(lineWidths[0] / lineWidths[1] - 3.6 / 1.95) < 0.02);
  assert.ok(Math.abs(lineWidths[1] / lineWidths[2] - 1.95 / 1.05) < 0.02);
  assert.ok(Math.abs(lineWidths[2] / lineWidths[3] - 1.05 / 0.42) < 0.02);
  assert.ok(Math.abs(alphas[0] - 0.15) < 0.01);
  assert.ok(Math.abs(alphas[1] - 0.46) < 0.01);
  assert.ok(Math.abs(alphas[2] - 0.8) < 0.01);
  assert.ok(Math.abs(alphas[3] - 0.98) < 0.01);

  const nanGeom = buildNeonElectricBoltPath(Number.NaN, 0, 200, 100, Number.NaN, Number.NaN, Number.NaN);
  assert.ok(nanGeom.main.length >= 2 && nanGeom.main.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));

  // Verify both mid-flight and post-impact render cleanly with zero NaN and bounded coordinates
  const flightBolt = createNeonLightningBolt(200, 300, 360, 180, {
    flyDuration: 0.3,
    flyElapsed: 0.14,
    duration: 0.88,
    life: 0.74,
    maxLife: 0.88,
    seed: 5.5,
  });
  const impactBolt = createNeonLightningBolt(200, 300, 360, 180, {
    flyDuration: 0.3,
    flyElapsed: 0.45,
    duration: 0.88,
    life: 0.43,
    maxLife: 0.88,
    seed: 5.5,
  });
  const { ctx, counts } = makeMockCtx();
  const coords: Array<{ x: number; y: number }> = [];
  const boundsSpy = new Proxy(ctx as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (prop === 'moveTo' || prop === 'lineTo') {
        return (x: number, y: number) => {
          coords.push({ x, y });
          return (target[prop] as (a: number, b: number) => unknown)(x, y);
        };
      }
      if (prop === 'quadraticCurveTo') {
        return (cx: number, cy: number, x: number, y: number) => {
          coords.push({ x: cx, y: cy }, { x, y });
          return (target[prop] as (a: number, b: number, c: number, d: number) => unknown)(cx, cy, x, y);
        };
      }
      return target[prop as string];
    },
  }) as unknown as CanvasRenderingContext2D;

  drawNeonLightningBolt(boundsSpy, flightBolt, 200);
  drawNeonLightningBolt(boundsSpy, impactBolt, 600);
  assert.equal(counts.nanArgs, 0, 'LightningNeon flight and impact must emit zero NaN args');
  assert.ok(coords.length > 20);
  for (const pt of coords) {
    assert.ok(
      pt.x >= -20 && pt.x <= 540 && pt.y >= -20 && pt.y <= 480,
      `neon lightning coordinate (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) escaped bolt bounding box`,
    );
  }

  // Verify zigzag geometry: pinned endpoints, alternating perpendicular sides, and knee-anchored branches
  const zz = buildNeonElectricBoltPath(100, 300, 360, 120, 0.25, 56, 7.2, 1, true);
  assert.ok(zz.main.length >= 6 && zz.main.length <= 12, `expected 6..12 zigzag points, got ${zz.main.length}`);
  assert.deepEqual(zz.main[0], { x: 100, y: 300 });
  assert.deepEqual(zz.main[zz.main.length - 1], { x: 360, y: 120 });
  const zdx = 260;
  const zdy = -180;
  const zLen = Math.hypot(zdx, zdy);
  const zpx = -zdy / zLen;
  const zpy = zdx / zLen;
  const signedOffs = zz.main.slice(1, -1).map((p) => (p.x - 100) * zpx + (p.y - 300) * zpy);
  let signFlips = 0;
  for (let i = 1; i < signedOffs.length; i++) {
    if (signedOffs[i] * signedOffs[i - 1] < 0) signFlips++;
  }
  assert.equal(signFlips, signedOffs.length - 1, `expected every interior vertex to alternate zigzag side, got offsets ${signedOffs.map((v) => v.toFixed(1)).join(', ')}`);
  assert.ok(signedOffs.every((v) => Math.abs(v) > 6), 'zigzag deflections should be clearly visible');
  assert.ok(zz.branches.length >= 1, 'expected angular side branches');
  for (const br of zz.branches) {
    assert.ok(
      zz.main.some((mp) => Math.hypot(mp.x - br[0].x, mp.y - br[0].y) < 0.01),
      'branch origin must attach directly to a zigzag vertex',
    );
  }

  // Smooth continuous motion: a tiny time step shifts vertices smoothly without stepped snapping
  const zzNext = buildNeonElectricBoltPath(100, 300, 360, 120, 0.25 + 1 / 60, 56, 7.2, 1, true);
  assert.equal(zzNext.main.length, zz.main.length);
  for (let i = 1; i < zz.main.length - 1; i++) {
    const shift = Math.hypot(zzNext.main[i].x - zz.main[i].x, zzNext.main[i].y - zz.main[i].y);
    assert.ok(shift > 0.01 && shift < 6, `expected smooth frame-to-frame shift (0.01..6px), got ${shift.toFixed(2)}px`);
  }

  // Arc-length flight slicing: midpoint on unequal segments lands at true 50% path length
  const unequal = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 110, y: 0 },
  ];
  const mid = sliceNeonPolylineToProgress(unequal, 0.5);
  assert.ok(mid.tip && Math.abs(mid.tip.x - 55) < 0.01 && Math.abs(mid.tip.y) < 0.01, `expected arc-length midpoint x=55, got ${mid.tip?.x}`);
});

test('replaced neon lightning stroke ratios and bounded path geometry stay exact and NaN-safe', () => {
  // 1. strokeElectricBolt emits the neon engine's 3.1x / 1.48x / 0.56x passes
  const { ctx: ratioCtx } = makeMockCtx();
  const lineWidths: number[] = [];
  const alphas: number[] = [];
  let curLw = 0;
  let curAlpha = 1;
  const ratioSpy = new Proxy(ratioCtx as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (prop === 'stroke') {
        return () => {
          lineWidths.push(curLw);
          alphas.push(curAlpha);
        };
      }
      return target[prop as string];
    },
    set(target, prop, value) {
      if (prop === 'lineWidth' && typeof value === 'number') curLw = value;
      if (prop === 'globalAlpha' && typeof value === 'number') curAlpha = value;
      target[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  const pts = [
    { x: 20, y: 40 },
    { x: 100, y: 80 },
    { x: 220, y: 120 },
  ];
  strokeElectricBolt(ratioSpy, pts, '#00f5ff', '#99f6ff', 0, 4, 1, 0);
  assert.equal(lineWidths.length, 6);
  assert.ok(Math.abs(lineWidths[0] / lineWidths[1] - 5 / 3.6) < 0.02);
  assert.ok(Math.abs(lineWidths[1] / lineWidths[2] - 3.6 / 2.4) < 0.02);
  assert.ok(Math.abs(lineWidths[2] / lineWidths[3] - 2.4 / 1.6) < 0.02);
  assert.ok(Math.abs(lineWidths[3] / lineWidths[4] - 1.6 / 0.95) < 0.02);
  assert.ok(Math.abs(lineWidths[4] / lineWidths[5] - 0.95 / 0.5) < 0.02);
  assert.ok(Math.abs(alphas[0] - 0.07) < 0.01);
  assert.ok(Math.abs(alphas[1] - 0.13) < 0.01);
  assert.ok(Math.abs(alphas[2] - 0.24) < 0.01);
  assert.ok(Math.abs(alphas[3] - 0.5) < 0.01);
  assert.ok(Math.abs(alphas[4] - 0.85) < 0.01);
  assert.ok(Math.abs(alphas[5] - 1.0) < 0.01);

  // 2. Every path coordinate emitted by drawLightningBolt stays cleanly bounded near [startPt, endPt]
  const bolt = createLightningBolt(200, 300, 360, 180, {
    flyDuration: 0.3,
    flyElapsed: 0.5,
    duration: 1.0,
    life: 0.5,
    maxLife: 1.0,
    seed: 5.5,
  });
  const coords: Array<{ x: number; y: number }> = [];
  const { ctx } = makeMockCtx();
  const boundsSpy = new Proxy(ctx as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (prop === 'moveTo' || prop === 'lineTo') {
        return (x: number, y: number) => {
          coords.push({ x, y });
          return (target[prop] as (a: number, b: number) => unknown)(x, y);
        };
      }
      if (prop === 'quadraticCurveTo') {
        return (cx: number, cy: number, x: number, y: number) => {
          coords.push({ x: cx, y: cy }, { x, y });
          return (target[prop] as (a: number, b: number, c: number, d: number) => unknown)(cx, cy, x, y);
        };
      }
      return target[prop as string];
    },
  }) as unknown as CanvasRenderingContext2D;
  drawLightningBolt(boundsSpy, bolt, 600);
  assert.ok(coords.length > 20);
  for (const pt of coords) {
    assert.ok(
      pt.x >= -20 && pt.x <= 540 && pt.y >= -20 && pt.y <= 480,
      `lightning coordinate (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) escaped bolt bounding box`,
    );
  }
});

test('striped chevron ribbons, pinch dissolve, and H+V cross intersections stay bounded, NaN-safe, and render cleanly', () => {
  // 1. Chevron ribbons: short arm returns [], active arm stays strictly bounded and NaN-safe
  assert.deepEqual(computeStripedChevronRibbons(8, 56, 0.25, 1.0), []);
  const ribbons = computeStripedChevronRibbons(240, 56, 0.22, 1.4);
  assert.ok(ribbons.length >= 2, 'active beam arm should emit scrolling candy-stripe chevron ribbons');
  for (const r of ribbons) {
    assert.ok(r.distPx >= -r.bandWidth && r.distPx <= 240 + r.bandWidth, `ribbon distPx ${r.distPx} out of arm bounds`);
    assert.ok(r.t >= 0 && r.t <= 1, `ribbon t ${r.t} out of [0,1]`);
    assert.ok(r.bandWidth > 0 && typeof r.isPrimary === 'boolean');
    assert.ok(r.alpha > 0 && r.alpha <= 1);
  }
  const nanRibbons = computeStripedChevronRibbons(Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.deepEqual(nanRibbons, []);

  // 2. Pinch dissolve: three-stage envelope (ignition swell -> active lance -> pinched snap dissolve)
  const early = computeStripedPinchDissolve(0.0);
  const peak = computeStripedPinchDissolve(0.12);
  const sustain = computeStripedPinchDissolve(0.35);
  const late = computeStripedPinchDissolve(0.88);
  const end = computeStripedPinchDissolve(1.0);
  assert.ok(peak.corridorPinch >= early.corridorPinch, 'ignition swells corridor width');
  assert.ok(sustain.corePinch > late.corePinch, 'dissolve pinches core filament narrower over time');
  assert.ok(peak.sheathAlpha >= late.sheathAlpha && end.sheathAlpha === 0, 'sheath fades cleanly to 0 at end');
  assert.ok(end.corridorPinch <= 0.12 && end.corePinch <= 0.08, 'beam collapses cleanly instead of staying wide');
  assert.equal(peak.snapPhase, 0);
  assert.equal(end.snapPhase, 1);
  const nanPd = computeStripedPinchDissolve(Number.NaN);
  assert.ok(
    Number.isFinite(nanPd.corridorPinch) &&
      Number.isFinite(nanPd.corePinch) &&
      Number.isFinite(nanPd.ribbonAlpha) &&
      Number.isFinite(nanPd.sheathAlpha) &&
      Number.isFinite(nanPd.snapPhase),
  );

  // 3. Cross intersections: pair simultaneous H+V beams sharing (row, col), skip unpaired/duplicates
  const crosses = computeStripedCrossIntersections([
    { row: 3, col: 4, orientation: 'h' },
    { row: 3, col: 4, orientation: 'v' },
    { row: 3, col: 4, orientation: 'v' },
    { row: 1, col: 2, orientation: 'h' },
    { row: 5, col: 6, orientation: 'v' },
  ]);
  assert.equal(crosses.length, 1);
  assert.equal(crosses[0].row, 3);
  assert.equal(crosses[0].col, 4);
  assert.equal(crosses[0].hIndex, 0);
  assert.equal(crosses[0].vIndex, 1);

  assert.deepEqual(
    computeStripedCrossIntersections([
      { row: 2, col: 2, orientation: 'h' },
      { row: 2, col: 3, orientation: 'v' },
    ]),
    [],
  );

  // 4. Simultaneous H+V striped cross renders across both striped and overlay layers with zero NaN
  const vfx = new GameVfxState();
  vfx.ingestEffects(
    [
      { type: 'laser-h', row: 3, col: 4, color: 'blue' },
      { type: 'laser-v', row: 3, col: 4, color: 'orange' },
    ],
    TEST_METRICS,
    TEST_METRICS.cellSize,
  );
  vfx.step(0.12, TEST_METRICS);
  const { ctx: baseCtx, counts: baseCounts } = makeMockCtx();
  renderRoyalEffects(baseCtx, vfx, TEST_METRICS, CANDY_PALETTE, 'striped');
  assert.ok(baseCounts.fills >= 20 && baseCounts.strokes >= 30, 'striped cross base layer should draw rich geometry');
  assert.equal(baseCounts.nanArgs, 0);

  const { ctx: overCtx, counts: overCounts } = makeMockCtx();
  renderRoyalEffects(overCtx, vfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
  assert.equal(overCounts.fills, 0, 'striped effects must stay behind items and emit zero fills in overlay layer');
  assert.equal(overCounts.strokes, 0, 'striped effects must stay behind items and emit zero strokes in overlay layer');
  assert.equal(overCounts.nanArgs, 0);

  // 5. Twin liquid-sugar comet projectile kinematics & sequential tile slice flashes
  const projStart = computeStripedProjectileState(0);
  const projMid = computeStripedProjectileState(0.16);
  const projArrived = computeStripedProjectileState(0.36);
  const projGone = computeStripedProjectileState(0.5);
  assert.equal(projStart.progress, 0);
  assert.equal(projStart.visible, true);
  assert.ok(projMid.progress > 0.5 && projMid.progress < 1, 'comet head travels smoothly across lane');
  assert.equal(projMid.headAlpha, 1);
  assert.ok(projMid.bowShockAlpha > 0.5);
  assert.equal(projArrived.progress, 1);
  assert.equal(projGone.visible, false);
  const projNan = computeStripedProjectileState(Number.NaN);
  assert.ok(
    Number.isFinite(projNan.progress) &&
      Number.isFinite(projNan.headScale) &&
      Number.isFinite(projNan.headAlpha) &&
      Number.isFinite(projNan.bowShockAlpha),
  );

  const slicesEarly = computeStripedSliceFlashes(3, 8, 0, 7, projMid.progress, 0.16);
  assert.ok(slicesEarly.length > 0, 'tiles behind the racing comet head should emit slice flashes');
  assert.ok(slicesEarly.every((s) => s.cellIndex !== 3 && s.alpha > 0 && s.alpha <= 1 && s.cutHalfRatio > 0));
  assert.deepEqual(computeStripedSliceFlashes(3, 8, 0, 7, 1, 0.75), []);
  const slicesNan = computeStripedSliceFlashes(Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.ok(slicesNan.every((s) => Number.isFinite(s.alpha) && Number.isFinite(s.cutHalfRatio)));

  // Multi-phase behind-items striped render (launch, mid-travel with helix & comet heads, late pinch dissolve)
  for (const stepDt of [0.04, 0.12, 0.34]) {
    const phaseVfx = new GameVfxState();
    phaseVfx.ingestEffects([{ type: 'laser-h', row: 3, col: 3, color: 'red' }], TEST_METRICS, TEST_METRICS.cellSize);
    phaseVfx.step(stepDt, TEST_METRICS);
    const { ctx: pCtx, counts: pCounts } = makeMockCtx();
    renderRoyalEffects(pCtx, phaseVfx, TEST_METRICS, CANDY_PALETTE, 'striped');
    assert.equal(pCounts.nanArgs, 0);
    assert.ok(pCounts.fills > 4 && pCounts.strokes > 4, `striped behind-items frame at dt=${stepDt} should draw helix/head`);
    const { ctx: oCtx, counts: oCounts } = makeMockCtx();
    renderRoyalEffects(oCtx, phaseVfx, TEST_METRICS, CANDY_PALETTE, 'overlay');
    assert.equal(oCounts.fills, 0);
    assert.equal(oCounts.strokes, 0);
  }
});

test('items struck by striped effects wait 0.2s after striped launch before exploding in an outward ripple', () => {
  assert.equal(STRIPED_ITEM_EXPLOSION_DELAY, 0.2);
  assert.equal(STRIPED_CELL_RIPPLE_DELAY, 0.018);
  assert.equal(STRIPED_MAX_RIPPLE_DELAY, 0.09);

  const lasers = [
    { orientation: 'h' as const, row: 3, col: 4 },
    { orientation: 'v' as const, row: 3, col: 4 },
  ];
  assert.ok(Math.abs(computeStripedItemExplosionDelay(3, 4, lasers) - 0.2) < 1e-6);
  assert.ok(Math.abs(computeStripedItemExplosionDelay(3, 3, lasers) - 0.218) < 1e-6);
  assert.ok(Math.abs(computeStripedItemExplosionDelay(3, 1, lasers) - 0.254) < 1e-6);
  assert.ok(Math.abs(computeStripedItemExplosionDelay(6, 4, lasers) - 0.254) < 1e-6);
  assert.ok(
    Math.abs(
      computeStripedItemExplosionDelay(3, 12, lasers) -
        (STRIPED_ITEM_EXPLOSION_DELAY + STRIPED_MAX_RIPPLE_DELAY),
    ) < 1e-6,
  );
  assert.equal(computeStripedItemExplosionDelay(1, 1, lasers), 0);
  assert.equal(computeStripedItemExplosionDelay(Number.NaN, 4, lasers), 0);

  // Intersecting cross uses the shortest distance to any laser covering the cell
  const crossLasers = [
    { orientation: 'h' as const, row: 3, col: 0 },
    { orientation: 'v' as const, row: 4, col: 5 },
  ];
  assert.ok(Math.abs(computeStripedItemExplosionDelay(3, 5, crossLasers) - 0.218) < 1e-6);

  const vfx = new GameVfxState();
  vfx.particleLevel = 'full';
  const snap = new Map([
    ['3,4', { color: 'red' as const, special: 'striped-h' as const }],
    ['3,1', { color: 'blue' as const, special: 'none' as const }],
    ['1,1', { color: 'yellow' as const, special: 'none' as const }],
  ]);
  vfx.ingestEffects(
    [
      { type: 'clear', row: 3, col: 4, color: 'red' },
      { type: 'clear', row: 3, col: 1, color: 'blue' },
      { type: 'clear', row: 1, col: 1, color: 'yellow' },
      { type: 'obstacle-hit', row: 3, col: 5, damagedObstacle: 'icing', remainingLayers: 0 },
      { type: 'laser-h', row: 3, col: 4, color: 'red' },
    ],
    TEST_METRICS,
    56,
    snap,
  );

  // Striped beam fires immediately while gravity holds through the 0.2s delay + outward ripple
  assert.equal(vfx.lasers.length, 1);
  assert.equal(vfx.lasers[0].life, 0);
  assert.equal(vfx.lasers[0].maxLife, 0.56);
  const expectedHold = STRIPED_ITEM_EXPLOSION_DELAY + STRIPED_MAX_RIPPLE_DELAY;
  assert.ok(
    vfx.hitstop >= expectedHold - 1e-6 && vfx.hitstop < expectedHold + 0.06,
    `expected gravity hold (~${expectedHold}s), got ${vfx.hitstop}`,
  );

  // Origin candy waits 0.2s; dist=3 candy waits 0.254s; unrelated explodes at 0
  const originPop = vfx.poppingCandies.find((p) => p.color === 'red');
  const struckPop = vfx.poppingCandies.find((p) => p.color === 'blue');
  const normalPop = vfx.poppingCandies.find((p) => p.color === 'yellow');
  assert.ok(originPop && Math.abs(originPop.life - -0.2) < 1e-6);
  assert.ok(struckPop && Math.abs(struckPop.life - -0.254) < 1e-6);
  assert.ok(normalPop && normalPop.life === 0);

  const struckSplash = vfx.juiceSplashes.find((s) => s.color === CANDY_PALETTE.blue.main);
  assert.ok(struckSplash && Math.abs(struckSplash.life - -0.254) < 1e-6);

  const struckObs = vfx.obstacleHits.find((h) => h.row === 3 && h.col === 5);
  assert.ok(struckObs && Math.abs(struckObs.life - -0.218) < 1e-6);

  // At t = 0.15s: striped beam is active, but struck items are still held unexploded until 0.2s
  vfx.step(0.15, TEST_METRICS);
  assert.ok(originPop.life < 0, 'origin candy must hold until 0.2s after striped launch');
  assert.ok(struckObs.life < 0, 'adjacent obstacle must hold until 0.218s after striped launch');
  assert.ok(struckPop.life < 0, 'dist=3 candy must hold until 0.254s after striped launch');

  // At t = 0.23s: origin (0.2s) and adjacent obstacle (0.218s) are exploding while dist=3 (0.254s) waits
  vfx.step(0.08, TEST_METRICS);
  assert.ok(originPop.life > 0, 'origin candy must be exploding at t=0.23s');
  assert.ok(struckObs.life > 0, 'adjacent obstacle must be exploding at t=0.23s');
  assert.ok(struckPop.life < 0, 'dist=3 candy has not yet hit 0.254s ripple at t=0.23s');

  // At t = 0.32s: all struck items are actively exploding and gravity hold has released
  vfx.step(0.09, TEST_METRICS);
  assert.ok(struckPop.life > 0, 'dist=3 candy must be exploding at t=0.32s');
  assert.equal(vfx.hitstop, 0);

  // With impactDelay (e.g. Lollipop Hammer wind-up), laser waits for contact and items add 0.2s after launch
  const hammerVfx = new GameVfxState();
  hammerVfx.particleLevel = 'full';
  hammerVfx.impactDelay = 0.2;
  hammerVfx.ingestEffects(
    [
      { type: 'clear', row: 3, col: 4, color: 'red' },
      { type: 'clear', row: 3, col: 2, color: 'blue' },
      { type: 'laser-h', row: 3, col: 4, color: 'red' },
    ],
    TEST_METRICS,
    56,
    snap,
  );
  assert.ok(Math.abs(hammerVfx.lasers[0].life - -0.2) < 1e-6);
  const hammerOriginPop = hammerVfx.poppingCandies.find((p) => p.color === 'red');
  assert.ok(hammerOriginPop && Math.abs(hammerOriginPop.life - -0.4) < 1e-6);
  hammerVfx.step(0.22, TEST_METRICS);
  assert.ok(hammerVfx.lasers[0].life > 0 && hammerOriginPop.life < 0);
  hammerVfx.step(0.22, TEST_METRICS);
  assert.ok(hammerOriginPop.life > 0);
});

test('replaced neon lightning jump-arc flight, slicing, energy dot, and rendering stay accurate and NaN-safe', () => {
  // 1. Flight head progress eases out smoothly and arrives cleanly at t=1
  const mid = computeLightningBoltHeadProgress(0.15, 0.3);
  const done = computeLightningBoltHeadProgress(0.3, 0.3);
  assert.equal(mid.arrived, false);
  assert.ok(mid.progress > 0.5 && mid.progress < 1);
  assert.ok(mid.tipGlow > 1);
  assert.equal(done.arrived, true);
  assert.equal(done.progress, 1);
  assert.equal(done.tipGlow, 0);

  // 2. Parabolic jump offset arches upward at midpoint and anchors at both endpoints
  const startOff = computeLightningJumpOffset(0, 200, 3.1, 1);
  const midOff = computeLightningJumpOffset(0.5, 200, 3.1, 1);
  const endOff = computeLightningJumpOffset(1, 200, 3.1, 1);
  assert.ok(Math.abs(startOff.dy) < 1e-6 && Math.abs(endOff.dy) < 1e-6);
  assert.ok(midOff.dy < -24 && midOff.jumpHeight > 24);

  const tip = computeLightningJumpTip({ x: 100, y: 200 }, { x: 300, y: 200 }, 0.5, 2.5, 1);
  assert.ok(tip.y < 180 && tip.peak > 0.99);

  // 3. Polyline jump arc & progress slicing keep endpoints finite and pinned
  const geom = buildElectricBoltPath(40, 80, 340, 240, 0.9, 56, 6.3, 1);
  const curved = applyJumpArcToPolyline(geom.main, geom.main[0], geom.main[geom.main.length - 1], 6.3, 1);
  assert.equal(curved.length, geom.main.length);
  assert.ok(Math.hypot(curved[0].x - 40, curved[0].y - 80) < 1e-6);
  assert.ok(Math.hypot(curved[curved.length - 1].x - 340, curved[curved.length - 1].y - 240) < 1e-6);

  const sliced = slicePolylineToProgress(curved, 0.5);
  assert.ok(sliced.points.length >= 2 && sliced.tip !== null);
  assert.ok(Number.isFinite(sliced.tip.x) && Number.isFinite(sliced.tip.y));

  // 4. Post-impact traveling orb dot state
  const dot = computeLightningBoltDotState(0.5);
  assert.ok(dot.progress > 0.5 && dot.alpha > 0.4 && dot.radiusScale > 1);

  // 5. NaN safety across helpers
  const nanHead = computeLightningBoltHeadProgress(Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanHead.progress) && Number.isFinite(nanHead.tipGlow));
  const nanOff = computeLightningJumpOffset(Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(nanOff.dx) && Number.isFinite(nanOff.dy));
  assert.deepEqual(slicePolylineToProgress([], Number.NaN), { points: [], tip: null });
});

test('LightningBoltSystem.strike schedules rainbow swelling arcs, fires onHit callbacks, and draws crackling needles', () => {
  const sys = new LightningBoltSystem({ still: false });
  const hits: number[] = [];
  const targets = [
    { x: 60, y: 80 },
    { x: 340, y: 90 },
    { x: 280, y: 360 },
  ];
  sys.strike(200, 200, targets, {
    tileSize: 56,
    flight: 0.4,
    hold: 0.6,
    hue: 30,
    seed: 12,
    onHit: (_t, idx) => hits.push(idx),
  });
  assert.equal(sys.getActiveCount(), 3);
  assert.ok(sys.bolts.every((b) => b.rainbow && b.swell && b.needles === 56));

  const { ctx, counts } = makeMockCtx();
  sys.update(0.15);
  sys.render(ctx, 150);
  assert.equal(counts.nanArgs, 0);

  sys.update(0.35);
  assert.equal(hits.length, 3, 'all 3 strike targets should invoke onHit on impact');
  sys.render(ctx, 500);
  drawNeedles(ctx, sys.bolts[0], 0.5);
  assert.equal(counts.nanArgs, 0);
  assert.ok(counts.strokes > 10, 'strike + needles should emit crisp canvas strokes');

  sys.update(1.5);
  assert.equal(sys.getActiveCount(), 0);
});

test('lightning bolt leading tip flies progressively from start to target during flight before landing', () => {
  const measureMaxReachX = (flyElapsed: number): number => {
    const bolt = createLightningBolt(100, 200, 420, 200, {
      flyDuration: 0.4,
      flyElapsed,
      duration: 1.0,
      life: 1.0 - flyElapsed,
      maxLife: 1.0,
      seed: 4.2,
    });
    const { ctx } = makeMockCtx();
    let maxX = -Infinity;
    const spy = new Proxy(ctx as unknown as Record<string, unknown>, {
      get(target, prop) {
        if (prop === 'moveTo' || prop === 'lineTo') {
          return (x: number, y: number) => {
            if (x > maxX) maxX = x;
            return (target[prop] as (a: number, b: number) => unknown)(x, y);
          };
        }
        if (prop === 'quadraticCurveTo') {
          return (cx: number, cy: number, x: number, y: number) => {
            if (cx > maxX) maxX = cx;
            if (x > maxX) maxX = x;
            return (target[prop] as (a: number, b: number, c: number, d: number) => unknown)(cx, cy, x, y);
          };
        }
        return target[prop as string];
      },
    }) as unknown as CanvasRenderingContext2D;
    drawLightningBolt(spy, bolt, 300);
    return maxX;
  };

  const earlyX = measureMaxReachX(0.06);
  const midX = measureMaxReachX(0.2);
  const landedX = measureMaxReachX(0.45);

  assert.ok(earlyX > 110 && earlyX < 260, `early flight tip should be near origin, got x=${earlyX.toFixed(1)}`);
  assert.ok(midX > earlyX + 40 && midX < 395, `mid-flight tip should advance smoothly without reaching target early, got x=${midX.toFixed(1)}`);
  assert.ok(Math.abs(landedX - 420) < 2, `landed bolt should reach exact target x=420, got x=${landedX.toFixed(1)}`);
});








