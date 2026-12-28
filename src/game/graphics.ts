export type GraphicsQualityPreset = 'low' | 'medium' | 'high' | 'custom';
export type ResolutionScaleOption = 0.75 | 1 | 1.5 | 'auto';
export type ParticleDensity = 'off' | 'reduced' | 'full';
export type TargetFpsOption = 30 | 60;
export type PostProcessingMode = 'off' | 'bloom' | 'cinematic';

export interface GraphicsSettings {
  quality: GraphicsQualityPreset;
  resolutionScale: ResolutionScaleOption;
  particleLevel: ParticleDensity;
  targetFps: TargetFpsOption;
  postProcessing: PostProcessingMode;
  screenShake: boolean;
  ambientEffects: boolean;
  colorblindSymbols: boolean;
  /** Vibrate with matches and blasts, on phones that can. */
  haptics: boolean;
}

export const GRAPHICS_STORAGE_KEY = 'royal_crush_graphics_v3';

export const GRAPHICS_PRESETS: Record<
  Exclude<GraphicsQualityPreset, 'custom'>,
  {
    id: Exclude<GraphicsQualityPreset, 'custom'>;
    label: string;
    subtitle: string;
    settings: Omit<GraphicsSettings, 'quality'>;
  }
> = {
  low: {
    id: 'low',
    label: 'Battery Saver',
    subtitle: '30 FPS · Lightweight VFX',
    settings: {
      resolutionScale: 0.75,
      particleLevel: 'reduced',
      targetFps: 30,
      postProcessing: 'off',
      screenShake: false,
      ambientEffects: false,
      colorblindSymbols: false,
      haptics: true,
    },
  },
  medium: {
    id: 'medium',
    label: 'Balanced',
    subtitle: '60 FPS · Crisp 1x · Reduced Sparks',
    settings: {
      resolutionScale: 1,
      particleLevel: 'reduced',
      targetFps: 60,
      postProcessing: 'bloom',
      screenShake: true,
      ambientEffects: true,
      colorblindSymbols: false,
      haptics: true,
    },
  },
  high: {
    id: 'high',
    label: 'Ultra HD',
    subtitle: '60 FPS · Native HD · Reduced Sparks',
    settings: {
      resolutionScale: 'auto',
      particleLevel: 'reduced',
      targetFps: 60,
      postProcessing: 'off',
      screenShake: true,
      ambientEffects: true,
      colorblindSymbols: false,
      haptics: true,
    },
  },
};

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  quality: 'high',
  ...GRAPHICS_PRESETS.high.settings,
};

const VALID_RESOLUTION_SCALES: ReadonlyArray<ResolutionScaleOption> = [0.75, 1, 1.5, 'auto'];
const VALID_PARTICLE_LEVELS: ReadonlyArray<ParticleDensity> = ['off', 'reduced', 'full'];
const VALID_TARGET_FPS: ReadonlyArray<TargetFpsOption> = [30, 60];
const VALID_POST_PROCESSING: ReadonlyArray<PostProcessingMode> = ['off', 'bloom', 'cinematic'];

export function inferQualityPreset(
  settings: Omit<GraphicsSettings, 'quality'>,
): GraphicsQualityPreset {
  for (const preset of Object.values(GRAPHICS_PRESETS)) {
    const p = preset.settings;
    if (
      p.resolutionScale === settings.resolutionScale &&
      p.particleLevel === settings.particleLevel &&
      p.targetFps === settings.targetFps &&
      p.postProcessing === settings.postProcessing &&
      p.screenShake === settings.screenShake &&
      p.ambientEffects === settings.ambientEffects
    ) {
      return preset.id;
    }
  }
  return 'custom';
}

export function applyGraphicsPreset(
  preset: Exclude<GraphicsQualityPreset, 'custom'>,
  preserveColorblindSymbols?: boolean,
  preserveHaptics?: boolean,
): GraphicsSettings {
  return {
    quality: preset,
    ...GRAPHICS_PRESETS[preset].settings,
    ...(typeof preserveColorblindSymbols === 'boolean'
      ? { colorblindSymbols: preserveColorblindSymbols }
      : {}),
    ...(typeof preserveHaptics === 'boolean' ? { haptics: preserveHaptics } : {}),
  };
}

