import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyShopPurchase, COIN_PACKS, packBonuses, smallestPackFor, splitCoinSpend, STARTER_PACK } from './payments';
import { bundleSaving, SHOP_ITEMS } from './rewards';
import type { PlayerProgress } from './types';

const progress = (coins: number) =>
  ({
    coins,
    boosters: { hammer: 0, colorBomb: 0, stripeBrush: 0, shuffle: 0, magicWand: 0, candyUfo: 0 },
  }) as PlayerProgress;

test('earned coins are spent first and paid coins cover the rest', () => {
  assert.deepEqual(splitCoinSpend(200, 500, 500), { fromEarned: 200, fromPaid: 0 });
  assert.deepEqual(splitCoinSpend(200, 50, 500), { fromEarned: 50, fromPaid: 150 });
  assert.equal(splitCoinSpend(200, 50, 100), null);
  // A refunded, already spent pack leaves the paid balance negative: it buys nothing.
  assert.equal(splitCoinSpend(200, 50, -1000), null);
});

test('an item charged to both balances takes only the earned share from the save', () => {
  const price = SHOP_ITEMS.find((item) => item.id === 'hammer')!.price;
  const bought = applyShopPurchase(progress(50), 'hammer', price, price - 50)!;
  assert.equal(bought.updated.coins, 0);
  assert.equal(bought.updated.boosters.hammer, 1);
  // Earned coins dropped while the server was answering: still delivered, never negative.
  assert.equal(applyShopPurchase(progress(0), 'hammer', price, price - 50)!.updated.coins, 0);
});

test("the game's coin packs match what the server sells", () => {
  const server = readFileSync(new URL('../../functions/src/catalog.ts', import.meta.url), 'utf8');
  const sold = [...server.matchAll(/\{ id: '(\w+)', coins: (\d+), usdCents: (\d+) \}/g)].map(
    ([, id, coins, usdCents]) => ({ id, coins: Number(coins), usdCents: Number(usdCents) }),
  );
  assert.deepEqual(sold, [...COIN_PACKS, STARTER_PACK]);
});

test('pack bonuses come from the prices charged and never overstate', () => {
  const usd = Object.fromEntries([...COIN_PACKS, STARTER_PACK].map((p) => [p.id, p.usdCents / 100]));
  assert.deepEqual(packBonuses(usd), { coins_1000: 0, coins_5500: 9, coins_12000: 18, starter_3000: 49 });
  // Local prices without a volume discount, or not loaded yet, claim nothing.
  assert.deepEqual(packBonuses({ coins_1000: 1, coins_5500: 5.5, coins_12000: 13, starter_3000: 3 }), { coins_1000: 0, coins_5500: 0, coins_12000: 0, starter_3000: 0 });
  assert.deepEqual(packBonuses({}), { coins_1000: 0, coins_5500: 0, coins_12000: 0, starter_3000: 0 });
});

test('the shop points at the cheapest pack that covers the gap, not the dearest', () => {
  assert.equal(smallestPackFor(120), 'coins_1000');
  assert.equal(smallestPackFor(1001), 'coins_5500');
  assert.equal(smallestPackFor(1001, true), 'starter_3000');
  assert.equal(smallestPackFor(120, true), 'coins_1000');
  assert.equal(smallestPackFor(0), null);
  assert.equal(smallestPackFor(99999), null);
});

test('the bundle advertises the saving it really gives', () => {
  const bundle = SHOP_ITEMS.find((item) => item.id === 'royalBundle')!;
  // 1,290 against 1,720 for the six boosters one by one.
  assert.equal(bundleSaving(bundle), 25);
  assert.equal(bundleSaving(SHOP_ITEMS.find((item) => item.id === 'hammer')!), 0);
});
