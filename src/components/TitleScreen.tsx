import React, { useEffect, useMemo, useState } from 'react';
import { BurstSparks } from './BurstSparks';
import { computeHudComboBurstParticles } from '../game/animation';
import { getWinStreakTier } from '../game/rewards';
import { MUSIC_TRACK_THEMES, soundEngine, type MusicTrackTheme } from '../game/sound';
import { getBossMaxHp } from '../game/sugarModes';
import { getLevelById } from '../game/levels';
import { UI_ICON_PATHS } from '../game/spriteAtlas';
import { getVisualTheme } from '../game/themes';
import type { VisualThemeId } from '../game/types';
import {
  AudioSpeakerIcon,
  CrownBadgeIcon,
  DockMapIcon,
  DockPaletteIcon,
  DockTrophyIcon,
  FeverFlameIcon,
  GraphicsSlidersIcon,
  GuideBookIcon,
  HudStarIcon,
  PlayGemIcon,
  RushBoltIcon,
  SugarCoinIcon,
  WorkshopBrushIcon,
} from './GameIcons';
import { RoyalCrest } from './RoyalCrest';
import { CoinCounter } from './CoinCounter';
import { FullscreenButton } from './FullscreenButton';
import { useExitGhost } from '../hooks/useExitGhost';

interface TitleScreenProps {
  currentLevel: number;
  musicEnabled?: boolean;
  musicTrackTheme?: MusicTrackTheme;
  onToggleMusic?: () => void;
  onChangeMusicTrackTheme?: (theme: MusicTrackTheme) => void;
  totalStars: number;
  coins: number;
  winStreak: number;
  dailyClaimable: boolean;
  dailyReadyCount?: number;
  freeWheelSpin?: boolean;
  claimableChestsCount: number;
  claimableTrophiesCount?: number;
  customLevelsCount?: number;
  rushBestScore?: number;
  rushBestWave?: number;
  bossWins?: number;
  duelWins?: number;
  zenBestScore?: number;
  modalOpen?: boolean;
  ambientEffects?: boolean;
  muted?: boolean;
  clickSwapSfxEnabled?: boolean;
  visualTheme: VisualThemeId;
  onStartPlay: () => void;
  onStartRush?: () => void;
  onStartBoss?: () => void;
  onStartDuel?: () => void;
  onStartZen?: () => void;
  onOpenLevels: () => void;
  onOpenStudio?: () => void;
  onOpenThemes: () => void;
  onOpenGraphics?: () => void;
  onOpenDaily: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenGuide?: () => void;
  onToggleMute?: () => void;
  onToggleClickSwapSfx?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  currentLevel,
  musicEnabled = false,
  musicTrackTheme = 'auto',
  onToggleMusic,
  onChangeMusicTrackTheme,
  totalStars,
  coins,
  winStreak,
  dailyClaimable,
  dailyReadyCount = 0,
  freeWheelSpin = false,
  claimableChestsCount,
  claimableTrophiesCount = 0,
  customLevelsCount = 0,
  rushBestScore = 0,
  rushBestWave = 1,
  bossWins = 0,
  duelWins = 0,
  zenBestScore = 0,
  modalOpen = false,
  ambientEffects = true,
  muted = false,
  visualTheme,
  onStartPlay,
  onStartRush,
  onStartBoss,
  onStartDuel,
  onStartZen,
  onOpenLevels,
  onOpenStudio,
  onOpenThemes,
  onOpenGraphics,
  onOpenDaily,
  onOpenShop,
  onOpenLeaderboard,
  onOpenGuide,
  onToggleMute,
}) => {
  const exitRef = useExitGhost<HTMLDivElement>('title');
  const vTheme = getVisualTheme(visualTheme);
  const stage = useMemo(() => getLevelById(currentLevel), [currentLevel]);
  const playing = musicEnabled && !muted;
  // Put the current world's manual track last so Next always changes the
  // music from World Sync, while all five tracks remain selectable.
  const playlist = useMemo(() => [
    ...MUSIC_TRACK_THEMES.filter(track => track.id !== stage.world),
    ...MUSIC_TRACK_THEMES.filter(track => track.id === stage.world),
  ], [stage.world]);
  const trackIndex = playlist.findIndex(track => track.id === musicTrackTheme);
  const track = playlist[trackIndex];
  const nextTrack = playlist[(trackIndex + 1) % playlist.length];
  const streakTier = getWinStreakTier(winStreak);
  const [crestBurstSeq, setCrestBurstSeq] = useState(0);
  const crestBurstParticles = useMemo(
    () => (crestBurstSeq > 0 ? computeHudComboBurstParticles(3 + (crestBurstSeq % 3), !vTheme.isDark) : []),
    [crestBurstSeq, vTheme.isDark],
  );
  const triggerCrestSparkle = (soundKind: 'crest' | 'tiffi' | 'mochi') => {
    setCrestBurstSeq((n) => n + 1);
    if (soundKind === 'tiffi') soundEngine.playMascotChirp(0);
    else if (soundKind === 'mochi') soundEngine.playMascotChirp(2);
    else soundEngine.playCandySelect(3, 7);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (
          e.target instanceof HTMLButtonElement ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement ||
          (e.target instanceof HTMLElement && e.target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        onStartPlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, onStartPlay]);

  const modes = [
    {
      id: 'rush', name: 'Endless Rush', start: onStartRush, icon: <RushBoltIcon />,
      detail: rushBestScore > 0 ? `Best ${rushBestScore.toLocaleString()} · W${Math.max(1, rushBestWave)}` : '7×7 · 5 Arenas',
    },
    {
      id: 'boss', name: 'Boss Fight', start: onStartBoss, icon: <CrownBadgeIcon />,
      detail: bossWins > 0
        ? `${bossWins} ${bossWins === 1 ? 'Win' : 'Wins'} · ${getBossMaxHp(bossWins) / 1000}k HP`
        : `${getBossMaxHp(0).toLocaleString('en-US')} HP`,
    },
    {
      id: 'duel', name: 'Camila Duel', start: onStartDuel,
      detail: duelWins > 0 ? `${duelWins} Wins · 1v1` : '8 Turns Each',
      icon: (
        <svg aria-hidden="true" viewBox="0 0 36 36" strokeLinejoin="round">
          {[1, -1].map(side => (
            <g key={side} transform={`translate(${side === 1 ? 0 : 36} 0) scale(${side} 1)`}>
              <path d="M4 3L12 5L27 22L22 27L5 12Z" fill="#f4ffff" stroke="#662745" strokeWidth="2" />
              <path d="M5 4L23 25L26 22Z" fill="#93c8fa" />
              <path d="M23 24L30 31" stroke="#723452" strokeWidth="6" strokeLinecap="round" />
              <path d="M19 28L28 19" stroke="#ffdf4f" strokeWidth="5" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      ),
    },
    {
      id: 'zen', name: 'Zen Garden', start: onStartZen,
      detail: zenBestScore > 0 ? `Best ${zenBestScore.toLocaleString()}` : '∞ Moves',
      icon: (
        <svg aria-hidden="true" viewBox="0 0 36 36" stroke="#105266" strokeWidth="1.5">
          <path d="M18 31Q5 29 18 3Q31 29 18 31Z" fill="#fff0bb" />
          <path d="M18 31Q3 31 3 13Q16 14 18 31ZM18 31Q33 31 33 13Q20 14 18 31Z" fill="#7cf5d0" />
        </svg>
      ),
    },
  ].filter(mode => mode.start);

  return (
    <div ref={exitRef} data-theme={visualTheme} className="title-lobby pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between">
      {/* Top quiet stats bar */}
      <div
        data-streak={winStreak > 0}
        className={`title-stats animate-title-stagger pointer-events-auto relative z-10 flex max-w-full flex-nowrap max-[360px]:gap-x-0 max-[360px]:px-1 items-center justify-center gap-x-1.5 overflow-hidden rounded-2xl border-2 px-2.5 py-1 text-[11px] font-semibold shadow-[0_12px_28px_rgba(15,23,42,0.24),inset_0_1.5px_0_rgba(255,255,255,0.48)] sm:gap-x-3.5 sm:px-5 sm:py-2 sm:text-sm ${vTheme.titleStatsClass}`}
      >
        <span
          aria-hidden="true"
          className="animate-hud-sheen pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
        <span
          aria-label={`${totalStars} Stars`}
          className="relative z-10 inline-flex shrink-0 items-center gap-1 tabular-nums whitespace-nowrap sm:gap-1.5"
        >
          <HudStarIcon filled isDark={vTheme.isDark} className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>
            {totalStars}
            <span className="hidden sm:inline"> Stars</span>
          </span>
        </span>
        <span aria-hidden="true" className={vTheme.isDark ? 'text-white/25' : 'text-slate-300'}>
          ·
        </span>
        <span className="title-level relative z-10 inline-flex shrink-0 items-center gap-1 tabular-nums whitespace-nowrap">
          <CrownBadgeIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>Lv {currentLevel}</span>
        </span>
        <span aria-hidden="true" className={`hidden sm:inline ${vTheme.isDark ? 'text-white/25' : 'text-slate-300'}`}>
          ·
        </span>
        <button
          type="button"
          onClick={onOpenShop}
          aria-label={`${coins.toLocaleString()} coins. Shop${freeWheelSpin ? ' · Free Spin' : ''}: boosters and Lucky Wheel`}
          className={`relative inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl px-2 py-1 font-bold tabular-nums whitespace-nowrap transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:gap-1.5 sm:px-2.5 ${
            vTheme.isDark
              ? 'bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
              : 'bg-amber-100/90 text-amber-900 hover:bg-amber-200/90'
          }`}
        >
          <SugarCoinIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <CoinCounter id="title" value={coins} />
          <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-85 sm:text-[11px]">
            Shop
          </span>
          {freeWheelSpin && (
            <>
              <span
                className={`text-[10px] font-extrabold uppercase tracking-wide sm:hidden ${
                  vTheme.isDark ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                · Free
              </span>
              <span
                className={`ml-0.5 hidden text-[10px] font-extrabold uppercase tracking-wide sm:inline ${
                  vTheme.isDark ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                · Free Spin
              </span>
            </>
          )}
        </button>
        {winStreak > 0 && (
          <>
            <span aria-hidden="true" className={`hidden sm:inline ${vTheme.isDark ? 'text-white/25' : 'text-slate-300'}`}>
              ·
            </span>
            <span
              title={`${streakTier.name}: ${streakTier.summary}`}
              className={`inline-flex shrink-0 items-center gap-0.5 tabular-nums whitespace-nowrap sm:gap-1 ${
                vTheme.isDark ? 'text-amber-300' : 'text-amber-700'
              }`}
            >
              <FeverFlameIcon variant="streak" className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>
                {winStreak}
                <span className="hidden sm:inline"> Streak</span>
              </span>
            </span>
          </>
        )}
        {onOpenGuide && (
          <>
            <span aria-hidden="true" className={`hidden sm:inline ${vTheme.isDark ? 'text-white/25' : 'text-slate-300'}`}>
              ·
            </span>
            <button
              type="button"
              data-testid="title-guide-btn"
              onClick={onOpenGuide}
              aria-label="Open How to Play & Candy Field Guide"
              className={`inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center gap-1 rounded-xl px-1.5 py-1 font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[34px] sm:px-2.5 ${
                vTheme.isDark
                  ? 'text-cyan-200 hover:bg-white/10'
                  : 'text-rose-800 hover:bg-rose-100/80'
              }`}
            >
              <GuideBookIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Guide</span>
            </button>
          </>
        )}
        {onToggleMute && (
          <>
            <span aria-hidden="true" className={`hidden sm:inline ${vTheme.isDark ? 'text-white/25' : 'text-slate-300'}`}>
              ·
            </span>
            <button
              type="button"
              data-testid="title-mute-btn"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
              className={`inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-xl px-1.5 py-1 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[34px] sm:min-w-[34px] sm:px-2 ${
                muted
                  ? vTheme.isDark
                    ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                    : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                  : vTheme.isDark
                    ? 'text-sky-200 hover:bg-white/10'
                    : 'text-sky-800 hover:bg-sky-100/80'
              }`}
            >
              <AudioSpeakerIcon muted={muted} className="h-4 w-4 shrink-0 sm:h-4.5 sm:w-4.5" />
            </button>
          </>
        )}
        <FullscreenButton
          testId="title-fullscreen-btn"
          iconClassName="h-4 w-4 shrink-0"
          className={`inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-xl px-1.5 py-1 font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[34px] sm:min-w-[34px] sm:px-2 ${
            vTheme.isDark ? 'text-sky-200 hover:bg-white/10' : 'text-sky-800 hover:bg-sky-100/80'
          }`}
        />
      </div>

      {/* Center Emblem & Primary Actions */}
      <div className="title-center pointer-events-auto flex w-full max-w-3xl flex-col items-center text-center">
        {/* Bespoke inline SVG Candy Crest Emblem + Flanking Exported Mascots */}
        <div
          style={{ animationDelay: '60ms' }}
          className="title-emblem animate-title-stagger relative flex w-full items-center justify-center"
        >
          {ambientEffects && !modalOpen && (
            <span
              aria-hidden="true"
              className="animate-victory-rays pointer-events-none absolute -z-10 aspect-square w-[min(145vw,680px)]"
              style={{
                background: 'repeating-conic-gradient(#fffceb 0deg 7deg, transparent 7.5deg 20deg)',
                maskImage: 'radial-gradient(closest-side, #000 10%, transparent 95%)',
                opacity: vTheme.isDark ? 0.14 : 0.38,
                animationDuration: '80s',
              }}
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-52 w-88 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90"
            style={{
              background: vTheme.isDark
                ? 'radial-gradient(ellipse at center, rgba(56,189,248,0.36) 0%, rgba(244,114,182,0.22) 48%, rgba(0,0,0,0) 74%)'
                : 'radial-gradient(ellipse at center, rgba(254,240,138,0.62) 0%, rgba(251,113,133,0.26) 48%, rgba(255,255,255,0) 74%)',
            }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="animate-crest-sparkle pointer-events-none absolute -top-3 left-8 h-5 w-5 text-amber-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.85)]"
          >
            <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill="currentColor" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            style={{ animationDelay: '0.9s' }}
            className="animate-crest-sparkle pointer-events-none absolute -top-2 right-10 h-4 w-4 text-fuchsia-300 drop-shadow-[0_0_8px_rgba(232,121,249,0.85)]"
          >
            <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill="currentColor" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            style={{ animationDelay: '1.7s' }}
            className="animate-crest-sparkle pointer-events-none absolute -bottom-2 right-16 h-3.5 w-3.5 text-cyan-300 drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]"
          >
            <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill="currentColor" />
          </svg>
          <button
            type="button"
            aria-label="Chirp Tiffi Pop mascot"
            onClick={() => triggerCrestSparkle('tiffi')}
            className="title-mascot hidden h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-110 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:flex"
          >
            <span className="animate-mascot-bob flex h-full w-full items-center justify-center rounded-full border-3 border-[#fff4d6] bg-gradient-to-b from-[#ffe4f0] to-[#ffc2dc] p-1 shadow-[0_8px_18px_rgba(0,0,0,0.3)] ring-2 ring-amber-200/45">
              <img
                src={UI_ICON_PATHS.map}
                alt=""
                draggable={false}
                className="h-full w-full object-contain"
              />
            </span>
          </button>
          <button
            type="button"
            aria-label="Royal Crush Candy Combo Saga: make the crest sparkle"
            onClick={() => triggerCrestSparkle('crest')}
            className="title-logo relative cursor-pointer rounded-3xl transition-transform duration-150 hover:scale-[1.03] active:scale-95"
          >
            {crestBurstSeq > 0 && (
              <span
                key={`crest-burst-${crestBurstSeq}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible"
              >
                <span className="animate-combo-burst-ring absolute h-20 w-56 rounded-full border-2 border-amber-200/90 shadow-[0_0_18px_rgba(253,224,71,0.85)]" />
                <BurstSparks particles={crestBurstParticles} scaleX={1.55} scaleY={1.45} sizeScale={1.15} />
              </span>
            )}
            <RoyalCrest animated={ambientEffects && !modalOpen} />
          </button>
          <button
            type="button"
            aria-label="Chirp Mochi Cat mascot"
            onClick={() => triggerCrestSparkle('mochi')}
            className="title-mascot hidden h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-110 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:flex"
          >
            <span className="animate-mascot-bob-alt flex h-full w-full items-center justify-center rounded-full border-3 border-[#fff4d6] bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] p-1 shadow-[0_8px_18px_rgba(0,0,0,0.3)] ring-2 ring-amber-200/45">
              <img
                src={UI_ICON_PATHS.mascotMochi}
                alt=""
                draggable={false}
                className="h-full w-full object-contain"
              />
            </span>
          </button>
        </div>

        <div style={{ animationDelay: '130ms' }} className="animate-title-stagger">
          <button type="button" data-start="true" onClick={onStartPlay} className="title-play hud-tactile">
            <span aria-hidden="true" className="animate-shimmer absolute inset-y-0 left-0 w-1/4 bg-linear-to-r from-transparent via-white/30 to-transparent" />
            <PlayGemIcon />
            <span className="flex min-w-0 flex-col items-center">
              <span>Play Level {currentLevel}</span>
              <small className="max-w-full truncate">{stage.name}</small>
            </span>
          </button>
        </div>

        {modes.length > 0 && (
          <div
            style={{ animationDelay: '165ms' }}
            data-testid="title-sugar-modes"
            role="group"
            aria-label="Extra game modes"
            className="title-modes animate-title-stagger"
          >
            {modes.map(mode => (
              <button
                key={mode.id}
                type="button"
                data-testid={`title-${mode.id}-btn`}
                onClick={mode.start}
                title={mode.id === 'rush' ? '7×7 · 5 Arenas · Time Bonuses' : undefined}
                className={`title-mode title-${mode.id} hud-tactile`}
              >
                {mode.icon}
                <span className="flex min-w-0 flex-col text-left">
                  <span>{mode.name}</span>
                  <small>{mode.detail}</small>
                </span>
              </button>
            ))}
          </div>
        )}

        <div style={{ animationDelay: '200ms' }} className="title-nav animate-title-stagger">
          <button
            type="button"
            onClick={onOpenLevels}
            className={`group relative flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${vTheme.titleSecondaryBtnClass}`}
          >
            <DockMapIcon className="h-5 w-5 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)] transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6" />
            <span>Levels</span>
            {claimableChestsCount > 0 && (
              <span
                aria-label={`${claimableChestsCount} star chest ready`}
                className="absolute -top-2 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/80 bg-amber-400 px-1.5 text-[10px] font-extrabold text-slate-950 shadow tabular-nums"
              >
                {claimableChestsCount}
              </span>
            )}
          </button>

          {onOpenStudio && (
            <button
              type="button"
              data-testid="title-workshop-btn"
              onClick={onOpenStudio}
              className={`group relative flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${vTheme.titleSecondaryBtnClass}`}
            >
              <WorkshopBrushIcon className="h-5 w-5 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)] transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-12" />
              <span>Workshop</span>
              {customLevelsCount > 0 && (
                <span className="animate-badge-pop absolute -top-2 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/80 bg-fuchsia-600 px-1.5 text-[10px] font-extrabold text-white shadow tabular-nums">
                  {customLevelsCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenThemes}
            className={`group relative flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${vTheme.titleSecondaryBtnClass}`}
          >
            <DockPaletteIcon className="h-5 w-5 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)] transition-transform duration-150 group-hover:scale-110 group-hover:rotate-6" />
            <span>Themes</span>
            <span
              className="absolute top-1 right-1 size-2.5 rounded-full border border-white shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${vTheme.swatchSecondary}, ${vTheme.swatchAccent})`,
              }}
              aria-hidden="true"
            />
          </button>

          {onOpenGraphics && (
            <button
              type="button"
              data-testid="title-graphics-btn"
              onClick={onOpenGraphics}
              className={`group relative flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${vTheme.titleSecondaryBtnClass}`}
            >
              <GraphicsSlidersIcon className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-110 group-hover:rotate-12" />
              <span>Graphics</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDaily}
            className={`group relative flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${
              vTheme.isDark
                ? 'border-amber-400/55 bg-[#2a1638]/95 text-amber-100 hover:bg-[#3a1f4d]'
                : 'border-amber-300 bg-amber-50/96 text-amber-950 hover:bg-amber-100'
            }`}
          >
            <svg viewBox="0 0 36 36" aria-hidden="true" className="h-5 w-5" strokeLinejoin="round">
              <path d="M6 13H30V31H6Z" fill="#eb2662" stroke="#972047" strokeWidth="2" />
              <path d="M18 13Q2 12 8 4Q14 0 18 13Q23 0 28 4Q34 12 18 13Z" fill="#fff8e6" stroke="#f49d13" strokeWidth="3" />
              <rect x="3" y="12" width="30" height="7" rx="2" fill="#ff6782" stroke="#b41d4d" strokeWidth="2" />
              <path d="M15 12H21V31H15Z" fill="#ffde49" />
            </svg>
            <span>Daily Rewards</span>
            {(dailyClaimable || dailyReadyCount > 0) && (
              <span className="animate-badge-pop absolute -top-2 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/85 bg-rose-600 px-1.5 text-[10px] font-extrabold text-white shadow tabular-nums">
                {dailyReadyCount > 0 ? dailyReadyCount : '!'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className={`group relative flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0 ${vTheme.titleSecondaryBtnClass}`}
          >
            <DockTrophyIcon className="h-5 w-5 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)] transition-transform duration-150 group-hover:scale-110 group-hover:rotate-6" />
            <span>Leaderboard</span>
            {claimableTrophiesCount > 0 && (
              <span className="animate-badge-pop absolute -top-2 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/85 bg-rose-600 px-1.5 text-[10px] font-extrabold text-white shadow tabular-nums">
                {claimableTrophiesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="title-footer flex flex-col items-center gap-2.5">
        {onToggleMusic && onChangeMusicTrackTheme && (
          <div className={`title-player pointer-events-auto flex items-center rounded-full border-2 p-1 shadow-lg ${vTheme.titleStatsClass}`}>
            <button
              type="button"
              data-testid="title-music-btn"
              aria-pressed={playing}
              aria-label={`${playing ? 'Playing' : 'Music off'} ${track.label}. Turn music ${playing ? 'off' : 'on'}`}
              onClick={onToggleMusic}
              className="flex items-center gap-2 rounded-full pr-2 text-left focus-visible:outline-2 focus-visible:outline-fuchsia-500"
            >
              <span aria-hidden="true" className="music-disc" />
              <span className="w-24 leading-tight">
                <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">{playing ? 'Playing' : 'Music off'}</span>
                <span className="block truncate text-xs font-extrabold" aria-live="polite">{track.label}</span>
              </span>
              <span aria-hidden="true" className="music-bars">{[1, 2, 3, 4, 5].map(n => <i key={n} />)}</span>
            </button>
            <button
              type="button"
              data-testid="title-next-track"
              onClick={() => onChangeMusicTrackTheme(nextTrack.id)}
              title={`Play ${nextTrack.label}`}
              aria-label={`Play next soundtrack, ${nextTrack.label}`}
              className="grid size-9 place-items-center rounded-full transition-transform hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-fuchsia-500"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M4 5Q4 3 6 4L16 11Q17 12 16 13L6 20Q4 21 4 19Z" />
                <rect x="17" y="4" width="3.5" height="16" rx="1.75" />
              </svg>
            </button>
          </div>
        )}
        <p className={`title-keys text-center text-xs font-bold ${vTheme.titleHintClass}`}>
          <span className="sm:hidden">Swipe to swap or tap two neighboring candies</span>
          <span className="hidden sm:inline">Select a candy to see moves · H Hint · 1–6 Boosters · P Pause · N Music · M Mute</span>
        </p>
      </div>
    </div>
  );
};
