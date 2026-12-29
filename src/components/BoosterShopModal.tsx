import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BurstSparks } from './BurstSparks';
import { computeHudComboBurstParticles, computeWheelSpinState } from '../game/animation';
import {
  canClaimFreeWheelSpin,
  WHEEL_SLICES,
  WHEEL_SPIN_COST,
  type WheelSlice,
} from '../game/quests';
import {
  EXTRA_MOVES_AMOUNT,
  EXTRA_MOVES_COST,
  bundleSaving,
  SHOP_ITEMS,
  type ShopItem,
  type ShopItemId,
} from '../game/rewards';
import { soundEngine } from '../game/sound';
import type { BoosterId, BoosterInventory, VisualThemeId } from '../game/types';
import {
  BoosterIcon,
  CheckGemIcon,
  DailyGiftIcon,
  DiceGemIcon,
  HintSparkIcon,
  ShopBagGemIcon,
  SugarCoinIcon,
} from './GameIcons';
import { PopupShell } from './PopupShell';
import { CoinCounter } from './CoinCounter';
import { CoinShopPanel } from './CoinShopPanel';
import { splitCoinSpend, STARTER_PACK, type CoinGoal } from '../game/payments';
import { PAYMENTS_ENABLED } from '../store';

interface BoosterShopModalProps {
  coins: number;
  boosters: BoosterInventory;
  lastWheelSpinDate?: string;
  visualTheme: VisualThemeId;
  /** Bought coins, on top of the earned `coins`. They cannot pay for wheel spins. */
  paidCoins?: number;
  /** Whether this player can still buy the first-purchase pack. */
  starterOffer?: boolean;
  signedIn?: boolean;
  justPaid?: boolean;
  openOnCoins?: boolean;
  onSignIn?: () => void;
  signInError?: string | null;
  onCoinsPurchased?: () => void;
  onLeaving?: () => void;
  onBuyItem: (itemId: ShopItemId) => ShopItem | null | Promise<ShopItem | null>;
  onSpinWheel: () => { slice: WheelSlice; index: number; wasFree: boolean } | null;
  onOpenDaily: () => void;
  onClose: () => void;
}

