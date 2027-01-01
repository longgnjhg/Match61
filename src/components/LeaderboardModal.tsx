import { Capacitor } from '@capacitor/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ACHIEVEMENTS,
  type AchievementDefinition,
  ensureCareerStats,
  getAchievementValue,
  getClaimableAchievementCount,
  sortAchievementsForDisplay,
} from '../game/achievements';
import { getLeaderboardRankBadgeMeta } from '../game/animation';
import { soundEngine } from '../game/sound';
import { ensureSugarModeStats } from '../game/sugarModes';
import { DEFAULT_VISUAL_THEME } from '../game/themes';
import type { BoosterId, LeaderboardEntry, PlayerProgress, VisualThemeId } from '../game/types';
import {
  BoosterIcon,
  CheckGemIcon,
  CrownBadgeIcon,
  CrownSparklePip,
  DockTrophyIcon,
  FeverFlameIcon,
  HudStarIcon,
  MedalRibbonGemIcon,
  RestartSwirlIcon,
  SignInGemIcon,
  SignOutGemIcon,
  SugarCoinIcon,
} from './GameIcons';
import { PopupShell } from './PopupShell';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  loading: boolean;
  user: User | null;
  progress: PlayerProgress;
  authError: string | null;
  visualTheme?: VisualThemeId;
  onSignIn: () => void;
  onSignOut: () => void;
  /** Bought coins, which are lost with the account. */
  paidCoins: number;
  /** Resolves to true once the account is gone. */
  onDeleteAccount: () => Promise<boolean>;
  onRefresh: () => void;
  onUpdateDisplayName: (name: string) => void;
  onClaimAchievement: (achievementId: string) => AchievementDefinition | null;
  onClaimAllAchievements?: () => { claimed: AchievementDefinition[]; totalCoins: number };
  onClose: () => void;
}

type ModalSection = 'ranks' | 'trophies';
type SortTab = 'score' | 'stars' | 'streak';

const BOOSTER_TILE_BG: Record<BoosterId, string> = {
  hammer: 'border-emerald-300 bg-gradient-to-b from-emerald-400 to-emerald-600',
  colorBomb: 'border-amber-300 bg-gradient-to-b from-amber-400 to-amber-600',
  stripeBrush: 'border-sky-300 bg-gradient-to-b from-sky-400 to-sky-600',
  shuffle: 'border-lime-300 bg-gradient-to-b from-lime-500 to-emerald-700',
  magicWand: 'border-purple-300 bg-gradient-to-b from-violet-500 to-purple-700',
  candyUfo: 'border-cyan-300 bg-gradient-to-b from-cyan-400 via-sky-500 to-fuchsia-600',
};

