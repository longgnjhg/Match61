import { androidpublisher } from '@googleapis/androidpublisher';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions';
import { HttpsError, onCall, onRequest, type CallableRequest } from 'firebase-functions/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/scheduler';
import { GoogleAuth } from 'google-auth-library';
import Stripe from 'stripe';
import { findPack, STARTER_PACK } from './catalog.js';
import { InvalidPurchase, playOrderId, redeemPlayPurchase, type PlayApi } from './play.js';
import { openStarterCheckout, StarterUnavailable, type StarterSession } from './starter.js';
import { handleStripeEvent } from './stripe.js';
import { InsufficientCoins, refundOrder, spendCoins } from './wallet.js';

setGlobalOptions({ maxInstances: 10 });
initializeApp();

/** Must match `firestoreDatabaseId` in firebase-applet-config.json. */
const db = getFirestore('ai-studio-sugarrushsaga-fca54ae3-f3eb-41a5-a9c2-da1c389aad65');

const STRIPE_SECRET_KEY = defineSecret('STRIPE_SECRET_KEY');
const STRIPE_WEBHOOK_SECRET = defineSecret('STRIPE_WEBHOOK_SECRET');
/** Where Stripe sends players back to. Set here so a caller cannot choose it. */
const APP_URL = defineString('APP_URL');
const ANDROID_PACKAGE = defineString('ANDROID_PACKAGE', { default: 'com.royalmatch.chi' });

function requireUid(request: CallableRequest): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  return request.auth.uid;
}

export const createCheckout = onCall({ secrets: [STRIPE_SECRET_KEY] }, async (request) => {
  const uid = requireUid(request);
  // Coins bought on an anonymous web session would be lost with the browser's storage.
  if (request.auth?.token.firebase.sign_in_provider === 'anonymous') {
    throw new HttpsError('unauthenticated', 'Sign in first.');
  }
  const pack = findPack(request.data?.packId);
  if (!pack) throw new HttpsError('invalid-argument', 'Unknown coin pack.');

  const back = new URL(APP_URL.value());
  const returnTo = (result: string) => {
    back.searchParams.set('purchase', result);
    return back.toString();
  };
  const { sessions } = new Stripe(STRIPE_SECRET_KEY.value()).checkout;
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    client_reference_id: uid,
    metadata: { packId: pack.id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: pack.usdCents,
          product_data: { name: `${pack.coins.toLocaleString('en-US')} Sugar Coins` },
        },
      },
    ],
    success_url: returnTo('success'),
    cancel_url: returnTo('cancel'),
  };
  if (pack.id !== STARTER_PACK.id) return { url: (await sessions.create(params)).url };

  const toStarter = (session: Stripe.Checkout.Session): StarterSession => {
    const payment = session.payment_intent;
    const paymentStatus = payment && typeof payment === 'object' ? payment.status : null;
    return {
      id: session.id,
      url: session.url,
      status: session.status,
      paymentFailed: paymentStatus === 'requires_payment_method' || paymentStatus === 'canceled',
    };
  };
  try {
    const url = await openStarterCheckout(
      db,
      {
        get: async (id) => toStarter(await sessions.retrieve(id, { expand: ['payment_intent'] })),
        create: async (idempotencyKey) => toStarter(await sessions.create(params, { idempotencyKey })),
      },
      uid,
    );
    return { url };
  } catch (error) {
    if (error instanceof StarterUnavailable) {
      throw new HttpsError('failed-precondition', 'The starter pack is for a first purchase only.');
    }
    throw error;
  }
});

export const stripeWebhook = onRequest(
  { secrets: [STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET] },
  async (request, response) => {
    let event: Stripe.Event;
    try {
      event = new Stripe(STRIPE_SECRET_KEY.value()).webhooks.constructEvent(
        request.rawBody,
        request.headers['stripe-signature'] ?? '',
        STRIPE_WEBHOOK_SECRET.value(),
      );
    } catch {
      response.status(400).send('Bad signature');
      return;
    }
    // A thrown error answers 500, and Stripe delivers the event again.
    await handleStripeEvent(db, event);
    response.json({ received: true });
  },
);

function publisher() {
  return androidpublisher({
    version: 'v3',
    auth: new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/androidpublisher'] }),
  });
}

function playApi(): PlayApi {
  const api = publisher().purchases.products;
  const packageName = ANDROID_PACKAGE.value();
  return {
    get: async (productId, token) => (await api.get({ packageName, productId, token })).data,
    consume: async (productId, token) => {
      await api.consume({ packageName, productId, token });
    },
    acknowledge: async (productId, token) => {
      await api.acknowledge({ packageName, productId, token });
    },
  };
}

export const redeemPlay = onCall(async (request) => {
  const uid = requireUid(request);
  const { productId, purchaseToken } = request.data ?? {};
  if (typeof productId !== 'string' || typeof purchaseToken !== 'string' || purchaseToken.length > 4096) {
    throw new HttpsError('invalid-argument', 'Missing purchase.');
  }
  try {
    return { status: await redeemPlayPurchase(db, playApi(), uid, productId, purchaseToken) };
  } catch (error) {
    if (error instanceof InvalidPurchase) throw new HttpsError('failed-precondition', error.message);
    throw error;
  }
});

/** Google does not call us about refunded Play purchases, so ask once a day. */
export const sweepPlayRefunds = onSchedule('every 24 hours', async () => {
  const packageName = ANDROID_PACKAGE.value();
  let token: string | undefined;
  do {
    const { data } = await publisher().purchases.voidedpurchases.list({ packageName, token });
    for (const voided of data.voidedPurchases ?? []) {
      if (voided.purchaseToken) await refundOrder(db, playOrderId(voided.purchaseToken), 1);
    }
    token = data.tokenPagination?.nextPageToken ?? undefined;
  } while (token);
});

export const spendPaidCoins = onCall(async (request) => {
  const uid = requireUid(request);
  const { requestId, amount } = request.data ?? {};
  if (typeof requestId !== 'string' || !/^[\w-]{8,64}$/.test(requestId)) {
    throw new HttpsError('invalid-argument', 'Bad request id.');
  }
  if (!Number.isInteger(amount) || amount < 1 || amount > 100_000) {
    throw new HttpsError('invalid-argument', 'Bad amount.');
  }
  try {
    return { balance: await spendCoins(db, uid, requestId, amount) };
  } catch (error) {
    if (error instanceof InsufficientCoins) {
      throw new HttpsError('failed-precondition', 'Not enough coins.');
    }
    throw error;
  }
});
