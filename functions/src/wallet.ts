/**
 * The paid-coin ledger. Only this code writes it (clients may read their own balance).
 *
 *   wallets/{uid}            { balance }
 *   orders/{orderId}         one per payment: what was bought and how much was taken back
 *   spends/{uid}_{requestId} one per spend, so a retried request is charged once
 *
 * Every change is a transaction, and every entry point is safe to repeat: payment providers
 * deliver notices more than once and in no promised order.
 */
import { FieldValue, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore';

export type OrderSource = 'stripe' | 'play';

export interface PaidOrder {
  orderId: string;
  uid: string;
  source: OrderSource;
  packId: string;
  coins: number;
}

export class InsufficientCoins extends Error {}

const takenBack = (coins: number, fraction: number): number => Math.round(coins * fraction);

/** Adds a paid order's coins, once. A refund or dispute that arrived first is taken off. */
export async function creditOrder(db: Firestore, order: PaidOrder): Promise<void> {
  const orderRef = db.collection('orders').doc(order.orderId);
  const walletRef = db.collection('wallets').doc(order.uid);
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(orderRef);
    if (existing.get('coins') !== undefined) return;
    const refunded = takenBack(order.coins, claimedShare(claimsOn(existing)));
    tx.set(
      orderRef,
      { ...order, refundedCoins: refunded, createdAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    tx.set(walletRef, { balance: FieldValue.increment(order.coins - refunded) }, { merge: true });
  });
}

/** What has been taken back from an order, and why. */
interface Claims {
  /** The total refunded so far, 0..1. */
  refundedFraction: number;
  /** By dispute id: whether it still holds the coins. False once it ended in our favour. */
  disputes: Record<string, boolean>;
}

const claimsOn = (order: DocumentSnapshot): Claims => ({
  refundedFraction: order.get('refundedFraction') ?? 0,
  disputes: order.get('disputes') ?? {},
});

/** A dispute takes the whole order for as long as it holds; otherwise only refunds count. */
const claimedShare = ({ refundedFraction, disputes }: Claims): number =>
  Object.values(disputes).includes(true) ? 1 : refundedFraction;

/**
 * Changes an order's claims and moves the wallet by the difference. The balance can go below
 * zero when the coins were already spent. Works before the payment is known, too.
 */
async function updateClaims(
  db: Firestore,
  orderId: string,
  change: (claims: Claims) => Claims,
): Promise<void> {
  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (tx) => {
    const order = await tx.get(orderRef);
    const claims = change(claimsOn(order));
    const coins: number | undefined = order.get('coins');
    if (coins === undefined) {
      tx.set(orderRef, claims, { merge: true });
      return;
    }
    const target = takenBack(coins, claimedShare(claims));
    const delta = target - (order.get('refundedCoins') ?? 0);
    tx.update(orderRef, { ...claims, refundedCoins: target });
    if (delta !== 0) {
      tx.set(
        db.collection('wallets').doc(order.get('uid')),
        { balance: FieldValue.increment(-delta) },
        { merge: true },
      );
    }
  });
}

/**
 * Takes back the refunded share of an order. `fraction` is the total refunded so far (0..1),
 * not the latest step, so repeated or reordered notices settle on the same answer.
 */
export async function refundOrder(db: Firestore, orderId: string, fraction: number): Promise<void> {
  await updateClaims(db, orderId, (claims) => ({
    ...claims,
    refundedFraction: Math.max(claims.refundedFraction, Math.min(1, Math.max(0, fraction))),
  }));
}

/** Takes back an order's coins while a dispute is open. Does nothing if its outcome is already known. */
export async function openDispute(db: Firestore, orderId: string, disputeId: string): Promise<void> {
  await updateClaims(db, orderId, (claims) => ({
    ...claims,
    disputes: { [disputeId]: true, ...claims.disputes },
  }));
}

/** Settles a dispute. Winning returns the coins it took, but none that were refunded. */
export async function closeDispute(
  db: Firestore,
  orderId: string,
  disputeId: string,
  won: boolean,
): Promise<void> {
  await updateClaims(db, orderId, (claims) => ({
    ...claims,
    disputes: { ...claims.disputes, [disputeId]: !won },
  }));
}

/** Spends paid coins and returns what is left. Repeating a `requestId` charges nothing more. */
export async function spendCoins(
  db: Firestore,
  uid: string,
  requestId: string,
  amount: number,
): Promise<number> {
  const walletRef = db.collection('wallets').doc(uid);
  const spendRef = db.collection('spends').doc(`${uid}_${requestId}`);
  return db.runTransaction(async (tx) => {
    const [wallet, spend] = await tx.getAll(walletRef, spendRef);
    const balance: number = wallet.get('balance') ?? 0;
    if (spend.exists) return balance;
    if (balance < amount) throw new InsufficientCoins();
    tx.update(walletRef, { balance: balance - amount });
    tx.set(spendRef, { uid, amount, createdAt: FieldValue.serverTimestamp() });
    return balance - amount;
  });
}
