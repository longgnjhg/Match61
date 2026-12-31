import type { BoosterId, CandyColor, ObstacleType, SpecialType, VisualThemeId, WorldTheme } from './types';

// '/' everywhere except GitHub Pages, which serves the game from a subfolder.
// The optional chaining is for tests, where Node has no `import.meta.env`.
const ROOT = import.meta.env?.BASE_URL ?? '/';
const BASE = `${ROOT}assets/exported-images`;
const ART_BASE = `${ROOT}src/assets/images`;

export const DESIGNED_BACKGROUNDS = {
  pastelKingdom: `${ART_BASE}/bg_pastel_kingdom_1796883601551.webp`,
  mintSorbet: `${ART_BASE}/bg_mint_sorbet_1796885639647.webp`,
  sunlitCitrus: `${ART_BASE}/bg_sunlit_citrus_1796885638713.webp`,
  cosmicAurora: `${ART_BASE}/bg_cosmic_aurora_1796883606504.webp`,
  cyberPulse: `${ART_BASE}/bg_cyber_pulse_1796883605825.webp`,
  sakuraBreeze: `${ART_BASE}/bg_sakura_breeze_1797200522905.webp`,
  tokyoNeon: `${ART_BASE}/bg_tokyo_neon_1797200524552.webp`,
  synthwaveSunset: `${ART_BASE}/bg_synthwave_sunset_1797200525682.webp`,
  cobaltCircuit: `${ART_BASE}/bg_cobalt_circuit_1797200526292.webp`,
  midnightVelvet: `${ART_BASE}/bg_midnight_velvet_1797200524288.webp`,
  obsidianCocoa: `${ART_BASE}/bg_obsidian_cocoa_1797200525976.webp`,
} as const;

export const APP_ICON_PATHS = {
  faviconSvg: `${BASE}/app-icons/favicon.svg`,
  icon32: `${BASE}/app-icons/icon-32.png`,
  icon192: `${BASE}/app-icons/icon-192.png`,
  appleTouch180: `${BASE}/app-icons/apple-touch-icon-180.png`,
} as const;

export const BACKGROUND_PATHS = {
  pastel: DESIGNED_BACKGROUNDS.pastelKingdom,
  mint: DESIGNED_BACKGROUNDS.mintSorbet,
  sunset: DESIGNED_BACKGROUNDS.sunlitCitrus,
  twilight: DESIGNED_BACKGROUNDS.cosmicAurora,
  neon: DESIGNED_BACKGROUNDS.cyberPulse,
} as const;

export const THEME_BACKGROUND_PATHS: Record<VisualThemeId, string> = {
  classic: DESIGNED_BACKGROUNDS.pastelKingdom,
  'sunlit-citrus': DESIGNED_BACKGROUNDS.sunlitCitrus,
  'sakura-breeze': DESIGNED_BACKGROUNDS.sakuraBreeze,
  'neon-pulse': DESIGNED_BACKGROUNDS.cyberPulse,
  'neon-prism': DESIGNED_BACKGROUNDS.tokyoNeon,
  'neon-aurora': DESIGNED_BACKGROUNDS.cosmicAurora,
  'neon-sunset': DESIGNED_BACKGROUNDS.synthwaveSunset,
  'neon-circuit': DESIGNED_BACKGROUNDS.cobaltCircuit,
  'midnight-velvet': DESIGNED_BACKGROUNDS.midnightVelvet,
  'obsidian-cocoa': DESIGNED_BACKGROUNDS.obsidianCocoa,
  'nebula-prism': DESIGNED_BACKGROUNDS.cosmicAurora,
};

export function getBackdropImagePath(
  visualTheme: VisualThemeId,
  worldTheme: WorldTheme = 'sky-caramel',
): string {
  if (visualTheme === 'classic') {
    if (worldTheme === 'lotus-honey') return BACKGROUND_PATHS.sunset;
    if (worldTheme === 'frost-berry') return BACKGROUND_PATHS.mint;
    return BACKGROUND_PATHS.pastel;
  }
  return THEME_BACKGROUND_PATHS[visualTheme];
}

export const UI_ICON_PATHS = {
  map: `${BASE}/mascots/mascot-tiffi-pop.webp`,
  trophy: `${BASE}/mascots/mascot-gummi-rex.webp`,
  palette: `${BASE}/boosters/sugar-prize-wheel.webp`,
  dailyGift: `${BASE}/boosters/booster-party-popper.webp`,
  dropTargetHud: `${BASE}/boosters/hud-dragon-emblem.webp`,
  dropTargetBoard: `${BASE}/blockers-and-props/dragon-free.webp`,
  dropTargetLocked: `${BASE}/blockers-and-props/dragon-locked.webp`,
  dispenser: `${BASE}/blockers-and-props/dispenser.webp`,
  exitIndicator: `${BASE}/blockers-and-props/exit-indicator.webp`,
  mascotMochi: `${BASE}/mascots/mascot-mochi-cat.webp`,
  mascotAstro: `${BASE}/mascots/mascot-astro-bear.webp`,
} as const;