const CROWN_SPARKLE_SLOTS = [
  { pos: '-top-1.5 -left-1.5', tx: '-3px', ty: '-4px', delay: '0s', size: 'h-3 w-3', color: '#fef08a' },
  { pos: '-top-1.5 -right-1.5', tx: '3px', ty: '-4px', delay: '0.28s', size: 'h-2.5 w-2.5', color: '#ffffff' },
  { pos: 'top-1/2 -right-2 -translate-y-1/2', tx: '4px', ty: '0px', delay: '0.56s', size: 'h-2.5 w-2.5', color: '#fde047' },
  { pos: '-bottom-1.5 -right-1', tx: '3px', ty: '3px', delay: '0.84s', size: 'h-2.5 w-2.5', color: '#f9a8d4' },
  { pos: '-bottom-1.5 -left-1', tx: '-3px', ty: '3px', delay: '1.12s', size: 'h-2.5 w-2.5', color: '#7dd3fc' },
  { pos: 'top-1/2 -left-2 -translate-y-1/2', tx: '-4px', ty: '0px', delay: '1.4s', size: 'h-2.5 w-2.5', color: '#fef08a' },
] as const;

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  loading,
  user,
  progress,
  authError,
  visualTheme = DEFAULT_VISUAL_THEME,
  onSignIn,
  onSignOut,
  paidCoins,
  onDeleteAccount,
  onRefresh,
  onUpdateDisplayName,
  onClaimAchievement,
  onClaimAllAchievements,
  onClose,
}) => {
  const isDark = true;
  const claimableTrophies = getClaimableAchievementCount(progress);
  const [section, setSection] = useState<ModalSection>(() =>
    claimableTrophies > 0 ? 'trophies' : 'ranks',
  );
  const [tab, setTab] = useState<SortTab>('score');
  const [nameInput, setNameInput] = useState(progress.displayName);
  const [nameSaved, setNameSaved] = useState(false);
  const [claimedBanner, setClaimedBanner] = useState<string | null>(null);
  const [deletion, setDeletion] = useState<'none' | 'asking' | 'deleting' | 'done'>('none');
  const saveTimerRef = useRef<number>(0);

  const handleConfirmDelete = async () => {
    setDeletion('deleting');
    setDeletion((await onDeleteAccount()) ? 'done' : 'none');
  };

  useEffect(() => {
    setNameInput(progress.displayName);
  }, [progress.displayName]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const careerStats = ensureCareerStats(progress.careerStats);
  const sugarStats = ensureSugarModeStats(progress.sugarModeStats);
  const claimedSet = useMemo(
    () => new Set(progress.claimedAchievements ?? []),
    [progress.claimedAchievements],
  );
  const unlockedCount = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (ach) => claimedSet.has(ach.id) || getAchievementValue(ach, progress) >= ach.target,
      ).length,
    [claimedSet, progress],
  );

  const sortedEntries = useMemo(() => {
    const list = [...entries];
    list.sort((a, b) => {
      if (tab === 'stars') {
        return b.totalStars - a.totalStars || b.totalScore - a.totalScore;
      }
      if (tab === 'streak') {
        return b.winStreak - a.winStreak || b.totalScore - a.totalScore;
      }
      return b.totalScore - a.totalScore;
    });
    return list;
  }, [entries, tab]);

  const currentRank = sortedEntries.findIndex((e) => e.isCurrentUser) + 1;

  const sortedAchievements = useMemo(
    () => sortAchievementsForDisplay(ACHIEVEMENTS, progress),
    [progress],
  );
  const readyAchievements = useMemo(
    () =>
      sortedAchievements.filter(
        (ach) => !claimedSet.has(ach.id) && getAchievementValue(ach, progress) >= ach.target,
      ),
    [claimedSet, progress, sortedAchievements],
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    soundEngine.playClick();
    onUpdateDisplayName(cleaned.slice(0, 32));
    setNameSaved(true);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      setNameSaved(false);
      saveTimerRef.current = 0;
    }, 1800);
  };

  const handleClaim = (id: string) => {
    const ach = onClaimAchievement(id);
    if (ach) {
      setClaimedBanner(`Unlocked ${ach.title}: +${ach.coins} Coins & ${ach.booster.label}!`);
    }
  };

  const handleClaimAll = () => {
    if (onClaimAllAchievements) {
      const { claimed, totalCoins } = onClaimAllAchievements();
      if (claimed.length > 0) {
        setClaimedBanner(
          `Claimed ${claimed.length} Trophies: +${totalCoins.toLocaleString()} Coins & ${claimed.length} Booster Rewards!`,
        );
      }
      return;
    }
    const first = readyAchievements[0];
    if (first) handleClaim(first.id);
  };

  return (
    <PopupShell
      ariaLabel="Global Leaderboard and Trophies"
      title="Hall of Fame"
      subtitle={
        <span className="tabular-nums">
          {unlockedCount}/{ACHIEVEMENTS.length} trophies unlocked
        </span>
      }
      icon={<DockTrophyIcon className="h-7 w-7 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.2)]" />}
      accent="indigo"
      visualTheme={visualTheme}
      maxWidthClass="max-w-2xl"
      closeLabel="Close leaderboard"
      bodyClassName="rankings-body flex flex-1 min-h-0 flex-col overflow-hidden"
      headerRight={
        section === 'ranks' ? (
          <button
            type="button"
            aria-label="Refresh leaderboard"
            onClick={() => {
              soundEngine.playClick();
              onRefresh();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/75 bg-white/18 text-white shadow-sm transition-all duration-150 hover:bg-white/30 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:h-10 sm:w-10"
          >
            <RestartSwirlIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        ) : undefined
      }
      subHeader={
        <div
          className={`border-b px-4 py-2.5 sm:px-5 ${
            isDark ? 'border-white/10 bg-black/20' : 'border-indigo-200/70 bg-indigo-50/60'
          }`}
        >
          <div
            role="tablist"
            aria-label="Hall of Fame sections"
            className={`grid grid-cols-2 gap-1.5 rounded-2xl p-1 ${
              isDark ? 'border border-white/10 bg-white/5' : 'bg-indigo-100/80'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'ranks'}
              onClick={() => {
                if (section !== 'ranks') soundEngine.playFilterSwitch();
                setSection('ranks');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap ${
                section === 'ranks'
                  ? isDark
                    ? 'bg-indigo-400 text-slate-950 shadow-[0_0_12px_rgba(129,140,248,0.45)]'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DockTrophyIcon className="h-4.5 w-4.5 shrink-0" />
              <span>Global Ranks</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={section === 'trophies'}
              onClick={() => {
                if (section !== 'trophies') soundEngine.playFilterSwitch();
                setSection('trophies');
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-display text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap ${
                section === 'trophies'
                  ? isDark
                    ? 'bg-indigo-400 text-slate-950 shadow-[0_0_12px_rgba(129,140,248,0.45)]'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MedalRibbonGemIcon className="h-4.5 w-4.5 shrink-0" />
              <span>Trophies</span>
              {claimableTrophies > 0 && (
                <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                  {claimableTrophies}
                </span>
              )}
            </button>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-slate-300 tabular-nums">
            {section === 'ranks' ? (
              <>
                Current Rank:{' '}
                <span className="font-extrabold text-white">
                  #{currentRank > 0 ? currentRank : '—'}
                </span>
                <span className="hidden text-slate-400 sm:inline">
                  {' '}
                  · {sortedEntries.length} players ranked
                </span>
              </>
            ) : (
              <>
                Unlocked:{' '}
                <span className="font-extrabold text-white">
                  {unlockedCount}/{ACHIEVEMENTS.length}
                </span>
                <span className="hidden text-slate-400 sm:inline">
                  {' '}
                  ·{' '}
                  {claimableTrophies > 0
                    ? `${claimableTrophies} ready to claim`
                    : 'All caught up'}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            data-testid="leaderboard-close-btn"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="candy-btn-green shrink-0 rounded-2xl px-6 py-2 font-display text-base font-bold whitespace-nowrap"
          >
            Close
          </button>
        </div>
      }
      onClose={onClose}
    >

        {section === 'ranks' ? (
          <>
            {/* Account & Player Profile Strip */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-3.5 py-2.5 sm:px-5 sm:py-3 ${
                isDark ? 'border-white/10 bg-black/20' : 'border-amber-100 bg-amber-50/70'
              }`}
            >
              <form onSubmit={handleSaveName} className="flex max-w-full items-center gap-2">
                <label htmlFor="player-name-input" className={`text-xs font-bold whitespace-nowrap ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Player Name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={32}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className={`w-36 min-w-0 shrink rounded-xl border px-2.5 min-h-[34px] py-1.5 text-xs font-bold focus:outline-none sm:w-44 ${
                    isDark
                      ? 'border-white/20 bg-slate-950/70 text-white focus:border-cyan-400'
                      : 'border-amber-300 bg-white text-slate-900 focus:border-rose-500'
                  }`}
                />
                <button
                  type="submit"
                  className={`rounded-xl px-3 min-h-[34px] py-1.5 text-xs font-bold whitespace-nowrap ${
                    isDark
                      ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {nameSaved ? 'Saved' : 'Save'}
                </button>
              </form>

              {user ? (
                <div className={`flex items-center gap-2 text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  <span className="max-w-[140px] truncate">Cloud Sync On</span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 min-h-[34px] py-1.5 text-xs font-bold whitespace-nowrap ${
                      isDark
                        ? 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SignOutGemIcon className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                  {deletion === 'none' && (
                    <button
                      type="button"
                      onClick={() => setDeletion('asking')}
                      className="min-h-[34px] px-1.5 py-1.5 text-xs font-bold whitespace-nowrap text-rose-300 underline underline-offset-2 hover:text-rose-200"
                    >
                      Delete Account
                    </button>
                  )}
                </div>
              ) : Capacitor.isNativePlatform() ? (
                // Google's sign-in window cannot open inside the app.
                <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Your progress is saved on this device.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 min-h-[34px] py-1.5 text-xs font-bold text-white shadow-sm hover:bg-sky-500 whitespace-nowrap"
                >
                  <SignInGemIcon className="h-3.5 w-3.5" />
                  Sign in with Google to Post Globally
                </button>
              )}
            </div>

            {user && (deletion === 'asking' || deletion === 'deleting') && (
              <div role="alert" className="border-b border-rose-400/40 bg-rose-950/70 px-4 py-3 text-xs font-semibold text-rose-100 sm:px-5">
                <p>
                  Delete your account for good? This removes your cloud save and your leaderboard
                  entry
                  {paidCoins > 0 && `, and you lose the ${paidCoins.toLocaleString()} coins you bought`}.
                  Your progress stays on this device. Google will ask you to sign in once more.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={deletion === 'deleting'}
                    onClick={() => void handleConfirmDelete()}
                    className="min-h-[34px] rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
                  >
                    {deletion === 'deleting' ? 'Deleting…' : 'Yes, Delete It'}
                  </button>
                  <button
                    type="button"
                    disabled={deletion === 'deleting'}
                    onClick={() => setDeletion('none')}
                    className="min-h-[34px] rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-60"
                  >
                    Keep My Account
                  </button>
                </div>
              </div>
            )}

            {!user && deletion === 'done' && (
              <p role="status" className="bg-emerald-950/70 px-4 py-2 text-xs font-semibold text-emerald-200 sm:px-5">
                Your account has been deleted.
              </p>
            )}

            {authError && (
              <div className={`px-4 py-2 text-xs font-semibold sm:px-5 ${isDark ? 'bg-rose-950/70 text-rose-200' : 'bg-rose-50 text-rose-700'}`}>
                {authError}
              </div>
            )}

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3 sm:px-5 sm:pt-4">
              <div
                className={`inline-flex items-center gap-1 rounded-xl p-1 ${
                  isDark ? 'border border-white/10 bg-black/30' : 'bg-slate-200/80'
                }`}
                role="tablist"
              >
                {(
                  [
                    { id: 'score', label: 'Global Top' },
                    { id: 'stars', label: 'By Stars' },
                    { id: 'streak', label: 'Win Streaks' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => {
                      if (tab !== item.id) soundEngine.playFilterSwitch();
                      setTab(item.id);
                    }}
                    className={`rounded-lg px-2.5 min-h-[34px] py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap sm:px-3 sm:text-xs ${
                      tab === item.id
                        ? isDark
                          ? 'bg-cyan-400 text-slate-950 shadow-sm'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="leaderboard-your-rank"
                disabled={currentRank <= 0}
                title={currentRank > 0 ? 'Jump to your position in the rankings' : undefined}
                onClick={(e) => {
                  soundEngine.playClick();
                  const modalRoot = e.currentTarget.closest('[role="dialog"]');
                  const row = modalRoot?.querySelector('[data-current-user="true"]');
                  if (row instanceof HTMLElement) {
                    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className={`rounded-lg border px-2.5 min-h-[34px] py-1 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors disabled:cursor-default sm:text-xs ${
                  isDark
                    ? 'border-cyan-400/35 bg-cyan-950/50 text-cyan-100 hover:border-cyan-300/70 hover:bg-cyan-900/50'
                    : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Your Rank: #{currentRank > 0 ? `${currentRank} ↓` : '—'}
              </button>
            </div>

            {/* Rankings Table */}
            <div
              className="rankings-list flex-1 overflow-y-auto px-3.5 py-3 sm:p-5"
              tabIndex={0}
              role="region"
              aria-label="Rankings"
            >
              <div className="space-y-2">
                {sortedEntries.map((entry, idx) => {
                  const rank = idx + 1;
                  const badgeMeta = getLeaderboardRankBadgeMeta(rank);
                  const sparkles = CROWN_SPARKLE_SLOTS.slice(0, badgeMeta.sparkleCount);
                  return (
                    <div
                      key={entry.playerId}
                      data-testid={`leaderboard-row-${rank}`}
                      data-current-user={entry.isCurrentUser ? 'true' : undefined}
                      className={`group flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2 transition-all duration-200 sm:gap-3 sm:px-4 sm:py-2.5 ${
                        entry.isCurrentUser
                          ? isDark
                            ? 'border-cyan-400/60 bg-cyan-950/45 shadow-sm hover:border-cyan-300/80'
                            : 'border-rose-400 bg-rose-50/90 shadow-sm'
                          : badgeMeta.tier === 'royal-gold'
                            ? 'border-amber-400/45 bg-gradient-to-r from-amber-500/14 via-black/35 to-amber-500/5 shadow-[0_4px_18px_rgba(245,158,11,0.14)] hover:border-amber-300/85 hover:shadow-[0_6px_22px_rgba(251,191,36,0.28)]'
                            : badgeMeta.isTopRank
                              ? 'border-white/20 bg-black/35 hover:border-white/40 hover:bg-black/45'
                              : isDark
                                ? 'border-white/12 bg-black/30 hover:border-white/25'
                                : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          data-testid={`leaderboard-badge-${rank}`}
                          className="relative flex h-9 w-9 shrink-0 items-center justify-center"
                        >
                          {badgeMeta.isTopRank && (
                            <span
                              aria-hidden="true"
                              className={`animate-crown-aura pointer-events-none absolute -inset-1 rounded-xl transition-opacity duration-200 ${
                                badgeMeta.tier === 'royal-gold'
                                  ? 'bg-gradient-to-br from-amber-300/45 via-yellow-200/30 to-orange-500/40 shadow-[0_0_16px_rgba(251,191,36,0.65)] group-hover:shadow-[0_0_22px_rgba(253,224,71,0.92)]'
                                  : badgeMeta.tier === 'silver'
                                    ? 'bg-sky-200/20 opacity-60 group-hover:opacity-100 group-hover:shadow-[0_0_14px_rgba(186,230,253,0.6)]'
                                    : 'bg-orange-300/20 opacity-55 group-hover:opacity-100 group-hover:shadow-[0_0_14px_rgba(251,146,60,0.55)]'
                              }`}
                            />
                          )}

                          <div
                            className={`relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl font-display text-sm font-bold tabular-nums transition-transform duration-200 ${
                              badgeMeta.isTopRank ? 'group-hover:scale-110' : ''
                            } ${
                              badgeMeta.tier === 'royal-gold'
                                ? 'border border-amber-100/95 bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 text-amber-950 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.85),0_2px_8px_rgba(245,158,11,0.55)]'
                                : badgeMeta.tier === 'silver'
                                  ? 'border border-white/85 bg-gradient-to-b from-slate-100 via-slate-300 to-slate-400 text-slate-900 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.9),0_2px_6px_rgba(148,163,184,0.4)]'
                                  : badgeMeta.tier === 'bronze'
                                    ? 'border border-amber-200/80 bg-gradient-to-b from-orange-200 via-amber-400 to-orange-600 text-orange-950 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.72),0_2px_6px_rgba(234,88,12,0.4)]'
                                    : isDark
                                      ? 'bg-white/10 text-slate-300'
                                      : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {badgeMeta.isTopRank && (
                              <span
                                aria-hidden="true"
                                className="animate-crown-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                              />
                            )}
                            {badgeMeta.hasCrown ? (
                              <CrownBadgeIcon className="relative z-10 h-5 w-5 drop-shadow-[0_1px_1px_rgba(120,53,15,0.45)] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3" />
                            ) : (
                              <span className="relative z-10">{rank}</span>
                            )}
                          </div>

                          {sparkles.map((sp, sIdx) => (
                            <span
                              key={sIdx}
                              aria-hidden="true"
                              className={`animate-crown-sparkle pointer-events-none absolute z-20 ${sp.pos} ${
                                badgeMeta.hasCrown
                                  ? 'opacity-90'
                                  : 'opacity-45 transition-opacity duration-200 group-hover:opacity-100'
                              }`}
                              style={
                                {
                                  animationDelay: sp.delay,
                                  '--spark-x': sp.tx,
                                  '--spark-y': sp.ty,
                                } as React.CSSProperties
                              }
                            >
                              <CrownSparklePip
                                color={
                                  badgeMeta.tier === 'silver'
                                    ? sIdx % 2 === 0
                                      ? '#e0f2fe'
                                      : '#ffffff'
                                    : badgeMeta.tier === 'bronze'
                                      ? sIdx % 2 === 0
                                        ? '#fed7aa'
                                        : '#fef08a'
                                      : sp.color
                                }
                                className={sp.size}
                              />
                            </span>
                          ))}
                        </div>

                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white max-[400px]:hidden"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          {entry.displayName.slice(0, 1).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <div className={`flex items-center gap-1.5 truncate text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            <span className="truncate">{entry.displayName}</span>
                            {entry.isCurrentUser && (
                              <span className={`text-xs font-extrabold ${isDark ? 'text-cyan-300' : 'text-rose-600'}`}>(You)</span>
                            )}
                          </div>
                          <div className={`flex items-center gap-1.5 text-[11px] font-semibold tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {entry.isBot && (
                              <span
                                title="Built-in rival, not a real player"
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] leading-none font-extrabold ${
                                  isDark ? 'bg-white/12 text-slate-300' : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                Bot
                              </span>
                            )}
                            <span className="truncate">Lv {entry.highestLevel} · {entry.winStreak} Streak</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-right tabular-nums">
                        <div className={`hidden items-center gap-1 text-xs font-bold sm:flex ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                          <HudStarIcon filled className="h-3.5 w-3.5" />
                          <span>{entry.totalStars}</span>
                        </div>
                        <div className={`hidden items-center gap-1 text-xs font-bold sm:flex ${isDark ? 'text-orange-300' : 'text-orange-600'}`}>
                          <FeverFlameIcon variant="gold" className="h-3.5 w-3.5" />
                          <span>{entry.winStreak}</span>
                        </div>
                        <div className={`min-w-[72px] font-display text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {entry.totalScore.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5" data-testid="trophy-room">
            {/* Compact Career Stats Line */}
            <div
              data-testid="trophy-career-strip"
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold tabular-nums ${
                isDark
                  ? 'border-white/12 bg-black/30 text-slate-400'
                  : 'border-amber-200/80 bg-white text-slate-600'
              }`}
            >
              <span>
                <strong className={isDark ? 'font-extrabold text-white' : 'font-extrabold text-slate-900'}>
                  {careerStats.candiesCleared.toLocaleString()}
                </strong>{' '}
                Candies Cleared
              </span>
              <span aria-hidden="true" className={isDark ? 'text-white/20' : 'text-slate-300'}>·</span>
              <span>
                <strong className={isDark ? 'font-extrabold text-white' : 'font-extrabold text-slate-900'}>
                  {careerStats.combosTriggered}
                </strong>{' '}
                Combos
              </span>
              <span aria-hidden="true" className={isDark ? 'text-white/20' : 'text-slate-300'}>·</span>
              <span>
                Best Chain{' '}
                <strong className={isDark ? 'font-extrabold text-white' : 'font-extrabold text-slate-900'}>
                  {careerStats.maxCascade > 0 ? `${careerStats.maxCascade}×` : '—'}
                </strong>
              </span>
              <span aria-hidden="true" className={isDark ? 'text-white/20' : 'text-slate-300'}>·</span>
              <span>
                <strong className={isDark ? 'font-extrabold text-white' : 'font-extrabold text-slate-900'}>
                  {careerStats.dailyChallengesWon}
                </strong>{' '}
                Daily Wins
              </span>
            </div>

            {/* Extra Game Mode Records Strip */}
            <div
              data-testid="trophy-mode-records"
              className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums"
            >
              <div className="rounded-2xl border border-purple-400/30 bg-purple-950/35 px-2.5 py-2">
                <div className="text-[10px] font-black tracking-wider text-purple-300 uppercase">Boss Wins</div>
                <div className="mt-0.5 font-display text-base font-bold text-white">{sugarStats.bossWins}</div>
              </div>
              <div className="rounded-2xl border border-amber-400/30 bg-amber-950/35 px-2.5 py-2">
                <div className="text-[10px] font-black tracking-wider text-amber-300 uppercase">Duel Wins</div>
                <div className="mt-0.5 font-display text-base font-bold text-white">{sugarStats.duelWins}</div>
              </div>
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/35 px-2.5 py-2">
                <div className="text-[10px] font-black tracking-wider text-emerald-300 uppercase">Zen Best</div>
                <div className="mt-0.5 font-display text-base font-bold text-white">
                  {sugarStats.zenBestScore > 0 ? sugarStats.zenBestScore.toLocaleString() : '—'}
                </div>
              </div>
            </div>

            {claimedBanner && (
              <div
                role="status"
                className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold sm:text-sm ${
                  isDark
                    ? 'border-emerald-400/40 bg-emerald-950/60 text-emerald-200'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckGemIcon className="h-4 w-4 shrink-0" />
                  {claimedBanner}
                </span>
              </div>
            )}

            {readyAchievements.length >= 2 && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-950/55 px-4 py-2.5 text-xs font-bold text-emerald-100">
                <span>{readyAchievements.length} trophies ready to claim!</span>
                <button
                  type="button"
                  data-testid="claim-all-trophies-btn"
                  onClick={handleClaimAll}
                  className="rounded-xl bg-emerald-500 px-3.5 min-h-[34px] py-1.5 font-display text-xs font-extrabold text-slate-950 shadow transition-colors hover:bg-emerald-400 active:scale-95 whitespace-nowrap"
                >
                  Claim All ({readyAchievements.length})
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {sortedAchievements.map((ach) => {
                const rawVal = getAchievementValue(ach, progress);
                const curVal = Math.min(ach.target, rawVal);
                const pct = Math.min(100, Math.round((curVal / ach.target) * 100));
                const isClaimed = claimedSet.has(ach.id);
                const isReady = curVal >= ach.target && !isClaimed;

                return (
                  <div
                    key={ach.id}
                    data-testid={`trophy-${ach.id}`}
                    className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 transition-colors ${
                      isReady
                        ? isDark
                          ? 'border-emerald-400 bg-emerald-950/45 shadow-sm'
                          : 'border-emerald-400 bg-emerald-50/70 shadow-sm'
                        : isClaimed
                          ? isDark
                            ? 'border-amber-400/35 bg-amber-950/25'
                            : 'border-amber-200/70 bg-white/75'
                          : isDark
                            ? 'border-white/12 bg-black/30'
                            : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 shadow-sm ${
                          BOOSTER_TILE_BG[ach.booster.id]
                        }`}
                      >
                        <BoosterIcon
                          id={ach.booster.id}
                          className="h-7 w-7 drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.3)]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h3 className={`truncate font-display text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {ach.title}
                          </h3>
                          <span className={`shrink-0 text-[11px] font-extrabold tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            {curVal}/{ach.target}
                          </span>
                        </div>
                        <p className={`mt-0.5 text-[11px] leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {ach.description}
                        </p>
                      </div>
                    </div>

                    <div className={`mt-2.5 h-2 w-full overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-slate-200/80'}`}>
                      <div
                        className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                          isClaimed || isReady
                            ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                            : 'bg-gradient-to-r from-amber-400 to-rose-500'
                        }`}
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className={`flex flex-wrap items-center gap-x-1.5 text-[11px] font-bold tabular-nums ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                        <span className="inline-flex items-center gap-1">
                          <SugarCoinIcon className="h-3.5 w-3.5 shrink-0" />
                          +{ach.coins}
                        </span>
                        <span aria-hidden="true" className={isDark ? 'text-white/25' : 'text-slate-300'}>·</span>
                        <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>{ach.booster.label}</span>
                      </div>

                      {isClaimed ? (
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'}`}>
                          <CheckGemIcon className="h-3.5 w-3.5" /> Claimed
                        </span>
                      ) : isReady ? (
                        <button
                          type="button"
                          onClick={() => handleClaim(ach.id)}
                          className="shrink-0 rounded-xl bg-emerald-600 px-3 min-h-[34px] py-1 font-display text-xs font-bold text-white shadow hover:bg-emerald-500 active:scale-95 whitespace-nowrap"
                        >
                          Claim
                        </button>
                      ) : (
                        <span className={`shrink-0 text-[11px] font-bold tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
                          {pct}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
    </PopupShell>
  );
};
