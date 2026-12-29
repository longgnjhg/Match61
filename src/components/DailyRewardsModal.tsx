import React, { useEffect, useMemo, useState } from 'react';
import {
  type DailyQuestDefinition,
  ensureCurrentQuestState,
  formatUtcResetCountdown,
  getClaimableDailyQuestCount,
  getDailyQuestsForDate,
  MASTER_QUEST_CHEST,
  sortDailyQuestsForDisplay,
} from '../game/quests';
import { DAILY_REWARDS, evaluateDailyStatus } from '../game/rewards';
import { soundEngine } from '../game/sound';
import { DEFAULT_VISUAL_THEME } from '../game/themes';
import type { BoosterId, DailyQuestState, DailyRewardDay, VisualThemeId } from '../game/types';
import {
  BoosterIcon,
  CheckGemIcon,
  DailyGiftIcon,
  DockTrophyIcon,
  HintSparkIcon,
  SugarCoinIcon,
  TargetBullseyeGemIcon,
} from './GameIcons';
import { CoinCounter } from './CoinCounter';
import { PopupShell } from './PopupShell';

interface DailyRewardsModalProps {
  lastClaimDate: string;
  dailyStreak: number;
  dailyQuests?: DailyQuestState;
  coins: number;
  visualTheme?: VisualThemeId;
  onClaim: () => DailyRewardDay | null;
  onClaimQuest: (questId: string) => DailyQuestDefinition | null;
  onClaimAllQuests?: () => { claimed: DailyQuestDefinition[]; totalCoins: number };
  onClaimMasterChest: () => boolean;
  onOpenShop?: () => void;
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

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({
  lastClaimDate,
  dailyStreak,
  dailyQuests,
  coins,
  visualTheme = DEFAULT_VISUAL_THEME,
  onClaim,
  onClaimQuest,
  onClaimAllQuests,
  onClaimMasterChest,
  onOpenShop,
  onClose,
}) => {
  const isDark = true;
  const status = evaluateDailyStatus(lastClaimDate, dailyStreak);
  const questState = ensureCurrentQuestState(dailyQuests);
  const quests = getDailyQuestsForDate(questState.dateKey);
  const sortedQuests = useMemo(
    () => sortDailyQuestsForDisplay(quests, questState),
    [quests, questState],
  );
  const readyQuests = useMemo(
    () =>
      sortedQuests.filter(
        (q) => !questState.claimedIds.includes(q.id) && (questState.progress[q.id] ?? 0) >= q.target,
      ),
    [questState.claimedIds, questState.progress, sortedQuests],
  );
  const claimableQuests = getClaimableDailyQuestCount(questState);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const resetCountdown = formatUtcResetCountdown(new Date(clockTick));

  const [activeTab, setActiveTab] = useState<'calendar' | 'quests'>(() =>
    !status.canClaim && claimableQuests > 0 ? 'quests' : 'calendar',
  );
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setClockTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!bannerMessage) return;
    const id = window.setTimeout(() => setBannerMessage(null), 4200);
    return () => window.clearTimeout(id);
  }, [bannerMessage]);

  const claimedQuestCount = quests.filter((q) => questState.claimedIds.includes(q.id)).length;
  const masterReady = claimedQuestCount === quests.length && !questState.masterClaimed;

  const handleClaimClick = () => {
    const reward = onClaim();
    if (reward) {
      setBannerMessage(
        `Claimed Day ${reward.day}: +${reward.coins.toLocaleString()} Coins${
          reward.booster ? ` & ${reward.booster.label}` : ''
        }!`,
      );
    }
  };

  const handleClaimQuestClick = (questId: string) => {
    const claimed = onClaimQuest(questId);
    if (claimed) {
      setBannerMessage(
        `Quest Complete — ${claimed.title}: +${claimed.coins.toLocaleString()} Coins & ${claimed.booster.label}!`,
      );
    }
  };

  const handleClaimAllQuestsClick = () => {
    if (onClaimAllQuests) {
      const { claimed, totalCoins } = onClaimAllQuests();
      if (claimed.length > 0) {
        setBannerMessage(
          `Claimed ${claimed.length} Quests: +${totalCoins.toLocaleString()} Coins & ${claimed.length} Booster Rewards!`,
        );
      }
      return;
    }
    const first = readyQuests[0];
    if (first) handleClaimQuestClick(first.id);
  };

  const handleClaimMasterClick = () => {
    const ok = onClaimMasterChest();
    if (ok) {
      setBannerMessage(
        `Opened ${MASTER_QUEST_CHEST.title}: ${MASTER_QUEST_CHEST.summary}!`,
      );
    }
  };

  return (
    <PopupShell
      ariaLabel="Daily Rewards and Quests"
      title="Daily Hub"
      subtitle={
        <span className="tabular-nums">
          Streak {status.effectiveStreak}/7 · <CoinCounter id="daily" value={coins} /> Coins
        </span>
      }
      icon={<DailyGiftIcon className="h-6.5 w-6.5 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.2)] sm:h-7 sm:w-7" />}
      accent="emerald"
      visualTheme={visualTheme}
      maxWidthClass="max-w-2xl"
      closeLabel="Close daily rewards"
      bodyClassName="flex-1 overflow-y-auto p-4 sm:p-5"
      subHeader={
        <div
          className={`border-b px-4 py-2.5 sm:px-5 ${
            isDark ? 'border-white/10 bg-black/20' : 'border-emerald-200/70 bg-emerald-50/60'
          }`}
        >
          <div
            role="tablist"
            aria-label="Daily reward sections"
            className={`grid grid-cols-2 gap-1.5 rounded-2xl p-1 ${
              isDark ? 'border border-white/10 bg-white/5' : 'bg-emerald-100/80'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'calendar'}
              onClick={() => {
                if (activeTab !== 'calendar') soundEngine.playFilterSwitch();
                setActiveTab('calendar');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap ${
                activeTab === 'calendar'
                  ? isDark
                    ? 'bg-emerald-400 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.4)]'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DailyGiftIcon className="h-4.5 w-4.5 shrink-0" />
              <span>7-Day Streak</span>
              {status.canClaim && (
                <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  1
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quests'}
              onClick={() => {
                if (activeTab !== 'quests') soundEngine.playFilterSwitch();
                setActiveTab('quests');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap ${
                activeTab === 'quests'
                  ? isDark
                    ? 'bg-emerald-400 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.4)]'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TargetBullseyeGemIcon className="h-4.5 w-4.5 shrink-0" />
              <span>Daily Quests</span>
              {claimableQuests > 0 && (
                <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                  {claimableQuests}
                </span>
              )}
            </button>
          </div>
        </div>
      }
      footer={
        <div className="flex flex-col gap-2.5">
          <p
            data-testid="daily-reset-countdown"
            className={`text-xs font-medium tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
          >
            {activeTab === 'quests'
              ? `${resetCountdown} · Complete all 3 for the Master Chest.`
              : status.canClaim
                ? `Claim today to keep your 7-day streak alive · ${resetCountdown}.`
                : `Today’s streak reward is claimed · ${resetCountdown}.`}
          </p>
          <div className="flex items-center justify-between gap-2.5">
            {onOpenShop ? (
              <button
                type="button"
                onClick={onOpenShop}
                className={`min-h-[42px] rounded-2xl border-2 px-4 py-2 font-display text-sm font-bold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                    : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                Booster Shop
              </button>
            ) : (
              <span />
            )}
            {activeTab === 'calendar' && status.canClaim ? (
              <button
                type="button"
                onClick={handleClaimClick}
                className="candy-btn-green min-h-[42px] rounded-2xl px-6 py-2 font-display text-base font-bold whitespace-nowrap shrink-0"
              >
                Claim Day {status.nextRewardDay}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="candy-btn-green min-h-[42px] rounded-2xl px-6 py-2 font-display text-base font-bold whitespace-nowrap shrink-0"
              >
                Close
              </button>
            )}
          </div>
        </div>
      }
      onClose={onClose}
    >
          {bannerMessage && (
            <div
              role="status"
              className={`mb-4 flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-bold sm:text-sm ${
                isDark
                  ? 'border-emerald-400/40 bg-emerald-950/60 text-emerald-200'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <HintSparkIcon className="h-5 w-5 shrink-0" />
                <span>{bannerMessage}</span>
              </div>
              <span className={`hidden text-xs sm:inline whitespace-nowrap ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                Added to inventory
              </span>
            </div>
          )}

          {activeTab === 'calendar' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DAILY_REWARDS.map((item) => {
                const isPast = item.day <= status.effectiveStreak;
                const isTodayReady = status.canClaim && item.day === status.nextRewardDay;
                const cardClass = `relative flex flex-col justify-between rounded-2xl border-2 p-3.5 text-left ${
                  item.grand ? 'col-span-2 sm:col-span-2' : ''
                } ${
                  isTodayReady
                    ? isDark
                      ? item.grand
                        ? 'cursor-pointer border-amber-300 bg-gradient-to-br from-amber-500/28 via-rose-950/65 to-fuchsia-950/60 shadow-[0_0_22px_rgba(251,191,36,0.38)] ring-1 ring-amber-300/50 transition-transform duration-150 hover:-translate-y-0.5 hover:border-amber-200 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300'
                        : 'cursor-pointer border-rose-400 bg-rose-950/55 shadow-[0_0_16px_rgba(251,113,133,0.3)] ring-1 ring-rose-300/35 transition-transform duration-150 hover:-translate-y-0.5 hover:border-rose-300 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300'
                      : 'cursor-pointer border-rose-500 bg-rose-50/70 shadow-md transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]'
                    : isPast
                      ? isDark
                        ? 'border-emerald-400/40 bg-emerald-950/40'
                        : 'border-emerald-300 bg-emerald-50/60'
                      : item.grand
                        ? isDark
                          ? 'border-amber-400/55 bg-gradient-to-br from-amber-500/18 via-fuchsia-950/45 to-amber-950/35 shadow-[0_0_20px_rgba(251,191,36,0.16)]'
                          : 'border-amber-400 bg-gradient-to-br from-amber-50 via-rose-50/70 to-amber-100/60 shadow-sm'
                        : isDark
                          ? 'border-white/12 bg-black/30'
                          : 'border-slate-200 bg-white'
                }`;
                const cardBody = (
                  <>
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`font-display text-sm whitespace-nowrap font-bold ${
                          item.grand
                            ? isDark
                              ? 'text-amber-200'
                              : 'text-amber-900'
                            : isDark
                              ? 'text-slate-100'
                              : 'text-slate-800'
                        }`}
                      >
                        Day {item.day}
                      </span>
                      {isPast && (
                        <span className={`inline-flex items-center gap-0.5 text-xs font-extrabold ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                          <CheckGemIcon className="h-3.5 w-3.5" /> Claimed
                        </span>
                      )}
                      {isTodayReady && (
                        <span className={`text-xs font-extrabold whitespace-nowrap max-[360px]:text-[10px] ${isDark ? 'text-rose-200' : 'text-rose-600'}`}>
                          <span className="max-[360px]:hidden">Tap to </span>Claim
                        </span>
                      )}
                      {item.grand && !isPast && !isTodayReady && (
                        <span
                          data-testid="daily-grand-badge"
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black tracking-wider uppercase whitespace-nowrap ${
                            isDark
                              ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
                              : 'border-amber-400 bg-amber-100 text-amber-900'
                          }`}
                        >
                          Grand Prize
                        </span>
                      )}
                    </div>

                    <div className="my-2.5 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        {item.booster && (
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-sm ${
                              item.grand ? 'ring-1 ring-amber-300/50' : ''
                            } ${
                              BOOSTER_TILE_BG[item.booster.id]
                            }`}
                          >
                            <BoosterIcon
                              id={item.booster.id}
                              className="h-7 w-7 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.3)]"
                            />
                          </div>
                        )}
                        <div
                          className={`font-display text-[13px] leading-snug font-bold ${
                            item.grand
                              ? isDark
                                ? 'text-amber-100'
                                : 'text-amber-950'
                              : isDark
                                ? 'text-white'
                                : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </div>
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-bold whitespace-nowrap tabular-nums ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                        <SugarCoinIcon className="h-4 w-4 shrink-0" />
                        <span>+{item.coins.toLocaleString()} Coins</span>
                      </div>
                      {item.booster && (
                        <div className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {item.booster.label}
                        </div>
                      )}
                    </div>
                  </>
                );
                return isTodayReady ? (
                  <button
                    key={item.day}
                    type="button"
                    data-testid={`daily-day-${item.day}`}
                    aria-label={`Claim Day ${item.day} reward: ${item.title}`}
                    onClick={handleClaimClick}
                    className={cardClass}
                  >
                    {cardBody}
                  </button>
                ) : (
                  <div
                    key={item.day}
                    data-testid={`daily-day-${item.day}`}
                    className={cardClass}
                  >
                    {cardBody}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {readyQuests.length >= 2 && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-950/55 px-4 py-2.5 text-xs font-bold text-emerald-100">
                  <span>{readyQuests.length} daily quests ready to claim!</span>
                  <button
                    type="button"
                    data-testid="claim-all-quests-btn"
                    onClick={handleClaimAllQuestsClick}
                    className="rounded-xl bg-emerald-500 px-3.5 py-1.5 font-display text-xs font-extrabold text-slate-950 shadow transition-colors hover:bg-emerald-400 active:scale-95 whitespace-nowrap"
                  >
                    Claim All ({readyQuests.length})
                  </button>
                </div>
              )}

              {/* 3 Rotating Daily Quests */}
              {sortedQuests.map((quest) => {
                const current = Math.min(quest.target, questState.progress[quest.id] ?? 0);
                const pct = Math.min(100, Math.round((current / quest.target) * 100));
                const claimed = questState.claimedIds.includes(quest.id);
                const ready = current >= quest.target && !claimed;

                return (
                  <div
                    key={quest.id}
                    className={`rounded-2xl border-2 p-3.5 sm:p-4 ${
                      claimed
                        ? isDark
                          ? 'border-emerald-400/40 bg-emerald-950/35'
                          : 'border-emerald-300 bg-emerald-50/55'
                        : ready
                          ? isDark
                            ? 'border-amber-400/60 bg-amber-950/40 shadow-sm'
                            : 'border-amber-400 bg-amber-50/75 shadow-sm'
                          : isDark
                            ? 'border-white/12 bg-black/30'
                            : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm ${
                            BOOSTER_TILE_BG[quest.booster.id]
                          }`}
                        >
                          <BoosterIcon
                            id={quest.booster.id}
                            className="h-7 w-7 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.3)]"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className={`font-display text-base font-bold leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {quest.title}
                          </h3>
                          <p className={`mt-0.5 text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            {quest.description}
                          </p>
                          <div className={`mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-bold tabular-nums ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                            <span className="inline-flex items-center gap-1">
                              <SugarCoinIcon className="h-3.5 w-3.5 shrink-0" />
                              +{quest.coins} Coins
                            </span>
                            <span aria-hidden="true" className={isDark ? 'text-white/25' : 'text-slate-300'}>
                              ·
                            </span>
                            <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>{quest.booster.label}</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {claimed ? (
                          <span className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'}`}>
                            <CheckGemIcon className="h-3.5 w-3.5" /> Claimed
                          </span>
                        ) : ready ? (
                          <button
                            type="button"
                            onClick={() => handleClaimQuestClick(quest.id)}
                            className="rounded-xl bg-emerald-600 px-4 py-1.5 font-display text-sm font-bold text-white shadow transition-transform hover:bg-emerald-500 active:scale-95 whitespace-nowrap"
                          >
                            Claim
                          </button>
                        ) : (
                          <span className={`inline-block rounded-xl px-2.5 py-1 text-xs font-extrabold tabular-nums whitespace-nowrap ${isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                            {current}/{quest.target}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className={`mt-3 h-2 w-full overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-slate-200/80'}`}>
                      <div
                        className={`h-full origin-left rounded-full transition-transform duration-300 ${
                          claimed || ready
                            ? 'bg-gradient-to-r from-emerald-400 to-emerald-500'
                            : 'bg-gradient-to-r from-amber-400 to-rose-500'
                        }`}
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Daily Master Chest Bonus */}
              <div
                className={`rounded-2xl border-2 p-4 ${
                  questState.masterClaimed
                    ? isDark
                      ? 'border-emerald-400/40 bg-emerald-950/35'
                      : 'border-emerald-300 bg-emerald-50/70'
                    : masterReady
                      ? isDark
                        ? 'border-amber-400 bg-gradient-to-r from-amber-950/60 via-rose-950/60 to-amber-950/60 shadow-md'
                        : 'border-amber-400 bg-gradient-to-r from-amber-50 via-rose-50 to-amber-50 shadow-md'
                      : isDark
                        ? 'border-amber-400/30 bg-black/30'
                        : 'border-amber-200/80 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow">
                      <DockTrophyIcon className="h-6 w-6" />
                    </div>
                    <div>
                      <div className={`font-display text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {MASTER_QUEST_CHEST.title}
                      </div>
                      <div className={`text-xs font-semibold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                        {MASTER_QUEST_CHEST.summary}
                      </div>
                    </div>
                  </div>

                  {questState.masterClaimed ? (
                    <span className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'}`}>
                      <CheckGemIcon className="h-3.5 w-3.5" /> Opened
                    </span>
                  ) : masterReady ? (
                    <button
                      type="button"
                      onClick={handleClaimMasterClick}
                      className="candy-btn-rose rounded-xl px-4 py-2 font-display text-sm font-bold whitespace-nowrap"
                    >
                      Open Chest
                    </button>
                  ) : (
                    <span className={`text-xs font-extrabold tabular-nums whitespace-nowrap ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {claimedQuestCount} / {quests.length} Quests
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
    </PopupShell>
  );
};