const BOOSTER_TILE_BG: Record<BoosterId, string> = {
  hammer: 'border-emerald-300 bg-gradient-to-b from-emerald-400 to-emerald-600',
  colorBomb: 'border-amber-300 bg-gradient-to-b from-amber-400 to-amber-600',
  stripeBrush: 'border-sky-300 bg-gradient-to-b from-sky-400 to-sky-600',
  shuffle: 'border-lime-300 bg-gradient-to-b from-lime-500 to-emerald-700',
  magicWand: 'border-purple-300 bg-gradient-to-b from-violet-500 to-purple-700',
  candyUfo: 'border-cyan-300 bg-gradient-to-b from-cyan-400 via-sky-500 to-fuchsia-600',
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const p1 = polarToCartesian(cx, cy, r, startDeg);
  const p2 = polarToCartesian(cx, cy, r, endDeg);
  return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

export const BoosterShopModal: React.FC<BoosterShopModalProps> = ({
  coins,
  boosters,
  lastWheelSpinDate,
  visualTheme,
  onBuyItem,
  onSpinWheel,
  onOpenDaily,
  onClose,
  paidCoins = 0,
  starterOffer = false,
  signedIn = false,
  justPaid = false,
  openOnCoins = false,
  onSignIn = () => {},
  signInError,
  onCoinsPurchased = () => {},
  onLeaving,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'wheel' | 'coins'>(
    justPaid || openOnCoins ? 'coins' : 'shop',
  );
  const [charging, setCharging] = useState(false);
  const [shortNotice, setShortNotice] = useState('');
  const [coinGoal, setCoinGoal] = useState<CoinGoal | null>(
    openOnCoins && !justPaid ? { name: `+${EXTRA_MOVES_AMOUNT} Moves`, price: EXTRA_MOVES_COST } : null,
  );
  const balance = coins + paidCoins;
  const cheapestPrice = Math.min(...SHOP_ITEMS.map((item) => item.price));
  const openCoins = (goal: CoinGoal | null) => {
    soundEngine.playFilterSwitch();
    setShortNotice('');
    setCoinGoal(goal);
    setActiveTab('coins');
  };
  const [recentItem, setRecentItem] = useState<ShopItem | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [needleTilt, setNeedleTilt] = useState(0);
  const [wheelPrize, setWheelPrize] = useState<{ slice: WheelSlice; wasFree: boolean } | null>(null);
  const [wheelBurstSeq, setWheelBurstSeq] = useState(0);
  const animRef = useRef<number>(0);
  const settleTimerRef = useRef<number>(0);
  const wheelBurstParticles = useMemo(
    () =>
      wheelBurstSeq > 0
        ? computeHudComboBurstParticles(wheelPrize?.slice.jackpot ? 5 : 3, false)
        : [],
    [wheelBurstSeq, wheelPrize?.slice.jackpot],
  );

  const isDark = true;
  const freeSpinAvailable = canClaimFreeWheelSpin(lastWheelSpinDate);
  const canAffordSpin = freeSpinAvailable || coins >= WHEEL_SPIN_COST;

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!recentItem) return;
    const timer = window.setTimeout(() => setRecentItem(null), 3500);
    return () => window.clearTimeout(timer);
  }, [recentItem]);

  const handleSpinClickRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (activeTab !== 'wheel') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      e.preventDefault();
      handleSpinClickRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab]);

  const handleBuy = async (itemId: ShopItemId) => {
    setShortNotice('');
    const result = onBuyItem(itemId);
    const paying = result instanceof Promise;
    if (paying) setCharging(true);
    const purchased = await result;
    if (purchased) setRecentItem(purchased);
    else if (paying) setShortNotice('That did not go through. Check your connection and try again.');
    if (paying) setCharging(false);
  };

  const handleSpinClick = () => {
    if (spinning || !canAffordSpin) return;
    const result = onSpinWheel();
    if (!result) return;

    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);

    setSpinning(true);
    setWheelPrize(null);

    const sliceDeg = 360 / WHEEL_SLICES.length;
    // Slice i spans [i * sliceDeg, (i+1) * sliceDeg], centered at (i + 0.5) * sliceDeg.
    // Pointer sits at 0 deg (12 o'clock), so rotating wheel clockwise by (360 - centerDeg) brings slice i to top.
    const centerDeg = (result.index + 0.5) * sliceDeg;
    const targetMod = (360 - centerDeg) % 360;
    const startAngle = wheelAngle;
    const currentMod = ((startAngle % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta < 0) delta += 360;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fullTurns = prefersReduced ? 1 : 5;
    const endAngle = startAngle + fullTurns * 360 + delta;
    const durationMs = prefersReduced ? 450 : 2500;
    const startTs = performance.now();
    let lastTickSlot = Math.floor(startAngle / sliceDeg);
    let settled = false;

    const finishSpin = () => {
      if (settled) return;
      settled = true;
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = 0;
      }
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = 0;
      }
      setWheelAngle(endAngle);
      setNeedleTilt(0);
      setSpinning(false);
      setWheelPrize({ slice: result.slice, wasFree: result.wasFree });
      setWheelBurstSeq((n) => n + 1);
      soundEngine.playReward();
    };

    const step = (now: number) => {
      if (settled) return;
      const spinState = computeWheelSpinState(
        startAngle,
        endAngle,
        now - startTs,
        durationMs,
        sliceDeg,
      );
      setWheelAngle(spinState.angle);
      setNeedleTilt(spinState.needleTilt);

      const curSlot = Math.floor(spinState.angle / sliceDeg);
      if (curSlot !== lastTickSlot) {
        soundEngine.playWheelTick(curSlot);
        lastTickSlot = curSlot;
      }

      if (!spinState.done) {
        animRef.current = requestAnimationFrame(step);
      } else {
        finishSpin();
      }
    };

    // Wall-clock fallback guarantees the wheel finishes and unlocks even if rAF throttles in a background tab.
    settleTimerRef.current = window.setTimeout(finishSpin, durationMs + 180);
    animRef.current = requestAnimationFrame(step);
  };
  handleSpinClickRef.current = handleSpinClick;

  const sliceDeg = 360 / WHEEL_SLICES.length;

  return (
    <PopupShell
      ariaLabel="Sugar Booster Shop"
      title="Booster Shop"
      subtitle="Stock up with Sugar Coins"
      icon={<ShopBagGemIcon className="h-6 w-6 sm:h-7 sm:w-7" />}
      accent="amber"
      visualTheme={visualTheme}
      maxWidthClass="max-w-2xl"
      closeLabel="Close booster shop"
      locked={spinning}
      bodyClassName="flex-1 space-y-2 overflow-y-auto p-3 sm:p-3.5"
      headerRight={
        <div
          data-testid="shop-coins"
          className={`flex items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-sm font-extrabold tabular-nums shadow-sm ${
            isDark
              ? 'border-amber-400/50 bg-amber-950/65 text-amber-200'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <SugarCoinIcon className="h-4.5 w-4.5 shrink-0" />
          <CoinCounter id="shop" value={balance} />
          {PAYMENTS_ENABLED && (
            <button
              type="button"
              aria-label="Get coins"
              disabled={spinning}
              onClick={() => openCoins(null)}
              className="candy-btn-green -my-1 -mr-1.5 grid h-8 w-8 place-items-center rounded-xl text-lg leading-none font-black disabled:opacity-50"
            >
              +
            </button>
          )}
        </div>
      }
      subHeader={
        <div
          className={`border-b px-4 py-2.5 sm:px-5 ${
            isDark ? 'border-white/10 bg-black/20' : 'border-amber-200/70 bg-amber-50/70'
          }`}
        >
          <div
            role="tablist"
            aria-label="Shop sections"
            className={`grid ${PAYMENTS_ENABLED ? 'grid-cols-[1fr_1.6fr_1fr] [&_svg]:hidden sm:[&_svg]:block [&_button]:px-1.5' : 'grid-cols-2'} gap-1.5 rounded-2xl p-1 ${
              isDark ? 'border border-white/10 bg-white/5' : 'bg-amber-100/80'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shop'}
              disabled={spinning}
              onClick={() => {
                if (activeTab !== 'shop') soundEngine.playFilterSwitch();
                setActiveTab('shop');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap ${
                activeTab === 'shop'
                  ? isDark
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShopBagGemIcon className="h-4.5 w-4.5 shrink-0" />
              <span>Boosters</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'wheel'}
              disabled={spinning}
              onClick={() => {
                if (activeTab !== 'wheel') soundEngine.playFilterSwitch();
                setActiveTab('wheel');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap ${
                activeTab === 'wheel'
                  ? isDark
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DiceGemIcon className="h-4.5 w-4.5 shrink-0" />
              <span>Lucky Wheel</span>
              {freeSpinAvailable && (
                <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  Free
                </span>
              )}
            </button>

            {PAYMENTS_ENABLED && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'coins'}
                disabled={spinning}
                onClick={() => {
                  if (activeTab !== 'coins') soundEngine.playFilterSwitch();
                  setActiveTab('coins');
                }}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 font-display text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  activeTab === 'coins'
                    ? isDark
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white text-slate-900 shadow-sm'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SugarCoinIcon className="h-4.5 w-4.5 shrink-0" />
                <span>Coins</span>
              </button>
            )}
          </div>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={spinning}
            onClick={onOpenDaily}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-50 ${
              isDark
                ? 'border-amber-300/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            <DailyGiftIcon className="h-4 w-4 shrink-0" />
            <span>Daily Hub</span>
          </button>

          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            className="candy-btn-green min-h-[42px] rounded-2xl px-7 py-2 font-display text-base font-bold"
          >
            Close
          </button>
        </div>
      }
      onClose={onClose}
    >
          {signInError && activeTab === 'coins' && (
            <p role="alert" className="rounded-2xl border border-rose-400/60 bg-rose-950/80 px-4 py-2.5 text-xs font-bold text-rose-100">
              {signInError}
            </p>
          )}
          {shortNotice && (
            <p role="alert" className="sticky top-0 z-10 rounded-2xl border border-rose-400/60 bg-rose-950 px-4 py-2.5 text-xs font-bold text-rose-100 shadow-lg">
              {shortNotice}
            </p>
          )}
          {activeTab === 'coins' ? (
            <CoinShopPanel
              isDark={isDark}
              signedIn={signedIn}
              earned={coins}
              paid={paidCoins}
              justPaid={justPaid}
              starterOffer={starterOffer}
              goal={coinGoal}
              onGoalReady={() => {
                if (openOnCoins) return onClose();
                setCoinGoal(null);
                setActiveTab('shop');
              }}
              onSignIn={onSignIn}
              onPurchased={onCoinsPurchased}
              onLeaving={onLeaving}
            />
          ) : activeTab === 'shop' ? (
            <>
              {PAYMENTS_ENABLED && (starterOffer || balance < cheapestPrice) && (
                <button
                  type="button"
                  data-testid={starterOffer ? 'shop-starter-offer' : 'shop-low-coins'}
                  onClick={() => openCoins(null)}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-amber-400/60 bg-amber-950/80 px-4 py-2.5 text-left text-xs font-bold text-amber-100 hover:border-amber-300 sm:text-sm"
                >
                  <span className="flex items-center gap-2">
                    <SugarCoinIcon className="h-5 w-5 shrink-0" />
                    {starterOffer
                      ? `Starter Pack: ${STARTER_PACK.coins.toLocaleString()} coins, on your first purchase only.`
                      : 'Low on coins? Top up and get your boosters now.'}
                  </span>
                  <span className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-slate-950">{starterOffer ? 'See offer' : 'See packs'}</span>
                </button>
              )}
              {freeSpinAvailable && (
                <button
                  type="button"
                  data-testid="shop-free-spin-banner"
                  onClick={() => {
                    soundEngine.playFilterSwitch();
                    setActiveTab('wheel');
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-r from-emerald-950/85 via-teal-950/80 to-indigo-950/85 px-3.5 py-2 text-left text-xs font-bold text-emerald-100 shadow-sm transition-all duration-150 hover:border-emerald-300 hover:brightness-110 active:scale-[0.99] sm:text-sm"
                >
                  <span className="flex items-center gap-2">
                    <DiceGemIcon className="h-4.5 w-4.5 shrink-0" />
                    <span>Your Free Daily Lucky Wheel spin is ready!</span>
                  </span>
                  <span className="rounded-lg bg-emerald-400 px-2.5 py-0.5 font-display text-xs font-extrabold text-slate-950 whitespace-nowrap">
                    Spin Free →
                  </span>
                </button>
              )}

              {recentItem && (
                <div
                  role="status"
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold sm:text-sm ${
                    isDark
                      ? 'border-emerald-400/50 bg-emerald-950/75 text-emerald-100'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CheckGemIcon className="h-4 w-4 shrink-0" />
                    <span>Added {recentItem.name} to your booster dock!</span>
                  </div>
                  <span className="tabular-nums opacity-80">-{recentItem.price} Coins</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SHOP_ITEMS.map((item) => {
                  const affordable = splitCoinSpend(item.price, coins, paidCoins) !== null;
                  const isBundle = item.id === 'royalBundle';
                  const saving = bundleSaving(item);
                  const badge = saving > 0 ? `SAVE ${saving}%` : item.badge;
                  const isJustBought = recentItem?.id === item.id;
                  const ownedCount = !isBundle ? boosters[item.id as BoosterId] : null;

                  return (
                    <div
                      key={item.id}
                      className={`relative flex flex-col justify-between rounded-2xl border-2 p-2.5 transition-all duration-150 ${
                        isBundle ? 'sm:col-span-2 sm:flex-row sm:items-center sm:gap-4' : ''
                      } ${
                        isJustBought
                          ? 'border-emerald-300 bg-emerald-950/55 shadow-[0_0_18px_rgba(52,211,153,0.3)] ring-1 ring-emerald-300/40'
                          : isBundle
                            ? isDark
                              ? 'border-amber-400/65 bg-gradient-to-r from-amber-950/65 via-fuchsia-950/60 to-indigo-950/65 shadow-[0_6px_18px_rgba(251,191,36,0.14)]'
                              : 'border-amber-300 bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50'
                            : isDark
                              ? 'border-white/12 bg-white/6 hover:border-white/25 hover:bg-white/9'
                              : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isBundle ? (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-amber-200 bg-gradient-to-br from-amber-400 via-rose-500 to-purple-600 text-white shadow-md">
                            <HintSparkIcon className="h-5 w-5" />
                          </div>
                        ) : (
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 shadow-sm ${
                              BOOSTER_TILE_BG[item.id as BoosterId]
                            }`}
                          >
                            <BoosterIcon
                              id={item.id as BoosterId}
                              className="h-7 w-7 drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]"
                            />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3
                              className={`font-display text-[15px] font-bold leading-tight ${
                                isDark ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {item.name}
                            </h3>
                            {badge && (
                              <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                {badge}
                              </span>
                            )}
                            {ownedCount !== null && (
                              <span
                                className={`ml-auto rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                                  isDark
                                    ? 'bg-white/12 text-slate-200'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                Owned: {ownedCount}
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-0.5 text-[11.5px] leading-snug ${
                              isDark ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`mt-2 flex items-center justify-between gap-2 ${
                          isBundle ? 'sm:mt-0 sm:shrink-0 sm:flex-col sm:items-end' : ''
                        }`}
                      >
                        <div
                          className={`inline-flex items-center gap-1 text-xs font-extrabold tabular-nums ${
                            isDark ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          <SugarCoinIcon className="h-4 w-4 shrink-0" />
                          <span>{item.price.toLocaleString()} Coins</span>
                        </div>

                        <button
                          type="button"
                          disabled={charging}
                          aria-label={
                            !affordable && PAYMENTS_ENABLED
                              ? `Get coins for ${item.name}`
                              : `Buy ${item.name} for ${item.price} coins`
                          }
                          onClick={() => {
                            if (affordable) return void handleBuy(item.id);
                            if (PAYMENTS_ENABLED) return openCoins({ name: item.name, price: item.price });
                            setShortNotice(
                              `You need ${(item.price - coins - paidCoins).toLocaleString()} more coins for ${item.name}. Win levels or claim daily rewards to earn them.`,
                            );
                          }}
                          className={`min-h-[32px] rounded-xl px-3.5 py-1 font-display text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${
                            affordable
                              ? 'candy-btn-green'
                              : PAYMENTS_ENABLED
                                ? 'candy-btn-sky'
                                : isDark
                                ? 'border border-white/10 bg-white/8 text-slate-400'
                                : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {affordable
                            ? isBundle
                              ? 'Buy Bundle'
                              : 'Buy +1'
                            : PAYMENTS_ENABLED
                              ? 'Get coins'
                              : `Need ${(item.price - coins - paidCoins).toLocaleString()} more`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="wheel-tray flex flex-col items-center gap-4 py-1">
              {wheelPrize && (
                <div
                  role="status"
                  data-testid="wheel-prize-banner"
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border-2 px-4 py-2.5 text-xs font-bold sm:text-sm ${
                    wheelPrize.slice.jackpot
                      ? 'border-amber-400 bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-md'
                      : isDark
                        ? 'border-emerald-400/60 bg-emerald-950/80 text-emerald-100'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <HintSparkIcon className="h-5 w-5 shrink-0" />
                    <span>
                      You won <strong>{wheelPrize.slice.label}</strong>!
                    </span>
                  </div>
                  <span className="text-[11px] opacity-90 whitespace-nowrap">
                    {wheelPrize.wasFree ? 'Free Daily Spin' : `-${WHEEL_SPIN_COST} Coins`}
                  </span>
                </div>
              )}

              {/* Bespoke 8-Slice Candy Prize Wheel */}
              <div className="relative flex items-center justify-center">
                {/* Top Pointer Needle with Live Mechanical Peg Deflection */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2.5 left-1/2 z-20 origin-top drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
                  style={{
                    transform: `translateX(-50%) rotate(${needleTilt}deg)`,
                    transition: spinning ? 'none' : 'transform 160ms ease-out',
                  }}
                >
                  <svg width="34" height="34" viewBox="0 0 34 34">
                    <path
                      d="M17 31 L6 7 Q17 1 28 7 Z"
                      fill="#e11d48"
                      stroke="#fef08a"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <circle cx="17" cy="11" r="3.5" fill="#fef08a" />
                  </svg>
                </div>

                {wheelBurstSeq > 0 && wheelPrize && (
                  <span
                    key={`wheel-burst-${wheelBurstSeq}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
                  >
                    <span className="animate-combo-burst-ring absolute h-24 w-24 rounded-full border-2 border-amber-200/95 shadow-[0_0_22px_rgba(253,224,71,0.9)]" />
                    <BurstSparks particles={wheelBurstParticles} scaleX={1.45} scaleY={1.45} sizeScale={1.25} />
                  </span>
                )}

                <div
                  className="wheel-face h-[246px] w-[246px] sm:h-[272px] sm:w-[272px]"
                  style={{
                    transform: `rotate(${wheelAngle}deg)`,
                    willChange: 'transform',
                  }}
                >
                  <svg
                    viewBox="0 0 320 320"
                    className="h-full w-full drop-shadow-[0_10px_22px_rgba(0,0,0,0.32)]"
                    role="img"
                    aria-label="Lucky Sugar Prize Wheel"
                  >
                    <defs>
                      <linearGradient id="wheelGoldRim" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#fef08a" />
                        <stop offset="50%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#b45309" />
                      </linearGradient>
                    </defs>

                    {/* Outer Gold Rim */}
                    <circle cx="160" cy="160" r="154" fill="url(#wheelGoldRim)" stroke="#78350f" strokeWidth="4" />
                    <circle cx="160" cy="160" r="142" fill="#1e1b4b" />

                    {/* 8 Prize Wedges */}
                    {WHEEL_SLICES.map((slice, idx) => {
                      const startDeg = idx * sliceDeg;
                      const endDeg = (idx + 1) * sliceDeg;
                      const midDeg = startDeg + sliceDeg * 0.5;
                      const textPos = polarToCartesian(160, 160, 96, midDeg);
                      const pegPos = polarToCartesian(160, 160, 146, startDeg);

                      return (
                        <g key={slice.id}>
                          <path
                            d={buildSlicePath(160, 160, 140, startDeg, endDeg)}
                            fill={slice.color}
                            stroke="#ffffff"
                            strokeWidth="2.5"
                          />
                          <g transform={`translate(${textPos.x.toFixed(1)}, ${textPos.y.toFixed(1)}) rotate(${midDeg})`}>
                            <text
                              x="0"
                              y="4"
                              textAnchor="middle"
                              fill="#ffffff"
                              stroke="rgba(15,23,42,0.72)"
                              strokeWidth="4"
                              paintOrder="stroke fill"
                              fontFamily="Fredoka, sans-serif"
                              fontSize={slice.jackpot ? '17' : '15'}
                              fontWeight="700"
                            >
                              {slice.shortLabel}
                            </text>
                          </g>
                          <circle
                            cx={pegPos.x}
                            cy={pegPos.y}
                            r={spinning && idx % 2 === Math.floor(wheelAngle / 30) % 2 ? '5.2' : '4.2'}
                            fill={
                              spinning && idx % 2 === Math.floor(wheelAngle / 30) % 2
                                ? '#fef08a'
                                : '#fffbeb'
                            }
                            stroke="#92400e"
                            strokeWidth="1.6"
                          />
                        </g>
                      );
                    })}

                    {/* Center Crest Hub */}
                    <circle cx="160" cy="160" r="30" fill="url(#wheelGoldRim)" stroke="#ffffff" strokeWidth="4" />
                    <circle cx="160" cy="160" r="18" fill="#e11d48" />
                    <text
                      x="160"
                      y="165"
                      textAnchor="middle"
                      fill="#fef08a"
                      fontFamily="Fredoka, sans-serif"
                      fontSize="12"
                      fontWeight="700"
                    >
                      SPIN
                    </text>
                  </svg>
                </div>

                {/* Tactile clickable center SPIN hub overlay */}
                <button
                  type="button"
                  data-testid="wheel-center-spin-btn"
                  disabled={spinning || !canAffordSpin}
                  onClick={handleSpinClick}
                  aria-label={
                    freeSpinAvailable
                      ? 'Spin Lucky Wheel for free'
                      : `Spin Lucky Wheel for ${WHEEL_SPIN_COST} coins`
                  }
                  className="absolute left-1/2 top-1/2 z-20 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed"
                />
              </div>

              {/* Spin CTA & Info */}
              <div className="flex flex-col items-center gap-2 text-center">
                <button
                  type="button"
                  data-testid="wheel-spin-btn"
                  disabled={spinning || !canAffordSpin}
                  onClick={handleSpinClick}
                  className={`flex min-h-[48px] items-center gap-2 rounded-2xl px-7 py-3 font-display text-lg font-bold shadow-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap ${
                    spinning
                      ? 'cursor-wait border-2 border-amber-300 bg-amber-500 text-slate-950'
                      : freeSpinAvailable
                        ? 'candy-btn-green'
                        : canAffordSpin
                          ? 'candy-btn-rose'
                          : isDark
                            ? 'cursor-not-allowed border-2 border-white/10 bg-white/10 text-slate-400'
                            : 'cursor-not-allowed border-2 border-slate-200 bg-slate-100 text-slate-400'
                  }`}
                >
                  <DiceGemIcon className="h-5 w-5 shrink-0" />
                  <span>
                    {spinning
                      ? 'Spinning...'
                      : freeSpinAvailable
                        ? 'Free Daily Spin'
                        : `Spin · ${WHEEL_SPIN_COST} Coins`}
                  </span>
                </button>
                <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  {freeSpinAvailable
                    ? '1 Free Spin every UTC day · Win Boosters or up to 600 Coins!'
                    : `Extra spins cost ${WHEEL_SPIN_COST} Sugar Coins · Free spin resets tomorrow (UTC).`}
                </p>
              </div>
            </div>
          )}
    </PopupShell>
  );
};
