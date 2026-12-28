/**
 * The starter pack: sold once per account, and only as a first purchase.
 *
 * A wallet is created by a player's first paid order and never removed, so having none means
 * never having bought. `starterCheckouts/{uid}` remembers the last Stripe session, so that an
 * account never has two payable ones: opening the offer twice cannot buy it twice.
 */
import type { Firestore } from 'firebase-admin/firestore';

export interface StarterSession {
  id: string;
  url: string | null;
  /** Stripe's 'open', 'complete' or 'expired'. */
  status: string | null;
  /** A delayed payment that failed: the session is over but nothing was bought. */
  paymentFailed: boolean;
}

/** The two Stripe calls used, so tests can stand in for Stripe. */
export interface StarterCheckouts {
  get(sessionId: string): Promise<StarterSession>;
  /** Must return the same session when called again with the same key. */
  create(idempotencyKey: string): Promise<StarterSession>;
}

export class StarterUnavailable extends Error {}

export async function openStarterCheckout(
  db: Firestore,
  stripe: StarterCheckouts,
  uid: string,
): Promise<string | null> {
  const lastRef = db.collection('starterCheckouts').doc(uid);
  const [wallet, last] = await db.getAll(db.collection('wallets').doc(uid), lastRef);
  if (wallet.exists) throw new StarterUnavailable();

  const lastId: string | undefined = last.get('sessionId');
  if (lastId) {
    const session = await stripe.get(lastId);
    if (session.status === 'open') return session.url;
    // Paid, or still being paid: the webhook will create the wallet.
    if (session.status === 'complete' && !session.paymentFailed) throw new StarterUnavailable();
  }
  // Two requests at once saw the same last session, so the key gives both the same new one.
  const session = await stripe.create(`starter_${uid}_${lastId ?? 'first'}`);
  await lastRef.set({ sessionId: session.id });
  return session.url;
}
