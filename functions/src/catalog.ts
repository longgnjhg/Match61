/**
 * The coin packs on sale. The server is the authority on what a pack is worth; the game
 * keeps a copy for display (src/game/payments.ts), and a test holds the two together.
 *
 * `usdCents` is what Stripe charges. Google Play charges whatever the Play Console says
 * for the product with the same id.
 */
export interface CoinPack {
  id: string;
  coins: number;
  usdCents: number;
}

export const COIN_PACKS: readonly CoinPack[] = [
  { id: 'coins_1000', coins: 1000, usdCents: 99 },
  { id: 'coins_5500', coins: 5500, usdCents: 499 },
  { id: 'coins_12000', coins: 12000, usdCents: 999 },
];

/** Sold once per player, as a first purchase only (see starter.ts). */
export const STARTER_PACK: CoinPack = { id: 'starter_3000', coins: 3000, usdCents: 199 };

export const findPack = (id: unknown): CoinPack | undefined =>
  [...COIN_PACKS, STARTER_PACK].find((pack) => pack.id === id);
