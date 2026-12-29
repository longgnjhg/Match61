/** Runs against the Firestore emulator: `npm run test:functions` from the repository root. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { playOrderId, redeemPlayPurchase, type PlayApi } from '../src/play.js';
import { openStarterCheckout, StarterUnavailable, type StarterCheckouts, type StarterSession } from '../src/starter.js';
import { handleStripeEvent } from '../src/stripe.js';
import { creditOrder, InsufficientCoins, refundOrder, spendCoins } from '../src/wallet.js';

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'these tests only run against the emulator');
initializeApp({ projectId: 'demo-royal-crush' });
const db = getFirestore();

beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-royal-crush/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

const balance = async (uid: string) => (await db.collection('wallets').doc(uid).get()).get('balance');
const order = { orderId: 'pi_1', uid: 'ann', source: 'stripe' as const, packId: 'coins_1000', coins: 1000 };

test('a payment delivered twice, even at once, is credited once', async () => {
  await Promise.all([creditOrder(db, order), creditOrder(db, order)]);
  await creditOrder(db, order);
  assert.equal(await balance('ann'), 1000);
});

test('refunds settle on the total refunded, however often or early they arrive', async () => {
  await creditOrder(db, order);
  await refundOrder(db, 'pi_1', 0.5);
  await refundOrder(db, 'pi_1', 0.5);
  assert.equal(await balance('ann'), 500);
  await refundOrder(db, 'pi_1', 1);
  await refundOrder(db, 'pi_1', 0.5);
  assert.equal(await balance('ann'), 0);

  await refundOrder(db, 'pi_early', 1);
  await creditOrder(db, { ...order, orderId: 'pi_early' });
  assert.equal(await balance('ann'), 0);
});

test('winning a dispute returns the coins it took, in whatever order the notices arrive', async () => {
  const notify = (type: 'created' | 'closed', status: string, payment = 'pi_1', id = 'dp_1') =>
    handleStripeEvent(db, {
      type: `charge.dispute.${type}`,
      data: { object: { id, status, payment_intent: payment } },
    } as Stripe.Event);

  await creditOrder(db, order);
  await notify('created', 'needs_response');
  await notify('created', 'needs_response');
  assert.equal(await balance('ann'), 0);
  await notify('closed', 'won');
  await notify('closed', 'won');
  assert.equal(await balance('ann'), 1000);
  // The opening notice delivered again, late.
  await notify('created', 'needs_response');
  assert.equal(await balance('ann'), 1000);

  // A refund made meanwhile stays taken.
  await notify('created', 'needs_response', 'pi_1', 'dp_2');
  await refundOrder(db, 'pi_1', 0.4);
  assert.equal(await balance('ann'), 0);
  await notify('closed', 'won', 'pi_1', 'dp_2');
  assert.equal(await balance('ann'), 600);

  // Lost: nothing comes back.
  await notify('created', 'needs_response', 'pi_1', 'dp_3');
  await notify('closed', 'lost', 'pi_1', 'dp_3');
  assert.equal(await balance('ann'), 0);

  // Dispute notices that beat the payment's own.
  await notify('created', 'warning_needs_response', 'pi_2', 'dp_4');
  await creditOrder(db, { ...order, orderId: 'pi_2', uid: 'bob' });
  assert.equal(await balance('bob'), 0);
  await notify('closed', 'warning_closed', 'pi_2', 'dp_4');
  assert.equal(await balance('bob'), 1000);
  await notify('closed', 'won', 'pi_3', 'dp_5');
  await notify('created', 'needs_response', 'pi_3', 'dp_5');
  await creditOrder(db, { ...order, orderId: 'pi_3', uid: 'cat' });
  assert.equal(await balance('cat'), 1000);
});

test('a spend is charged once per request and never beyond the balance', async () => {
  await creditOrder(db, order);
  assert.equal(await spendCoins(db, 'ann', 'request-1', 600), 400);
  assert.equal(await spendCoins(db, 'ann', 'request-1', 600), 400);
  await assert.rejects(spendCoins(db, 'ann', 'request-2', 600), InsufficientCoins);
  await assert.rejects(spendCoins(db, 'bob', 'request-1', 1), InsufficientCoins);
  const both = await Promise.allSettled([
    spendCoins(db, 'ann', 'request-3', 300),
    spendCoins(db, 'ann', 'request-4', 300),
  ]);
  assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(await balance('ann'), 100);
});

test('a signed Stripe payment credits the pack, and only once it is paid', async () => {
  const stripe = new Stripe('sk_test_unused');
  const secret = 'whsec_test';
  const signed = (status: string) => {
    const payload = JSON.stringify({
      type: 'checkout.session.completed',
      data: {
        object: {
          payment_status: status,
          payment_intent: 'pi_9',
          client_reference_id: 'ann',
          metadata: { packId: 'coins_5500' },
        },
      },
    });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
    return stripe.webhooks.constructEvent(payload, header, secret);
  };
  await handleStripeEvent(db, signed('unpaid'));
  assert.equal(await balance('ann'), undefined);
  await handleStripeEvent(db, signed('paid'));
  await handleStripeEvent(db, signed('paid'));
  assert.equal(await balance('ann'), 5500);
});

test('a Play purchase is credited only when Google confirms it for this player', async () => {
  let consumed = 0;
  const play = (purchaseState: number, account: string): PlayApi => ({
    get: async () => ({ purchaseState, consumptionState: 0, obfuscatedExternalAccountId: account }),
    consume: async () => void consumed++,
    acknowledge: async () => assert.fail('ordinary packs are consumed'),
  });
  await assert.rejects(redeemPlayPurchase(db, play(1, 'ann'), 'ann', 'coins_1000', 't'), /not purchased/);
  await assert.rejects(redeemPlayPurchase(db, play(0, 'bob'), 'ann', 'coins_1000', 't'), /different account/);
  await assert.rejects(redeemPlayPurchase(db, play(0, 'ann'), 'ann', 'nope', 't'), /unknown product/);
  assert.equal(await redeemPlayPurchase(db, play(2, 'ann'), 'ann', 'coins_1000', 't'), 'pending');
  assert.equal(await balance('ann'), undefined);

  assert.equal(await redeemPlayPurchase(db, play(0, 'ann'), 'ann', 'coins_1000', 't'), 'credited');
  await redeemPlayPurchase(db, play(0, 'ann'), 'ann', 'coins_1000', 't');
  assert.equal(await balance('ann'), 1000);
  assert.equal(consumed, 2);

  await refundOrder(db, playOrderId('t'), 1);
  assert.equal(await balance('ann'), 0);
});

test('an account never has two starter checkouts to pay, and none after any purchase', async () => {
  const byKey = new Map<string, StarterSession>();
  const stripe: StarterCheckouts = {
    get: async (id) => [...byKey.values()].find((s) => s.id === id)!,
    create: async (key) => {
      const id = `cs_${byKey.size + 1}`;
      if (!byKey.has(key)) byKey.set(key, { id, url: `https://pay/${id}`, status: 'open', paymentFailed: false });
      return byKey.get(key)!;
    },
  };
  const open = (uid: string) => openStarterCheckout(db, stripe, uid);
  const last = () => [...byKey.values()].at(-1)!;

  assert.deepEqual(await Promise.all([open('ann'), open('ann')]), ['https://pay/cs_1', 'https://pay/cs_1']);
  assert.equal(await open('ann'), 'https://pay/cs_1');
  last().status = 'expired';
  assert.equal(await open('ann'), 'https://pay/cs_2');
  // Paid, but Stripe's notice has not arrived yet.
  last().status = 'complete';
  await assert.rejects(open('ann'), StarterUnavailable);
  last().paymentFailed = true;
  assert.equal(await open('ann'), 'https://pay/cs_3');

  // Any purchase ends the offer, a refunded one too.
  await creditOrder(db, order);
  await refundOrder(db, 'pi_1', 1);
  await assert.rejects(open('ann'), StarterUnavailable);
  assert.equal(await open('bob'), 'https://pay/cs_4');
});

test('a Play starter pack is acknowledged, not consumed, so Google sells it once', async () => {
  let acknowledgementState = 0;
  const play: PlayApi = {
    get: async () => ({ purchaseState: 0, consumptionState: 0, acknowledgementState, obfuscatedExternalAccountId: 'ann' }),
    consume: async () => assert.fail('must stay owned'),
    acknowledge: async () => void acknowledgementState++,
  };
  await redeemPlayPurchase(db, play, 'ann', 'starter_3000', 's');
  await redeemPlayPurchase(db, play, 'ann', 'starter_3000', 's');
  assert.equal(await balance('ann'), 3000);
  assert.equal(acknowledgementState, 1);
});

test('the security rules let a player read their own balance and write nothing', async () => {
  await creditOrder(db, order);
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const as = (uid: string) => ({
    Authorization: `Bearer ${b64({ alg: 'none' })}.${b64({ sub: uid, user_id: uid })}.`,
    'Content-Type': 'application/json',
  });
  const root = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/demo-royal-crush/databases/(default)/documents`;
  const forged = JSON.stringify({ fields: { balance: { integerValue: '999999' } } });

  assert.equal((await fetch(`${root}/wallets/ann`, { headers: as('ann') })).status, 200);
  assert.equal((await fetch(`${root}/wallets/ann`, { headers: as('bob') })).status, 403);
  assert.equal((await fetch(`${root}/orders/pi_1`, { headers: as('ann') })).status, 403);
  for (const path of ['wallets/ann', 'orders/pi_2', 'starterCheckouts/ann']) {
    const write = await fetch(`${root}/${path}`, { method: 'PATCH', headers: as('ann'), body: forged });
    assert.equal(write.status, 403);
  }
  assert.equal(await balance('ann'), 1000);
});

test('the security rules tell a player their leaderboard entry is missing, so it can be created', async () => {
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const read = async (uid: string) =>
    (
      await fetch(
        `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/demo-royal-crush/databases/(default)/documents/leaderboard/ann`,
        { headers: { Authorization: `Bearer ${b64({ alg: 'none' })}.${b64({ sub: uid, user_id: uid })}.` } },
      )
    ).status;
  assert.equal(await read('ann'), 404);
  assert.equal(await read('bob'), 403);
  await db.doc('leaderboard/ann').set({ isPublic: false });
  assert.equal(await read('bob'), 403);
  await db.doc('leaderboard/ann').set({ isPublic: true });
  assert.equal(await read('bob'), 200);
});