export function sanitizeGraphicsSettings(
  raw: Partial<GraphicsSettings> | null | undefined,
): GraphicsSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GRAPHICS_SETTINGS };
  }

  const resolutionScale: ResolutionScaleOption = VALID_RESOLUTION_SCALES.includes(
    raw.resolutionScale as ResolutionScaleOption,
  )
    ? (raw.resolutionScale as ResolutionScaleOption)
    : DEFAULT_GRAPHICS_SETTINGS.resolutionScale;

  const particleLevel: ParticleDensity = VALID_PARTICLE_LEVELS.includes(
    raw.particleLevel as ParticleDensity,
  )
    ? (raw.particleLevel as ParticleDensity)
    : DEFAULT_GRAPHICS_SETTINGS.particleLevel;

  const targetFps: TargetFpsOption = VALID_TARGET_FPS.includes(raw.targetFps as TargetFpsOption)
    ? (raw.targetFps as TargetFpsOption)
    : DEFAULT_GRAPHICS_SETTINGS.targetFps;

  const postProcessing: PostProcessingMode = VALID_POST_PROCESSING.includes(
    raw.postProcessing as PostProcessingMode,
  )
    ? (raw.postProcessing as PostProcessingMode)
    : DEFAULT_GRAPHICS_SETTINGS.postProcessing;

  const screenShake =
    typeof raw.screenShake === 'boolean'
      ? raw.screenShake
      : DEFAULT_GRAPHICS_SETTINGS.screenShake;

  const ambientEffects =
    typeof raw.ambientEffects === 'boolean'
      ? raw.ambientEffects
      : DEFAULT_GRAPHICS_SETTINGS.ambientEffects;

  const colorblindSymbols =
    typeof raw.colorblindSymbols === 'boolean'
      ? raw.colorblindSymbols
      : DEFAULT_GRAPHICS_SETTINGS.colorblindSymbols;

  const haptics =
    typeof raw.haptics === 'boolean' ? raw.haptics : DEFAULT_GRAPHICS_SETTINGS.haptics;

  const base = {
    resolutionScale,
    particleLevel,
    targetFps,
    postProcessing,
    screenShake,
    ambientEffects,
    colorblindSymbols,
    haptics,
  };

  return {
    ...base,
    quality: inferQualityPreset(base),
  };
}

export function updateGraphicsSetting<K extends keyof Omit<GraphicsSettings, 'quality'>>(
  current: GraphicsSettings,
  key: K,
  value: GraphicsSettings[K],
): GraphicsSettings {
  const nextBase = {
    resolutionScale: current.resolutionScale,
    particleLevel: current.particleLevel,
    targetFps: current.targetFps,
    postProcessing: current.postProcessing,
    screenShake: current.screenShake,
    ambientEffects: current.ambientEffects,
    colorblindSymbols: current.colorblindSymbols,
    haptics: current.haptics,
    [key]: value,
  };
  return {
    ...nextBase,
    quality: inferQualityPreset(nextBase),
  };
}

export function getEffectiveDpr(
  devicePixelRatio: number,
  resolutionScale: ResolutionScaleOption,
  /** What the device can keep up with (see frameGovernor.ts). Only 'auto' gives way to it. */
  autoCap = 2,
): number {
  const safeDeviceDpr =
    Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  if (resolutionScale === 'auto') {
    return Math.min(Math.max(safeDeviceDpr, 1), 2, autoCap);
  }
  return resolutionScale;
}

export function getResolutionLabel(scale: ResolutionScaleOption): string {
  if (scale === 'auto') return 'Auto HD';
  return `${scale}x`;
}

export function getPostProcessingLabel(mode: PostProcessingMode): string {
  if (mode === 'off') return 'Off';
  if (mode === 'bloom') return 'Soft Bloom';
  return 'Cinematic';
}

export function loadGraphicsSettings(): GraphicsSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_GRAPHICS_SETTINGS };
  try {
    const raw = window.localStorage.getItem(GRAPHICS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GRAPHICS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
    return sanitizeGraphicsSettings(parsed);
  } catch {
    return { ...DEFAULT_GRAPHICS_SETTINGS };
  }
}

export function saveGraphicsSettings(settings: GraphicsSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GRAPHICS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
