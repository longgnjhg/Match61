import React, { useEffect, useRef, useState } from 'react';
import { clearHeldRun } from '../game/heldRun';
import {
  packBonuses,
  packsOnSale,
  smallestPackFor,
  STARTER_PACK,
  type CoinGoal,
  type CoinPackId,
} from '../game/payments';
import { EXTRA_MOVES_AMOUNT, EXTRA_MOVES_COST } from '../game/rewards';
import { buyPack, isStarterRefusal, needsSignInToBuy, packPrices, WEB_PRICES, type PackPrice } from '../store';
import { SugarCoinIcon } from './GameIcons';

interface CoinShopPanelProps {
  isDark: boolean;
  signedIn: boolean;
  earned: number;
  paid: number;
  /** Set when the player has just come back from paying. */
  justPaid: boolean;
  /** Whether this player can still buy the first-purchase pack. */
  starterOffer?: boolean;
  /** What the player is short of coins for, if that is why they are here. */
  goal?: CoinGoal | null;
  /** Goes back to where the goal can be bought. */
  onGoalReady?: () => void;
  onSignIn: () => void;
  onPurchased: () => void;
  /** Called just before the page is left for the web checkout. */
  onLeaving?: () => void;
}

export const CoinShopPanel: React.FC<CoinShopPanelProps> = ({
  isDark,
  signedIn,
  earned,
  paid,
  justPaid,
  starterOffer = false,
  goal = null,
  onGoalReady,
  onSignIn,
  onPurchased,
  onLeaving,
}) => {
  const [buying, setBuying] = useState<CoinPackId | null>(null);
  const [message, setMessage] = useState(
    justPaid ? 'Thank you! Your coins appear here as soon as the payment is confirmed.' : '',
  );
  const [prices, setPrices] = useState<Partial<Record<CoinPackId, PackPrice>>>(WEB_PRICES);
  const signInFirst = needsSignInToBuy(signedIn);

  // The shop list may have been scrolled down when this tab replaced it.
  const topRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
    topRef.current?.scrollIntoView({ block: 'end' });
  }, []);

  useEffect(() => {
    void packPrices().then(setPrices, () => {});
    // Coming back with the Back button can restore this page as it was left.
    const restored = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      clearHeldRun();
      setBuying(null);
    };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);

  const buy = async (packId: CoinPackId) => {
    setBuying(packId);
    setMessage('');
    try {
      const result = await buyPack(packId, onLeaving);
      if (result === 'redirecting') return; // Leave the buttons busy while the page unloads.
      setMessage(
        result === 'pending'
          ? 'Your payment is pending. The coins arrive once Google confirms it.'
          : 'Coins added. Thank you!',
      );
      onPurchased();
    } catch (error) {
      if (isStarterRefusal(packId, error)) {
        setMessage('The Starter Pack is for a first purchase only, and this account has already bought coins or has a payment on its way.');
        onPurchased(); // Reads the wallet again, which takes the offer away.
      } else {
        setMessage('The purchase did not go through. Please try again.');
      }
    }
    setBuying(null);
  };

  const balance = earned + paid;
  const missing = goal ? Math.max(0, goal.price - balance) : 0;
  const coveringPack = smallestPackFor(missing, starterOffer);
  const onSale = packsOnSale(starterOffer);
  const shown = [...onSale].sort((a, b) => Number(b.id === STARTER_PACK.id) - Number(a.id === STARTER_PACK.id));
  const bonuses = packBonuses(
    Object.fromEntries(Object.entries(prices).map(([id, price]) => [id, price.amount])),
  );
  const topBonus = Math.max(...onSale.map((pack) => bonuses[pack.id]));

  const card = isDark ? 'border-white/12 bg-white/6 text-white' : 'border-amber-200 bg-white text-slate-900';

  return (
    <div className="space-y-2.5">
      <div ref={topRef} />
      {goal && (
        <div data-testid="coin-goal" className={`space-y-2 rounded-2xl border-2 px-4 py-3 ${card}`}>
          <div className="flex items-baseline justify-between gap-2 font-display text-base font-bold">
            <span>{missing > 0 ? `${missing.toLocaleString()} coins to go for ${goal.name}` : `You have enough for ${goal.name}`}</span>
            <span className="shrink-0 text-xs font-extrabold tabular-nums">
              {Math.max(0, Math.min(balance, goal.price)).toLocaleString()} / {goal.price.toLocaleString()}
            </span>
          </div>
          <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-black/40">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500 transition-[width] duration-500"
              style={{ width: `${Math.max(0, Math.min(100, (balance / goal.price) * 100))}%` }}
            />
          </div>
          {missing > 0 ? (
            <p className="text-xs font-semibold opacity-85">
              Get a pack below, or earn coins free from levels, quests and daily rewards.
            </p>
          ) : (
            onGoalReady && (
              <button type="button" onClick={onGoalReady} className="candy-btn-green w-full rounded-xl px-4 py-2 font-display text-sm font-bold">
                Go back and get it
              </button>
            )
          )}
        </div>
      )}
      {message && (
        <p role="status" className="rounded-2xl border border-emerald-400/60 bg-emerald-950/80 px-4 py-2.5 text-xs font-bold text-emerald-100">
          {message}
        </p>
      )}
      {signInFirst && (
        <button type="button" onClick={onSignIn} className="candy-btn-sky w-full rounded-2xl px-4 py-2.5 font-display text-base font-bold">
          Sign in with Google to buy coins
        </button>
      )}
      <ul className="space-y-2">
        {shown.map((pack) => {
          const isStarter = pack.id === STARTER_PACK.id;
          const covers = pack.id === coveringPack;
          const isBestValue = topBonus > 0 && bonuses[pack.id] === topBonus;
          return (
            <li
              key={pack.id}
              data-testid={`coin-pack-${pack.id}`}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3 ${card} ${
                covers ? '!border-emerald-400' : isBestValue ? '!border-amber-400' : ''
              } ${isStarter ? 'bg-gradient-to-r from-fuchsia-900 to-indigo-900' : ''}`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <SugarCoinIcon className="h-8 w-8 shrink-0" />
                <div className="min-w-0">
                  {isStarter && (
                    <div className="text-xs font-extrabold text-amber-200">Starter Pack: first purchase only</div>
                  )}
                  <div className="font-display text-lg leading-tight font-bold">
                    {pack.coins.toLocaleString()} Coins
                  </div>
                  <div className="text-xs font-semibold opacity-85">
                    Buys +{EXTRA_MOVES_AMOUNT} Moves {Math.floor(pack.coins / EXTRA_MOVES_COST)} times
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1 text-[11px] leading-none font-extrabold empty:hidden">
                    {covers && <span className="rounded-md bg-emerald-400 px-1.5 py-1 text-slate-950">Covers {goal?.name}</span>}
                    {isBestValue && <span className="rounded-md bg-amber-400 px-1.5 py-1 text-slate-950">Best value</span>}
                    {bonuses[pack.id] > 0 && (
                      <span className="rounded-md bg-fuchsia-700 px-1.5 py-1 text-white">
                        +{bonuses[pack.id]}% extra
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={buying !== null}
                aria-label={`${signInFirst ? 'Sign in to buy' : 'Buy'} ${pack.coins.toLocaleString()} coins`}
                onClick={() => (signInFirst ? onSignIn() : void buy(pack.id))}
                className="candy-btn-green min-h-[44px] min-w-24 shrink-0 rounded-xl px-4 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {buying === pack.id ? 'Opening…' : (prices[pack.id] ?? WEB_PRICES[pack.id]).label}
              </button>
            </li>
          );
        })}
      </ul>
      <p className={`rounded-2xl border px-4 py-2.5 text-xs font-bold ${card}`}>
        {earned.toLocaleString()} earned · {paid.toLocaleString()} bought. Earned coins are spent first.
        Bought coins buy boosters and extra moves, not Lucky Wheel spins. Under 18? Ask a parent before buying.
      </p>
    </div>
  );
};
