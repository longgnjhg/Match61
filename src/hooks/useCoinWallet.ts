import { useCallback, useEffect, useRef, useState } from 'react';
import { currentUid, fetchPaidWallet, spendPaidCoins } from '../cloud';
import { loadPendingSpend, savePendingSpend, type CoinSplit, type PendingSpend } from '../game/payments';
import { canSellStarter, PAYMENTS_ENABLED, recoverPurchases } from '../store';

interface Options {
  /** Changes when someone signs in or out. */
  userId: string | null;
  /** Stripe has just sent the player back, so the coins may still be on their way. */
  awaitingCredit: boolean;
  /** Hands over something a spend interrupted by a reload had paid for. */
  onRecovered: (pending: PendingSpend) => void;
}

/** The paid-coin balance, and spending from it. Does nothing while payments are off. */
export function useCoinWallet({ userId, awaitingCredit, onRecovered }: Options) {
  const [paidCoins, setPaidCoins] = useState(0);
  /** Whether to offer the first-purchase pack. Stays off until the server has answered. */
  const [starterOffer, setStarterOffer] = useState(false);
  const recoveredRef = useRef(onRecovered);
  recoveredRef.current = onRecovered;
  const settlingRef = useRef<Promise<boolean> | null>(null);

  const refresh = useCallback(async () => {
    if (!PAYMENTS_ENABLED) return;
    // Offline: keep showing what was last known.
    const wallet = await fetchPaidWallet().catch(() => null);
    if (!wallet) return;
    setPaidCoins(wallet.balance);
    setStarterOffer(!wallet.hasBought && (await canSellStarter().catch(() => false)));
  }, []);

  /** Charges and clears the pending spend. False while its outcome is unknown. */
  const charge = useCallback(async (pending: PendingSpend): Promise<CoinSplit | null | 'unknown'> => {
    try {
      const { balance } = await spendPaidCoins(pending.requestId, pending.fromPaid);
      savePendingSpend(null);
      setPaidCoins(balance);
      return pending;
    } catch (error) {
      if ((error as { code?: string }).code !== 'functions/failed-precondition') return 'unknown';
      savePendingSpend(null);
      void refresh();
      return null;
    }
  }, [refresh]);

  const settlePending = useCallback((): Promise<boolean> => {
    settlingRef.current ??= (async () => {
      const uid = await currentUid().catch(() => null);
      const pending = uid ? loadPendingSpend(uid) : null;
      if (!pending) return true;
      const outcome = await charge(pending);
      if (outcome && outcome !== 'unknown') recoveredRef.current(pending);
      return outcome !== 'unknown';
    })().finally(() => {
      settlingRef.current = null;
    });
    return settlingRef.current;
  }, [charge]);

  useEffect(() => {
    if (!PAYMENTS_ENABLED) return;
    void recoverPurchases()
      .catch(() => {})
      .then(settlePending)
      .then(refresh);
  }, [userId, refresh, settlePending]);

  useEffect(() => {
    if (!PAYMENTS_ENABLED || !awaitingCredit) return;
    // Stripe's notice to the server usually takes a few seconds.
    const timers = [2, 5, 10, 20].map((s) => window.setTimeout(() => void refresh(), s * 1000));
    return () => timers.forEach(window.clearTimeout);
  }, [awaitingCredit, refresh]);

  /** Takes the paid share of a price. Null when it could not be, and nothing was delivered. */
  const spend = useCallback(
    async (itemId: PendingSpend['itemId'], split: CoinSplit): Promise<CoinSplit | null> => {
      if (!(await settlePending())) return null;
      const uid = await currentUid().catch(() => null);
      if (!uid) return null;
      const pending: PendingSpend = { ...split, uid, itemId, requestId: crypto.randomUUID() };
      savePendingSpend(pending);
      const outcome = await charge(pending);
      return outcome === 'unknown' ? null : outcome;
    },
    [charge, settlePending],
  );

  // Just back from paying: the server may not have heard yet, so do not offer it again.
  return { paidCoins: Math.max(0, paidCoins), starterOffer: starterOffer && !awaitingCredit, refresh, spend };
}
