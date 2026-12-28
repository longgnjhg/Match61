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
import { FieldValue, type Firestore } from 'firebase-admin/firestore';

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

/** Adds a paid order's coins, once. A refund that arrived first is taken off. */
export async function creditOrder(db: Firestore, order: PaidOrder): Promise<void> {
  const orderRef = db.collection('orders').doc(order.orderId);
  const walletRef = db.collection('wallets').doc(order.uid);
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(orderRef);
    if (existing.get('coins') !== undefined) return;
    const refunded = takenBack(order.coins, existing.get('refundedFraction') ?? 0);
    tx.set(
      orderRef,
      { ...order, refundedCoins: refunded, createdAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    tx.set(walletRef, { balance: FieldValue.increment(order.coins - refunded) }, { merge: true });
  });
}

/**
 * Takes back the refunded share of an order. `fraction` is the total refunded so far (0..1),
 * not the latest step, so repeated or reordered notices settle on the same answer.
 * The balance can go below zero when the coins were already spent.
 */
export async function refundOrder(db: Firestore, orderId: string, fraction: number): Promise<void> {
  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (tx) => {
    const order = await tx.get(orderRef);
    const share = Math.max(order.get('refundedFraction') ?? 0, Math.min(1, Math.max(0, fraction)));
    const coins: number | undefined = order.get('coins');
    if (coins === undefined) {
      tx.set(orderRef, { refundedFraction: share }, { merge: true });
      return;
    }
    const target = takenBack(coins, share);
    const delta = target - (order.get('refundedCoins') ?? 0);
    tx.update(orderRef, { refundedFraction: share, refundedCoins: target });
    if (delta !== 0) {
      tx.set(
        db.collection('wallets').doc(order.get('uid')),
        { balance: FieldValue.increment(-delta) },
        { merge: true },
      );
    }
  });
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
