/** Checks a Google Play purchase with Google before any coins are given. */
import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { findPack, STARTER_PACK } from './catalog.js';
import { creditOrder } from './wallet.js';

/** The Play Developer API calls used, so tests can stand in for Google. */
export interface PlayApi {
  get(productId: string, token: string): Promise<{
    purchaseState?: number | null;
    consumptionState?: number | null;
    acknowledgementState?: number | null;
    obfuscatedExternalAccountId?: string | null;
  }>;
  consume(productId: string, token: string): Promise<void>;
  acknowledge(productId: string, token: string): Promise<void>;
}

export const playOrderId = (token: string): string =>
  `play_${createHash('sha256').update(token).digest('hex')}`;

export class InvalidPurchase extends Error {}

export async function redeemPlayPurchase(
  db: Firestore,
  play: PlayApi,
  uid: string,
  productId: string,
  token: string,
): Promise<'credited' | 'pending'> {
  const pack = findPack(productId);
  if (!pack) throw new InvalidPurchase('unknown product');
  const purchase = await play.get(productId, token);
  if (purchase.purchaseState === 2) return 'pending';
  if (purchase.purchaseState !== 0) throw new InvalidPurchase('not purchased');
  // Set by the game when buying, so one player's token is useless to another.
  if (purchase.obfuscatedExternalAccountId !== uid) throw new InvalidPurchase('different account');

  await creditOrder(db, {
    orderId: playOrderId(token),
    uid,
    source: 'play',
    packId: pack.id,
    coins: pack.coins,
  });
  // Never consumed, so Google itself refuses to sell the starter pack to the same person twice.
  if (pack.id === STARTER_PACK.id) {
    if (purchase.acknowledgementState !== 1) await play.acknowledge(productId, token);
    return 'credited';
  }
  // Consuming lets the pack be bought again, and tells Google it was delivered (it refunds
  // purchases nobody acknowledges within three days).
  if (purchase.consumptionState !== 1) await play.consume(productId, token);
  return 'credited';
}
