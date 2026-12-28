/** Buying coin packs: Stripe Checkout on the web, Google Play Billing in the Android app. */
import { Capacitor } from '@capacitor/core';
import { createCheckout, currentUid, ensurePurchaseAccount, redeemPlay } from './cloud';
import { packsOnSale, STARTER_PACK, type CoinPackId } from './game/payments';

/** Off unless the build sets it, so nothing is for sale until the server is deployed. */
export const PAYMENTS_ENABLED = import.meta.env?.VITE_PAYMENTS_ENABLED === 'true';

const ALL_PACKS = packsOnSale(true);

const isAndroid = () => Capacitor.getPlatform() === 'android';

/** The web needs a sign-in so that paid coins outlive the browser's storage. */
export const needsSignInToBuy = (signedIn: boolean): boolean => !signedIn && !isAndroid();

async function billing() {
  const { NativePurchases, PURCHASE_TYPE } = await import('@capgo/native-purchases');
  return { NativePurchases, productType: PURCHASE_TYPE.INAPP };
}

export async function buyPack(
  packId: CoinPackId,
  beforeLeaving?: () => void,
): Promise<'redirecting' | 'credited' | 'pending'> {
  if (!isAndroid()) {
    const { url } = await createCheckout(packId);
    beforeLeaving?.();
    window.location.assign(url);
    return 'redirecting';
  }
  const uid = await ensurePurchaseAccount();
  const { NativePurchases, productType } = await billing();
  const purchase = await NativePurchases.purchaseProduct({
    productIdentifier: packId,
    productType,
    appAccountToken: uid,
    // The server consumes the purchase after crediting it. Until then Google keeps it
    // open, so `recoverPurchases` can finish one that was interrupted.
    isConsumable: false,
    autoAcknowledgePurchases: false,
  });
  if (!purchase.purchaseToken) return 'pending';
  return (await redeemPlay(packId, purchase.purchaseToken)).status;
}

/** Redeems Play purchases that were paid for but never reached the server. */
export async function recoverPurchases(): Promise<void> {
  if (!PAYMENTS_ENABLED || !isAndroid() || !(await currentUid())) return;
  const { NativePurchases, productType } = await billing();
  const { purchases } = await NativePurchases.getPurchases({ productType });
  for (const purchase of purchases) {
    const paid = purchase.purchaseState === '1';
    // The starter pack stays owned for good; it is acknowledged once its coins are given.
    if (purchase.productIdentifier === STARTER_PACK.id && purchase.isAcknowledged) continue;
    if (paid && purchase.purchaseToken && ALL_PACKS.some((p) => p.id === purchase.productIdentifier)) {
      // One that fails (another account's, say) must not block the rest.
      await redeemPlay(purchase.productIdentifier, purchase.purchaseToken).catch(() => {});
    }
  }
}

/** On Android, false when Google has already sold it to this person or it is not set up there. */
export async function canSellStarter(): Promise<boolean> {
  if (!isAndroid()) return true;
  const { NativePurchases, productType } = await billing();
  const { purchases } = await NativePurchases.getPurchases({ productType });
  if (purchases.some((p) => p.productIdentifier === STARTER_PACK.id)) return false;
  return Boolean((await packPrices())[STARTER_PACK.id]);
}

/** The server turned the starter pack down: this account has bought before, or is paying now. */
export const isStarterRefusal = (packId: CoinPackId, error: unknown): boolean =>
  packId === STARTER_PACK.id && (error as { code?: string }).code === 'functions/failed-precondition';

export interface PackPrice {
  label: string;
  amount: number;
}

/** What each pack costs: Play's localised prices, or on the web the US dollars Stripe charges. */
export const WEB_PRICES = Object.fromEntries(
  ALL_PACKS.map((p) => [p.id, { label: `$${(p.usdCents / 100).toFixed(2)}`, amount: p.usdCents / 100 }]),
) as Record<CoinPackId, PackPrice>;

export async function packPrices(): Promise<Partial<Record<CoinPackId, PackPrice>>> {
  if (!isAndroid()) return WEB_PRICES;
  const { NativePurchases, productType } = await billing();
  const { products } = await NativePurchases.getProducts({
    productIdentifiers: ALL_PACKS.map((p) => p.id),
    productType,
  });
  return Object.fromEntries(
    products.map((p) => [p.identifier, { label: p.priceString, amount: p.price }]),
  );
}
