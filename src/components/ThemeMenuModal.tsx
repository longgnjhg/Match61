import React, { useState } from 'react';
import { Dices } from 'lucide-react';
import { soundEngine } from '../game/sound';
import { THEME_BACKGROUND_PATHS } from '../game/spriteAtlas';
import {
  getThemesByCategory,
  getVisualTheme,
  VISUAL_THEMES,
  type VisualThemeSpec,
} from '../game/themes';
import type { VisualThemeCategory, VisualThemeId } from '../game/types';
import {
  CheckGemIcon,
  DockPaletteIcon,
  HintSparkIcon,
  MoonCrescentGemIcon,
  SunburstGemIcon,
} from './GameIcons';
import { PopupShell } from './PopupShell';

interface ThemeMenuModalProps {
  activeTheme: VisualThemeId;
  onSelectTheme: (theme: VisualThemeId) => void;
  onClose: () => void;
}

type FilterTab = 'all' | VisualThemeCategory;

const THEME_PREVIEW_META: Record<
  VisualThemeId,
  {
    fallbackGradient: string;
    glazeClass: string;
    boardBg: string;
    boardBorder: string;
    candies: [string, string, string, string, string, string];
  }
> = {
  'neon-pulse': {
    fallbackGradient: 'linear-gradient(180deg, #040512 0%, #1b093a 65%, #08061c 100%)',
    glazeClass: 'bg-gradient-to-t from-[#060618]/28 via-transparent to-[#040512]/10',
    boardBg: 'rgba(10, 14, 40, 0.72)',
    boardBorder: '#00f5ff',
    candies: ['#ef233c', '#facc15', '#38bdf8', '#10b981', '#c084fc', '#fb7185'],
  },
  'neon-prism': {
    fallbackGradient: 'linear-gradient(180deg, #070314 0%, #280a3b 65%, #120521 100%)',
    glazeClass: 'bg-gradient-to-t from-[#0e041f]/24 via-transparent to-[#070314]/10',
    boardBg: 'rgba(22, 8, 44, 0.74)',
    boardBorder: '#ff3b9a',
    candies: ['#ff3b9a', '#ffbe0b', '#2de2e6', '#c084fc', '#34d399', '#fb7185'],
  },
  'neon-aurora': {
    fallbackGradient: 'linear-gradient(180deg, #020b10 0%, #051a22 55%, #0c1532 100%)',
    glazeClass: 'bg-gradient-to-t from-[#031018]/24 via-transparent to-[#020b10]/10',
    boardBg: 'rgba(6, 24, 32, 0.72)',
    boardBorder: '#39ff88',
    candies: ['#39ff88', '#00e5ff', '#facc15', '#b55cff', '#ef4444', '#38bdf8'],
  },
  'neon-sunset': {
    fallbackGradient: 'linear-gradient(180deg, #140624 0%, #350c3d 55%, #160728 100%)',
    glazeClass: 'bg-gradient-to-t from-[#140524]/24 via-transparent to-[#120422]/10',
    boardBg: 'rgba(22, 7, 38, 0.72)',
    boardBorder: '#ff6b35',
    candies: ['#ff6b35', '#fde047', '#00f5d4', '#fb7185', '#c084fc', '#34d399'],
  },
  'neon-circuit': {
    fallbackGradient: 'linear-gradient(180deg, #03081a 0%, #0b183d 58%, #140d38 100%)',
    glazeClass: 'bg-gradient-to-b from-[#030a22]/22 via-transparent to-[#060c26]/28',
    boardBg: 'rgba(5, 13, 38, 0.76)',
    boardBorder: '#38bdf8',
    candies: ['#38bdf8', '#e879f9', '#facc15', '#34d399', '#ef4444', '#60a5fa'],
  },
  classic: {
    fallbackGradient: 'linear-gradient(135deg, #ff8dc7 0%, #c084fc 52%, #67c7f9 100%)',
    glazeClass: 'bg-gradient-to-tr from-[#7e22ce]/18 via-transparent to-[#0284c7]/14',
    boardBg: 'rgba(82, 74, 140, 0.76)',
    boardBorder: '#f0abfc',
    candies: ['#ef233c', '#facc15', '#10b981', '#0ea5e9', '#a855f7', '#fb7185'],
  },
  'sunlit-citrus': {
    fallbackGradient: 'linear-gradient(180deg, #fef08a 0%, #fdba74 58%, #fb923c 100%)',
    glazeClass: 'bg-gradient-to-t from-amber-950/15 via-transparent to-yellow-100/10',
    boardBg: 'rgba(118, 86, 48, 0.74)',
    boardBorder: 'rgba(255, 248, 220, 0.92)',
    candies: ['#facc15', '#fb923c', '#ef4444', '#22c55e', '#38bdf8', '#f472b6'],
  },
  'sakura-breeze': {
    fallbackGradient: 'linear-gradient(180deg, #93c5fd 0%, #fbcfe8 58%, #fda4af 100%)',
    glazeClass: 'bg-gradient-to-t from-rose-950/15 via-transparent to-pink-100/10',
    boardBg: 'rgba(114, 76, 102, 0.74)',
    boardBorder: 'rgba(255, 241, 245, 0.92)',
    candies: ['#fb7185', '#f472b6', '#38bdf8', '#fde047', '#c084fc', '#34d399'],
  },
  'midnight-velvet': {
    fallbackGradient: 'linear-gradient(180deg, #070b1a 0%, #141e44 55%, #2c1545 100%)',
    glazeClass: 'bg-gradient-to-b from-[#070b1c]/22 via-transparent to-[#2a1344]/24',
    boardBg: 'rgba(16, 24, 52, 0.76)',
    boardBorder: 'rgba(125, 211, 252, 0.65)',
    candies: ['#38bdf8', '#facc15', '#fb7185', '#c084fc', '#34d399', '#38bdf8'],
  },
  'obsidian-cocoa': {
    fallbackGradient: 'linear-gradient(180deg, #0e0705 0%, #26130b 55%, #431f10 100%)',
    glazeClass: 'bg-gradient-to-b from-[#0e0705]/26 via-transparent to-[#35160a]/26',
    boardBg: 'rgba(36, 18, 12, 0.78)',
    boardBorder: 'rgba(251, 191, 36, 0.7)',
    candies: ['#f59e0b', '#ef233c', '#10b981', '#38bdf8', '#facc15', '#c084fc'],
  },
  'nebula-prism': {
    fallbackGradient: 'linear-gradient(180deg, #05030f 0%, #1e0b42 58%, #0b1b3a 100%)',
    glazeClass: 'bg-gradient-to-br from-[#581c87]/22 via-transparent to-[#c026d3]/18',
    boardBg: 'rgba(22, 12, 48, 0.75)',
    boardBorder: 'rgba(232, 121, 249, 0.7)',
    candies: ['#e879f9', '#38bdf8', '#facc15', '#34d399', '#fb7185', '#a855f7'],
  },
};