export const BOOSTER_ICON_PATHS: Record<BoosterId, string> = {
  hammer: `${BASE}/boosters/booster-lollipop-hammer.webp`,
  colorBomb: `${BASE}/candies/candy-color-bomb.svg`,
  stripeBrush: `${BASE}/boosters/booster-striped-brush.webp`,
  shuffle: `${BASE}/boosters/booster-free-switch.webp`,
  magicWand: `${BASE}/boosters/booster-party-popper.webp`,
  candyUfo: `${BASE}/boosters/booster-candy-ufo.webp`,
};

export const FLYER_PROP_PATHS = {
  ufo: `${BASE}/blockers-and-props/flyer-ufo.webp`,
  hammer: `${BASE}/blockers-and-props/flyer-hammer.webp`,
  brush: `${BASE}/blockers-and-props/flyer-brush.webp`,
} as const;

export const OBSTACLE_ICON_PATHS: Record<ObstacleType, string> = {
  icing: `${BASE}/blockers-and-props/icing-layer2.webp`,
  nougat: `${BASE}/blockers-and-props/icing-layer2.webp`,
  meringue: `${BASE}/blockers-and-props/icing-layer2.webp`,
  cage: `${BASE}/blockers-and-props/dragon-locked.webp`,
  ice: `${BASE}/blockers-and-props/icing-layer1.webp`,
  chocolate: `${BASE}/blockers-and-props/licorice-swirl.webp`,
  jam: `${BASE}/blockers-and-props/portal-magenta.webp`,
  bubblegum: `${BASE}/blockers-and-props/icing-layer2.webp`,
  soda: `${BASE}/blockers-and-props/portal-cyan.webp`,
  truffle: `${BASE}/blockers-and-props/licorice-swirl.webp`,
  peppermint: `${BASE}/blockers-and-props/icing-layer2.webp`,
  cupcake: `${BASE}/blockers-and-props/icing-layer2.webp`,
  crystal: `${BASE}/blockers-and-props/icing-layer1.webp`,
  glaze: `${BASE}/blockers-and-props/portal-magenta.webp`,
};

export const OBSTACLE_LAYER1_ICING_PATH = `${BASE}/blockers-and-props/icing-layer1.webp`;
export const OBSTACLE_LAYER2_ICE_PATH = `${BASE}/blockers-and-props/icing-layer2.webp`;

export function getCandyIconPath(color: CandyColor, special: SpecialType = 'none'): string {
  if (special === 'color-bomb') {
    return `${BASE}/candies/candy-color-bomb.svg`;
  }
  if (special === 'drop-target') {
    return UI_ICON_PATHS.dropTargetBoard;
  }
  if (special === 'striped-h') {
    return `${BASE}/candies/candy-stripedH-${color}.webp`;
  }
  if (special === 'striped-v') {
    return `${BASE}/candies/candy-stripedV-${color}.webp`;
  }
  if (special === 'wrapped') {
    return `${BASE}/candies/candy-wrapped-${color}.webp`;
  }
  if (special === 'fish') {
    return `${BASE}/candies/candy-fish-${color}.webp`;
  }
  if (special === 'mystery') {
    return `${BASE}/candies/candy-mystery-${color}.webp`;
  }
  return `${BASE}/candies/candy-${color}.webp`;
}

// Browser-only lightweight image preloader/cache for 60 FPS canvas rendering
const spriteCache = new Map<string, HTMLImageElement>();
const spriteLoaded = new Set<string>();
const spriteFailed = new Set<string>();
let spriteLoadVersion = 0;

export function getSpriteLoadVersion(): number {
  return spriteLoadVersion;
}

export function getLoadedSprite(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (spriteFailed.has(url)) return null;

  const existing = spriteCache.get(url);
  if (existing) {
    return spriteLoaded.has(url) && existing.naturalWidth > 0 ? existing : null;
  }

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    spriteLoaded.add(url);
    spriteLoadVersion += 1;
  };
  img.onerror = () => {
    spriteFailed.add(url);
  };
  img.src = url;
  spriteCache.set(url, img);
  return null;
}

export function preloadCoreSprites(): void {
  if (typeof Image === 'undefined') return;
  const colors: CandyColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
  const specials: SpecialType[] = ['none', 'striped-h', 'striped-v', 'wrapped', 'fish', 'mystery'];
  for (const c of colors) {
    for (const s of specials) {
      getLoadedSprite(getCandyIconPath(c, s));
    }
  }
  getLoadedSprite(getCandyIconPath('red', 'color-bomb'));
  getLoadedSprite(getCandyIconPath('yellow', 'drop-target'));
  getLoadedSprite(UI_ICON_PATHS.dropTargetLocked);
  getLoadedSprite(UI_ICON_PATHS.dispenser);
  getLoadedSprite(UI_ICON_PATHS.exitIndicator);
  getLoadedSprite(OBSTACLE_LAYER2_ICE_PATH);
  getLoadedSprite(FLYER_PROP_PATHS.ufo);
  getLoadedSprite(FLYER_PROP_PATHS.hammer);
  getLoadedSprite(FLYER_PROP_PATHS.brush);
  // Backdrops are 200-800 KB each and only one shows at a time; drawWorldBackdrop loads it on demand.
  for (const url of Object.values(OBSTACLE_ICON_PATHS)) {
    getLoadedSprite(url);
  }
}
