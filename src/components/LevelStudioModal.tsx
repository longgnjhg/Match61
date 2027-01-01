import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Dices,
  Eraser,
  Link2,
  Paintbrush,
  Play,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  clearLayoutObstacles,
  createDraftFromTemplate,
  decodeCustomLevelCode,
  encodeCustomLevelCode,
  fillEntireLayout,
  generateRandomStudioDraft,
  getSymmetryCoords,
  MAX_LEVEL_OBJECTIVE_TARGET,
  paintLayoutCell,
  STUDIO_BRUSHES,
  STUDIO_COLS,
  STUDIO_ROWS,
  STUDIO_TEMPLATES,
  STUDIO_WORLDS,
  type CustomLevelDraft,
  type StudioBrushChar,
  type SymmetryMode,
  validateCustomLevelDraft,
} from '../game/levelStudio';
import { soundEngine } from '../game/sound';
import type { CandyColor, ObstacleType, VisualThemeId } from '../game/types';
import {
  CandyObjectiveIcon,
  DropTargetIcon,
  MysteryCandyIcon,
  ObjectiveIcon,
  ObstacleIcon,
  SpecialCandyGuideIcon,
} from './GameIcons';
import { getNeonPopupTokens, PopupShell } from './PopupShell';

interface LevelStudioModalProps {
  initialDraft: CustomLevelDraft;
  savedLevels: CustomLevelDraft[];
  visualTheme: VisualThemeId;
  onSaveDraft: (draft: CustomLevelDraft) => void;
  onDeleteSaved: (id: string) => void;
  onPlayDraft: (draft: CustomLevelDraft) => void;
  onClose: () => void;
}

const SYMMETRY_OPTIONS: Array<{ id: SymmetryMode; label: string; badge: string }> = [
  { id: 'none', label: 'Single tile', badge: '1×' },
  { id: 'horizontal', label: 'Mirror left/right', badge: '↔' },
  { id: 'vertical', label: 'Mirror top/bottom', badge: '↕' },
  { id: 'quad', label: '4-Way kaleidoscope', badge: '✦ 4×' },
];

const CHAR_TO_OBSTACLE: Partial<Record<StudioBrushChar, ObstacleType>> = {
  '1': 'icing',
  '2': 'icing',
  N: 'nougat',
  E: 'meringue',
  K: 'cage',
  I: 'ice',
  X: 'ice',
  C: 'chocolate',
  J: 'jam',
  G: 'bubblegum',
  S: 'soda',
  T: 'truffle',
  Y: 'peppermint',
  k: 'cupcake',
  c: 'crystal',
  g: 'glaze',
};

const MINI_CELL_COLOR: Record<string, string> = {
  ' ': 'transparent',
  '.': '#64748b',
  '1': '#f1f5f9',
  '2': '#f9a8d4',
  N: '#c084fc',
  E: '#34d399',
  K: '#475569',
  L: '#fb7185',
  V: '#38bdf8',
  I: '#38bdf8',
  X: '#0284c7',
  C: '#92400e',
  J: '#e11d48',
  G: '#ec4899',
  S: '#06b6d4',
  T: '#78350f',
  Y: '#f43f5e',
  k: '#14b8a6',
  c: '#7c3aed',
  g: '#4338ca',
  M: '#a855f7',
  D: '#fde047',
};

function MiniBoardPreview({ layout, isDark }: { layout: string[]; isDark: boolean }) {
  const cols = layout[0]?.length || STUDIO_COLS;
  return (
    <div
      aria-hidden="true"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      className={`grid h-16 w-16 shrink-0 gap-[1.5px] rounded-xl border p-1 ${
        isDark ? 'border-white/15 bg-black/45' : 'border-slate-200 bg-slate-900/90'
      }`}
    >
      {layout.flatMap((row, r) =>
        row.split('').map((ch, c) => (
          <span
            key={`${r}-${c}`}
            className="rounded-[2px]"
            style={{
              backgroundColor:
                ch === '.'
                  ? (r + c) % 2 === 0
                    ? 'rgba(148,163,184,0.42)'
                    : 'rgba(148,163,184,0.26)'
                  : MINI_CELL_COLOR[ch] ?? 'transparent',
            }}
          />
        )),
      )}
    </div>
  );
}

