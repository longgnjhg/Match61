import type { TargetGuide } from './game/targetGuide';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  confirmPlayerIdentity,
  deletePlayerAccount,
  fetchGlobalLeaderboard,
  fetchPlayerProfile,
  signInWithGoogle,
  signOutPlayer,
  subscribeAuth,
  writeToCloud,
} from './cloud';
import { clearKeptRun, saveHeldRun, saveKeptRun, takeHeldRun, takeKeptRun, type HeldRun } from './game/heldRun';
import { createCloudSync, describeDeleteError, describeSignInError } from './game/cloudSync';
import { useCoinWallet } from './hooks/useCoinWallet';
import { applyShopPurchase, splitCoinSpend } from './game/payments';
import { PAYMENTS_ENABLED } from './store';
import { BoosterShopModal } from './components/BoosterShopModal';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import type {
  GameCanvasHandle,
  HudSnapshot,
  RunOutcome,
  TutorialCanvasEvent,
} from './components/GameCanvas';
import { ObjectiveIcon } from './components/GameIcons';
import { GraphicsMenuModal } from './components/GraphicsMenuModal';
import { ParticleStudioModal } from './components/ParticleStudioModal';
import { isParticleStudioOn } from './game/particleTuning';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LevelMapModal } from './components/LevelMapModal';
import { LevelStudioModal } from './components/LevelStudioModal';
import { ThemeMenuModal } from './components/ThemeMenuModal';
import { TitleScreen } from './components/TitleScreen';
import { useBackButton } from './hooks/useBackButton';
import { useGameModules } from './hooks/useGameModules';
import { useUtcDay } from './hooks/useUtcDay';
import {
  applyCareerStatDelta,
  claimAchievement,
  claimAllAchievements,
  ensureCareerStats,
  getClaimableAchievementCount,
  type AchievementDefinition,
} from './game/achievements';
import {
  ensureDailyChallengeState,
  getDailyChallengeLevel,
  recordDailyChallengeCompletion,
} from './game/dailyChallenge';
import {
  loadGraphicsSettings,
  saveGraphicsSettings,
  type GraphicsSettings,
} from './game/graphics';
import { getLevelBonusCoins, getLevelById, getLevelDifficulty } from './game/levels';
import { comebackSpecials, extendLosingStreak, undoLastLoss, type LosingStreak } from './game/comeback';
import { haptics } from './game/haptics';
import { claimSave, releaseSave } from './game/saveOwner';
import { createSharedSave } from './game/sharedSave';
import { resolveGlobalShortcutAction } from './game/shortcuts';
import {
  getTutorialForLevel,
  loadTutorialProgress,
  markLevelTutorialCompleted,
  resetTutorialProgress,
  saveTutorialProgress,
  shouldShowLevelTutorial,
  PRAISE_SECONDS,
  type SpecialShot,
  type TutorialProgressState,
} from './game/tutorial';
import {
  buildCustomLevelConfig,
  createDraftFromTemplate,
  CUSTOM_LEVELS_STORAGE_KEY,
  decodeCustomLevelCode,
  deleteSavedCustomLevel,
  loadSavedCustomLevels,
  saveCustomLevels,
  STUDIO_TEMPLATES,
  upsertSavedCustomLevel,
  type CustomLevelDraft,
} from './game/levelStudio';
import {
  applyGameplayQuestDelta,
  canClaimFreeWheelSpin,
  claimAllDailyQuests,
  claimDailyQuest,
  claimMasterQuestChest,
  ensureCurrentQuestState,
  executeWheelSpin,
  getClaimableDailyQuestCount,
  type DailyQuestDefinition,
  type GameplayQuestDelta,
  type WheelSlice,
} from './game/quests';
import {
  applyCampaignLevelResult,
  applyDailyRewardClaim,
  claimStarChest,
  createDefaultProgress,
  evaluateDailyStatus,
  EXTRA_MOVES_AMOUNT,
  getClaimableStarChests,
  getUtcDateKey,
  mergeRemotePlayerProfile,
  purchaseExtraMoves,
  purchaseShopItem,
  SHOP_ITEMS,
  EXTRA_MOVES_COST,
  sanitizeSavedProgress,
  SEEDED_GLOBAL_CHALLENGERS,
  type ShopItem,
  type ShopItemId,
  type StarChestMilestone,
} from './game/rewards';
import {
  createRushLevelConfig,
  ensureRushStats,
  recordRushRun,
} from './game/rushMode';
import {
  createSugarModeLevel,
  ensureSugarModeStats,
  recordBossRun,
  recordDuelRun,
  recordZenScore,
} from './game/sugarModes';
import {
  PROGRESS_STORAGE_KEY,
  soundEngine,
  type MusicTrackTheme,
  type SfxCategory,
  type SfxCategoryVolumes,
  type SoundProfile,
} from './game/sound';
import {
  cycleVisualTheme,
  DEFAULT_VISUAL_THEME,
  getVisualTheme,
  isValidVisualThemeId,
} from './game/themes';
import type {
  BoosterId,
  DailyRewardDay,
  GameShellState,
  LeaderboardEntry,
  PlayerProgress,
  SugarGameMode,
  VisualThemeId,
} from './game/types';

const STORAGE_KEY = PROGRESS_STORAGE_KEY;
const THEME_STORAGE_KEY = 'sugar_crest_theme_v2';

function loadInitialVisualTheme(): VisualThemeId {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('theme');
    if (isValidVisualThemeId(param)) return param;
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidVisualThemeId(saved)) return saved;
    } catch {
      // Ignore storage access errors
    }
  }
  return DEFAULT_VISUAL_THEME;
}

function loadSavedProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...sanitizeSavedProgress(parsed),
      dailyQuests: ensureCurrentQuestState(parsed.dailyQuests),
      careerStats: ensureCareerStats(parsed.careerStats),
      dailyChallenge: ensureDailyChallengeState(parsed.dailyChallenge),
      rushStats: ensureRushStats(parsed.rushStats),
      sugarModeStats: ensureSugarModeStats(parsed.sugarModeStats),
    };
  } catch {
    return createDefaultProgress();
  }
}

function saveProgressLocally(p: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota issues
  }
}

type ActiveModal =
  | 'none'
  | 'map'
  | 'studio'
  | 'themes'
  | 'graphics'
  | 'particles'
  | 'daily'
  | 'shop'
  | 'leaderboard'
  | 'guide';

function loadSharedCustomDraftFromUrl(): CustomLevelDraft | null {
  if (typeof window === 'undefined') return null;
  const code = new URLSearchParams(window.location.search).get('custom');
  if (!code) return null;
  return decodeCustomLevelCode(code);
}

function parseInitialUrlMode(): SugarGameMode | 'daily' | 'rush' | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('mode')?.toLowerCase();
  if (raw === 'boss' || raw === 'duel' || raw === 'zen' || raw === 'daily' || raw === 'rush') {
    return raw;
  }
  return null;
}

