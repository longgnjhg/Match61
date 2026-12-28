import { purchaseShopItem, type ShopItem, type ShopItemId } from './rewards';
import type { PlayerProgress } from './types';

/**
 * Paid coins live in a server balance of their own, apart from the earned coins in
 * `PlayerProgress`, so no save, sync or edited storage can create or destroy them.
 */

/** A copy of functions/src/catalog.ts for display; the server decides what a pack is worth. */
export const COIN_PACKS = [
  { id: 'coins_1000', coins: 1000, usdCents: 99 },
  { id: 'coins_5500', coins: 5500, usdCents: 499 },
  { id: 'coins_12000', coins: 12000, usdCents: 999 },
] as const;

/** Sold once per player, as a first purchase only. The server enforces it. */
export const STARTER_PACK = { id: 'starter_3000', coins: 3000, usdCents: 199 } as const;

const ALL_PACKS = [...COIN_PACKS, STARTER_PACK] as const;

export type CoinPack = (typeof ALL_PACKS)[number];
export type CoinPackId = CoinPack['id'];

/** The packs this player can buy, smallest first. */
export const packsOnSale = (starterOffer: boolean): CoinPack[] =>
  (starterOffer ? [...ALL_PACKS] : [...COIN_PACKS]).sort((a, b) => a.coins - b.coins);

/** What the player was trying to pay for when they came to the coin shop. */
export interface CoinGoal {
  name: string;
  price: number;
}

/**
 * How many percent more coins each pack gives for the money than the first one, from the prices
 * actually charged. Rounded down, so the shop never promises more than it gives.
 */
export function packBonuses(prices: Partial<Record<CoinPackId, number>> = {}): Record<string, number> {
  const rate = (pack: CoinPack) => pack.coins / (prices[pack.id] ?? 0);
  const base = rate(COIN_PACKS[0]);
  return Object.fromEntries(
    ALL_PACKS.map((pack) => {
      const bonus = Math.floor((rate(pack) / base - 1) * 100);
      return [pack.id, Number.isFinite(bonus) ? Math.max(0, bonus) : 0];
    }),
  );
}

/** The smallest pack on sale that covers what is missing, or null when nothing is or none does. */
export function smallestPackFor(missing: number, starterOffer = false): CoinPackId | null {
  if (missing <= 0) return null;
  return packsOnSale(starterOffer).find((pack) => pack.coins >= missing)?.id ?? null;
}

export interface CoinSplit {
  fromEarned: number;
  fromPaid: number;
}

/** Earned coins go first. Null when both balances together are short. */
export function splitCoinSpend(price: number, earned: number, paid: number): CoinSplit | null {
  const fromEarned = Math.min(price, Math.max(0, earned));
  const fromPaid = price - fromEarned;
  return fromPaid <= Math.max(0, paid) ? { fromEarned, fromPaid } : null;
}

/** Applies a shop purchase whose `fromPaid` share the server has already charged. */
export function applyShopPurchase(
  progress: PlayerProgress,
  itemId: ShopItemId,
  price: number,
  fromPaid: number,
): { updated: PlayerProgress; item: ShopItem } | null {
  // Earned coins may have moved while the server was answering; the item is paid for
  // either way, so never leave the balance below zero.
  return purchaseShopItem({ ...progress, coins: Math.max(progress.coins + fromPaid, price) }, itemId);
}

/** A charge in flight, kept so that a closed tab or lost reply cannot take coins for nothing. */
export interface PendingSpend extends CoinSplit {
  requestId: string;
  uid: string;
  itemId: ShopItemId | 'extraMoves';
}

const PENDING_KEY = 'royal_crush_pending_spend';

export function loadPendingSpend(uid: string): PendingSpend | null {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as PendingSpend | null;
    return pending?.uid === uid ? pending : null;
  } catch {
    return null;
  }
}

export function savePendingSpend(pending: PendingSpend | null): void {
  try {
    if (pending) localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    // Private browsing: the spend still works, it just cannot be resumed.
  }
}
