import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BoosterShopModal } from '../components/BoosterShopModal';
import { DailyRewardsModal } from '../components/DailyRewardsModal';
import { LevelMapModal } from '../components/LevelMapModal';
import { LevelStudioModal } from '../components/LevelStudioModal';
import { TitleScreen } from '../components/TitleScreen';
import { createDraftFromTemplate, STUDIO_TEMPLATES } from './levelStudio';
import {
  formatNextStarDelta,
  formatRushNextRankDelta,
  resolveClassicBackdropScene,
} from './hudFormat';

test('resolveClassicBackdropScene maps every Classic world to its dedicated crisp vector landscape', () => {
  assert.equal(resolveClassicBackdropScene('classic', 'sky-caramel'), 'candy-sky');
  assert.equal(resolveClassicBackdropScene('classic', 'lotus-honey'), 'candy-lake-lotus');
  assert.equal(resolveClassicBackdropScene('classic', 'frost-berry'), 'candy-lake-frost');
});

test('resolveClassicBackdropScene delegates non-classic themes to curated art images', () => {
  assert.equal(resolveClassicBackdropScene('neon-pulse', 'frost-berry'), 'art-image');
  assert.equal(resolveClassicBackdropScene('sunlit-citrus', 'lotus-honey'), 'art-image');
  assert.equal(resolveClassicBackdropScene('midnight-velvet', 'sky-caramel'), 'art-image');
});

test('formatNextStarDelta keeps standard and high-tier star thresholds compact and non-truncating', () => {
  assert.equal(formatNextStarDelta(null, 0), '3★ Max');
  assert.equal(formatNextStarDelta(1, 29000), '1★ +29,000');
  assert.equal(formatNextStarDelta(2, 0), '2★ +0');
  assert.equal(formatNextStarDelta(3, 125000), '3★ +125k');
  assert.equal(formatNextStarDelta(3, 1500000), '3★ +1.5M');
});

test('formatRushNextRankDelta formats Rush next-rank badges cleanly', () => {
  assert.equal(formatRushNextRankDelta(null, 0), 'Prism Max');
  assert.equal(formatRushNextRankDelta('Ruby Tier', 4500), 'Ruby +4,500');
  assert.equal(formatRushNextRankDelta('Prism Crown', 142000), 'Prism +142k');
});

test('DailyRewardsModal highlights Day 7 Grand Crest Chest with gilded Grand Prize treatment', () => {
  const html = renderToStaticMarkup(
    React.createElement(DailyRewardsModal, {
      lastClaimDate: '',
      dailyStreak: 0,
      coins: 500,
      onClaim: () => null,
      onClaimQuest: () => null,
      onClaimMasterChest: () => false,
      onOpenShop: () => {},
      onClose: () => {},
    }),
  );
  assert.ok(html.includes('data-testid="daily-grand-badge"'));
  assert.ok(html.includes('Grand Prize'));
  assert.ok(html.includes('border-amber-400/55'));
});

test('LevelStudioModal unclips desktop starters and packs brushes into a 6-column desktop grid', () => {
  const html = renderToStaticMarkup(
    React.createElement(LevelStudioModal, {
      initialDraft: createDraftFromTemplate(STUDIO_TEMPLATES[0]),
      savedLevels: [],
      visualTheme: 'classic',
      onSaveDraft: () => {},
      onDeleteSaved: () => {},
      onPlayDraft: () => {},
      onClose: () => {},
    }),
  );
  assert.ok(html.includes('sm:flex-wrap sm:overflow-visible sm:pr-0 sm:pb-0 sm:[mask-image:none]'));
  assert.ok(html.includes('grid-cols-4 gap-1 sm:grid-cols-6 lg:grid-cols-6'));
});

test('BoosterShopModal keeps horizontal Royal Crest Bundle and compact card spacing', () => {
  const html = renderToStaticMarkup(
    React.createElement(BoosterShopModal, {
      coins: 200,
      boosters: { hammer: 1, colorBomb: 1, stripeBrush: 1, shuffle: 1, magicWand: 1, candyUfo: 1 },
      visualTheme: 'classic',
      onBuyItem: () => null,
      onSpinWheel: () => null,
      onOpenDaily: () => {},
      onClose: () => {},
    }),
  );
  assert.ok(html.includes('sm:flex-row sm:items-center'));
  assert.ok(html.includes('min-h-[32px]'));
});

test('LevelMapModal uses compact desktop chapter chips and distinct spotlight CTA hierarchy', () => {
  const html = renderToStaticMarkup(
    React.createElement(LevelMapModal, {
      highestLevel: 1,
      currentLevelId: 1,
      levelStars: {},
      totalStars: 0,
      claimedStarChests: [],
      onSelectLevel: () => {},
      onStartDailyChallenge: () => {},
      onStartRush: () => {},
      onOpenStudio: () => {},
      onClaimStarChest: () => null,
      onClose: () => {},
    }),
  );
  assert.ok(html.includes('sm:pointer-fine:min-h-[28px] sm:px-1.5 sm:py-0.5 sm:text-[10.5px]'));
  assert.ok(html.includes('bg-emerald-500/18 text-emerald-100'));
  // The map repeats its stars and padlocks hundreds of times: built from parts, they made it slow to open
  const elements = html.match(/<[a-z]/gi)?.length ?? 0;
  assert.ok(elements < 5000, `the Level Map is ${elements} elements`);
});

test('TitleScreen surfaces Enter Play in desktop shortcut hint', () => {
  const html = renderToStaticMarkup(
    React.createElement(TitleScreen, {
      currentLevel: 1,
      totalStars: 0,
      coins: 100,
      winStreak: 0,
      visualTheme: 'classic',
      dailyClaimable: true,
      claimableChestsCount: 0,
      claimableTrophiesCount: 0,
      muted: false,
      musicEnabled: true,
      onStartPlay: () => {},
      onOpenLevels: () => {},
      onOpenShop: () => {},
      onOpenDaily: () => {},
      onOpenThemes: () => {},
      onOpenGraphics: () => {},
      onOpenLeaderboard: () => {},
      onOpenGuide: () => {},
      onToggleMute: () => {},
    }),
  );
  assert.ok(html.includes('Enter Play · H Hint · 1–6 Boosters · T Theme'));
});