function SugarCrestApp() {
  const initialUrlMode = useMemo(() => parseInitialUrlMode(), []);
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';
  const autostartRush =
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('rush') === '1') ||
    initialUrlMode === 'rush';
  const initialSugarMode: SugarGameMode | null =
    initialUrlMode === 'boss' || initialUrlMode === 'duel' || initialUrlMode === 'zen'
      ? initialUrlMode
      : null;

  const initialSharedCustom = useMemo(() => loadSharedCustomDraftFromUrl(), []);

  const [progress, setProgress] = useState<PlayerProgress>(loadSavedProgress);
  const [visualTheme, setVisualTheme] = useState<VisualThemeId>(loadInitialVisualTheme);
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(loadGraphicsSettings);
  const [savedCustomLevels, setSavedCustomLevels] = useState<CustomLevelDraft[]>(() => {
    const existing = loadSavedCustomLevels();
    return initialSharedCustom
      ? upsertSavedCustomLevel(existing, initialSharedCustom)
      : existing;
  });
  const [studioDraft, setStudioDraft] = useState<CustomLevelDraft>(
    () =>
      initialSharedCustom ??
      loadSavedCustomLevels()[0] ??
      createDraftFromTemplate(STUDIO_TEMPLATES[0]),
  );
  // A run put aside for the web checkout, or cut short when the game was closed (see game/heldRun.ts).
  const [heldRun] = useState(() => {
    const kept = takeKeptRun();
    // A link to a particular level or mode wins over the level left behind.
    const linked = autostart || autostartRush || initialUrlMode !== null || initialSharedCustom !== null ||
      ['level', 'previewOutcome'].some((key) => new URLSearchParams(window.location.search).has(key));
    const run = (PAYMENTS_ENABLED ? takeHeldRun() : null) ?? (linked ? null : kept);
    // Yesterday's Daily board cannot be rebuilt.
    return run?.dailyDateKey && run.dailyDateKey !== getDailyChallengeLevel().dailyDateKey ? null : run;
  });
  const [activeCustomDraft, setActiveCustomDraft] = useState<CustomLevelDraft | null>(
    () => (heldRun ? heldRun.customDraft : initialSharedCustom),
  );
  const [currentLevelId, setCurrentLevelId] = useState<number>(() => {
    if (heldRun) return heldRun.levelId;
    if (typeof window !== 'undefined') {
      const levelParam = Number(new URLSearchParams(window.location.search).get('level'));
      if (Number.isInteger(levelParam) && levelParam >= 1 && levelParam <= 9999) {
        return levelParam;
      }
    }
    return autostart ? 1 : loadSavedProgress().highestLevel;
  });
  const previewOutcomeWin =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('previewOutcome') === 'win';
  const [shellState, setShellState] = useState<GameShellState>(() =>
    heldRun
      ? heldRun.outcome
        ? 'gameover'
        : 'paused'
      : previewOutcomeWin
      ? 'gameover'
      : autostart ||
          autostartRush ||
          initialSugarMode !== null ||
          initialUrlMode === 'daily' ||
          initialSharedCustom
        ? 'playing'
        : 'title',
  );
  // Stripe returns the player with ?purchase=success or cancel.
  const [justPaid] = useState(
    () => PAYMENTS_ENABLED && new URLSearchParams(window.location.search).get('purchase') === 'success',
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>(justPaid ? 'shop' : 'none');
  /** Set while the shop was opened from the out-of-moves screen to buy coins. */
  const [shopForCoins, setShopForCoins] = useState(false);
  useEffect(() => {
    if (activeModal === 'none') setShopForCoins(false);
  }, [activeModal]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('purchase')) return;
    url.searchParams.delete('purchase');
    window.history.replaceState(window.history.state, '', url);
  }, []);
  const [themeToast, setThemeToast] = useState<{
    name: string;
    primary: string;
    accent: string;
    seq: number;
  } | null>(null);
  const themeToastTimerRef = useRef<number | null>(null);
  const [levelIntroSeq, setLevelIntroSeq] = useState(0);
  const [showLevelIntro, setShowLevelIntro] = useState(false);
  const levelIntroTimerRef = useRef<number | null>(null);
  /** Level whose run is only on hold (paused, or extra moves bought), so it needs no second intro. */
  const heldRunLevelRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (themeToastTimerRef.current !== null) {
        window.clearTimeout(themeToastTimerRef.current);
      }
      if (levelIntroTimerRef.current !== null) {
        window.clearTimeout(levelIntroTimerRef.current);
      }
    };
  }, []);
  const [armedBooster, setArmedBooster] = useState<BoosterId | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [musicEnabled, setMusicEnabled] = useState(() => soundEngine.isMusicEnabled());
  const [clickSwapSfxEnabled, setClickSwapSfxEnabled] = useState(() =>
    soundEngine.isClickSwapSfxEnabled(),
  );
  const [sfxVolume, setSfxVolume] = useState(() => soundEngine.getSfxVolume());
  const [musicVolume, setMusicVolume] = useState(() => soundEngine.getMusicVolume());
  const [soundProfile, setSoundProfile] = useState<SoundProfile>(() =>
    soundEngine.getSoundProfile(),
  );
  const [sfxCategoryVolumes, setSfxCategoryVolumes] = useState<SfxCategoryVolumes>(() =>
    soundEngine.getSfxCategoryVolumes(),
  );
  const [musicTrackTheme, setMusicTrackTheme] = useState<MusicTrackTheme>(() =>
    soundEngine.getMusicTrackTheme(),
  );
  const [outcome, setOutcome] = useState<RunOutcome | null>(() => {
    if (heldRun) return heldRun.outcome;
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get('previewOutcome') !== 'win') return null;
    const levelParam = Number(params.get('level'));
    const targetLevel = getLevelById(
      Number.isInteger(levelParam) && levelParam >= 1 ? levelParam : 20,
    );
    const starsParam = Number(params.get('stars'));
    const stars = Number.isInteger(starsParam) && starsParam >= 1 && starsParam <= 3 ? starsParam : 3;
    const score =
      stars === 3
        ? targetLevel.starThresholds[2] + 4200
        : stars === 2
          ? targetLevel.starThresholds[1] + 1500
          : targetLevel.starThresholds[0] + 600;
    const movesLeft = Math.max(4, Math.round(targetLevel.moves * 0.25));
    return {
      won: true,
      score,
      stars,
      movesLeft,
      movesUsed: Math.max(1, targetLevel.moves - movesLeft),
      maxCascade: 6,
      objectivesCompleted: targetLevel.objectives.length,
      objectivesTotal: targetLevel.objectives.length,
    };
  });
  /** Kept for this visit only: a fresh start is help enough after a break. */
  const [losingStreak, setLosingStreak] = useState<LosingStreak | null>(null);
  /** Win streak the last loss ended; buying extra moves brings it back. */
  const [brokenStreak, setBrokenStreak] = useState(heldRun?.brokenStreak ?? 0);
  const [playingDailyChallenge, setPlayingDailyChallenge] = useState(
    () => (heldRun ? heldRun.dailyDateKey !== null : initialUrlMode === 'daily' && !initialSharedCustom),
  );
  /** Fixed when a Daily run starts, so one that runs past midnight keeps its board, goals and date. */
  const [dailyDateKey, setDailyDateKey] = useState(() => getUtcDateKey());
  const [playingRushMode, setPlayingRushMode] = useState(
    () => autostartRush && !initialSharedCustom,
  );
  const [activeSugarMode, setActiveSugarMode] = useState<SugarGameMode | null>(() =>
    heldRun ? heldRun.sugarMode : !initialSharedCustom ? initialSugarMode : null,
  );
  const [sugarModeSummary, setSugarModeSummary] = useState<{
    coinsEarned: number;
    isNewBest: boolean;
  } | null>(null);
  const [rushVariant, setRushVariant] = useState(0);
  const [rushSummary, setRushSummary] = useState<{
    tierName: string;
    badgeColor: string;
    coinsEarned: number;
    isNewBest: boolean;
    waveReached?: number;
    obstaclesCleared?: number;
  } | null>(null);
  const [dailyFirstClearBonus, setDailyFirstClearBonus] = useState(false);
  const [questToast, setQuestToast] = useState<{ text: string; target: 'daily' | 'leaderboard' } | null>(null);
  const questToastTimerRef = useRef<number>(0);
  const [targetGuide, setTargetGuide] = useState<TargetGuide | null>(null);
  const [targetIndex, setTargetIndex] = useState(0);
  const [spotlightedObjectiveId, setSpotlightedObjectiveId] = useState<string | null>(null);

  const urlTutorialParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('tutorial')
      : null;
  const [tutorialProgress, setTutorialProgress] = useState<TutorialProgressState>(() => {
    const loaded = loadTutorialProgress();
    if (urlTutorialParam === '0') {
      return { ...loaded, enabled: false };
    }
    return loaded;
  });
  const [tutorialActiveForRun, setTutorialActiveForRun] = useState<boolean>(() => {
    if (autostartRush || initialSharedCustom || initialSugarMode !== null || initialUrlMode === 'daily') {
      return false;
    }
    if (!(autostart || urlTutorialParam === '1')) return false;
    const loaded = loadTutorialProgress();
    if (urlTutorialParam === '0') return false;
    const initLevel =
      typeof window !== 'undefined'
        ? Number(new URLSearchParams(window.location.search).get('level')) || 1
        : 1;
    return shouldShowLevelTutorial(initLevel, loaded, urlTutorialParam === '1');
  });
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);
  const [tutorialNudgePulse, setTutorialNudgePulse] = useState(false);
  /** The step whose move has landed: the coach praises it instead of repeating the instruction. */
  const [praisedStep, setPraisedStep] = useState<number | null>(null);
  const [praiseHeld, setPraiseHeld] = useState(false);
  const [tutorialShot, setTutorialShot] = useState<SpecialShot | null>(null);
  const [finishedLesson, setFinishedLesson] = useState<number | null>(null);
  const tutorialNudgeTimerRef = useRef<number>(0);

  const [user, setUser] = useState<User | null>(null);
  const [cloudLeaderboard, setCloudLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  /** Fixed when a fight starts: winning must not change the King under the victory screen. */
  const [bossWinsAtStart, setBossWinsAtStart] = useState(
    () => ensureSugarModeStats(progress.sugarModeStats).bossWins,
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const level = useMemo(
    () =>
      activeCustomDraft
        ? buildCustomLevelConfig(activeCustomDraft)
        : activeSugarMode
          ? createSugarModeLevel(activeSugarMode, bossWinsAtStart)
          : playingRushMode
            ? createRushLevelConfig(rushVariant)
            : playingDailyChallenge
              ? getDailyChallengeLevel(dailyDateKey)
              : getLevelById(currentLevelId),
    [
      activeCustomDraft,
      activeSugarMode,
      bossWinsAtStart,
      currentLevelId,
      dailyDateKey,
      playingDailyChallenge,
      playingRushMode,
      rushVariant,
    ],
  );

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    score: 0,
    movesLeft: level.moves,
    objectives: {},
    feverMeter: 0,
    feverMultiplier: 1,
    sugarCrushBonus: 0,
    sugarCrushActive: false,
    hintAvailable: false,
    bossHp: level.bossMaxHp,
    bossMaxHp: level.bossMaxHp,
    bossCurseIn: level.sugarMode === 'boss' ? 3 : undefined,
    duelTurn: level.sugarMode === 'duel' ? 'you' : undefined,
    duelYouScore: level.sugarMode === 'duel' ? 0 : undefined,
    duelBotScore: level.sugarMode === 'duel' ? 0 : undefined,
    duelBotThinking: false,
  }));

  const isCampaignRun =
    !level.isCustomLevel && !level.sugarMode && !level.isRushMode && !level.isDailyChallenge;
  const comeback = useMemo(
    () => (isCampaignRun ? comebackSpecials(losingStreak, currentLevelId) : []),
    [currentLevelId, isCampaignRun, losingStreak],
  );
  const canvasHandleRef = useRef<GameCanvasHandle | null>(null);
  const game = useGameModules();
  const gameLoaded = game !== null;

  // Child effects run first, so the canvas has dealt a fresh board before this replaces it.
  useEffect(() => {
    if (heldRun && gameLoaded) canvasHandleRef.current?.restoreRun(heldRun.board);
  }, [gameLoaded, heldRun]);

  const describeRun = (): HeldRun | null => {
    const canvas = canvasHandleRef.current;
    // Rush is against the clock and cannot be picked up again.
    if (!canvas || shellState === 'title' || level.isRushMode || outcome?.won) return null;
    return {
      savedAt: Date.now(),
      levelId: currentLevelId,
      sugarMode: activeSugarMode,
      dailyDateKey: playingDailyChallenge ? (level.dailyDateKey ?? null) : null,
      customDraft: activeCustomDraft,
      outcome: shellState === 'gameover' ? outcome : null,
      brokenStreak,
      board: canvas.snapshotRun(),
    };
  };
  const holdRunForCheckout = () => {
    const run = describeRun();
    if (run) saveHeldRun(run);
  };
  const keepRunRef = useRef<() => void>(() => {});
  keepRunRef.current = () => {
    // A finished run is over, and a guided lesson starts again from its first step.
    const run = shellState === 'gameover' || tutorialActiveForRun ? null : describeRun();
    if (run && (run.board.score > 0 || run.board.movesLeft < run.board.movesTotal)) saveKeptRun(run);
    else clearKeptRun();
  };
  useEffect(() => {
    const keep = () => keepRunRef.current();
    // Back in view the game itself holds the run, and the stored copy would only go stale.
    const onVisibility = () => (document.hidden ? keep() : clearKeptRun());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', keep);
    window.addEventListener('pageshow', clearKeptRun);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', keep);
      window.removeEventListener('pageshow', clearKeptRun);
    };
  }, []);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const shellStateRef = useRef(shellState);
  shellStateRef.current = shellState;

  // Sync body dataset state, dynamic tab title & music pause state
  useEffect(() => {
    document.body.dataset.state = shellState;
    document.body.dataset.mode =
      activeSugarMode ??
      (playingRushMode
        ? 'rush'
        : playingDailyChallenge
          ? 'daily'
          : activeCustomDraft
            ? 'custom'
            : 'campaign');
    if (shellState === 'title') {
      document.title = 'Royal Crush — Match-3 Candy Puzzle';
    } else if (level.sugarMode === 'boss') {
      document.title = 'Boss Fight · Licorice King — Royal Crush';
    } else if (level.sugarMode === 'duel') {
      document.title = 'VS Camila · Candy Duel — Royal Crush';
    } else if (level.sugarMode === 'zen') {
      document.title = 'Zen Sugar Garden — Royal Crush';
    } else if (level.isRushMode) {
      document.title = `Sugar Rush 60s · ${level.name} — Royal Crush`;
    } else if (level.isCustomLevel) {
      document.title = `Workshop · ${level.name} — Royal Crush`;
    } else if (level.isDailyChallenge) {
      document.title = `Daily Blitz · ${level.name} — Royal Crush`;
    } else {
      document.title = `Level ${level.id} · ${level.name} — Royal Crush`;
    }
  }, [
    activeCustomDraft,
    activeSugarMode,
    level.id,
    level.isCustomLevel,
    level.isDailyChallenge,
    level.isRushMode,
    level.name,
    level.sugarMode,
    playingDailyChallenge,
    playingRushMode,
    shellState,
  ]);

  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    window.addEventListener('pointerup', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerup', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  useEffect(() => {
    const syncPlayback = () => {
      const inGame = shellState === 'playing' || shellState === 'title';
      soundEngine.setMusicPaused(document.hidden || !inGame || activeModal !== 'none');
      if (document.hidden || shellState !== 'paused' || activeModal !== 'none') {
        soundEngine.setMusicAudition(false);
      }
    };
    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => document.removeEventListener('visibilitychange', syncPlayback);
  }, [shellState, activeModal]);

  useEffect(() => {
    soundEngine.setRushMode(Boolean(level.isRushMode));
    soundEngine.setWorldTheme(level.world);
  }, [level.isRushMode, level.world]);

  useEffect(() => {
    // Weight each goal equally so a large points target cannot drown out
    // the last remaining lock or rescue.
    const done = level.objectives.reduce((sum, obj) => {
      const value = obj.kind.type === 'score' ? hud.score : hud.objectives[obj.id] ?? 0;
      return sum + Math.min(1, value / Math.max(1, obj.target));
    }, 0);
    soundEngine.setGoalProgress(shellState === 'playing' ? done / Math.max(1, level.objectives.length) : 0);
  }, [shellState, level.objectives, hud.objectives, hud.score]);

  // Show a crisp, non-blocking Level Start Briefing when entering a non-tutorial stage
  useEffect(() => {
    if (levelIntroTimerRef.current !== null) {
      window.clearTimeout(levelIntroTimerRef.current);
      levelIntroTimerRef.current = null;
    }
    const resumed = heldRunLevelRef.current === level.id;
    heldRunLevelRef.current = shellState === 'paused' ? level.id : null;
    if (
      shellState !== 'playing' ||
      resumed ||
      level.isRushMode ||
      Boolean(level.sugarMode) ||
      (level.id <= 5 && !level.isDailyChallenge && !level.isCustomLevel)
    ) {
      setShowLevelIntro(false);
      return;
    }
    setLevelIntroSeq((s) => s + 1);
    setShowLevelIntro(true);
    levelIntroTimerRef.current = window.setTimeout(() => {
      setShowLevelIntro(false);
      levelIntroTimerRef.current = null;
    }, level.openingMove ? 3400 : 2400);
  }, [level.openingMove, level.id, level.isCustomLevel, level.isDailyChallenge, level.isRushMode, level.name, level.sugarMode, shellState]);

  // Let the very first tap or keyboard hint reveal the entire board.
  useEffect(() => {
    if (!showLevelIntro) return;
    const dismiss = () => setShowLevelIntro(false);
    window.addEventListener('pointerdown', dismiss, { once: true });
    window.addEventListener('keydown', dismiss, { once: true });
    return () => {
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('keydown', dismiss);
    };
  }, [showLevelIntro]);

  // Dismiss level intro immediately as soon as the player makes their first move
  useEffect(() => {
    if (showLevelIntro && hud.movesLeft < level.moves) {
      setShowLevelIntro(false);
      if (levelIntroTimerRef.current !== null) {
        window.clearTimeout(levelIntroTimerRef.current);
        levelIntroTimerRef.current = null;
      }
    }
  }, [hud.movesLeft, level.moves, showLevelIntro]);

  const isCampaignLevel =
    !level.isDailyChallenge && !level.isRushMode && !level.isCustomLevel && !level.sugarMode;
  const levelTutorialLesson = useMemo(
    () => (isCampaignLevel ? getTutorialForLevel(level.id) : null),
    [isCampaignLevel, level.id],
  );
  const activeTutorialStep =
    shellState === 'playing' &&
    activeModal === 'none' &&
    tutorialActiveForRun &&
    levelTutorialLesson
      ? (levelTutorialLesson.steps[tutorialStepIndex] ?? null)
      : null;

  useEffect(() => {
    saveTutorialProgress(tutorialProgress);
  }, [tutorialProgress]);

  // Grant a free practice Lollipop Hammer on Level 12 Booster Workshop if player is out of stock
  useEffect(() => {
    if (
      activeTutorialStep?.action === 'select-booster' &&
      activeTutorialStep.highlightBooster === 'hammer' &&
      progress.boosters.hammer <= 0
    ) {
      setProgress((prev) => ({
        ...prev,
        boosters: {
          ...prev.boosters,
          hammer: Math.max(1, prev.boosters.hammer),
        },
      }));
    }
  }, [activeTutorialStep, progress.boosters.hammer]);

  useEffect(() => {
    document.body.dataset.tutorialStep = activeTutorialStep?.id ?? '';
  }, [activeTutorialStep]);

  useEffect(() => {
    if (shellState !== 'playing') {
      setAutoPlay(false);
    }
  }, [shellState]);

  useEffect(() => {
    return () => {
      soundEngine.setMusicPaused(true);
      window.clearTimeout(questToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.theme = visualTheme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, visualTheme);
    } catch {
      // Ignore storage quota errors
    }
  }, [visualTheme]);

  useEffect(() => {
    saveGraphicsSettings(graphicsSettings);
    haptics.enabled = graphicsSettings.haptics;
  }, [graphicsSettings]);

  // Persist local progress whenever it changes
  const [sharedProgress] = useState(() => createSharedSave(STORAGE_KEY));
  useEffect(() => {
    saveProgressLocally(progress);
    sharedProgress.saved();
  }, [progress, sharedProgress]);
  useEffect(() => sharedProgress.watch(() => setProgress(loadSavedProgress())), [sharedProgress]);

  // Persist saved custom workshop levels
  const [sharedLevels] = useState(() => createSharedSave(CUSTOM_LEVELS_STORAGE_KEY));
  useEffect(() => {
    saveCustomLevels(savedCustomLevels);
    sharedLevels.saved();
  }, [savedCustomLevels, sharedLevels]);
  useEffect(() => sharedLevels.watch(() => setSavedCustomLevels(loadSavedCustomLevels())), [sharedLevels]);

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const remote = await fetchGlobalLeaderboard();
      setCloudLeaderboard(remote);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const [cloudSync] = useState(() =>
    createCloudSync({
      fetchProfile: fetchPlayerProfile,
      write: async (updated, action) => {
        await writeToCloud(updated, action);
        if (action === 'leaderboard') void refreshLeaderboard();
      },
      onProfile: (remote, authName) => {
        setProgress((prev) => mergeRemotePlayerProfile(prev, remote, authName));
        // The title screen offers the level reached on another device, not this one's.
        const reached = remote?.highestLevel ?? 1;
        if (shellStateRef.current === 'title' && reached > progressRef.current.highestLevel) {
          setCurrentLevelId(reached);
        }
      },
    }),
  );
  /** Signing in as someone else brings up their own save, not the last player's. */
  const openCloud = useCallback(
    (account: User) => {
      const replaced = claimSave(STORAGE_KEY, account.uid);
      // Another tab may have switched accounts already, before this one heard of its save.
      if (replaced || sharedProgress.changed()) {
        const own = loadSavedProgress();
        saveProgressLocally(own);
        sharedProgress.saved();
        progressRef.current = own;
        setProgress(own);
        if (shellStateRef.current === 'title') setCurrentLevelId(own.highestLevel);
      }
      return cloudSync.open(account.uid, account.displayName);
    },
    [cloudSync, sharedProgress],
  );
  useEffect(() => {
    const retry = () => void cloudSync.retry();
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [cloudSync]);

  // Subscribe to Firebase Auth & hydrate cloud profile, once its library no longer delays the game's
  useEffect(() => {
    if (!gameLoaded) return;
    const unsub = subscribeAuth((authUser) => {
      setUser(authUser);
      if (authUser) {
        setAuthError(null);
        void openCloud(authUser);
      } else {
        void cloudSync.close();
      }
    });
    return unsub;
  }, [cloudSync, gameLoaded, openCloud]);

  // Everything daily is worked out again when the date changes under an open game.
  const today = useUtcDay();
  const dailyStatus = useMemo(
    () => evaluateDailyStatus(progress.lastClaimDate, progress.dailyStreak),
    [progress.lastClaimDate, progress.dailyStreak, today],
  );

  const normalizedQuests = useMemo(
    () => ensureCurrentQuestState(progress.dailyQuests),
    [progress.dailyQuests, today],
  );

  const claimableQuestsCount = useMemo(
    () => getClaimableDailyQuestCount(normalizedQuests),
    [normalizedQuests],
  );

  const totalDailyReadyCount = (dailyStatus.canClaim ? 1 : 0) + claimableQuestsCount;

  const freeWheelSpin = useMemo(
    () => canClaimFreeWheelSpin(progress.lastWheelSpinDate),
    [progress.lastWheelSpinDate, today],
  );

  const claimableChests = useMemo(
    () => getClaimableStarChests(progress.totalStars, progress.claimedStarChests),
    [progress.totalStars, progress.claimedStarChests],
  );

  const claimableTrophiesCount = useMemo(
    () => getClaimableAchievementCount(progress),
    [progress],
  );

  // Merge cloud leaderboard + seeded global challengers + current player row
  const mergedLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const byId = new Map<string, LeaderboardEntry>();
    // Bots only keep a quiet board company; they make way as real players arrive.
    for (const rival of SEEDED_GLOBAL_CHALLENGERS.slice(0, Math.max(0, 10 - cloudLeaderboard.length))) {
      byId.set(rival.playerId, { ...rival, isBot: true });
    }
    for (const remote of cloudLeaderboard) {
      byId.set(remote.playerId, remote);
    }
    const selfId = user?.uid ?? 'local-current-player';
    byId.set(selfId, {
      playerId: selfId,
      displayName: progress.displayName,
      avatarColor: progress.avatarColor,
      totalScore: progress.totalScore,
      totalStars: progress.totalStars,
      highestLevel: progress.highestLevel,
      winStreak: progress.winStreak,
      isCurrentUser: true,
    });
    return Array.from(byId.values());
  }, [cloudLeaderboard, progress, user?.uid]);

  const completeActiveTutorial = useCallback(() => {
    setTutorialActiveForRun(false);
    setTutorialStepIndex(0);
    setTutorialNudgePulse(false);
    setPraisedStep(null);
    setTutorialShot(null);
    if (levelTutorialLesson) {
      setTutorialProgress((prev) =>
        markLevelTutorialCompleted(prev, levelTutorialLesson.levelId),
      );
    }
  }, [levelTutorialLesson]);

  const advanceTutorialStep = useCallback(() => {
    if (!levelTutorialLesson) {
      setTutorialActiveForRun(false);
      return;
    }
    const isFinalStep = tutorialStepIndex + 1 >= levelTutorialLesson.steps.length;
    soundEngine.playPracticeStepComplete(isFinalStep);
    if (!isFinalStep) {
      setTutorialStepIndex((idx) => idx + 1);
      setTutorialNudgePulse(false);
      setTutorialShot(null);
    } else {
      setFinishedLesson(levelTutorialLesson.levelId);
      completeActiveTutorial();
    }
  }, [completeActiveTutorial, levelTutorialLesson, tutorialStepIndex]);

  const handleTutorialEvent = useCallback(
    (event: TutorialCanvasEvent) => {
      if (!activeTutorialStep) return;
      if (event.type === 'locked-move-blocked') {
        setTutorialNudgePulse(true);
        window.clearTimeout(tutorialNudgeTimerRef.current);
        tutorialNudgeTimerRef.current = window.setTimeout(() => {
          setTutorialNudgePulse(false);
        }, 1600);
        return;
      }
      if (event.type === 'swap-landed') {
        setPraisedStep(tutorialStepIndex);
        setTutorialNudgePulse(false);
        return;
      }
      if (event.type === 'special-shot') {
        setTutorialShot(event.shot);
        return;
      }
      if (event.type === 'special-gone') {
        advanceTutorialStep();
        return;
      }
      if (event.type === 'swap-completed') {
        if (
          activeTutorialStep.action === 'swap' ||
          activeTutorialStep.action === 'acknowledge' ||
          (activeTutorialStep.action === 'use-special' && event.firedSpecial)
        ) {
          advanceTutorialStep();
        }
        return;
      }
      if (event.type === 'booster-used') {
        if (
          activeTutorialStep.action === 'apply-booster' ||
          activeTutorialStep.action === 'select-booster'
        ) {
          advanceTutorialStep();
        }
      }
    },
    [activeTutorialStep, advanceTutorialStep, tutorialStepIndex],
  );

  // The board often settles before the praise can be read, so the coach lags a little behind it.
  useEffect(() => {
    if (praisedStep === null) return;
    const timer = window.setTimeout(() => setPraiseHeld(false), PRAISE_SECONDS * 1000);
    setPraiseHeld(true);
    return () => window.clearTimeout(timer);
  }, [praisedStep]);
  const praising = praisedStep !== null && (praisedStep === tutorialStepIndex || praiseHeld);
  const coachStepIndex = praising ? praisedStep : tutorialStepIndex;
  const coachStep = activeTutorialStep && levelTutorialLesson
    ? levelTutorialLesson.steps[coachStepIndex] ?? activeTutorialStep
    : null;

  useEffect(() => {
    if (finishedLesson === null) return;
    const timer = window.setTimeout(() => setFinishedLesson(null), 2600);
    return () => window.clearTimeout(timer);
  }, [finishedLesson]);

  const handleToggleTutorials = useCallback(() => {
    soundEngine.playClick();
    setTutorialProgress((prev) => {
      const nextEnabled = !prev.enabled;
      if (!nextEnabled) {
        setTutorialActiveForRun(false);
      }
      return { ...prev, enabled: nextEnabled };
    });
  }, []);

  const handleResetTutorials = useCallback(() => {
    soundEngine.playClick();
    setTutorialProgress((prev) => resetTutorialProgress(prev));
  }, []);

  const startPlay = useCallback(
    (levelId?: number, forceReplayTutorial = false) => {
      soundEngine.playClick();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const targetId = levelId ?? currentLevelId;
      const wasSpecialMode =
        playingDailyChallenge ||
        playingRushMode ||
        activeCustomDraft !== null ||
        activeSugarMode !== null;
      setPlayingDailyChallenge(false);
      setPlayingRushMode(false);
      setActiveCustomDraft(null);
      setActiveSugarMode(null);
      setRushSummary(null);
      setSugarModeSummary(null);
      setDailyFirstClearBonus(false);
      setCurrentLevelId(targetId);
      setOutcome(null);
      setArmedBooster(null);
      setActiveModal('none');
      setShellState('playing');
      setTutorialStepIndex(0);
      setTutorialNudgePulse(false);
      setPraisedStep(null);
      setTutorialShot(null);
      setFinishedLesson(null);
      setSpotlightedObjectiveId(null);
      setTutorialActiveForRun(
        shouldShowLevelTutorial(targetId, tutorialProgress, forceReplayTutorial),
      );
      if (!wasSpecialMode && targetId === currentLevelId) {
        canvasHandleRef.current?.resetLevel(getLevelById(targetId));
      }
    },
    [
      activeCustomDraft,
      activeSugarMode,
      currentLevelId,
      playingDailyChallenge,
      playingRushMode,
      tutorialProgress,
    ],
  );

  const handleStartSugarMode = useCallback(
    (mode: SugarGameMode) => {
      soundEngine.playClick();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const sameMode =
        activeSugarMode === mode &&
        activeCustomDraft === null &&
        !playingRushMode &&
        !playingDailyChallenge;
      setActiveCustomDraft(null);
      setPlayingDailyChallenge(false);
      setPlayingRushMode(false);
      setActiveSugarMode(mode);
      const bossWins = ensureSugarModeStats(progressRef.current.sugarModeStats).bossWins;
      setBossWinsAtStart(bossWins);
      setRushSummary(null);
      setSugarModeSummary(null);
      setDailyFirstClearBonus(false);
      setOutcome(null);
      setArmedBooster(null);
      setAutoPlay(false);
      setTutorialActiveForRun(false);
      setSpotlightedObjectiveId(null);
      setActiveModal('none');
      setShellState('playing');
      if (sameMode) {
        canvasHandleRef.current?.resetLevel(createSugarModeLevel(mode, bossWins));
      }
    },
    [activeCustomDraft, activeSugarMode, playingDailyChallenge, playingRushMode],
  );

  const handleFinishZenSession = useCallback(() => {
    soundEngine.playClick();
    setActiveModal('none');
    setShellState('playing');
    canvasHandleRef.current?.finishZenSession();
  }, []);

  const handleShuffleZenBoard = useCallback(() => {
    canvasHandleRef.current?.shuffleZenBoard();
  }, []);

  const handleStartRushMode = useCallback(() => {
    soundEngine.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const nextVariant = playingRushMode ? rushVariant + 1 : rushVariant;
    setActiveCustomDraft(null);
    setActiveSugarMode(null);
    setPlayingDailyChallenge(false);
    setPlayingRushMode(true);
    setRushVariant(nextVariant);
    setRushSummary(null);
    setSugarModeSummary(null);
    setDailyFirstClearBonus(false);
    setOutcome(null);
    setArmedBooster(null);
    setActiveModal('none');
    setShellState('playing');
    if (playingRushMode && nextVariant === rushVariant) {
      canvasHandleRef.current?.resetLevel(createRushLevelConfig(nextVariant));
    }
  }, [playingRushMode, rushVariant]);

  const handleSelectRushArena = useCallback(
    (arenaIndex: number) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const nextArenaCfg = createRushLevelConfig(arenaIndex);
      const sameArena = playingRushMode && rushVariant === arenaIndex && activeSugarMode === null;
      setActiveCustomDraft(null);
      setActiveSugarMode(null);
      setPlayingDailyChallenge(false);
      setPlayingRushMode(true);
      setRushVariant(arenaIndex);
      setRushSummary(null);
      setSugarModeSummary(null);
      setDailyFirstClearBonus(false);
      setOutcome(null);
      setArmedBooster(null);
      setActiveModal('none');
      setShellState('playing');
      if (sameArena) {
        canvasHandleRef.current?.resetLevel(nextArenaCfg);
      }
    },
    [activeSugarMode, playingRushMode, rushVariant],
  );

  const handleStartDailyChallenge = useCallback(() => {
    soundEngine.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const today = getUtcDateKey();
    // On a new day the level itself changes, and the canvas deals its board.
    const alreadyDaily =
      today === dailyDateKey &&
      playingDailyChallenge &&
      !playingRushMode &&
      activeCustomDraft === null &&
      activeSugarMode === null;
    setActiveCustomDraft(null);
    setActiveSugarMode(null);
    setPlayingRushMode(false);
    setPlayingDailyChallenge(true);
    setDailyDateKey(today);
    setRushSummary(null);
    setSugarModeSummary(null);
    setDailyFirstClearBonus(false);
    setOutcome(null);
    setArmedBooster(null);
    setActiveModal('none');
    setShellState('playing');
    if (alreadyDaily) {
      canvasHandleRef.current?.resetLevel(getDailyChallengeLevel(today));
    }
  }, [activeCustomDraft, activeSugarMode, dailyDateKey, playingDailyChallenge, playingRushMode]);

  const handlePlayCustomLevel = useCallback(
    (draft: CustomLevelDraft) => {
      soundEngine.playClick();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const sameCustom = activeCustomDraft?.id === draft.id;
      setStudioDraft(draft);
      setPlayingDailyChallenge(false);
      setPlayingRushMode(false);
      setActiveSugarMode(null);
      setActiveCustomDraft({ ...draft, layout: [...draft.layout] });
      setRushSummary(null);
      setSugarModeSummary(null);
      setDailyFirstClearBonus(false);
      setOutcome(null);
      setArmedBooster(null);
      setActiveModal('none');
      setShellState('playing');
      if (sameCustom) {
        canvasHandleRef.current?.resetLevel(buildCustomLevelConfig(draft));
      }
    },
    [activeCustomDraft],
  );

  const handleSaveCustomDraft = useCallback((draft: CustomLevelDraft) => {
    setStudioDraft(draft);
    setSavedCustomLevels((prev) => upsertSavedCustomLevel(prev, draft));
  }, []);

  const handleDeleteCustomLevel = useCallback((id: string) => {
    setSavedCustomLevels((prev) => deleteSavedCustomLevel(prev, id));
  }, []);

  const handleBoosterSelect = useCallback(
    (booster: BoosterId) => {
      if (shellState !== 'playing') return;
      if (progress.boosters[booster] <= 0) return;

      if (booster === 'shuffle' || booster === 'magicWand' || booster === 'candyUfo') {
        setArmedBooster(null);
        canvasHandleRef.current?.triggerInstantBooster(booster);
        return;
      }

      setArmedBooster((cur) => {
        const next = cur === booster ? null : booster;
        if (next) soundEngine.playBoosterArm();
        else soundEngine.playClick();
        if (
          next &&
          activeTutorialStep?.action === 'select-booster' &&
          activeTutorialStep.highlightBooster === next
        ) {
          advanceTutorialStep();
        }
        return next;
      });
    },
    [activeTutorialStep, advanceTutorialStep, progress.boosters, shellState],
  );

  const handleBoosterConsumed = useCallback(
    (booster: BoosterId) => {
      setArmedBooster(null);
      setProgress((prev) => {
        const updated: PlayerProgress = {
          ...prev,
          boosters: {
            ...prev.boosters,
            [booster]: Math.max(0, prev.boosters[booster] - 1),
          },
        };
        void cloudSync.save(updated, 'progress');
        return updated;
      });
    },
    [cloudSync],
  );

  const handleRunFinished = useCallback(
    (run: RunOutcome) => {
      setOutcome(run);
      setBrokenStreak(0);
      setArmedBooster(null);
      setShellState('gameover');

      if (level.sugarMode) {
        setDailyFirstClearBonus(false);
        setRushSummary(null);
        setProgress((prev) => {
          let nextStats = ensureSugarModeStats(prev.sugarModeStats);
          let coinsEarned = 0;
          let isNewBest = false;
          if (level.sugarMode === 'boss') {
            const bossRes = recordBossRun(prev.sugarModeStats, {
              won: run.won,
              score: run.score,
            });
            nextStats = bossRes.stats;
            coinsEarned = bossRes.coinsEarned;
            isNewBest = bossRes.isNewBest;
          } else if (level.sugarMode === 'duel') {
            const duelOutcome = run.duelResult ?? (run.won ? 'win' : 'loss');
            const duelRes = recordDuelRun(prev.sugarModeStats, {
              result: duelOutcome,
              youScore: run.duelYouScore ?? run.score,
            });
            nextStats = duelRes.stats;
            coinsEarned = duelRes.coinsEarned;
            isNewBest = duelRes.isNewBest;
          } else if (level.sugarMode === 'zen') {
            const zenRes = recordZenScore(prev.sugarModeStats, run.score);
            nextStats = zenRes.stats;
            coinsEarned = zenRes.coinsEarned;
            isNewBest = zenRes.isNewBest;
          }
          setSugarModeSummary({ coinsEarned, isNewBest });
          const nextProg: PlayerProgress = {
            ...prev,
            coins: prev.coins + coinsEarned,
            sugarModeStats: nextStats,
          };
          const careerRes = applyCareerStatDelta(nextProg, {
            levelsWon: run.won && level.sugarMode !== 'zen' ? 1 : 0,
            maxCascade: run.maxCascade,
          });
          void cloudSync.save(careerRes.updated, 'progress');
          return careerRes.updated;
        });
        return;
      }

      if (level.isRushMode) {
        setDailyFirstClearBonus(false);
        setProgress((prev) => {
          const rushRes = recordRushRun(
            prev,
            run.score,
            run.maxCascade,
            run.bonusTimeEarned ?? 0,
            run.rushWaveReached ?? 1,
            run.rushObstaclesCleared ?? 0,
            run.autoShare ?? 0,
          );
          setRushSummary({
            tierName: rushRes.tier.name,
            badgeColor: rushRes.tier.badgeColor,
            coinsEarned: rushRes.coinsEarned,
            isNewBest: rushRes.isNewBest,
            waveReached: run.rushWaveReached ?? 1,
            obstaclesCleared: run.rushObstaclesCleared ?? 0,
          });
          const careerRes = applyCareerStatDelta(rushRes.updated, {
            maxCascade: run.maxCascade,
          });
          void cloudSync.save(careerRes.updated, 'progress');
          return careerRes.updated;
        });
        return;
      }

      if (level.isCustomLevel) {
        setDailyFirstClearBonus(false);
        setProgress((prev) => {
          const baseUpdated: PlayerProgress = {
            ...prev,
            coins: prev.coins + (run.won ? 30 : 5),
          };
          const careerRes = applyCareerStatDelta(baseUpdated, {
            maxCascade: run.maxCascade,
          });
          void cloudSync.save(careerRes.updated, 'progress');
          return careerRes.updated;
        });
        return;
      }

      if (level.isDailyChallenge) {
        setProgress((prev) => {
          let nextProg = prev;
          if (run.won) {
            const dcRes = recordDailyChallengeCompletion(prev, run.score, level.dailyDateKey);
            setDailyFirstClearBonus(dcRes.firstClearBonus);
            nextProg = dcRes.updated;
            const careerRes = applyCareerStatDelta(nextProg, {
              dailyChallengesWon: 1,
              levelsWon: 1,
              maxCascade: run.maxCascade,
            });
            nextProg = careerRes.updated;
          } else {
            setDailyFirstClearBonus(false);
            nextProg = {
              ...prev,
              coins: prev.coins + 10,
            };
          }
          void cloudSync.save(nextProg, 'progress');
          return nextProg;
        });
        return;
      }

      setDailyFirstClearBonus(false);
      if (!run.won) setBrokenStreak(progress.winStreak);
      setLosingStreak((prev) => (run.won ? null : extendLosingStreak(prev, currentLevelId)));
      setProgress((prev) => {
        const milestoneBonus = run.won ? getLevelBonusCoins(level) : 0;
        const baseUpdated = applyCampaignLevelResult(prev, {
          levelId: currentLevelId,
          won: run.won,
          score: run.score,
          stars: run.stars,
          milestoneBonusCoins: milestoneBonus,
        });
        const careerRes = applyCareerStatDelta(baseUpdated, {
          levelsWon: run.won ? 1 : 0,
          maxCascade: run.maxCascade,
        });
        const updated = careerRes.updated;

        void cloudSync.save(updated, 'progress', 'leaderboard');
        return updated;
      });
    },
    [currentLevelId, level, progress.winStreak, cloudSync],
  );

  const handleClaimDaily = useCallback((): DailyRewardDay | null => {
    const claimed = applyDailyRewardClaim(progress);
    if (!claimed) return null;
    soundEngine.playReward();
    setProgress(claimed.updated);
    void cloudSync.save(claimed.updated, 'daily');
    return claimed.reward;
  }, [progress, cloudSync]);

  const saveProgress = useCallback(
    (change: (prev: PlayerProgress) => PlayerProgress) => {
      setProgress((prev) => {
        const updated = change(prev);
        void cloudSync.save(updated, 'progress');
        return updated;
      });
    },
    [cloudSync],
  );

  const { paidCoins, starterOffer, refresh: refreshWallet, spend: spendPaid } = useCoinWallet({
    userId: user?.uid ?? null,
    awaitingCredit: justPaid,
    // A reload lost the screen the spend was made from: hand over the item, or for extra
    // moves (the run is gone) the same number of coins.
    onRecovered: ({ itemId, fromPaid }) => {
      const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
      saveProgress((prev) =>
        item
          ? (applyShopPurchase(prev, item.id, item.price, fromPaid)?.updated ?? prev)
          : { ...prev, coins: prev.coins + fromPaid },
      );
    },
  });

  const handleBuyShopItem = useCallback(
    (itemId: ShopItemId): ShopItem | null | Promise<ShopItem | null> => {
      const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
      const split = item && splitCoinSpend(item.price, progress.coins, paidCoins);
      if (item && split && split.fromPaid > 0) {
        return spendPaid(itemId, split).then((charged) => {
          if (!charged) return null;
          soundEngine.playReward();
          saveProgress((prev) => applyShopPurchase(prev, itemId, item.price, charged.fromPaid)?.updated ?? prev);
          return item;
        });
      }
      const bought = purchaseShopItem(progress, itemId);
      if (!bought) return null;
      soundEngine.playReward();
      setProgress(bought.updated);
      void cloudSync.save(bought.updated, 'progress');
      return bought.item;
    },
    [paidCoins, progress, saveProgress, spendPaid, cloudSync],
  );

  const chargingMovesRef = useRef(false);
  const handleContinueExtraMoves = useCallback(async () => {
    const split = splitCoinSpend(EXTRA_MOVES_COST, progress.coins, paidCoins);
    if (!split || chargingMovesRef.current) return;
    let fromPaid = 0;
    if (split.fromPaid > 0) {
      chargingMovesRef.current = true;
      const charged = await spendPaid('extraMoves', split).finally(() => {
        chargingMovesRef.current = false;
      });
      if (!charged) return;
      fromPaid = charged.fromPaid;
    }
    // Progress may have moved while the server was answering (a cloud save merged in, say). The
    // moves are paid for either way, so a smaller earned balance must not refuse them.
    const latest = fromPaid > 0 ? progressRef.current : progress;
    const coins = fromPaid > 0 ? Math.max(latest.coins + fromPaid, EXTRA_MOVES_COST) : latest.coins;
    const updated = purchaseExtraMoves({ ...latest, coins }, undefined, brokenStreak);
    if (!updated) return;
    setBrokenStreak(0);
    // Only campaign losses are counted, so only they are taken back.
    if (isCampaignRun) setLosingStreak(undoLastLoss);
    setProgress(updated);
    void cloudSync.save(updated, 'progress');
    setOutcome(null);
    setArmedBooster(null);
    setShellState('playing');
    heldRunLevelRef.current = level.id;
    canvasHandleRef.current?.addExtraMoves(EXTRA_MOVES_AMOUNT);
  }, [brokenStreak, isCampaignRun, level.id, paidCoins, progress, spendPaid, cloudSync]);

  const handleClaimStarChest = useCallback(
    (chestId: number): StarChestMilestone | null => {
      const claimed = claimStarChest(progress, chestId);
      if (!claimed) return null;
      soundEngine.playReward();
      setProgress(claimed.updated);
      void cloudSync.save(claimed.updated, 'progress');
      return claimed.chest;
    },
    [progress, cloudSync],
  );

  const handleGameplayQuestEvent = useCallback((delta: GameplayQuestDelta) => {
    setProgress((prev) => {
      const questRes = applyGameplayQuestDelta(prev, delta);
      const careerRes = applyCareerStatDelta(questRes.updated, {
        candiesCleared: delta.candiesCleared,
        specialsCreated: delta.specialsCreated,
        combosTriggered: delta.combosTriggered,
        obstaclesCleared: delta.obstaclesCleared,
        maxCascade: delta.maxCascade,
      });

      if (questRes.newlyCompleted.length > 0) {
        soundEngine.playQuestComplete();
        const msg =
          questRes.newlyCompleted.length > 1
            ? `${questRes.newlyCompleted.length} Daily Quests Complete!`
            : `Quest Complete: ${questRes.newlyCompleted[0].title}`;
        setQuestToast({ text: msg, target: 'daily' });
        window.clearTimeout(questToastTimerRef.current);
        questToastTimerRef.current = window.setTimeout(() => setQuestToast(null), 3500);
      } else if (careerRes.newlyUnlocked.length > 0) {
        soundEngine.playQuestComplete();
        setQuestToast({
          text: `Trophy Unlocked: ${careerRes.newlyUnlocked[0].title}`,
          target: 'leaderboard',
        });
        window.clearTimeout(questToastTimerRef.current);
        questToastTimerRef.current = window.setTimeout(() => setQuestToast(null), 3500);
      }
      return careerRes.updated;
    });
  }, []);

  const handleClaimQuest = useCallback(
    (questId: string): DailyQuestDefinition | null => {
      const claimed = claimDailyQuest(progress, questId);
      if (!claimed) return null;
      soundEngine.playReward();
      setProgress(claimed.updated);
      void cloudSync.save(claimed.updated, 'progress');
      return claimed.quest;
    },
    [progress, cloudSync],
  );

  const handleClaimAllQuests = useCallback((): {
    claimed: DailyQuestDefinition[];
    totalCoins: number;
  } => {
    const res = claimAllDailyQuests(progress);
    if (res.claimed.length === 0) return { claimed: [], totalCoins: 0 };
    soundEngine.playReward();
    setProgress(res.updated);
    void cloudSync.save(res.updated, 'progress');
    return { claimed: res.claimed, totalCoins: res.totalCoins };
  }, [progress, cloudSync]);

  const handleClaimMasterChest = useCallback((): boolean => {
    const res = claimMasterQuestChest(progress);
    if (!res) return false;
    soundEngine.playVictory();
    setProgress(res.updated);
    void cloudSync.save(res.updated, 'progress');
    return true;
  }, [progress, cloudSync]);

  const handleClaimAchievement = useCallback(
    (achievementId: string): AchievementDefinition | null => {
      const res = claimAchievement(progress, achievementId);
      if (!res) return null;
      soundEngine.playReward();
      setProgress(res.updated);
      void cloudSync.save(res.updated, 'progress');
      return res.achievement;
    },
    [progress, cloudSync],
  );

  const handleClaimAllAchievements = useCallback((): {
    claimed: AchievementDefinition[];
    totalCoins: number;
  } => {
    const res = claimAllAchievements(progress);
    if (res.claimed.length === 0) return { claimed: [], totalCoins: 0 };
    soundEngine.playReward();
    setProgress(res.updated);
    void cloudSync.save(res.updated, 'progress');
    return { claimed: res.claimed, totalCoins: res.totalCoins };
  }, [progress, cloudSync]);

  const handleSpinWheel = useCallback((): {
    slice: WheelSlice;
    index: number;
    wasFree: boolean;
  } | null => {
    const res = executeWheelSpin(progress);
    if (!res) return null;
    const careerRes = applyCareerStatDelta(res.updated, { wheelSpins: 1 });
    setProgress(careerRes.updated);
    void cloudSync.save(careerRes.updated, 'progress');
    return { slice: res.slice, index: res.index, wasFree: res.wasFree };
  }, [progress, cloudSync]);

  const handleSpotlightObjective = useCallback((objectiveId: string) => {
    setAutoPlay(false);
    setArmedBooster(null);
    setTargetIndex(0);
    setSpotlightedObjectiveId(current => current === objectiveId ? null : objectiveId);
  }, []);

  useEffect(() => {
    if (!spotlightedObjectiveId) return;
    const dismiss = () => setSpotlightedObjectiveId(null);
    const dismissOnBoard = (event: PointerEvent) => {
      if (event.target instanceof HTMLCanvasElement) dismiss();
    };
    const dismissOnKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'Shift') return;
      if (event.target instanceof HTMLButtonElement && (event.key === 'Enter' || event.key === ' ')) return;
      dismiss();
    };
    const timer = window.setTimeout(dismiss, 6500);
    window.addEventListener('pointerdown', dismissOnBoard);
    window.addEventListener('keydown', dismissOnKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', dismissOnBoard);
      window.removeEventListener('keydown', dismissOnKey);
    };
  }, [spotlightedObjectiveId, targetIndex]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    const next = !soundEngine.isMusicEnabled() || soundEngine.isMuted();
    if (next && soundEngine.isMuted()) {
      soundEngine.setMuted(false);
      setMuted(false);
    }
    if (soundEngine.isMusicEnabled() !== next) soundEngine.setMusicEnabled(next);
    setMusicEnabled(next);
  }, []);

  const handleToggleClickSwapSfx = useCallback(() => {
    setClickSwapSfxEnabled((prev) => {
      const next = !prev;
      soundEngine.setClickSwapSfxEnabled(next);
      if (next) {
        if (soundEngine.isMuted()) {
          setMuted(false);
          soundEngine.setMuted(false);
        }
        soundEngine.playClick();
      }
      return next;
    });
  }, []);

  const handleChangeSfxVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setSfxVolume(clamped);
    soundEngine.setSfxVolume(clamped);
    if (clamped > 0 && soundEngine.isMuted()) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
  }, []);

  const handleChangeMusicVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setMusicVolume(clamped);
    soundEngine.setMusicVolume(clamped);
    if (clamped > 0) {
      if (soundEngine.isMuted()) {
        setMuted(false);
        soundEngine.setMuted(false);
      }
      if (!soundEngine.isMusicEnabled()) {
        setMusicEnabled(true);
        soundEngine.setMusicEnabled(true);
      }
    }
  }, []);

  const handleChangeSoundProfile = useCallback((nextProfile: SoundProfile) => {
    setSoundProfile(nextProfile);
    soundEngine.setSoundProfile(nextProfile);
    soundEngine.playMatch(3, 0, 4);
  }, []);

  const handleChangeSfxCategoryVolume = useCallback((category: SfxCategory, vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    soundEngine.setSfxCategoryVolume(category, clamped);
    setSfxCategoryVolumes((prev) => ({ ...prev, [category]: clamped }));
    if (clamped > 0 && soundEngine.isMuted()) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
  }, []);

  const handleChangeMusicTrackTheme = useCallback((nextTrack: MusicTrackTheme) => {
    setMusicTrackTheme(nextTrack);
    if (soundEngine.isMuted()) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.setMusicTrackTheme(nextTrack);
    if (!soundEngine.isMusicEnabled()) {
      setMusicEnabled(true);
      soundEngine.setMusicEnabled(true);
    }
    soundEngine.playFilterSwitch();
  }, []);

  const handleResetAudioSettings = useCallback(() => {
    soundEngine.resetAudioSettings();
    setMuted(soundEngine.isMuted());
    setClickSwapSfxEnabled(soundEngine.isClickSwapSfxEnabled());
    setSfxVolume(soundEngine.getSfxVolume());
    setMusicVolume(soundEngine.getMusicVolume());
    setSoundProfile(soundEngine.getSoundProfile());
    setSfxCategoryVolumes(soundEngine.getSfxCategoryVolumes());
    setMusicTrackTheme(soundEngine.getMusicTrackTheme());
  }, []);

  const handleAudioAuditionChange = useCallback((active: boolean) => {
    soundEngine.setMusicAudition(active);
  }, []);

  const handleSelectTheme = useCallback((nextTheme: VisualThemeId) => {
    soundEngine.playClick();
    setVisualTheme(nextTheme);
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      const signedUser = await signInWithGoogle();
      if (signedUser) {
        const loaded = await openCloud(signedUser);
        // Unread, the profile is fetched again with the next save.
        if (!loaded) return;
        const merged = mergeRemotePlayerProfile(
          progressRef.current,
          loaded.remote,
          signedUser.displayName,
        );
        await cloudSync.save(merged, 'progress', 'leaderboard');
      }
    } catch (err) {
      setAuthError(describeSignInError(err));
    }
  }, [cloudSync, openCloud]);

  const handleSignOut = useCallback(async () => {
    await signOutPlayer();
    setUser(null);
  }, []);

  /** True once the account is gone. The progress stays on this device, without the player's name. */
  const handleDeleteAccount = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await confirmPlayerIdentity();
      // A save still on its way would bring the deleted profile back.
      await cloudSync.close();
      await deletePlayerAccount();
    } catch (err) {
      setAuthError(describeDeleteError(err));
      if (user) void cloudSync.open(user.uid, user.displayName);
      return false;
    }
    releaseSave();
    setUser(null);
    setProgress((prev) => ({ ...prev, displayName: createDefaultProgress().displayName }));
    void refreshLeaderboard();
    return true;
  }, [cloudSync, refreshLeaderboard, user]);

  const handleUpdateDisplayName = useCallback(
    (newName: string) => {
      setProgress((prev) => {
        const updated = { ...prev, displayName: newName };
        void cloudSync.save(updated, 'progress', 'leaderboard');
        return updated;
      });
    },
    [cloudSync],
  );

  const handleAutoPlayInterrupt = useCallback(() => {
    setAutoPlay(false);
  }, []);

  const handleBoosterCancel = useCallback(() => {
    setArmedBooster(null);
  }, []);

  const handleToggleAutoPlay = useCallback(() => {
    soundEngine.playClick();
    setAutoPlay((cur) => !cur);
  }, []);

  const handleHudRequestHint = useCallback(() => {
    soundEngine.playClick();
    canvasHandleRef.current?.requestHint();
  }, []);

  const handleTriggerFeverBlast = useCallback(() => {
    canvasHandleRef.current?.triggerFeverBlast();
  }, []);

  const handlePause = useCallback(() => {
    soundEngine.playClick();
    setShellState('paused');
  }, []);

  const handleOpenMap = useCallback(() => {
    soundEngine.playClick();
    setActiveModal('map');
  }, []);

  const handleOpenDaily = useCallback(() => {
    soundEngine.playClick();
    setActiveModal('daily');
  }, []);

  const handleOpenShop = useCallback(() => {
    soundEngine.playClick();
    setActiveModal('shop');
  }, []);

  const handleOpenLeaderboard = useCallback(() => {
    soundEngine.playClick();
    setActiveModal('leaderboard');
    void refreshLeaderboard();
  }, [refreshLeaderboard]);

  const goToTitle = useCallback(() => {
    setOutcome(null);
    setArmedBooster(null);
    setPlayingDailyChallenge(false);
    setPlayingRushMode(false);
    setActiveSugarMode(null);
    setActiveCustomDraft(null);
    setRushSummary(null);
    setSugarModeSummary(null);
    setTutorialActiveForRun(false);
    setShellState('title');
  }, []);

  // From the pause screen, back leaves the game: the run is kept and comes back paused.
  useBackButton(
    activeModal !== 'none' || shellState === 'playing' || shellState === 'gameover',
    () => {
      if (activeModal !== 'none') {
        // Sent as Escape, so that a popup which is busy can refuse to close.
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else if (shellState === 'gameover') {
        goToTitle();
      } else {
        setArmedBooster(null);
        setShellState('paused');
      }
    },
  );

  // Global keyboard shortcuts (Pause, Mute, Restart, 1-6 Boosters)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isEditableTarget =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      const action = resolveGlobalShortcutAction({
        key: e.key,
        repeat: e.repeat,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        isEditableTarget,
        shellState,
        modalOpen: activeModal !== 'none',
        hasArmedBooster: armedBooster !== null,
      });

      if (!action) return;

      switch (action.type) {
        case 'close-modal':
          setActiveModal('none');
          break;
        case 'disarm-booster':
          setArmedBooster(null);
          break;
        case 'pause':
          setShellState('paused');
          break;
        case 'resume':
          setShellState('playing');
          break;
        case 'toggle-mute':
          handleToggleMute();
          break;
        case 'toggle-music':
          handleToggleMusic();
          break;
        case 'cycle-theme':
          soundEngine.playClick();
          setVisualTheme((cur) => {
            const nextId = cycleVisualTheme(cur);
            const nextTheme = getVisualTheme(nextId);
            setThemeToast((prev) => ({
              name: nextTheme.name,
              primary: nextTheme.swatchSecondary,
              accent: nextTheme.swatchAccent,
              seq: (prev?.seq ?? 0) + 1,
            }));
            if (themeToastTimerRef.current !== null) {
              window.clearTimeout(themeToastTimerRef.current);
            }
            themeToastTimerRef.current = window.setTimeout(() => {
              setThemeToast(null);
              themeToastTimerRef.current = null;
            }, 2400);
            return nextId;
          });
          break;
        case 'restart':
          if (activeCustomDraft) handlePlayCustomLevel(activeCustomDraft);
          else if (activeSugarMode) handleStartSugarMode(activeSugarMode);
          else if (playingRushMode) handleStartRushMode();
          else if (playingDailyChallenge) handleStartDailyChallenge();
          else startPlay(currentLevelId);
          break;
        case 'hint':
          canvasHandleRef.current?.requestHint();
          break;
        case 'fever':
          canvasHandleRef.current?.triggerFeverBlast();
          break;
        case 'toggle-guide':
          soundEngine.playClick();
          setActiveModal((cur) => (cur === 'guide' ? 'none' : 'guide'));
          break;
        case 'toggle-autoplay':
          soundEngine.playClick();
          setAutoPlay((cur) => !cur);
          break;
        case 'booster':
          handleBoosterSelect(action.id);
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCustomDraft, activeModal, activeSugarMode, armedBooster, currentLevelId, handleBoosterSelect, handlePlayCustomLevel, handleStartDailyChallenge, handleStartRushMode, handleStartSugarMode, handleToggleMusic, handleToggleMute, playingDailyChallenge, playingRushMode, shellState, startPlay]);

  return (
    <main
      className="relative h-full w-full overflow-hidden"
      // Seen only until the canvas, which paints the real scene, has loaded.
      style={{
        background: getVisualTheme(visualTheme).isDark
          ? 'linear-gradient(#171a4a, #0b0d2a 60%, #1a0b2c)'
          : 'linear-gradient(#4aa8f5, #8ad6f5 45%, #fbd3ea)',
      }}
    >
      {/* Isolated 60 FPS Canvas Layer */}
      {game && <game.GameCanvas
        ref={canvasHandleRef}
        shellState={shellState}
        modalOpen={activeModal !== 'none' || (shellState === 'gameover' && Boolean(outcome))}
        level={level}
        visualTheme={visualTheme}
        graphicsSettings={graphicsSettings}
        winStreak={progress.winStreak}
        comeback={comeback}
        armedBooster={armedBooster}
        autoPlay={autoPlay}
        onAutoPlayInterrupt={handleAutoPlayInterrupt}
        onHudChange={setHud}
        onBoosterConsumed={handleBoosterConsumed}
        onBoosterCancel={handleBoosterCancel}
        onRunFinished={handleRunFinished}
        onGameplayQuestEvent={handleGameplayQuestEvent}
        tutorialStep={activeTutorialStep}
        spotlightedObjectiveId={spotlightedObjectiveId}
        targetIndex={targetIndex}
        onTargetGuide={setTargetGuide}
        onTutorialEvent={handleTutorialEvent}
        lessonBannerOpen={finishedLesson !== null}
      />}

      {/* Non-blocking Beginner Tutorial Coach Overlay */}
      {game && levelTutorialLesson && coachStep && (
        <game.TutorialOverlay
          lesson={levelTutorialLesson}
          step={coachStep}
          stepIndex={coachStepIndex}
          totalSteps={levelTutorialLesson.steps.length}
          visualTheme={visualTheme}
          nudgePulse={tutorialNudgePulse}
          landed={praising}
          shot={tutorialShot}
          onNext={advanceTutorialStep}
          onSkip={() => {
            soundEngine.playClick();
            completeActiveTutorial();
          }}
        />
      )}

      {game && finishedLesson !== null && !activeTutorialStep && shellState === 'playing' && activeModal === 'none' && (
        <game.LessonCompleteBanner lessonId={finishedLesson} visualTheme={visualTheme} />
      )}

      {/* Non-blocking Daily Quest / Trophy Congratulatory Ribbon Banner */}
      {questToast && activeModal === 'none' && !activeTutorialStep && (
        <div
          role="status"
          data-testid="quest-complete-toast"
          className="quest-toast animate-pop-in pointer-events-none fixed z-30 inline-flex items-center justify-center drop-shadow-[0_0_20px_rgba(0,245,160,0.55)]"
        >
          <svg viewBox="0 0 22 26" aria-hidden="true" className="-mr-2.5 h-7 w-5.5 shrink-0 translate-y-0.5">
            <path
              d="M22 3 L3 3 L9 13 L2 23 L22 23 Z"
              fill="#06282a"
              stroke="#00f5a0"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
          <span className="relative z-10 inline-flex items-center gap-2 overflow-hidden rounded-full border-2 border-[#00f5a0] bg-gradient-to-r from-[#071a2b] via-[#072b30] to-[#121036] px-4 py-1.5 font-display text-xs font-bold text-white shadow-[0_0_16px_rgba(0,245,160,0.45),inset_0_1.5px_0_rgba(255,255,255,0.4)] sm:text-sm">
            <span className="neon-text-glow quest-toast-text relative z-10 whitespace-nowrap">
              ★ {questToast.text}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                const target = questToast.target;
                setQuestToast(null);
                setActiveModal(target);
              }}
              className="pointer-events-auto relative z-10 -my-0.5 -mr-2 min-h-8 shrink-0 rounded-full border border-emerald-200 bg-[#00f5a0] px-3 text-[11px] font-extrabold tracking-wide whitespace-nowrap text-slate-950 uppercase transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              Claim
            </button>
          </span>
          <svg viewBox="0 0 22 26" aria-hidden="true" className="-ml-2.5 h-7 w-5.5 shrink-0 translate-y-0.5">
            <path
              d="M0 3 L19 3 L13 13 L20 23 L0 23 Z"
              fill="#06282a"
              stroke="#00f5ff"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Non-blocking Level Start Briefing Banner */}
      {game && showLevelIntro && shellState === 'playing' && activeModal === 'none' && !outcome && (
        (() => {
          const diff = getLevelDifficulty(level);
          const vTheme = getVisualTheme(visualTheme);
          const isDark = vTheme.isDark;
          const surfaceClass = isDark
            ? 'bg-slate-950/92 text-white'
            : 'bg-gradient-to-b from-[#fffef9]/96 via-[#fff5fa]/95 to-[#ffeaf4]/96 text-[#5b1236]';
          const borderAccent =
            diff === 'boss'
              ? isDark
                ? 'border-amber-300/90 shadow-[0_14px_34px_rgba(245,158,11,0.38),inset_0_1.5px_0_rgba(255,255,255,0.28)]'
                : 'border-amber-400/95 shadow-[0_14px_30px_rgba(217,119,6,0.28),inset_0_2px_0_rgba(255,255,255,0.92)]'
              : diff === 'hard'
                ? isDark
                  ? 'border-rose-400/90 shadow-[0_14px_34px_rgba(244,63,94,0.34),inset_0_1.5px_0_rgba(255,255,255,0.26)]'
                  : 'border-rose-400/90 shadow-[0_14px_30px_rgba(225,29,72,0.24),inset_0_2px_0_rgba(255,255,255,0.92)]'
                : isDark
                  ? 'border-cyan-300/85 shadow-[0_14px_30px_rgba(6,182,212,0.32),inset_0_1.5px_0_rgba(255,255,255,0.26)]'
                  : 'border-[#f9a8d4]/95 shadow-[0_14px_30px_rgba(190,24,93,0.18),inset_0_2px_0_rgba(255,255,255,0.95)]';
          const kickerText = level.isDailyChallenge
            ? 'Daily Blitz'
            : level.isCustomLevel
              ? 'Candy Workshop'
              : diff === 'boss'
                ? `Boss Stage · ${level.worldTitle}`
                : diff === 'hard'
                  ? `Hard Stage · ${level.worldTitle}`
                  : level.isGenerated
                    ? `Auto-Generated · ${level.worldTitle}`
                    : level.worldTitle;
          const kickerColor =
            diff === 'boss'
              ? isDark
                ? 'text-amber-300'
                : 'text-amber-700'
              : diff === 'hard'
                ? isDark
                  ? 'text-rose-300'
                  : 'text-rose-700'
                : isDark
                  ? 'text-cyan-300'
                  : 'text-rose-600';
          return (
            <div
              key={`level-intro-${levelIntroSeq}`}
              role="status"
              aria-live="polite"
              data-testid="level-intro-banner"
              className={`animate-pop-in pointer-events-none fixed ${level.openingMove && level.openingMove.from.row < level.rows / 2
                ? 'bottom-[calc(80px+max(var(--hud-bottom-offset,38px),env(safe-area-inset-bottom)))] sm:bottom-[calc(102px+max(var(--hud-bottom-offset,44px),env(safe-area-inset-bottom)))]' : 'top-[130px] sm:top-[152px]'} left-1/2 z-30 flex w-max max-w-[94vw] -translate-x-1/2 flex-col items-center gap-1 overflow-hidden rounded-2xl border-2 px-4 py-2.5 text-center shadow-[0_14px_32px_rgba(15,23,42,0.34)] sm:px-5 ${surfaceClass} ${borderAccent}`}
            >
              <div
                className={`relative z-10 flex items-center gap-1.5 text-[10px] font-bold tracking-wide sm:text-[11px] ${
                  isDark ? 'text-slate-300' : 'text-[#8c3b64]'
                }`}
              >
                <span className={kickerColor}>{kickerText}</span>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span className="shrink-0 whitespace-nowrap tabular-nums">{level.moves} moves</span>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span className="shrink-0 whitespace-nowrap tabular-nums">{level.colors.length} colors</span>
              </div>
              <div
                className={`relative z-10 font-display text-sm font-extrabold sm:text-base ${
                  isDark ? 'text-white' : 'text-[#5b1236]'
                }`}
              >
                {level.isDailyChallenge || level.isCustomLevel
                  ? level.name
                  : `Level ${level.id} · ${level.name}`}
              </div>
              <div
                className={`relative z-10 mt-0.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold tabular-nums ${
                  isDark ? 'text-slate-100' : 'text-[#6e1c47]'
                }`}
              >
                {level.objectives.slice(0, 3).map((obj) => (
                  <span
                    key={obj.id}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2 py-0.5 ${
                      isDark
                        ? 'border-white/15 bg-white/8'
                        : 'border-rose-200/80 bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]'
                    }`}
                  >
                    <ObjectiveIcon kind={obj.kind} className="h-4 w-4" />
                    <span className="max-sm:sr-only">{obj.label}</span>
                    <span className={isDark ? 'text-amber-300' : 'text-rose-600'}>×{obj.target}</span>
                  </span>
                ))}
              </div>
              {level.openingMove && (
                <span className={`text-xs font-semibold ${kickerColor}`}>{level.openingMove.tip}</span>
              )}
            </div>
          );
        })()
      )}

      {/* Non-blocking Theme Cycle Confirmation Pill [T] */}
      {themeToast && activeModal === 'none' && (
        <div
          key={`theme-toast-${themeToast.seq}`}
          role="status"
          aria-live="polite"
          data-testid="theme-cycle-toast"
          className="animate-pop-in pointer-events-none fixed bottom-16 left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-white/85 bg-slate-950/92 px-3.5 py-1.5 font-display text-xs font-bold text-white shadow-[0_8px_22px_rgba(0,0,0,0.45)] sm:bottom-24 sm:text-sm"
        >
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/85"
            style={{
              background: `linear-gradient(135deg, ${themeToast.primary}, ${themeToast.accent})`,
            }}
          />
          <span className="whitespace-nowrap">Theme: {themeToast.name}</span>
          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-200">
            T
          </span>
        </div>
      )}

      {/* Title Screen */}
      {shellState === 'title' && (
        <TitleScreen
          ambientEffects={graphicsSettings.ambientEffects}
          currentLevel={currentLevelId}
          musicEnabled={musicEnabled}
          musicTrackTheme={musicTrackTheme}
          onToggleMusic={handleToggleMusic}
          onChangeMusicTrackTheme={handleChangeMusicTrackTheme}
          totalStars={progress.totalStars}
          coins={progress.coins + paidCoins}
          winStreak={progress.winStreak}
          dailyClaimable={dailyStatus.canClaim}
          dailyReadyCount={totalDailyReadyCount}
          freeWheelSpin={freeWheelSpin}
          claimableChestsCount={claimableChests.length}
          claimableTrophiesCount={claimableTrophiesCount}
          customLevelsCount={savedCustomLevels.length}
          rushBestScore={ensureRushStats(progress.rushStats).bestScore}
          rushBestWave={ensureRushStats(progress.rushStats).bestWave ?? 1}
          bossWins={ensureSugarModeStats(progress.sugarModeStats).bossWins}
          duelWins={ensureSugarModeStats(progress.sugarModeStats).duelWins}
          zenBestScore={ensureSugarModeStats(progress.sugarModeStats).zenBestScore}
          modalOpen={activeModal !== 'none'}
          muted={muted}
          clickSwapSfxEnabled={clickSwapSfxEnabled}
          visualTheme={visualTheme}
          onStartPlay={() => startPlay(currentLevelId)}
          onStartRush={handleStartRushMode}
          onStartBoss={() => handleStartSugarMode('boss')}
          onStartDuel={() => handleStartSugarMode('duel')}
          onStartZen={() => handleStartSugarMode('zen')}
          onOpenLevels={() => {
            soundEngine.playClick();
            setActiveModal('map');
          }}
          onOpenStudio={() => {
            soundEngine.playClick();
            setActiveModal('studio');
          }}
          onOpenThemes={() => {
            soundEngine.playClick();
            setActiveModal('themes');
          }}
          onOpenGraphics={() => {
            soundEngine.playClick();
            setActiveModal('graphics');
          }}
          onOpenDaily={() => {
            soundEngine.playClick();
            setActiveModal('daily');
          }}
          onOpenShop={() => {
            soundEngine.playClick();
            setActiveModal('shop');
          }}
          onOpenLeaderboard={() => {
            soundEngine.playClick();
            setActiveModal('leaderboard');
            void refreshLeaderboard();
          }}
          onOpenGuide={() => {
            soundEngine.playClick();
            setActiveModal('guide');
          }}
          onToggleMute={handleToggleMute}
          onToggleClickSwapSfx={handleToggleClickSwapSfx}
        />
      )}

      {/* Active Playing HUD */}
      {game && shellState !== 'title' && (
        <game.GameHud
          level={level}
          hud={hud}
          visualTheme={visualTheme}
          winStreak={progress.winStreak}
          dailyClaimable={dailyStatus.canClaim}
          dailyReadyCount={totalDailyReadyCount}
          claimableChestsCount={claimableChests.length}
          claimableTrophiesCount={claimableTrophiesCount}
          boosters={progress.boosters}
          armedBooster={armedBooster}
          tutorialHighlightGoals={Boolean(coachStep?.highlightGoals)}
          tutorialHighlightBooster={
            activeTutorialStep?.action === 'select-booster'
              ? activeTutorialStep.highlightBooster ?? null
              : null
          }
          autoPlay={autoPlay}
          onToggleAutoPlay={handleToggleAutoPlay}
          onRequestHint={handleHudRequestHint}
          onTriggerFeverBlast={handleTriggerFeverBlast}
          muted={muted}
          onToggleMute={handleToggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={handleToggleMusic}
          onPause={handlePause}
          onOpenMap={handleOpenMap}
          onOpenDaily={handleOpenDaily}
          onOpenShop={handleOpenShop}
          onOpenLeaderboard={handleOpenLeaderboard}
          onSelectBooster={handleBoosterSelect}
          onCancelBooster={handleBoosterCancel}
          spotlightedObjectiveId={spotlightedObjectiveId}
          onSpotlightObjective={handleSpotlightObjective}
          targetChoices={targetGuide?.id === spotlightedObjectiveId ? targetGuide.choices : undefined}
          targetIndex={targetIndex}
          onTargetIndex={setTargetIndex}
          onFinishZenSession={handleFinishZenSession}
          onShuffleZenBoard={handleShuffleZenBoard}
        />
      )}

      {/* Pause Modal */}
      {game && shellState === 'paused' && activeModal === 'none' && (
        <game.PauseModal
          level={level}
          visualTheme={visualTheme}
          muted={muted}
          musicEnabled={musicEnabled}
          clickSwapSfxEnabled={clickSwapSfxEnabled}
          sfxVolume={sfxVolume}
          musicVolume={musicVolume}
          soundProfile={soundProfile}
          sfxCategoryVolumes={sfxCategoryVolumes}
          musicTrackTheme={musicTrackTheme}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleClickSwapSfx={handleToggleClickSwapSfx}
          onChangeSfxVolume={handleChangeSfxVolume}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxCategoryVolume={handleChangeSfxCategoryVolume}
          onChangeSoundProfile={handleChangeSoundProfile}
          onChangeMusicTrackTheme={handleChangeMusicTrackTheme}
          onResetAudioSettings={handleResetAudioSettings}
          onAudioAuditionChange={handleAudioAuditionChange}
          onResume={() => {
            soundEngine.playClick();
            setShellState('playing');
          }}
          onRestart={() =>
            activeCustomDraft
              ? handlePlayCustomLevel(activeCustomDraft)
              : activeSugarMode
                ? handleStartSugarMode(activeSugarMode)
                : playingRushMode
                  ? handleStartRushMode()
                  : playingDailyChallenge
                    ? handleStartDailyChallenge()
                    : startPlay(currentLevelId)
          }
          onFinishZenSession={handleFinishZenSession}
          onOpenThemes={() => {
            soundEngine.playClick();
            setActiveModal('themes');
          }}
          onOpenGraphics={() => {
            soundEngine.playClick();
            setActiveModal('graphics');
          }}
          onOpenShop={() => {
            soundEngine.playClick();
            setActiveModal('shop');
          }}
          onOpenMap={() => setActiveModal('map')}
          onOpenStudio={() => {
            soundEngine.playClick();
            if (activeCustomDraft) setStudioDraft(activeCustomDraft);
            setActiveModal('studio');
          }}
          onOpenGuide={() => {
            soundEngine.playClick();
            setActiveModal('guide');
          }}
          hasLevelTutorial={Boolean(levelTutorialLesson)}
          tutorialsEnabled={tutorialProgress.enabled}
          onReplayTutorial={() => startPlay(currentLevelId, true)}
          onToggleTutorials={handleToggleTutorials}
          rushVariantIndex={rushVariant}
          onSelectRushArena={handleSelectRushArena}
          onGoTitle={goToTitle}
        />
      )}

      {/* Victory / Out of Moves Modal */}
      {game && shellState === 'gameover' && outcome && activeModal === 'none' && (
        <game.OutcomeModal
          level={level}
          outcome={outcome}
          hasNextLevel={true}
          bestScore={
            level.sugarMode === 'boss'
              ? ensureSugarModeStats(progress.sugarModeStats).bossBestScore
              : level.sugarMode === 'duel'
                ? ensureSugarModeStats(progress.sugarModeStats).duelBestScore
                : level.sugarMode === 'zen'
                  ? ensureSugarModeStats(progress.sugarModeStats).zenBestScore
                  : level.isRushMode
                    ? ensureRushStats(progress.rushStats).bestScore
                    : level.isDailyChallenge
                      ? progress.dailyChallenge?.bestScores[level.dailyDateKey ?? ''] ?? 0
                      : level.isCustomLevel
                        ? outcome.score
                        : progress.levelBestScores[String(currentLevelId)] ?? 0
          }
          coins={progress.coins + paidCoins}
          onGetCoins={
            PAYMENTS_ENABLED && !level.isRushMode
              ? () => {
                  soundEngine.playClick();
                  setShopForCoins(true);
                  setActiveModal('shop');
                }
              : undefined
          }
          winStreak={progress.winStreak}
          dailyFirstClearBonus={dailyFirstClearBonus}
          rushSummary={rushSummary}
          sugarModeSummary={sugarModeSummary}
          campaignNextLevelId={currentLevelId}
          visualTheme={visualTheme}
          rushVariantIndex={rushVariant}
          onSelectRushArena={handleSelectRushArena}
          onNextLevel={() =>
            level.isDailyChallenge || level.isCustomLevel || level.isRushMode || level.sugarMode
              ? startPlay(currentLevelId)
              : startPlay(currentLevelId + 1)
          }
          brokenStreak={brokenStreak}
          comeback={comeback}
          onContinueExtraMoves={handleContinueExtraMoves}
          onRetry={() =>
            activeCustomDraft
              ? handlePlayCustomLevel(activeCustomDraft)
              : activeSugarMode
                ? handleStartSugarMode(activeSugarMode)
                : level.isRushMode
                  ? handleStartRushMode()
                  : level.isDailyChallenge
                    ? handleStartDailyChallenge()
                    : startPlay(currentLevelId)
          }
          onOpenStudio={() => {
            soundEngine.playClick();
            if (activeCustomDraft) setStudioDraft(activeCustomDraft);
            setActiveModal('studio');
          }}
          onOpenLeaderboard={() => {
            setActiveModal('leaderboard');
            void refreshLeaderboard();
          }}
          onGoTitle={goToTitle}
        />
      )}

      {/* Feature Modals */}
      <>
        {activeModal === 'themes' && (
          <ThemeMenuModal
            activeTheme={visualTheme}
            onSelectTheme={handleSelectTheme}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'graphics' && (
          <GraphicsMenuModal
            settings={graphicsSettings}
            visualTheme={visualTheme}
            onChangeSettings={setGraphicsSettings}
            onOpenParticleStudio={isParticleStudioOn() ? () => {
              soundEngine.playClick();
              setActiveModal('particles');
            } : undefined}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'particles' && (
          <ParticleStudioModal
            settings={graphicsSettings}
            visualTheme={visualTheme}
            onClose={() => setActiveModal('graphics')}
          />
        )}

        {activeModal === 'map' && (
          <LevelMapModal
            highestLevel={progress.highestLevel}
            currentLevelId={currentLevelId}
            totalStars={progress.totalStars}
            levelStars={progress.levelStars}
            levelBestScores={progress.levelBestScores}
            claimedStarChests={progress.claimedStarChests ?? []}
            dailyChallengeState={progress.dailyChallenge}
            savedCustomLevels={savedCustomLevels}
            rushBestScore={ensureRushStats(progress.rushStats).bestScore}
            rushBestWave={ensureRushStats(progress.rushStats).bestWave ?? 1}
            sugarModeStats={ensureSugarModeStats(progress.sugarModeStats)}
            visualTheme={visualTheme}
            tutorialProgress={tutorialProgress}
            onToggleTutorials={handleToggleTutorials}
            onResetTutorials={handleResetTutorials}
            onClaimStarChest={handleClaimStarChest}
            onStartDailyChallenge={handleStartDailyChallenge}
            onStartRush={handleStartRushMode}
            onStartBoss={() => handleStartSugarMode('boss')}
            onStartDuel={() => handleStartSugarMode('duel')}
            onStartZen={() => handleStartSugarMode('zen')}
            onSelectRushArena={handleSelectRushArena}
            onOpenStudio={() => {
              soundEngine.playClick();
              setActiveModal('studio');
            }}
            onPlayCustomLevel={handlePlayCustomLevel}
            onSelectLevel={(id, replayTut) => startPlay(id, Boolean(replayTut))}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'studio' && (
          <LevelStudioModal
            initialDraft={studioDraft}
            savedLevels={savedCustomLevels}
            visualTheme={visualTheme}
            onSaveDraft={handleSaveCustomDraft}
            onDeleteSaved={handleDeleteCustomLevel}
            onPlayDraft={handlePlayCustomLevel}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'daily' && (
          <DailyRewardsModal
            lastClaimDate={progress.lastClaimDate}
            dailyStreak={progress.dailyStreak}
            dailyQuests={normalizedQuests}
            coins={progress.coins + paidCoins}
            visualTheme={visualTheme}
            onClaim={handleClaimDaily}
            onClaimQuest={handleClaimQuest}
            onClaimAllQuests={handleClaimAllQuests}
            onClaimMasterChest={handleClaimMasterChest}
            onOpenShop={() => {
              soundEngine.playClick();
              setActiveModal('shop');
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'shop' && (
          <BoosterShopModal
            coins={progress.coins}
            paidCoins={paidCoins}
            starterOffer={starterOffer}
            signedIn={Boolean(user)}
            justPaid={justPaid}
            openOnCoins={shopForCoins}
            onLeaving={holdRunForCheckout}
            onSignIn={() => void handleSignIn()}
            signInError={authError}
            onCoinsPurchased={() => void refreshWallet()}
            boosters={progress.boosters}
            lastWheelSpinDate={progress.lastWheelSpinDate}
            visualTheme={visualTheme}
            onBuyItem={handleBuyShopItem}
            onSpinWheel={handleSpinWheel}
            onOpenDaily={() => {
              soundEngine.playClick();
              setActiveModal('daily');
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'leaderboard' && (
          <LeaderboardModal
            entries={mergedLeaderboard}
            loading={leaderboardLoading}
            user={user}
            progress={progress}
            authError={authError}
            visualTheme={visualTheme}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            paidCoins={paidCoins}
            onDeleteAccount={handleDeleteAccount}
            onRefresh={() => void refreshLeaderboard()}
            onUpdateDisplayName={handleUpdateDisplayName}
            onClaimAchievement={handleClaimAchievement}
            onClaimAllAchievements={handleClaimAllAchievements}
            onClose={() => setActiveModal('none')}
          />
        )}
      </>

      {game && activeModal === 'guide' && (
        <game.GuideModal
          visualTheme={visualTheme}
          completedTutorialLevels={tutorialProgress.completedLevels}
          highestLevel={progress.highestLevel}
          onPracticeLevel={(lvlId) => startPlay(lvlId, true)}
          onClose={() => setActiveModal('none')}
        />
      )}
    </main>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SugarCrestApp />
    </ErrorBoundary>
  );
}
