import { GameCanvas } from '../components/GameCanvas';
import { GameHud } from '../components/GameHud';
import { GuideModal, OutcomeModal, PauseModal } from '../components/StatusModals';
import { LessonCompleteBanner, TutorialOverlay } from '../components/TutorialOverlay';

const GAME_MODULES = {
  GameCanvas,
  GameHud,
  PauseModal,
  OutcomeModal,
  GuideModal,
  TutorialOverlay,
  LessonCompleteBanner,
} as const;

export type GameModules = typeof GAME_MODULES;

/**
 * Returns the board, HUD, and core dialogs synchronously so the app never fails
 * with a runtime dynamic module import error across restarts or WebKit sessions.
 */
export function useGameModules(): GameModules {
  return GAME_MODULES;
}
