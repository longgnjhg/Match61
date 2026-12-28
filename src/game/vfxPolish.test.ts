import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeAmbientSunbeamState,
  computeCascadeAtmosphereEnergy,
  computeChromaticDispersionRings,
  computeFishSplashDroplets,
  computeSpecialPairResonance,
  computeTileCausticRipple,
  computeWedgeTumblePose,
} from './vfxPolish';

test('computeWedgeTumblePose stays bounded, preserves thickness, and glints at grazing angles', () => {
  const idle = computeWedgeTumblePose(-0.05, 0.5, 0, 0);
  assert.equal(idle.edgeGlintAlpha, 0);
  assert.equal(idle.syrupFlashAlpha, 0);

  let minScaleX = 1;
  let maxGlint = 0;
  let earlySyrup = 0;
  let lateSyrup = 1;
  for (let i = 0; i <= 40; i++) {
    const life = (i / 40) * 0.49;
    const pose = computeWedgeTumblePose(life, 0.5, life * 4, 1);
    assert.ok(pose.scaleX >= 0.38 - 1e-6 && pose.scaleX <= 1 + 1e-6);
    assert.ok(pose.scaleY >= 0.76 - 1e-6 && pose.scaleY <= 1 + 1e-6);
    assert.ok(pose.edgeGlintAlpha >= 0 && pose.edgeGlintAlpha <= 1);
    assert.ok(pose.syrupFlashAlpha >= 0 && pose.syrupFlashAlpha <= 1);
    minScaleX = Math.min(minScaleX, pose.scaleX);
    maxGlint = Math.max(maxGlint, pose.edgeGlintAlpha);
    if (i === 1) earlySyrup = pose.syrupFlashAlpha;
    if (i === 35) lateSyrup = pose.syrupFlashAlpha;
  }
  assert.ok(minScaleX < 0.65, 'wedge visibly foreshortens during 3D tumble');
  assert.ok(maxGlint > 0.35, 'wedge catches specular edge glint');
  assert.ok(earlySyrup > 0.7 && lateSyrup === 0, 'syrup flash peaks early and fades cleanly');
});

test('computeTileCausticRipple expands smoothly and respects opacity ceiling', () => {
  const start = computeTileCausticRipple(0.05, 0.25);
  const mid = computeTileCausticRipple(0.4, 0.25);
  const end = computeTileCausticRipple(1.0, 0.25);
  assert.ok(mid.ringRadiusRatio > start.ringRadiusRatio);
  assert.ok(start.causticBloomAlpha <= 0.25);
  assert.ok(mid.secondaryTwinkleAlpha > 0 && mid.secondaryTwinkleAlpha <= 0.25);
  assert.equal(end.ringAlpha, 0);
  assert.equal(end.causticBloomAlpha, 0);
});

test('computeSpecialPairResonance amplifies for color-bomb pairs and stays bounded', () => {
  const normal = computeSpecialPairResonance(1.2, 0.5, false);
  const cb = computeSpecialPairResonance(1.2, 0.5, true);
  assert.equal(normal.active, true);
  assert.equal(cb.active, true);
  assert.ok(normal.alpha > 0.35 && normal.alpha <= 1);
  assert.ok(cb.alpha >= normal.alpha || cb.starScale > normal.starScale);
  assert.ok(normal.beadProgress >= 0.1 && normal.beadProgress <= 0.9);
  assert.equal(computeSpecialPairResonance(Number.NaN, 0).active, false);
});

test('computeFishSplashDroplets produces ballistic crown arc that rises then falls', () => {
  assert.equal(computeFishSplashDroplets(0, 1, 6).length, 0);
  assert.equal(computeFishSplashDroplets(1, 1, 6).length, 0);
  const early = computeFishSplashDroplets(0.2, 2, 6);
  const late = computeFishSplashDroplets(0.85, 2, 6);
  assert.equal(early.length, 6);
  assert.ok(early.every((d) => d.dyRatio < 0), 'droplets launch upward initially');
  assert.ok(late.every((d, i) => d.dyRatio > early[i].dyRatio), 'gravity pulls droplets down');
  assert.ok(late[0].alpha < early[0].alpha, 'droplets fade cleanly over time');
});

test('computeAmbientSunbeamState & computeCascadeAtmosphereEnergy behave smoothly', () => {
  const beam = computeAmbientSunbeamState(3.5, 1);
  assert.ok(beam.alpha > 0.04 && beam.alpha <= 0.13);
  assert.ok(beam.xNorm > 0.5);

  const calm = computeCascadeAtmosphereEnergy(1, false, 2.0);
  assert.equal(calm.energy, 0);
  assert.equal(calm.haloAlpha, 0);

  const chain = computeCascadeAtmosphereEnergy(3, false, 2.0);
  const fever = computeCascadeAtmosphereEnergy(0, true, 2.0);
  assert.ok(chain.energy > 0.4 && chain.haloAlpha > 0.05);
  assert.ok(fever.energy > chain.energy && fever.haloAlpha > chain.haloAlpha);
});

test('computeChromaticDispersionRings separates inner and outer rings cleanly', () => {
  const early = computeChromaticDispersionRings(0.15);
  const late = computeChromaticDispersionRings(0.8);
  assert.ok(early.outerRatio > early.innerRatio);
  assert.ok(late.innerRatio > early.innerRatio);
  assert.ok(early.alpha > late.alpha);
  assert.equal(computeChromaticDispersionRings(1).alpha, 0);
});
