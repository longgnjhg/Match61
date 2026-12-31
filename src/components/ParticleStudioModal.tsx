import React, { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Copy, Eye, RotateCcw, Wand2 } from 'lucide-react';
import type { GraphicsSettings } from '../game/graphics';
import { buildScene, PARTICLE_SCENES, playScene, SCENE_LEVEL, type ParticleSceneId } from '../game/particleScenes';
import {
  applyParticleTuning,
  loadParticleTuning,
  PARTICLE_ELEMENT_IDS,
  PARTICLE_ELEMENTS,
  parseParticleTuning,
  sanitizeParticleTuning,
  saveParticleTuning,
  SHIPPED_TUNING,
  TUNING_RANGES,
  type ElementTuning,
  type ParticleElementId,
  type ParticleTuning,
} from '../game/particleTuning';
import { type BoardMetrics, GameVfxState, renderGameFrame, renderVfxParticles } from '../game/renderer';
import { soundEngine } from '../game/sound';
import type { VisualThemeId } from '../game/types';
import { useExitGhost } from '../hooks/useExitGhost';

interface ParticleStudioModalProps {
  settings: GraphicsSettings;
  visualTheme: VisualThemeId;
  onClose: () => void;
}

const SCENE_SECONDS = 2.4;
const SCENE_IDS = Object.keys(PARTICLE_SCENES) as ParticleSceneId[];

/** The elements in the air now. */
function elementsIn(vfx: GameVfxState): ParticleElementId[] {
  const seen = new Set<ParticleElementId>();
  for (const p of vfx.particles) {
    if (p.active) seen.add(p.kind === 'lightning-bolt' ? 'lightning-spark' : p.kind);
  }
  if (vfx.shatter.wedges.length > 0) seen.add('candy-piece');
  if (vfx.juiceSplashes.length > 0) seen.add('splash');
  if (vfx.flourishes.length > 0) seen.add('swirl');
  if (vfx.spells.active || vfx.underSpells.active) seen.add('spell');
  if (vfx.lightnings.length > 0) seen.add('lightning');
  return [...seen];
}

/** Whether the player's look for `id` is not the one everybody gets. */
const differs = (tuning: ParticleTuning, id: ParticleElementId) =>
  JSON.stringify(tuning[id]) !== JSON.stringify(sanitizeParticleTuning(SHIPPED_TUNING)[id]);

const chipClass = (active: boolean) =>
  `min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-extrabold transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
    active ? 'border-cyan-200 bg-cyan-400 text-slate-950' : 'border-white/15 bg-white/7 text-slate-200 hover:bg-white/15'
  }`;
const toolClass =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-extrabold text-slate-100 transition-transform duration-150 hover:bg-white/20 active:scale-95 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300';

