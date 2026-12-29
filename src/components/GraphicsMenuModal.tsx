import React, { useEffect, useRef } from 'react';
import {
  BatteryCharging,
  Eye,
  Gauge,
  Monitor,
  RotateCcw,
  Smartphone,
  Sliders,
  Sparkles,
  Vibrate,
  Wand2,
  Wind,
  X,
} from 'lucide-react';
import {
  applyGraphicsPreset,
  DEFAULT_GRAPHICS_SETTINGS,
  getPostProcessingLabel,
  getResolutionLabel,
  GRAPHICS_PRESETS,
  type GraphicsQualityPreset,
  type GraphicsSettings,
  type ParticleDensity,
  type PostProcessingMode,
  type ResolutionScaleOption,
  type TargetFpsOption,
  updateGraphicsSetting,
} from '../game/graphics';
import { canVibrate } from '../game/haptics';
import { soundEngine } from '../game/sound';
import type { VisualThemeId } from '../game/types';
import { getNeonPopupTokens, NeonCornerBrackets, PopupRibbonCap } from './PopupShell';
import { useExitGhost } from '../hooks/useExitGhost';

interface GraphicsMenuModalProps {
  settings: GraphicsSettings;
  visualTheme: VisualThemeId;
  onChangeSettings: (next: GraphicsSettings) => void;
  /** Left out for players: the studio is for whoever designs the look. */
  onOpenParticleStudio?: () => void;
  onClose: () => void;
}

const PRESET_ORDER: Array<{
  id: Exclude<GraphicsQualityPreset, 'custom'>;
  shortHint: string;
}> = [
  { id: 'low', shortHint: '30 FPS · Eco' },
  { id: 'medium', shortHint: '60 FPS · 1x' },
  { id: 'high', shortHint: '60 FPS · HD' },
];

const RESOLUTION_OPTIONS: Array<{ value: ResolutionScaleOption; label: string }> = [
  { value: 0.75, label: '0.75x' },
  { value: 1, label: '1x' },
  { value: 1.5, label: '1.5x' },
  { value: 'auto', label: 'Auto HD' },
];

const PARTICLE_OPTIONS: Array<{ value: ParticleDensity; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: 'reduced', label: 'Reduced' },
  { value: 'full', label: 'Full' },
];

const FPS_OPTIONS: Array<{ value: TargetFpsOption; label: string }> = [
  { value: 30, label: '30 FPS · Battery' },
  { value: 60, label: '60 FPS · Smooth' },
];

const POST_PROCESSING_OPTIONS: Array<{ value: PostProcessingMode; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: 'bloom', label: 'Soft Bloom' },
  { value: 'cinematic', label: 'Cinematic' },
];