function ThemeScenePreview({ spec }: { spec: VisualThemeSpec }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = THEME_PREVIEW_META[spec.id];
  const bgUrl = THEME_BACKGROUND_PATHS[spec.id];

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <div
        className="h-full w-full brightness-[0.7]"
        style={{ background: meta.fallbackGradient }}
      >
        {!imgFailed && (
          <img
            src={bgUrl}
            alt={`${spec.name} background artwork`}
            referrerPolicy="no-referrer"
            loading="eager"
            onError={() => setImgFailed(true)}
            className="h-full w-full scale-105 object-cover opacity-82 transition-all duration-300 group-hover:scale-110 group-hover:opacity-95"
          />
        )}

        {/* Theme-matched atmospheric color glaze */}
        <div className={`pointer-events-none absolute inset-0 ${meta.glazeClass}`} aria-hidden="true" />
      </div>

      {/* Miniature illuminated 3x2 candy board badge centered over the artwork */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <div
          className="grid grid-cols-3 gap-1.5 rounded-lg px-2 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
          style={{
            backgroundColor: meta.boardBg,
            border: `1.5px solid ${meta.boardBorder}`,
          }}
        >
          {meta.candies.map((color, idx) => (
            <span
              key={idx}
              className="h-2.5 w-2.5 rounded-full shadow-[inset_0_1px_2px_rgba(255,255,255,0.75)]"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const CATEGORY_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: `All (${VISUAL_THEMES.length})` },
  { id: 'neon', label: `Neon Light (${getThemesByCategory('neon').length})` },
  { id: 'dark', label: `Dark (${getThemesByCategory('dark').length})` },
  { id: 'classic', label: `Bright (${getThemesByCategory('classic').length})` },
];

export const ThemeMenuModal: React.FC<ThemeMenuModalProps> = ({
  activeTheme,
  onSelectTheme,
  onClose,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const currentSpec = getVisualTheme(activeTheme);
  // The theme in use when the menu opened leads the list, and stays put while others are tried.
  const [openedWith] = useState(activeTheme);
  const visibleThemes = getThemesByCategory(filter)
    .slice()
    .sort((a, b) => Number(b.id === openedWith) - Number(a.id === openedWith));
  const isDarkModal = true;

  const handleSurpriseTheme = () => {
    const pool = (visibleThemes.length > 1 ? visibleThemes : VISUAL_THEMES).filter(
      (spec) => spec.id !== activeTheme,
    );
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    soundEngine.playClick();
    onSelectTheme(picked.id);
  };

  return (
    <PopupShell
      ariaLabel="Theme Selection Menu"
      title="Themes Menu"
      subtitle="Changes the game straight away"
      icon={<DockPaletteIcon className="h-7 w-7 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.3)]" />}
      accent="violet"
      visualTheme={activeTheme}
      maxWidthClass="max-w-2xl"
      closeLabel="Close themes menu"
      bodyClassName="flex-1 overflow-y-auto p-4 sm:p-5"
      subHeader={
        <div
          className={`flex flex-wrap items-center gap-1.5 border-b px-5 py-3 ${
            isDarkModal ? 'border-white/10 bg-black/20' : 'border-fuchsia-200/70 bg-fuchsia-50/55'
          }`}
        >
          {CATEGORY_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (filter !== tab.id) soundEngine.playFilterSwitch();
                  setFilter(tab.id);
                }}
                className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0 ${
                  active
                    ? isDarkModal
                      ? 'bg-fuchsia-400 text-slate-950 shadow-[0_0_12px_rgba(232,121,249,0.45)]'
                      : 'bg-slate-900 text-white shadow-sm'
                    : isDarkModal
                      ? 'bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-300">
            <span className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/70 shadow-sm"
                style={{ backgroundColor: currentSpec.swatchSecondary }}
              />
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/70 shadow-sm"
                style={{ backgroundColor: currentSpec.swatchAccent }}
              />
            </span>
            <span className="truncate">
              <span className="hidden sm:inline">Active: </span>
              <span className="font-bold text-white">{currentSpec.name}</span>
              <span className="hidden sm:inline">
                <span aria-hidden="true"> · </span>
                <span>Press T to cycle</span>
              </span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="theme-surprise-btn"
              onClick={handleSurpriseTheme}
              title="Switch to a random theme"
              aria-label="Surprise me with a random theme"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-fuchsia-300/35 bg-fuchsia-500/18 px-3.5 py-2 font-display text-sm font-bold text-fuchsia-100 transition-colors hover:border-fuchsia-300/65 hover:bg-fuchsia-500/30 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap"
            >
              <Dices className="h-4 w-4 shrink-0 text-fuchsia-300" />
              <span className="max-[400px]:hidden">Surprise</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="candy-btn-green rounded-2xl px-5 py-2 font-display text-base font-bold whitespace-nowrap shrink-0 sm:px-6"
            >
              Close
            </button>
          </div>
        </div>
      }
      onClose={onClose}
    >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {visibleThemes.map((spec) => {
              const selected = spec.id === activeTheme;
              return (
                <button
                  key={spec.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Select ${spec.name} theme`}
                  onClick={() => {
                    if (!selected) soundEngine.playClick();
                    onSelectTheme(spec.id);
                  }}
                  className={`group flex flex-col overflow-hidden rounded-2xl border-2 text-left transition-all duration-150 hover:-translate-y-1 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    selected
                      ? isDarkModal
                        ? 'border-cyan-300 bg-white/12 shadow-[0_0_20px_rgba(0,245,255,0.3)] ring-2 ring-cyan-300/35'
                        : 'border-slate-900 bg-white shadow-lg ring-2 ring-slate-900/20'
                      : isDarkModal
                        ? 'border-white/12 bg-white/5 hover:border-white/35 hover:bg-white/10 hover:shadow-[0_6px_18px_rgba(0,0,0,0.35)]'
                        : 'border-slate-200 bg-white hover:border-slate-400 hover:shadow-md'
                  }`}
                >
                  {/* Visual Scene Preview */}
                  <div className="relative h-24 w-full overflow-hidden">
                    <ThemeScenePreview spec={spec} />
                    {selected && (
                      <span className="animate-badge-pop absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950 uppercase shadow">
                        <CheckGemIcon className="h-3.5 w-3.5" />
                        Active
                      </span>
                    )}
                  </div>

                  {/* Theme Metadata */}
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div
                        className={`truncate font-display text-base font-bold ${
                          isDarkModal ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {spec.name}
                      </div>
                      <div
                        className={`flex items-center gap-1.5 text-xs ${
                          isDarkModal ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {spec.category === 'neon' ? (
                          <HintSparkIcon className="h-3.5 w-3.5 shrink-0" />
                        ) : spec.category === 'dark' ? (
                          <MoonCrescentGemIcon className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <SunburstGemIcon className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="line-clamp-2 leading-tight">{spec.tagline}</span>
                      </div>
                    </div>

                    {/* Dual Swatch Indicator */}
                    <span className="flex shrink-0 items-center -space-x-1.5" aria-hidden="true">
                      <span
                        className="h-5 w-5 rounded-full border border-white/70 shadow-sm"
                        style={{ backgroundColor: spec.swatchSecondary }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-white/70 shadow-sm"
                        style={{ backgroundColor: spec.swatchAccent }}
                      />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
    </PopupShell>
  );
};