export const LevelStudioModal: React.FC<LevelStudioModalProps> = ({
  initialDraft,
  savedLevels,
  visualTheme,
  onSaveDraft,
  onDeleteSaved,
  onPlayDraft,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'designer' | 'saved'>('designer');
  const [draft, setDraft] = useState<CustomLevelDraft>(initialDraft);
  const [undoStack, setUndoStack] = useState<string[][]>([]);
  const [brush, setBrush] = useState<StudioBrushChar>('J');
  const [symmetry, setSymmetry] = useState<SymmetryMode>('quad');
  const [isPainting, setIsPainting] = useState(false);
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);
  const [importText, setImportText] = useState('');
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const neon = getNeonPopupTokens(visualTheme, 'fuchsia');
  const isDark = true;

  const pushUndoSnapshot = (layout: string[]) => {
    setUndoStack((prev) => [...prev.slice(-24), [...layout]]);
  };

  const handleUndo = () => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const previousLayout = prev[prev.length - 1];
      setDraft((curr) => ({
        ...curr,
        layout: previousLayout,
        updatedAt: Date.now(),
      }));
      soundEngine.playClick();
      return prev.slice(0, -1);
    });
  };

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = window.setTimeout(() => setConfirmDeleteId(null), 3500);
    return () => window.clearTimeout(timer);
  }, [confirmDeleteId]);

  useEffect(() => {
    const stopPainting = () => setIsPainting(false);
    window.addEventListener('pointerup', stopPainting);
    window.addEventListener('pointercancel', stopPainting);
    window.addEventListener('blur', stopPainting);
    return () => {
      window.removeEventListener('pointerup', stopPainting);
      window.removeEventListener('pointercancel', stopPainting);
      window.removeEventListener('blur', stopPainting);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'designer') return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, undoStack.length]);

  const validation = useMemo(() => validateCustomLevelDraft(draft), [draft]);
  const shareCode = useMemo(() => encodeCustomLevelCode(draft), [draft]);

  const hoverMirrorSet = useMemo(() => {
    const set = new Set<string>();
    if (!hoverCell) return set;
    for (const pos of getSymmetryCoords(
      hoverCell.row,
      hoverCell.col,
      symmetry,
      STUDIO_ROWS,
      STUDIO_COLS,
    )) {
      set.add(`${pos.row},${pos.col}`);
    }
    return set;
  }, [hoverCell, symmetry]);

  const flashBanner = (kind: 'ok' | 'err', text: string) => {
    setStatusBanner({ kind, text });
  };

  const applyPaint = (row: number, col: number, recordUndo = false) => {
    if (recordUndo) {
      const nextLayout = paintLayoutCell(draft.layout, row, col, brush, symmetry);
      const changed = nextLayout.some((line, idx) => line !== draft.layout[idx]);
      if (!changed) return;
      pushUndoSnapshot(draft.layout);
      setDraft((prev) => ({
        ...prev,
        layout: paintLayoutCell(prev.layout, row, col, brush, symmetry),
        updatedAt: Date.now(),
      }));
      return;
    }
    setDraft((prev) => {
      const nextLayout = paintLayoutCell(prev.layout, row, col, brush, symmetry);
      const changed = nextLayout.some((line, idx) => line !== prev.layout[idx]);
      if (!changed) return prev;
      return {
        ...prev,
        layout: nextLayout,
        updatedAt: Date.now(),
      };
    });
  };

  const handleLoadTemplate = (templateId: string) => {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    soundEngine.playClick();
    pushUndoSnapshot(draft.layout);
    // Playtest saves automatically. A starter must not replace the player's last saved board.
    setDraft(createDraftFromTemplate(tpl));
    flashBanner('ok', `Loaded "${tpl.name}" template.`);
  };

  const handleSurpriseMe = () => {
    soundEngine.playShuffle();
    pushUndoSnapshot(draft.layout);
    setDraft(generateRandomStudioDraft(Math.random, draft.id));
    flashBanner('ok', 'Generated a fresh symmetrical puzzle board!');
  };

  const handleSave = () => {
    if (!validation.valid) {
      flashBanner('err', validation.errors[0] ?? 'Fix board issues before saving.');
      return;
    }
    soundEngine.playReward();
    onSaveDraft(draft);
    flashBanner('ok', `Saved "${draft.name}" to My Levels!`);
  };

  const handlePlay = () => {
    if (!validation.valid) {
      flashBanner('err', validation.errors[0] ?? 'Fix board issues before playtesting.');
      return;
    }
    soundEngine.playClick();
    onSaveDraft(draft);
    onPlayDraft(draft);
  };

  const handleCopyText = async (text: string, label: string) => {
    soundEngine.playClick();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        flashBanner('ok', `${label} copied to clipboard!`);
        return;
      }
    } catch {
      // Fallback below
    }
    flashBanner('ok', `${label} ready — copy from the share box below.`);
    setShowSharePanel(true);
  };

  const handleCopyPlayLink = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('custom', shareCode);
    void handleCopyText(url.toString(), 'Playable level link');
  };

  const handleImportCode = () => {
    const decoded = decodeCustomLevelCode(importText);
    if (!decoded) {
      soundEngine.playInvalidSwap();
      flashBanner('err', 'Invalid level code. Paste a valid SC1-... code or share link.');
      return;
    }
    soundEngine.playReward();
    pushUndoSnapshot(draft.layout);
    setDraft(decoded);
    setImportText('');
    setActiveTab('designer');
    flashBanner('ok', `Imported "${decoded.name}"! Tap Playtest to try it.`);
  };

  const colorOptions: CandyColor[] =
    draft.colorCount === 4
      ? ['red', 'yellow', 'green', 'blue']
      : ['red', 'yellow', 'green', 'blue', 'purple'];

  const panelClass = isDark
    ? 'border-white/12 bg-white/5 text-slate-100'
    : 'border-slate-200 bg-white text-slate-800';

  const subtleBtnClass = isDark
    ? 'border-white/15 bg-white/8 text-slate-100 hover:bg-white/15'
    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';

  return (
    <PopupShell
      ariaLabel="Candy Workshop Level Studio"
      title="Candy Workshop"
      subtitle="Build, play and share your own levels"
      icon={<Paintbrush className="h-5 w-5 text-white sm:h-6 sm:w-6" />}
      accent="fuchsia"
      visualTheme={visualTheme}
      maxWidthClass="max-w-4xl"
      maxHeightClass="max-h-[92dvh]"
      closeLabel="Close Candy Workshop"
      bodyClassName="flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:p-5"
      headerRight={
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setShowSharePanel((v) => !v);
            setActiveTab('designer');
          }}
          className={`hidden items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition-colors sm:inline-flex ${
            showSharePanel
              ? 'border-amber-200 bg-amber-400 text-slate-950 shadow-sm'
              : 'border-white/45 bg-white/18 text-white hover:bg-white/28'
          }`}
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share / Import</span>
        </button>
      }
      subHeader={
        <div
          className={`border-b px-4 py-2 sm:px-5 ${
            isDark ? 'border-white/10 bg-black/20' : 'border-fuchsia-200/70 bg-fuchsia-50/55'
          }`}
        >
          <div
            role="tablist"
            aria-label="Workshop sections"
            className={`grid grid-cols-2 gap-1.5 rounded-2xl p-1 ${
              isDark ? 'border border-white/10 bg-white/5' : 'bg-fuchsia-100/80'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'designer'}
              onClick={() => setActiveTab('designer')}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 min-h-[38px] py-1.5 font-display text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'designer'
                  ? isDark
                    ? 'bg-fuchsia-400 text-slate-950 shadow-sm'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Paintbrush className={`h-4 w-4 shrink-0 ${activeTab === 'designer' && isDark ? 'text-slate-950' : 'text-fuchsia-500'}`} />
              <span>Board Designer</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'saved'}
              onClick={() => setActiveTab('saved')}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 min-h-[38px] py-1.5 font-display text-sm font-bold transition-colors whitespace-nowrap ${
                activeTab === 'saved'
                  ? isDark
                    ? 'bg-fuchsia-400 text-slate-950 shadow-sm'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className={`h-4 w-4 shrink-0 ${activeTab === 'saved' && isDark ? 'text-slate-950' : 'text-amber-500'}`} />
              <span>My Levels</span>
              <span className="rounded-md bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                {savedLevels.length}
              </span>
            </button>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowSharePanel((v) => !v);
                setActiveTab('designer');
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold whitespace-nowrap sm:hidden ${subtleBtnClass}`}
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </button>
            <button
              type="button"
              data-testid="studio-save-btn"
              disabled={!validation.valid}
              onClick={handleSave}
              className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3 py-2 font-display text-xs font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:px-4 sm:text-sm ${neon.secondaryBtnClass}`}
            >
              <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Save<span className="hidden sm:inline"> Level</span></span>
            </button>
          </div>

          <button
            type="button"
            data-testid="studio-playtest-btn"
            disabled={!validation.valid}
            onClick={handlePlay}
            className="candy-btn-green inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 font-display text-sm font-bold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 sm:gap-2 sm:px-6 sm:py-2.5 sm:text-base"
          >
            <Play className="h-4 w-4 fill-white sm:h-4.5 sm:w-4.5" />
            <span>Playtest<span className="hidden sm:inline"> Level</span></span>
          </button>
        </div>
      }
      onClose={onClose}
    >
          {statusBanner && (
            <div
              role="status"
              className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold ${
                statusBanner.kind === 'ok'
                  ? isDark
                    ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-100'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : isDark
                    ? 'border-rose-400/60 bg-rose-950/75 text-rose-100'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {statusBanner.kind === 'ok' ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                )}
                <span>{statusBanner.text}</span>
              </span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setStatusBanner(null)}
                className="opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'designer' ? (
            <>
              {/* Quick Templates & Board Actions */}
              <div className="space-y-1.5">
                <div
                  data-testid="studio-starter-strip"
                  className="neon-scroll flex flex-nowrap items-center gap-1 overflow-x-auto pr-8 pb-1 [mask-image:linear-gradient(to_right,black_0%,black_90%,transparent_100%)] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:pb-0 sm:[mask-image:none]"
                >
                  <span
                    className={`shrink-0 text-[11px] font-extrabold uppercase tracking-wider ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Starters:
                  </span>
                  {STUDIO_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleLoadTemplate(tpl.id)}
                      className={`shrink-0 rounded-xl border min-h-[34px] px-2 py-0.5 text-[11px] font-bold transition-colors whitespace-nowrap ${subtleBtnClass}`}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>

                <div
                  data-testid="studio-action-bar"
                  className="flex flex-wrap items-center gap-1 sm:gap-1.5"
                >
                  <button
                    type="button"
                    data-testid="studio-surprise-btn"
                    onClick={handleSurpriseMe}
                    className="inline-flex items-center gap-1 rounded-xl border border-fuchsia-400/50 bg-fuchsia-600/90 min-h-8 px-2 py-1 text-[11px] font-bold text-white shadow-sm transition-transform hover:bg-fuchsia-500 active:scale-95 whitespace-nowrap sm:px-2.5 sm:text-xs"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    <span>Surprise Me</span>
                  </button>
                  <button
                    type="button"
                    data-testid="studio-undo-btn"
                    disabled={undoStack.length === 0}
                    title="Undo last board edit (Ctrl+Z)"
                    onClick={handleUndo}
                    className={`inline-flex items-center gap-1 rounded-xl border min-h-8 px-2 py-1 text-[11px] font-bold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:text-xs ${subtleBtnClass}`}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    title="Clear all obstacles while keeping board shape"
                    onClick={() => {
                      soundEngine.playClick();
                      pushUndoSnapshot(draft.layout);
                      setDraft((prev) => ({
                        ...prev,
                        layout: clearLayoutObstacles(prev.layout),
                        updatedAt: Date.now(),
                      }));
                    }}
                    className={`inline-flex items-center gap-1 rounded-xl border min-h-8 px-2 py-1 text-[11px] font-bold whitespace-nowrap sm:px-2.5 sm:text-xs ${subtleBtnClass}`}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    <span>Clear<span className="hidden sm:inline"> Tiles</span></span>
                  </button>
                  <button
                    type="button"
                    title="Reset to full 9×9 grid"
                    onClick={() => {
                      soundEngine.playClick();
                      pushUndoSnapshot(draft.layout);
                      setDraft((prev) => ({
                        ...prev,
                        layout: fillEntireLayout('.'),
                        updatedAt: Date.now(),
                      }));
                    }}
                    className={`rounded-xl border min-h-8 px-2 py-1 text-[11px] font-bold whitespace-nowrap sm:px-2.5 sm:text-xs ${subtleBtnClass}`}
                  >
                    Full 9×9
                  </button>
                </div>
              </div>

              {/* Optional Share / Import Drawer */}
              {showSharePanel && (
                <div
                  className={`rounded-2xl border-2 p-3.5 space-y-2.5 ${
                    isDark
                      ? 'border-fuchsia-400/45 bg-fuchsia-950/35 text-fuchsia-50'
                      : 'border-fuchsia-200 bg-fuchsia-50/75 text-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold">
                      Share &amp; Import Level Code
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(shareCode, 'Level code')}
                        className="inline-flex items-center gap-1 rounded-xl bg-fuchsia-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-fuchsia-500"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Code</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyPlayLink}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-sky-500"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={shareCode}
                    aria-label="Shareable level code"
                    onFocus={(e) => e.currentTarget.select()}
                    className={`w-full rounded-xl border px-3 py-1.5 font-mono text-[11px] font-semibold ${
                      isDark
                        ? 'border-white/15 bg-black/45 text-cyan-200'
                        : 'border-fuchsia-200 bg-white text-slate-700'
                    }`}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      placeholder="Paste an SC1-... code or share URL to import..."
                      aria-label="Import level code"
                      className={`flex-1 rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                        isDark
                          ? 'border-white/15 bg-black/45 text-white placeholder:text-slate-400 focus:border-cyan-400'
                          : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-fuchsia-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleImportCode}
                      disabled={!importText.trim()}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Import</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Main Designer Grid: 9×9 Painter Left | Palette & Settings Right */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,372px)_1fr]">
                {/* Left Column: Board Painter + Symmetry */}
                <div className="flex flex-col items-center gap-2.5">
                  <div
                    data-testid="studio-board-grid"
                    onPointerLeave={() => setHoverCell(null)}
                    className={`grid w-full max-w-[372px] touch-none select-none grid-cols-9 gap-1 rounded-2xl border-2 p-2 shadow-inner ${
                      isDark
                        ? 'border-cyan-400/35 bg-[#070b22]/90'
                        : 'border-amber-200 bg-slate-900/90'
                    }`}
                  >
                    {draft.layout.map((rowStr, r) =>
                      rowStr.split('').map((ch, c) => {
                        const cellChar = ch as StudioBrushChar;
                        const isVoid = cellChar === ' ';
                        const obstacle = CHAR_TO_OBSTACLE[cellChar];
                        const isMirroredHover = hoverMirrorSet.has(`${r},${c}`);
                        const isCheckerEven = (r + c) % 2 === 0;
                        return (
                          <button
                            key={`${r}-${c}`}
                            type="button"
                            aria-label={`Row ${r + 1} Column ${c + 1}, ${
                              STUDIO_BRUSHES.find((b) => b.char === cellChar)?.label ?? 'Tile'
                            }`}
                            // A pointer paints on press; only a keyboard's click has no detail.
                            onClick={(e) => {
                              if (e.detail !== 0) return;
                              applyPaint(r, c, true);
                              soundEngine.playClick();
                            }}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              setIsPainting(true);
                              applyPaint(r, c, true);
                              soundEngine.playClick();
                            }}
                            onPointerEnter={() => {
                              setHoverCell({ row: r, col: c });
                              if (isPainting) {
                                applyPaint(r, c, false);
                              }
                            }}
                            className={`relative flex aspect-square items-center justify-center rounded-lg border transition-transform ${
                              isVoid
                                ? 'border-dashed border-white/15 bg-black/35'
                                : isCheckerEven
                                  ? 'border-white/15 bg-slate-700/75'
                                  : 'border-white/15 bg-slate-800/75'
                            } ${
                              isMirroredHover
                                ? 'z-10 scale-105 ring-2 ring-cyan-300 border-cyan-300'
                                : 'hover:border-white/40'
                            }`}
                          >
                            {obstacle && (
                              <ObstacleIcon
                                obstacle={obstacle}
                                className="h-[78%] w-[78%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                              />
                            )}
                            {(cellChar === 'X' ||
                              cellChar === '2' ||
                              cellChar === 'N' ||
                              cellChar === 'T') && (
                              <span
                                className={`pointer-events-none absolute right-0.5 bottom-0.5 rounded px-0.5 text-[10px] leading-tight font-black text-white shadow ${
                                  cellChar === '2'
                                    ? 'bg-pink-700'
                                    : cellChar === 'N'
                                      ? 'bg-purple-600'
                                      : cellChar === 'T'
                                        ? 'bg-amber-700'
                                        : 'bg-sky-700'
                                }`}
                              >
                                2×
                              </span>
                            )}
                            {(cellChar === 'E' ||
                              cellChar === 'Y' ||
                              cellChar === 'k' ||
                              cellChar === 'c') && (
                              <span className="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-emerald-800 px-0.5 text-[10px] leading-tight font-black text-white shadow">
                                3×
                              </span>
                            )}
                            {cellChar === '1' && (
                              <span className="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-slate-600 px-0.5 text-[10px] leading-tight font-black text-white shadow">
                                1×
                              </span>
                            )}
                            {(cellChar === 'D' || cellChar === 'L') && (
                              <DropTargetIcon className="h-[82%] w-[82%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
                            )}
                            {cellChar === 'L' && (
                              <span className="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-slate-900 px-1 text-[10px] leading-tight font-black text-amber-300 shadow">
                                ✕
                              </span>
                            )}
                            {cellChar === 'V' && (
                              <SpecialCandyGuideIcon
                                kind="striped"
                                className="h-[82%] w-[82%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                              />
                            )}
                            {cellChar === 'M' && (
                              <MysteryCandyIcon color="purple" className="h-[82%] w-[82%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
                            )}
                          </button>
                        );
                      }),
                    )}
                  </div>

                  {/* Symmetry & Tile Counter Strip */}
                  <div className="flex w-full max-w-[356px] items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {SYMMETRY_OPTIONS.map((opt) => {
                        const active = symmetry === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={opt.label}
                            aria-pressed={active}
                            onClick={() => {
                              soundEngine.playClick();
                              setSymmetry(opt.id);
                            }}
                            className={`rounded-xl border min-h-8 min-w-9 px-2 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                              active
                                ? 'border-cyan-400 bg-cyan-500 text-slate-950 shadow-sm'
                                : subtleBtnClass
                            }`}
                          >
                            {opt.badge}
                          </button>
                        );
                      })}
                    </div>

                    <span
                      className={`text-xs font-bold tabular-nums ${
                        validation.activeCount < 20
                          ? 'text-rose-400'
                          : isDark
                            ? 'text-slate-300'
                            : 'text-slate-600'
                      }`}
                    >
                      {validation.activeCount}/{STUDIO_ROWS * STUDIO_COLS} tiles
                    </span>
                  </div>
                </div>

                {/* Right Column: Brush Palette + Stage Config */}
                <div className="space-y-2">
                  {/* Brush Palette */}
                  <div className={`rounded-2xl border p-2.5 ${panelClass}`}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold">Tile &amp; Obstacle Brush</span>
                      <span
                        className={`text-[11px] font-semibold ${
                          isDark ? 'text-cyan-300' : 'text-rose-600'
                        }`}
                      >
                        {STUDIO_BRUSHES.find((b) => b.char === brush)?.hint}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 sm:grid-cols-6 lg:grid-cols-6">
                      {STUDIO_BRUSHES.map((spec) => {
                        const selected = brush === spec.char;
                        return (
                          <button
                            key={spec.char}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              soundEngine.playClick();
                              setBrush(spec.char);
                            }}
                            className={`flex flex-col items-center gap-0.5 rounded-xl border px-1 py-1 text-[10px] font-extrabold transition-transform active:scale-95 ${
                              selected
                                ? isDark
                                  ? 'border-cyan-300 bg-cyan-400/20 text-white ring-2 ring-cyan-300/60'
                                  : 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-300/70'
                                : subtleBtnClass
                            }`}
                          >
                            <span className="relative flex h-5 w-5 items-center justify-center">
                              {spec.obstacle ? (
                                <ObstacleIcon obstacle={spec.obstacle} className="h-5 w-5" />
                              ) : spec.isDrop ? (
                                <DropTargetIcon className="h-5 w-5" />
                              ) : spec.isStripedV ? (
                                <SpecialCandyGuideIcon kind="striped" className="h-5 w-5" />
                              ) : spec.isMystery ? (
                                <MysteryCandyIcon color="purple" className="h-5 w-5" />
                              ) : spec.char === '.' ? (
                                <span className="h-4 w-4 rounded-md border border-slate-400 bg-slate-500/70" />
                              ) : (
                                <span className="h-4 w-4 rounded-md border border-dashed border-slate-400 bg-transparent" />
                              )}
                              {spec.isDoubleIce && (
                                <span className="absolute -right-1 -bottom-0.5 rounded bg-sky-700 px-0.5 text-[10px] font-black text-white">
                                  2×
                                </span>
                              )}
                              {spec.layerBadge && !spec.isDoubleIce && (
                                <span
                                  className={`absolute -right-1 -bottom-0.5 rounded px-0.5 text-[9px] font-black text-white ${
                                    spec.layerBadge === '3×' ? 'bg-emerald-700' : 'bg-pink-600'
                                  }`}
                                >
                                  {spec.layerBadge}
                                </span>
                              )}
                              {spec.isLockedDrop && (
                                <span className="absolute -right-1 -bottom-0.5 rounded bg-slate-900 px-0.5 text-[9px] font-black text-amber-300">
                                  ✕
                                </span>
                              )}
                            </span>
                            <span className="max-w-full truncate">{spec.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Stage Metadata & Rules */}
                  <div className={`space-y-2 rounded-2xl border p-2.5 ${panelClass}`}>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="studio-level-name"
                          className={`block text-[11px] font-extrabold uppercase tracking-wider ${
                            isDark ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          Stage Name
                        </label>
                        <input
                          id="studio-level-name"
                          type="text"
                          maxLength={28}
                          value={draft.name}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, name: e.target.value }))
                          }
                          className={`mt-1 w-full rounded-xl border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${
                            isDark
                              ? 'border-white/15 bg-black/40 text-white focus:border-cyan-400'
                              : 'border-slate-300 bg-white text-slate-900 focus:border-rose-500'
                          }`}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="studio-moves-slider"
                            className={`text-[11px] font-extrabold uppercase tracking-wider ${
                              isDark ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            Moves
                          </label>
                          <span className="font-display text-sm font-bold tabular-nums">
                            {draft.moves}
                          </span>
                        </div>
                        <input
                          id="studio-moves-slider"
                          type="range"
                          min={10}
                          max={45}
                          value={draft.moves}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, moves: Number(e.target.value) }))
                          }
                          className="candy-slider mt-2 w-full"
                        />
                      </div>
                    </div>

                    {/* World Theme & Candy Palette */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {STUDIO_WORLDS.map((w) => {
                          const active = draft.world === w.id;
                          return (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setDraft((prev) => ({ ...prev, world: w.id }));
                              }}
                              className={`rounded-lg border min-h-8 px-2 py-1 text-[11px] font-bold transition-colors ${
                                active
                                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                                  : subtleBtnClass
                              }`}
                            >
                              {w.badge}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1">
                        {([4, 5] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setDraft((prev) => {
                                const nextAllowed: CandyColor[] =
                                  cnt === 4
                                    ? ['red', 'yellow', 'green', 'blue']
                                    : ['red', 'yellow', 'green', 'blue', 'purple'];
                                return {
                                  ...prev,
                                  colorCount: cnt,
                                  bonusColor:
                                    prev.bonusColor && !nextAllowed.includes(prev.bonusColor)
                                      ? 'blue'
                                      : prev.bonusColor,
                                };
                              });
                            }}
                            className={`rounded-lg border min-h-8 px-2 py-1 text-[11px] font-bold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                              draft.colorCount === cnt
                                ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                                : subtleBtnClass
                            }`}
                          >
                            {cnt} Colors
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Optional Candy Collection Objective */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[11px] font-extrabold ${
                            isDark ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          Bonus Candy:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, bonusColor: null }))
                          }
                          className={`rounded-lg border min-h-8 px-2 py-1 text-[11px] font-bold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            draft.bonusColor === null
                              ? 'border-fuchsia-400 bg-fuchsia-500 text-white'
                              : subtleBtnClass
                          }`}
                        >
                          Off
                        </button>
                        {colorOptions.map((col) => {
                          const selected = draft.bonusColor === col;
                          return (
                            <button
                              key={col}
                              type="button"
                              aria-label={`Collect ${col} candies`}
                              aria-pressed={selected}
                              onClick={() =>
                                setDraft((prev) => ({ ...prev, bonusColor: col }))
                              }
                              className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                                selected
                                  ? 'border-amber-300 bg-amber-400/25 ring-2 ring-amber-300'
                                  : subtleBtnClass
                              }`}
                            >
                              <CandyObjectiveIcon color={col} className="h-5 w-5" />
                            </button>
                          );
                        })}
                      </div>

                      {draft.bonusColor && (
                        <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
                          <span>×{Math.min(MAX_LEVEL_OBJECTIVE_TARGET, draft.bonusColorTarget)}</span>
                          <input
                            type="range"
                            min={12}
                            max={MAX_LEVEL_OBJECTIVE_TARGET}
                            step={2}
                            aria-label="Bonus candy target count"
                            value={Math.min(MAX_LEVEL_OBJECTIVE_TARGET, draft.bonusColorTarget)}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                bonusColorTarget: Math.min(
                                  MAX_LEVEL_OBJECTIVE_TARGET,
                                  Number(e.target.value),
                                ),
                              }))
                            }
                            className="candy-slider w-20"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Live Objectives Preview & Validation */}
                  <div className={`rounded-2xl border p-3 ${panelClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold uppercase tracking-wider opacity-80">
                        Stage Objectives
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {validation.objectives.map((obj) => (
                          <span
                            key={obj.id}
                            className={`inline-flex items-center gap-1 rounded-xl border min-h-8 px-2 py-1 text-xs font-bold tabular-nums ${
                              isDark
                                ? 'border-white/15 bg-black/35 text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-800'
                            }`}
                          >
                            <ObjectiveIcon kind={obj.kind} className="h-4 w-4" />
                            <span>{obj.label}</span>
                            <span className="opacity-75">
                              {obj.kind.type === 'score'
                                ? obj.target.toLocaleString()
                                : `×${obj.target}`}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {validation.errors.length > 0 && (
                      <p className="mt-2 text-xs font-bold text-rose-400">
                        {validation.errors[0]}
                      </p>
                    )}
                    {validation.errors.length === 0 && validation.warnings.length > 0 && (
                      <p className="mt-2 text-xs font-semibold text-amber-400">
                        Tip: {validation.warnings[0]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* My Saved Custom Levels Tab */
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Saved locally in your browser · Share any board with a single code
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setDraft(createDraftFromTemplate(STUDIO_TEMPLATES.find((tpl) => tpl.id === 'classic-sandbox')));
                    setActiveTab('designer');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-fuchsia-600 px-3 min-h-[38px] py-1.5 font-display text-xs font-bold text-white shadow hover:bg-fuchsia-500"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Blank Board</span>
                </button>
              </div>

              {savedLevels.length === 0 ? (
                <div
                  className={`rounded-2xl border-2 border-dashed p-8 text-center ${
                    isDark ? 'border-white/15 text-slate-300' : 'border-slate-300 text-slate-500'
                  }`}
                >
                  <p className="font-display text-lg font-bold">No saved Workshop levels yet</p>
                  <p className="mt-1 text-xs">
                    Paint a shaped puzzle in the Board Designer and hit Save or Playtest!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {savedLevels.map((item) => {
                    const itemVal = validateCustomLevelDraft(item);
                    const itemCode = encodeCustomLevelCode(item);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-3 ${panelClass}`}
                      >
                        <MiniBoardPreview layout={item.layout} isDark={isDark} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate font-display text-base font-bold">
                              {item.name}
                            </h3>
                            <span className="shrink-0 rounded-md bg-fuchsia-500/20 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums">
                              {item.moves}m
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {itemVal.objectives.slice(0, 3).map((obj) => (
                              <span
                                key={obj.id}
                                className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                  isDark
                                    ? 'border-white/10 bg-black/30'
                                    : 'border-slate-200 bg-slate-50'
                                }`}
                              >
                                <ObjectiveIcon kind={obj.kind} className="h-3 w-3" />
                                {obj.kind.type === 'score' ? obj.target : `×${obj.target}`}
                              </span>
                            ))}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onPlayDraft(item);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-600"
                            >
                              <Play className="h-3 w-3 fill-white" />
                              Play
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setDraft(item);
                                setActiveTab('designer');
                              }}
                              className={`rounded-lg border min-h-8 px-2 py-1 text-[11px] font-bold ${subtleBtnClass}`}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              title="Copy share code"
                              onClick={() => void handleCopyText(itemCode, `"${item.name}" code`)}
                              className={`inline-flex items-center gap-1 rounded-lg border min-h-8 px-2 py-1 text-[11px] font-bold ${subtleBtnClass}`}
                            >
                              <Copy className="h-3 w-3" />
                              Code
                            </button>
                            {confirmDeleteId === item.id ? (
                              <div className="ml-auto flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Confirm delete ${item.name}`}
                                  onClick={() => {
                                    soundEngine.playClick();
                                    setConfirmDeleteId(null);
                                    onDeleteSaved(item.id);
                                    flashBanner('ok', `Deleted "${item.name}".`);
                                  }}
                                  className="rounded-lg border border-rose-300 bg-rose-600 min-h-8 px-2 py-1 text-[11px] font-extrabold text-white shadow-sm hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  aria-label="Cancel delete"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    setConfirmDeleteId(null);
                                  }}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Delete ${item.name}`}
                                title="Delete saved level"
                                onClick={() => {
                                  soundEngine.playClick();
                                  setConfirmDeleteId(item.id);
                                }}
                                className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
    </PopupShell>
  );
};