export const GraphicsMenuModal: React.FC<GraphicsMenuModalProps> = ({
  settings,
  visualTheme,
  onChangeSettings,
  onOpenParticleStudio,
  onClose,
}) => {
  const exitRef = useExitGhost<HTMLDivElement>('popup');
  const neon = getNeonPopupTokens(visualTheme, 'cyan');
  const isDark = true;
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const activePresetLabel =
    settings.quality === 'custom'
      ? 'Custom'
      : GRAPHICS_PRESETS[settings.quality].label;

  const isDefault =
    settings.quality === DEFAULT_GRAPHICS_SETTINGS.quality &&
    settings.resolutionScale === DEFAULT_GRAPHICS_SETTINGS.resolutionScale &&
    settings.particleLevel === DEFAULT_GRAPHICS_SETTINGS.particleLevel &&
    settings.targetFps === DEFAULT_GRAPHICS_SETTINGS.targetFps &&
    settings.postProcessing === DEFAULT_GRAPHICS_SETTINGS.postProcessing &&
    settings.screenShake === DEFAULT_GRAPHICS_SETTINGS.screenShake &&
    settings.ambientEffects === DEFAULT_GRAPHICS_SETTINGS.ambientEffects &&
    settings.colorblindSymbols === DEFAULT_GRAPHICS_SETTINGS.colorblindSymbols &&
    settings.haptics === DEFAULT_GRAPHICS_SETTINGS.haptics;

  const handlePresetClick = (presetId: Exclude<GraphicsQualityPreset, 'custom'>) => {
    soundEngine.playClick();
    onChangeSettings(applyGraphicsPreset(presetId, settings.colorblindSymbols, settings.haptics));
  };

  const handleUpdate = <K extends keyof Omit<GraphicsSettings, 'quality'>>(
    key: K,
    value: GraphicsSettings[K],
  ) => {
    soundEngine.playClick();
    onChangeSettings(updateGraphicsSetting(settings, key, value));
  };

  const sectionCardClass = 'border-cyan-400/22 bg-black/38 text-slate-100';

  const segTrackClass = 'bg-white/7 border border-white/12';

  const segBtnClass = (active: boolean) =>
    active
      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_14px_rgba(0,245,255,0.45)] font-extrabold'
      : 'text-slate-300 hover:bg-white/10 hover:text-white font-bold';

  return (
    <div
      ref={exitRef}
      role="dialog"
      aria-modal="true"
      aria-label="Graphics Options"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundEngine.playClick();
          onClose();
        }
      }}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#030512]/78 p-3 sm:p-6"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        data-testid="graphics-options-modal"
        style={neon.shellStyle}
        className="compact-popup neon-popup-shell animate-pop-in relative mt-5 flex max-h-[91dvh] w-full max-w-lg flex-col rounded-[2rem] text-slate-100 focus:outline-none"
      >
        <NeonCornerBrackets primary={neon.primary} secondary={neon.secondary} />

        {/* Sculpted Neon Marquee Ribbon Crest */}
        <div className="pointer-events-none absolute -top-6 right-4 left-4 z-20 flex justify-center">
          <PopupRibbonCap
            title="Graphics"
            accent="cyan"
            visualTheme={visualTheme}
            icon={<Sliders className="h-5 w-5 text-cyan-200" />}
            className="pointer-events-auto"
          />
        </div>

        <button
          type="button"
          aria-label="Close graphics options"
          onClick={() => {
            soundEngine.playClick();
            onClose();
          }}
          className="neon-close-btn absolute -top-3.5 -right-1.5 z-30 flex sm:-right-3.5 h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <X className="h-4.5 w-4.5 stroke-[3]" />
        </button>

        {/* Scrollable Options Content */}
        <div className="compact-popup-body neon-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-8 pb-3 shadow-[inset_0_-14px_14px_-12px_rgba(0,0,0,0.75)] sm:space-y-4 sm:px-6 sm:pt-9 sm:pb-4">
          {/* Unboxed active summary metadata */}
          <div
            data-testid="graphics-active-summary"
            className={`text-center text-xs font-bold tracking-wide ${
              isDark ? 'text-cyan-200/90' : 'text-rose-700'
            }`}
          >
            <span>{activePresetLabel}</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{getResolutionLabel(settings.resolutionScale)}</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{settings.targetFps} FPS</span>
          </div>

          {/* Quality Presets */}
          <div>
            <div
              className={`mb-2 text-xs font-extrabold uppercase tracking-wider ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              Quality Preset
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_ORDER.map(({ id, shortHint }) => {
                const preset = GRAPHICS_PRESETS[id];
                const active = settings.quality === id;
                const Icon =
                  id === 'low'
                    ? BatteryCharging
                    : id === 'medium'
                      ? Gauge
                      : Sparkles;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`graphics-preset-${id}`}
                    aria-pressed={active}
                    onClick={() => handlePresetClick(id)}
                    className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                      active
                        ? isDark
                          ? 'border-cyan-300 bg-cyan-400/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                          : 'border-rose-500 bg-rose-50 text-rose-950 shadow-sm ring-2 ring-rose-500/20'
                        : isDark
                          ? 'border-white/12 bg-white/6 text-slate-200 hover:border-white/30 hover:bg-white/10'
                          : 'border-pink-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-pink-50/40'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        active
                          ? isDark
                            ? 'text-cyan-300'
                            : 'text-rose-500'
                          : isDark
                            ? 'text-slate-300'
                            : 'text-slate-500'
                      }`}
                    />
                    <span className="font-display text-sm font-bold leading-tight whitespace-nowrap max-[360px]:text-xs">
                      {preset.label}
                    </span>
                    <span
                      className={`text-[11px] font-semibold leading-tight whitespace-nowrap ${
                        active
                          ? isDark
                            ? 'text-cyan-200'
                            : 'text-rose-700'
                          : isDark
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {shortHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Display & VFX Controls */}
          <div className={`space-y-2.5 rounded-2xl border-2 p-3 sm:space-y-3.5 sm:p-3.5 ${sectionCardClass}`}>
            {/* Render Resolution Scale */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  <Monitor className={`h-4 w-4 ${isDark ? 'text-cyan-300' : 'text-sky-600'}`} />
                  <span>Render Resolution</span>
                </span>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    isDark ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {getResolutionLabel(settings.resolutionScale)}
                </span>
              </div>
              <div
                role="group"
                aria-label="Render resolution scale"
                className={`grid grid-cols-4 gap-1 rounded-xl p-1 ${segTrackClass}`}
              >
                {RESOLUTION_OPTIONS.map((opt) => {
                  const active = settings.resolutionScale === opt.value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      data-testid={`graphics-res-${opt.value}`}
                      aria-pressed={active}
                      onClick={() => handleUpdate('resolutionScale', opt.value)}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap max-[360px]:px-1 ${segBtnClass(
                        active,
                      )}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Particle & VFX Density */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  <Sparkles className={`h-4 w-4 ${isDark ? 'text-fuchsia-300' : 'text-rose-500'}`} />
                  <span>Particles &amp; Sparks</span>
                </span>
                <span
                  className={`text-xs font-bold capitalize ${
                    isDark ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {settings.particleLevel}
                </span>
              </div>
              <div
                role="group"
                aria-label="Particle and spark density"
                className={`grid grid-cols-3 gap-1 rounded-xl p-1 ${segTrackClass}`}
              >
                {PARTICLE_OPTIONS.map((opt) => {
                  const active = settings.particleLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid={`graphics-particles-${opt.value}`}
                      aria-pressed={active}
                      onClick={() => handleUpdate('particleLevel', opt.value)}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap ${segBtnClass(
                        active,
                      )}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {onOpenParticleStudio && <button
              type="button"
              data-testid="graphics-particle-studio"
              onClick={onOpenParticleStudio}
              className={`-mt-1 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${neon.secondaryBtnClass}`}
            >
              <Wand2 className="h-4 w-4" />
              <span>Particle Studio: change how effects look</span>
            </button>}

            {/* Target Frame Rate */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  <Gauge className={`h-4 w-4 ${isDark ? 'text-emerald-300' : 'text-emerald-600'}`} />
                  <span>Frame Rate Target</span>
                </span>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    isDark ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {settings.targetFps} FPS
                </span>
              </div>
              <div
                role="group"
                aria-label="Frame rate target"
                className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${segTrackClass}`}
              >
                {FPS_OPTIONS.map((opt) => {
                  const active = settings.targetFps === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid={`graphics-fps-${opt.value}`}
                      aria-pressed={active}
                      onClick={() => handleUpdate('targetFps', opt.value)}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap ${segBtnClass(
                        active,
                      )}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Post-Processing */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  <Wand2 className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-violet-600'}`} />
                  <span>Post-Processing</span>
                </span>
                <span
                  className={`text-xs font-bold ${
                    isDark ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {getPostProcessingLabel(settings.postProcessing)}
                </span>
              </div>
              <div
                role="group"
                aria-label="Post-processing effects"
                className={`grid grid-cols-3 gap-1 rounded-xl p-1 ${segTrackClass}`}
              >
                {POST_PROCESSING_OPTIONS.map((opt) => {
                  const active = settings.postProcessing === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid={`graphics-postproc-${opt.value}`}
                      aria-pressed={active}
                      onClick={() => handleUpdate('postProcessing', opt.value)}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap ${segBtnClass(
                        active,
                      )}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Toggle Switches */}
          <div className={`divide-y rounded-2xl border-2 ${sectionCardClass} ${isDark ? 'divide-white/10' : 'divide-pink-100'}`}>
            <button
              type="button"
              role="switch"
              aria-checked={settings.screenShake}
              data-testid="graphics-toggle-shake"
              onClick={() => handleUpdate('screenShake', !settings.screenShake)}
              className="flex min-h-[50px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-white/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 sm:min-h-[56px] sm:py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Vibrate className={`h-4 w-4 shrink-0 ${isDark ? 'text-amber-300' : 'text-amber-600'}`} />
                  <span>Camera Screen Shake</span>
                </div>
                <p className={`text-[11px] leading-snug font-medium ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  Impact bounce on special candies and blasts
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                  settings.screenShake
                    ? isDark
                      ? 'border-cyan-300 bg-cyan-400'
                      : 'border-emerald-600 bg-emerald-500'
                    : isDark
                      ? 'border-white/20 bg-white/15'
                      : 'border-slate-300 bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.screenShake ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={settings.ambientEffects}
              data-testid="graphics-toggle-ambient"
              onClick={() => handleUpdate('ambientEffects', !settings.ambientEffects)}
              className="flex min-h-[50px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-white/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 sm:min-h-[56px] sm:py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Wind className={`h-4 w-4 shrink-0 ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`} />
                  <span>Ambient Backdrop Effects</span>
                </div>
                <p className={`text-[11px] leading-snug font-medium ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  Floating bubbles, aurora glow &amp; starlight motes
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                  settings.ambientEffects
                    ? isDark
                      ? 'border-cyan-300 bg-cyan-400'
                      : 'border-emerald-600 bg-emerald-500'
                    : isDark
                      ? 'border-white/20 bg-white/15'
                      : 'border-slate-300 bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.ambientEffects ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={settings.colorblindSymbols}
              data-testid="graphics-toggle-colorblind"
              onClick={() => handleUpdate('colorblindSymbols', !settings.colorblindSymbols)}
              className="flex min-h-[50px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-white/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 sm:min-h-[56px] sm:py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Eye className={`h-4 w-4 shrink-0 ${isDark ? 'text-emerald-300' : 'text-emerald-600'}`} />
                  <span>Colorblind Candy Symbols</span>
                </div>
                <p className={`text-[11px] leading-snug font-medium ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  High-contrast geometric emblems on every candy
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                  settings.colorblindSymbols
                    ? isDark
                      ? 'border-emerald-300 bg-emerald-400'
                      : 'border-emerald-600 bg-emerald-500'
                    : isDark
                      ? 'border-white/20 bg-white/15'
                      : 'border-slate-300 bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.colorblindSymbols ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>

            {canVibrate() && (
            <button
              type="button"
              role="switch"
              aria-checked={settings.haptics}
              data-testid="graphics-toggle-haptics"
              onClick={() => handleUpdate('haptics', !settings.haptics)}
              className="flex min-h-[50px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-white/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 sm:min-h-[56px] sm:py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Smartphone className={`h-4 w-4 shrink-0 ${isDark ? 'text-emerald-300' : 'text-emerald-600'}`} />
                  <span>Vibration</span>
                </div>
                <p className={`text-[11px] leading-snug font-medium ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  Feel matches, blasts and boss hits
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                  settings.haptics
                    ? isDark
                      ? 'border-emerald-300 bg-emerald-400'
                      : 'border-emerald-600 bg-emerald-500'
                    : isDark
                      ? 'border-white/20 bg-white/15'
                      : 'border-slate-300 bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.haptics ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="compact-popup-foot flex shrink-0 items-center justify-between gap-3 rounded-b-[2rem] border-t border-cyan-400/20 bg-black/35 px-5 py-3">
          <button
            type="button"
            disabled={isDefault}
            onClick={() => {
              soundEngine.playClick();
              onChangeSettings({ ...DEFAULT_GRAPHICS_SETTINGS });
            }}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:pointer-events-none disabled:opacity-45 whitespace-nowrap shrink-0 ${neon.secondaryBtnClass}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="candy-btn-green min-h-[44px] rounded-2xl px-7 py-2 font-display text-base font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
