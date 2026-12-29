/** Turns verified Stripe webhook events into ledger entries. */
import type { Firestore } from 'firebase-admin/firestore';
import type Stripe from 'stripe';
import { findPack } from './catalog.js';
import { closeDispute, creditOrder, openDispute, refundOrder } from './wallet.js';

const idOf = (ref: string | { id: string } | null): string | null =>
  typeof ref === 'string' ? ref : (ref?.id ?? null);

export async function handleStripeEvent(db: Firestore, event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object;
      // Delayed methods complete the session before the money arrives.
      if (session.payment_status !== 'paid') return;
      const paymentId = idOf(session.payment_intent);
      const uid = session.client_reference_id;
      const pack = findPack(session.metadata?.packId);
      // Not one of ours (a shared Stripe account), so there is nothing to retry.
      if (!paymentId || !uid || !pack) return;
      await creditOrder(db, {
        orderId: paymentId,
        uid,
        source: 'stripe',
        packId: pack.id,
        coins: pack.coins,
      });
      return;
    }
    case 'charge.refunded': {
      const charge = event.data.object;
      const paymentId = idOf(charge.payment_intent);
      if (paymentId && charge.amount > 0) {
        await refundOrder(db, paymentId, charge.amount_refunded / charge.amount);
      }
      return;
    }
    case 'charge.dispute.created': {
      const dispute = event.data.object;
      const paymentId = idOf(dispute.payment_intent);
      if (paymentId) await openDispute(db, paymentId, dispute.id);
      return;
    }
    case 'charge.dispute.closed': {
      const dispute = event.data.object;
      const paymentId = idOf(dispute.payment_intent);
      // `warning_closed`: a bank's inquiry that ended without becoming a chargeback.
      const won = dispute.status === 'won' || dispute.status === 'warning_closed';
      if (paymentId) await closeDispute(db, paymentId, dispute.id, won);
      return;
    }
  }
}
