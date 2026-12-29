# Payments

Players can buy coin packs with Stripe Checkout (web) or Google Play Billing (Android). The store
is hidden unless the game is built with `VITE_PAYMENTS_ENABLED=true`.

## How it works

- Bought coins are a separate balance, `wallets/{uid}`, that only Cloud Functions can write.
  Earned coins stay in the player's save as before.
- Earned coins are spent first. Bought coins pay for shop boosters and extra moves, not Lucky
  Wheel spins: paid random rewards bring loot-box and gambling rules with them.
- A payment is credited once, however many times it is reported. Refunds and disputes take the
  coins back; the balance can go negative if they were already spent. Winning a Stripe dispute
  returns the coins it took, except any that were also refunded.
- The web checkout leaves the page, so a run in progress is kept for an hour and comes back
  afterwards (`src/game/heldRun.ts`). `APP_URL` must be the same origin players play on.
- The starter pack (`STARTER_PACK`) is sold once per account, as a first purchase only: the server
  refuses it once a wallet exists, and keeps at most one unpaid Stripe checkout for it open per
  account (`functions/src/starter.ts`). On Google Play it is never consumed, so Google refuses a
  second sale.
- The shop's sales labels are computed, not written: the bonus and "Best value" come from the prices
  charged, and "Covers …" marks the cheapest pack that is enough. Keep it so. Made-up discounts,
  false deadlines and hidden odds break store rules and consumer law, more so with young players.
- Server code is in `functions/`, the game side in `src/store.ts` and `src/hooks/useCoinWallet.ts`.

The packs and prices in `functions/src/catalog.ts` are **placeholders**. Change them there and in
`src/game/payments.ts` (a test keeps the two equal).

## Setup, test mode first

1. In the Firebase console, move the project to the Blaze (pay as you go) plan.
2. Create a Stripe account and copy the **test** secret key (`sk_test_…`).
3. Set the secrets (each command prompts for the value; never commit them):

       npx firebase-tools functions:secrets:set STRIPE_SECRET_KEY
       npx firebase-tools functions:secrets:set STRIPE_WEBHOOK_SECRET

   The webhook secret does not exist yet: enter any placeholder for now.
4. Create `functions/.env` with the address the game is served from:

       APP_URL=https://<user>.github.io/<repository>/

5. `npm --prefix functions install`, then `npm run deploy:payments`.
6. In Stripe, add a webhook to the deployed `stripeWebhook` URL for
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`,
   `charge.dispute.created` and `charge.dispute.closed`. Set `STRIPE_WEBHOOK_SECRET` to its `whsec_…` value and deploy
   again.
7. Add the game's domain to Firebase Authentication's authorised domains if it is not there.
8. Build with `VITE_PAYMENTS_ENABLED=true` (for GitHub Pages, a repository variable of that
   name). Buy a pack with card `4242 4242 4242 4242`.

## Android

1. In Play Console, create one-time products with ids `coins_1000`, `coins_5500`,
   `coins_12000` and `starter_3000`. The starter pack stays hidden in the app until its product exists.
2. Enable the Google Play Android Developer API in the Google Cloud project, then invite the
   functions' service account in Play Console (Users and permissions) with access to financial
   data and order management.
3. In Firebase Authentication, enable the **Anonymous** provider. The app cannot show Google's
   sign-in popup, so purchases belong to an anonymous account on that install. Uninstalling the
   app loses unspent bought coins.
4. `npm install`, `npx cap sync android`, then test from an internal testing track with a
   licence tester.

## Before going live

- Switch to the live Stripe key and a live webhook.
- Publish terms, a privacy policy and a refund policy, and check tax duties for your countries.

## Testing locally

`npm run test:functions` runs the ledger and security-rule tests in the Firestore emulator
(needs Java; install `functions/` dependencies first).