/** Changes how each particle looks, over a small board that plays the game's own effects. */
export const ParticleStudioModal: React.FC<ParticleStudioModalProps> = ({ settings, visualTheme, onClose }) => {
  const exitRef = useExitGhost<HTMLDivElement>('popup');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const replayRef = useRef<() => void>(() => {});
  const [tuning, setTuning] = useState<ParticleTuning>(loadParticleTuning);
  const [scene, setScene] = useState<ParticleSceneId>('match');
  const [element, setElement] = useState<ParticleElementId>('candy-piece');
  const [comparing, setComparing] = useState(false);
  const [seen, setSeen] = useState<ReadonlySet<ParticleElementId>>(new Set());
  const [code, setCode] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    applyParticleTuning(comparing ? SHIPPED_TUNING : tuning);
    saveParticleTuning(tuning);
  }, [tuning, comparing]);
  // Closed while the original look is held: the game must still get the player's own
  useEffect(() => () => applyParticleTuning(loadParticleTuning()), []);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const vfx = new GameVfxState();
    vfx.applyGraphicsSettings({
      ...settings,
      particleLevel: settings.particleLevel === 'off' ? 'reduced' : settings.particleLevel,
      ambientEffects: false,
      screenShake: false,
    });
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const found = new Set<ParticleElementId>();
    setSeen(new Set());
    let grid = buildScene(scene);
    let clock = -0.35;
    let last = performance.now();
    let frame = 0;
    let width = 0;
    let height = 0;
    let metrics: BoardMetrics | null = null;

    const measure = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width < 1 || height < 1) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { rows, cols } = SCENE_LEVEL;
      const cellSize = Math.min((width - 24) / cols, (height - 24) / rows);
      const boardWidth = cellSize * cols;
      const boardHeight = cellSize * rows;
      metrics = {
        cellSize, boardWidth, boardHeight, rows, cols,
        originX: (width - boardWidth) / 2, originY: (height - boardHeight) / 2,
      };
    };
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    measure();

    const restart = () => {
      grid = buildScene(scene);
      clock = -0.35;
    };
    replayRef.current = restart;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // The game runs its effects at 0.8 speed, and so must this
      const dt = Math.min(0.05, (now - last) / 1000) * 0.8;
      last = now;
      if (!metrics) return;
      const waiting = clock < 0;
      clock += dt;
      if (waiting && clock >= 0) playScene(scene, grid, vfx, metrics);
      // With reduced motion it plays once, and again only when asked to
      if (clock > SCENE_SECONDS && !calm) restart();
      vfx.step(dt, metrics);
      const before = found.size;
      for (const id of elementsIn(vfx)) found.add(id);
      if (found.size !== before) setSeen(new Set(found));
      renderGameFrame(ctx, width, height, grid, metrics, SCENE_LEVEL.world, vfx, null, null, null, null, null, visualTheme);
      renderVfxParticles(ctx, vfx, metrics.cellSize);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [scene, settings, visualTheme]);

  const spec = PARTICLE_ELEMENTS[element];
  const own = tuning[element] ?? {};
  const change = (changes: Partial<ElementTuning>) => {
    setNote('');
    setTuning((now) => sanitizeParticleTuning({ ...now, [element]: { ...now[element], ...changes } }));
  };
  const tuned = PARTICLE_ELEMENT_IDS.some((id) => differs(tuning, id));

  const copy = async () => {
    const text = JSON.stringify(tuning, null, 2);
    setCode(text);
    try {
      await navigator.clipboard.writeText(text);
      setNote('Copied');
    } catch {
      setNote('Select the code below to copy it');
    }
  };
  const load = () => {
    const parsed = parseParticleTuning(code ?? '');
    if (parsed) setTuning(parsed);
    setNote(parsed ? 'Loaded' : 'That is not a Particle Studio code');
  };

  return (
    <div
      ref={exitRef}
      role="dialog"
      aria-modal="true"
      aria-label="Particle Studio"
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#030512]/85 sm:p-4"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
        className="flex h-full w-full max-w-lg flex-col overflow-hidden bg-[#0b1230] text-slate-100 outline-none sm:max-h-[900px] sm:rounded-3xl sm:border-2 sm:border-cyan-400/50 [@media(orientation:landscape)_and_(max-height:520px)]:grid [@media(orientation:landscape)_and_(max-height:520px)]:max-w-4xl [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2 [@media(orientation:landscape)_and_(max-height:520px)]:grid-rows-[auto_auto_minmax(0,1fr)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-2 px-4 py-2 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <Wand2 className="h-5 w-5 text-cyan-300" /> Particle Studio
          </h2>
          <button
            type="button"
            data-testid="particle-studio-done"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="candy-btn-green min-h-[44px] rounded-2xl px-6 font-display text-base font-bold active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Done
          </button>
        </header>

        <div className="relative h-[38%] min-h-[180px] shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-span-3 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:h-full">
          <canvas
            ref={canvasRef}
            data-testid="particle-studio-preview"
            aria-label="Preview. Tap to play it again"
            onClick={() => replayRef.current()}
            className="block h-full w-full"
          />
          <button
            type="button"
            disabled={!tuned}
            aria-pressed={comparing}
            onClick={() => setComparing((on) => !on)}
            className={`${toolClass} absolute right-2 bottom-2 !bg-[#0b1230]/85 disabled:hidden`}
          >
            <Eye className="h-4 w-4" /> {comparing ? 'Showing original' : 'Show original'}
          </button>
        </div>

        <div role="group" aria-label="Effect to preview" className="flex shrink-0 gap-1.5 overflow-x-auto px-4 pt-2.5 pb-1 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2">
          {SCENE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={scene === id} onClick={() => setScene(id)} className={chipClass(scene === id)}>
              {PARTICLE_SCENES[id]}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2">
          <p className="mt-2 mb-1.5 text-xs font-bold text-slate-300">
            Pick what to change. Faded ones do not appear in this effect.
          </p>
          <div role="group" aria-label="Particle to change" className="flex flex-wrap gap-1.5">
            {PARTICLE_ELEMENT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`particle-${id}`}
                aria-pressed={element === id}
                onClick={() => setElement(id)}
                className={`${chipClass(element === id)} ${element === id || seen.has(id) ? '' : 'opacity-50'}`}
              >
                {PARTICLE_ELEMENTS[id].label}
                {differs(tuning, id) && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber-400" role="img" aria-label="changed" />}
              </button>
            ))}
          </div>

          <section aria-label={spec.label} className="mt-3 rounded-2xl border border-cyan-400/25 bg-black/35 p-3">
            <div className="mb-1 flex min-h-[44px] items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">{spec.label}</h3>
              <button
                type="button"
                disabled={!differs(tuning, element)}
                onClick={() => setTuning((now) => sanitizeParticleTuning({ ...now, [element]: SHIPPED_TUNING[element] }))}
                className={toolClass}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
            {spec.fields.map((field) => {
              const { label, min, max } = TUNING_RANGES[field];
              const value = own[field] ?? 1;
              return (
                <label key={field} className="flex min-h-[40px] items-center gap-3 text-xs font-bold">
                  <span className="w-16 shrink-0">{label}</span>
                  <input
                    type="range"
                    data-testid={`tune-${field}`}
                    min={min}
                    max={max}
                    step={0.05}
                    value={value}
                    onChange={(e) => change({ [field]: Number(e.target.value) })}
                    className="h-8 min-w-0 flex-1 accent-cyan-400"
                  />
                  <output className="w-12 shrink-0 text-right tabular-nums">{Math.round(value * 100)}%</output>
                </label>
              );
            })}
            {spec.tintable && (
              <div className="flex min-h-[44px] items-center gap-3 text-xs font-bold">
                <label htmlFor="particle-tint" className="w-16 shrink-0">Color</label>
                <input
                  id="particle-tint"
                  type="color"
                  value={own.tint ?? '#ffffff'}
                  onChange={(e) => change({ tint: e.target.value })}
                  className="h-9 w-14 cursor-pointer rounded-lg border border-white/25 bg-transparent"
                />
                {own.tint ? (
                  <button type="button" onClick={() => change({ tint: null })} className={toolClass}>Use candy colors</button>
                ) : (
                  <span className="text-slate-300">Follows the candy</span>
                )}
              </div>
            )}
          </section>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={!tuned} onClick={() => { setTuning(SHIPPED_TUNING); setComparing(false); setNote(''); }} className={toolClass}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset all
            </button>
            <button type="button" data-testid="particle-copy" disabled={!tuned} onClick={() => void copy()} className={toolClass}>
              <Copy className="h-3.5 w-3.5" /> Copy code
            </button>
            <button type="button" onClick={() => { setCode(code ?? ''); setNote(''); }} className={toolClass}>
              <ClipboardPaste className="h-3.5 w-3.5" /> Load code
            </button>
          </div>
          <p role="status" className="mt-2 min-h-4 text-xs font-bold text-amber-200">{note}</p>
          {code !== null && (
            <div className="mt-1 flex flex-col items-start gap-2">
              <textarea
                aria-label="Particle Studio code"
                data-testid="particle-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Paste a code here"
                rows={5}
                spellCheck={false}
                className="w-full select-text rounded-xl border border-white/20 bg-black/50 p-2 font-mono text-[16px] text-slate-100"
              />
              <button type="button" data-testid="particle-load" onClick={load} className={toolClass}>Use this code</button>
            </div>
          )}
          <p className="mt-2 text-xs leading-snug text-slate-300">
            Changes save by themselves and show in your game on this device only.
            {settings.particleLevel === 'off' && ' Particles are off in Graphics, so turn them on to see them while you play.'}
          </p>
        </div>
      </div>
    </div>
  );
};
