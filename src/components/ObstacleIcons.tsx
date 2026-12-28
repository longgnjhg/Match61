import React, { useId } from 'react';
import type { ObstacleType } from '../game/types';

export type ObstacleSilhouetteKind =
  | 'beveled'
  | 'circular'
  | 'cluster'
  | 'conical'
  | 'framed'
  | 'octagonal'
  | 'pillow'
  | 'scalloped'
  | 'twisted';

export interface ObstacleIconStyleMeta {
  silhouette: ObstacleSilhouetteKind;
  contourColor: string;
  specularAccent: string;
}

export const OBSTACLE_ICON_STYLE_META: Record<ObstacleType, ObstacleIconStyleMeta> = {
  chocolate: { silhouette: 'beveled', contourColor: '#180501', specularAccent: '#fef3c7' },
  ice: { silhouette: 'octagonal', contourColor: '#075985', specularAccent: '#ffffff' },
  jam: { silhouette: 'scalloped', contourColor: '#4a044e', specularAccent: '#fdf2f8' },
  bubblegum: { silhouette: 'circular', contourColor: '#831843', specularAccent: '#ffffff' },
  soda: { silhouette: 'scalloped', contourColor: '#0f766e', specularAccent: '#f0fdfa' },
  icing: { silhouette: 'scalloped', contourColor: '#9d174d', specularAccent: '#fff5f9' },
  nougat: { silhouette: 'beveled', contourColor: '#581c87', specularAccent: '#fff7ed' },
  meringue: { silhouette: 'scalloped', contourColor: '#064e3b', specularAccent: '#ecfdf5' },
  cage: { silhouette: 'framed', contourColor: '#0f172a', specularAccent: '#fef08a' },
  truffle: { silhouette: 'circular', contourColor: '#451a03', specularAccent: '#fef08a' },
  peppermint: { silhouette: 'twisted', contourColor: '#9f1239', specularAccent: '#ffffff' },
  cupcake: { silhouette: 'conical', contourColor: '#134e4a', specularAccent: '#fdf2f8' },
  crystal: { silhouette: 'cluster', contourColor: '#3b0764', specularAccent: '#f5f3ff' },
  glaze: { silhouette: 'octagonal', contourColor: '#1e1b4b', specularAccent: '#e0e7ff' },
};

function useObstacleSvgIds(prefix: string) {
  const raw = useId().replace(/:/g, '');
  return (name: string) => `${prefix}-${name}-${raw}`;
}

export const ObstacleIcon: React.FC<{ obstacle: ObstacleType; className?: string }> = ({
  obstacle,
  className = 'h-6 w-6',
}) => {
  const id = useObstacleSvgIds(`obs-${obstacle}`);
  const svgClass = `opacity-100 select-none ${className}`;

  switch (obstacle) {
    case 'chocolate':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <linearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eab07a" />
              <stop offset="100%" stopColor="#853b16" />
            </linearGradient>
            <radialGradient id={id('center')} cx="35%" cy="30%" r="78%">
              <stop offset="0%" stopColor="#a85527" />
              <stop offset="50%" stopColor="#66290d" />
              <stop offset="100%" stopColor="#2a0c02" />
            </radialGradient>
            <linearGradient id={id('drip')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c76e38" />
              <stop offset="46%" stopColor="#6e2c0e" />
              <stop offset="100%" stopColor="#2e0d02" />
            </linearGradient>
            <linearGradient id={id('caramel')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="11" fill="#2c0e03" stroke="#180501" strokeWidth="3.2" />
          <polygon points="7,7 57,7 47,17 17,17" fill={`url(#${id('top')})`} />
          <polygon points="7,7 17,17 17,47 7,57" fill="#a24f24" />
          <polygon points="57,7 57,57 47,47 47,17" fill="#441805" />
          <polygon points="7,57 17,47 47,47 57,57" fill="#220901" />
          <rect x="16" y="16" width="32" height="32" rx="6" fill={`url(#${id('center')})`} stroke="#1b0701" strokeWidth="1.8" />
          <path d="M18 31 L31 18 L43 18 L18 43 Z" fill="rgba(255,236,208,0.24)" />
          <polygon points="32,22.5 41.5,32 32,41.5 22.5,32" fill="#4f1e08" stroke="#1f0801" strokeWidth="1.1" />
          <polygon points="32,22.5 32,32 22.5,32" fill="rgba(254,218,176,0.48)" />
          <polygon points="41.5,32 32,41.5 32,32" fill="rgba(18,4,1,0.56)" />
          <path
            d="M5.5 13 C5.5 7 9.5 5.5 15 5.5 L49 5.5 C54.5 5.5 58.5 7 58.5 13 L58.5 20 C54.5 28.5 47.5 27.5 44.5 18 C41.5 11.5 36.5 12.5 34.5 20.5 C31.5 29.5 25 28 22.5 18 C19.5 11.5 14.5 12.5 12.5 21 C10.5 27.5 6.5 25.5 5.5 19.5 Z"
            fill={`url(#${id('drip')})`}
            stroke="#1c0601"
            strokeWidth="1.8"
          />
          <path
            d="M36 7.5 Q45 12.5 54.5 9 M40 12.5 Q48.5 17 57 14.5"
            fill="none"
            stroke={`url(#${id('caramel')})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <ellipse cx="13.5" cy="16.5" rx="3.3" ry="1.7" transform="rotate(-14 13.5 16.5)" fill="rgba(255,245,228,0.9)" />
          <ellipse cx="30" cy="17" rx="3.6" ry="1.8" transform="rotate(-12 30 17)" fill="rgba(255,245,228,0.9)" />
          <ellipse cx="50.5" cy="16.5" rx="3.2" ry="1.7" transform="rotate(-14 50.5 16.5)" fill="rgba(255,245,228,0.9)" />
          <path d="M44 55.5 Q52.5 51.5 55.5 43" fill="none" stroke="rgba(254,215,170,0.82)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'ice':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('candy')} cx="36%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="48%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#9f1239" />
            </radialGradient>
            <radialGradient id={id('glass')} cx="46%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.1" />
              <stop offset="56%" stopColor="#7dd3fc" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.62" />
            </radialGradient>
            <linearGradient id={id('topfacet')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id={id('prism')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#ddd6fe" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.06" />
            </linearGradient>
          </defs>
          {/* Colored ruby candy gem sitting visibly behind the translucent crystal ice shell */}
          <circle cx="32" cy="32.5" r="17" fill={`url(#${id('candy')})`} stroke="#881337" strokeWidth="1.8" />
          <ellipse cx="26.5" cy="25" rx="6.2" ry="3.4" transform="rotate(-24 26.5 25)" fill="rgba(255,255,255,0.68)" />
          <circle cx="37.5" cy="39" r="3.2" fill="rgba(253,164,175,0.45)" />

          {/* Outer corner glacier shards */}
          <polygon points="3,3 17,7 7,17" fill="rgba(224,247,255,0.9)" stroke="#075985" strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="3,3 17,7 10.5,10.5" fill="#ffffff" />
          <polygon points="61,5 48,7 57,18" fill="rgba(186,230,253,0.88)" stroke="#075985" strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="61,59 47,57 57,47" fill="rgba(56,189,248,0.86)" stroke="#0c4a6e" strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="5,60 17,57 7,47" fill="rgba(125,211,252,0.88)" stroke="#075985" strokeWidth="2.1" strokeLinejoin="round" />

          {/* Translucent faceted crystal shell above candy */}
          <polygon
            points="16,6 48,6 58,16 58,48 48,58 16,58 6,48 6,16"
            fill={`url(#${id('glass')})`}
            stroke="#075985"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="16,7 48,7 42,16 22,16" fill={`url(#${id('topfacet')})`} />
          <polygon points="7,16 16,7 22,16 16,22" fill="rgba(255,255,255,0.78)" />
          <polygon points="48,7 57,16 48,22 42,16" fill="rgba(221,214,254,0.52)" />
          <polygon points="7,16 16,22 16,42 7,48" fill="rgba(186,230,253,0.44)" />
          <polygon points="57,16 57,48 48,42 48,22" fill="rgba(7,89,133,0.36)" />
          <polygon points="16,57 22,48 42,48 48,57" fill="rgba(12,74,110,0.42)" />
          <polygon
            points="21,16 43,16 48,21 48,43 43,48 21,48 16,43 16,21"
            fill="rgba(224,242,254,0.08)"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="17,29 29,17 42,17 17,42" fill={`url(#${id('prism')})`} />
          <path
            d="M14 45 L22 39 L19 33 M49 20 L41 25 L44 31"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.92"
          />
          <path d="M17 11.5 L18.7 15.3 L22.5 17 L18.7 18.7 L17 22.5 L15.3 18.7 L11.5 17 L15.3 15.3 Z" fill="#ffffff" />
          <path d="M47 43.5 L48.1 45.9 L50.5 47 L48.1 48.1 L47 50.5 L45.9 48.1 L43.5 47 L45.9 45.9 Z" fill="#e0f2fe" />
        </svg>
      );

    case 'jam':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('jam')} cx="34%" cy="28%" r="76%">
              <stop offset="0%" stopColor="#f472b6" />
              <stop offset="36%" stopColor="#db2777" />
              <stop offset="76%" stopColor="#831843" />
              <stop offset="100%" stopColor="#4a044e" />
            </radialGradient>
            <linearGradient id={id('jam-sheen')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fdf2f8" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#f9a8d4" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          <path
            d="M32 6 C41 6 45 12 52 15.5 C59 19 59 29 54 36 C57.5 44 52.5 55 43 56.5 C37 57.5 34.5 53.5 30.5 54.5 C23.5 58.5 13 55.5 11 46.5 C9.5 41 12 37.5 10 32 C5 25 8.5 15 17 13 C23 11.5 25 6 32 6 Z"
            fill={`url(#${id('jam')})`}
            stroke="#4a044e"
            strokeWidth="3.1"
            strokeLinejoin="round"
          />
          <path
            d="M32 10.5 C39 10.5 43 15 48.5 18 C53.5 20.5 54 28 50 34 C52.5 41 48.5 50 41.5 51.5 C36.5 52.5 34 49.5 30.5 50.5 C25 53.5 17 51 15.5 44 C14.5 39.5 16 36.5 14.5 32 C10.5 26.5 13 18.5 19.5 17 C24.5 15.8 26.5 10.5 32 10.5 Z"
            fill="none"
            stroke="rgba(254,205,211,0.58)"
            strokeWidth="1.6"
          />
          <path
            d="M21 36 C19 25 30 18 40 23 C48 27 46 39 36 42 C29 44 25 38 28 32"
            fill="none"
            stroke="rgba(80,7,36,0.44)"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M20.5 35 C18.5 24 29.5 17.5 39.5 22.5 C47 26.5 45.5 38 36 41 C29.5 43 25.5 37.5 28.5 32"
            fill="none"
            stroke={`url(#${id('jam-sheen')})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <ellipse cx="22.5" cy="19.5" rx="6.8" ry="3.1" transform="rotate(-26 22.5 19.5)" fill="rgba(255,245,247,0.88)" />
          <circle cx="16" cy="27.5" r="2" fill="rgba(255,241,242,0.82)" />
          <ellipse cx="44" cy="24.5" rx="2.4" ry="1.5" transform="rotate(32 44 24.5)" fill="#fde047" stroke="#500724" strokeWidth="0.9" />
          <ellipse cx="24" cy="46.5" rx="2.5" ry="1.5" transform="rotate(-24 24 46.5)" fill="#fde047" stroke="#500724" strokeWidth="0.9" />
          <ellipse cx="43.5" cy="45" rx="2.4" ry="1.5" transform="rotate(-38 43.5 45)" fill="#fde047" stroke="#500724" strokeWidth="0.9" />
          <ellipse cx="32.5" cy="31.5" rx="2.2" ry="1.4" transform="rotate(18 32.5 31.5)" fill="#fef08a" stroke="#500724" strokeWidth="0.85" />
        </svg>
      );

    case 'bubblegum':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('gum')} cx="34%" cy="30%" r="74%">
              <stop offset="0%" stopColor="#fff5fa" />
              <stop offset="28%" stopColor="#fbcfe8" />
              <stop offset="64%" stopColor="#f472b6" />
              <stop offset="88%" stopColor="#db2777" />
              <stop offset="100%" stopColor="#9d174d" />
            </radialGradient>
            <radialGradient id={id('gum-mini')} cx="30%" cy="28%" r="75%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fbcfe8" />
              <stop offset="100%" stopColor="#db2777" />
            </radialGradient>
          </defs>
          <circle cx="30" cy="34" r="23.5" fill={`url(#${id('gum')})`} stroke="#831843" strokeWidth="3.1" />
          <circle cx="30" cy="34" r="21" fill="none" stroke="rgba(255,238,247,0.88)" strokeWidth="1.5" />
          <path d="M42 18.5 A19 19 0 0 1 48.5 34" fill="none" stroke="rgba(103,232,249,0.72)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M14.5 44 A19 19 0 0 0 26 52.5" fill="none" stroke="rgba(233,213,255,0.78)" strokeWidth="3" strokeLinecap="round" />
          <path d="M15.5 28 A16.5 16.5 0 0 1 30.5 16.5" fill="none" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" opacity="0.94" />
          <circle cx="14.5" cy="35" r="2.2" fill="#ffffff" opacity="0.92" />
          <ellipse cx="40.5" cy="45" rx="4.2" ry="2.2" transform="rotate(-38 40.5 45)" fill="rgba(255,241,248,0.76)" />
          <circle cx="51" cy="14" r="7.5" fill={`url(#${id('gum-mini')})`} stroke="#831843" strokeWidth="2.4" />
          <circle cx="48.5" cy="11.5" r="2.2" fill="#ffffff" />
        </svg>
      );

    case 'soda':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <linearGradient id={id('pool')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="35%" stopColor="#2dd4bf" />
              <stop offset="75%" stopColor="#0891b2" />
              <stop offset="100%" stopColor="#115e59" />
            </linearGradient>
            <linearGradient id={id('foam')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#ecfeff" />
              <stop offset="100%" stopColor="#a5f3fc" />
            </linearGradient>
          </defs>
          {/* Effervescent fizzing soda tumbler silhouette with scalloped foam crest */}
          <path
            d="M11 22 C11 16 15 14 21 14 H43 C49 14 53 16 53 22 L49 52 C48.2 56.5 44.5 59 39.5 59 H24.5 C19.5 59 15.8 56.5 15 52 Z"
            fill={`url(#${id('pool')})`}
            stroke="#0f766e"
            strokeWidth="3.1"
            strokeLinejoin="round"
          />
          {/* Translucent aqua inner glass gleam */}
          <path d="M16 24 L19 51 C19.5 53.8 21.8 55.2 24.8 55.2" fill="none" stroke="rgba(240,253,250,0.68)" strokeWidth="2.4" strokeLinecap="round" />
          {/* Billowing pearlescent foam crown */}
          <path
            d="M9.5 21 C8.5 14 14 10 20 11.5 C22.5 6.5 31 5 35.5 9.5 C40.5 6.5 48 9 49 14 C54 14.5 56 20 53 24 C49 27.5 43.5 26 40 23.5 C36 27.5 29 27.5 25 23.5 C21 26.5 13 27 9.5 21 Z"
            fill={`url(#${id('foam')})`}
            stroke="#0f766e"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Rising ringed carbonation bubbles */}
          <g stroke="#ffffff" strokeWidth="1.9" fill="rgba(207,250,254,0.38)">
            <circle cx="24" cy="46" r="5" />
            <circle cx="39" cy="38" r="4.2" />
            <circle cx="43" cy="50" r="3" />
            <circle cx="29" cy="34" r="2.8" />
          </g>
          <circle cx="22.4" cy="44.2" r="1.5" fill="#ffffff" />
          <circle cx="37.6" cy="36.6" r="1.3" fill="#ffffff" />
          {/* Floating fizz pop bubble above foam */}
          <circle cx="51.5" cy="9" r="3.4" fill="#cffafe" stroke="#0f766e" strokeWidth="1.6" />
          <circle cx="50.5" cy="8" r="1" fill="#ffffff" />
        </svg>
      );

    case 'icing':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('base')} cx="36%" cy="28%" r="74%">
              <stop offset="0%" stopColor="#fffdf9" />
              <stop offset="48%" stopColor="#fce7f3" />
              <stop offset="82%" stopColor="#f9a8d4" />
              <stop offset="100%" stopColor="#db2777" />
            </radialGradient>
            <linearGradient id={id('ribbon')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="45%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#be185d" />
            </linearGradient>
            <radialGradient id={id('pearl')} cx="34%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="50%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
          </defs>
          {/* Scalloped royal patisserie frosting rosette silhouette (matches board Swirl Frosting!) */}
          <path
            d="M32 5 C39 5 43.5 9.5 48.5 11.5 C54.5 14 58 20.5 56.5 27 C59.5 32.5 58 40 53 44.5 C51.5 51 45.5 56 39 55.5 C34.5 59.5 29.5 59.5 25 55.5 C18.5 56 12.5 51 11 44.5 C6 40 4.5 32.5 7.5 27 C6 20.5 9.5 14 15.5 11.5 C20.5 9.5 25 5 32 5 Z"
            fill={`url(#${id('base')})`}
            stroke="#9d174d"
            strokeWidth="3.1"
            strokeLinejoin="round"
          />
          {/* Sculpted whipped-cream swirl grooves */}
          <path
            d="M32 32 C34 21 44 16 49 24 C53 31 45 43 35 45 C23 47 14 38 16 26 C18 16 27 12 35 14"
            fill="none"
            stroke={`url(#${id('ribbon')})`}
            strokeWidth="5.4"
            strokeLinecap="round"
          />
          <path
            d="M31.5 31.5 C33.5 21.5 43 17 47.5 24 C51 30 44 41.5 34.5 43.5 C23.5 45.5 15.5 37 17.5 26 C19 17.5 27 14 34 15.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.92"
          />
          {/* Colorful patisserie nonpareil sugar pearls */}
          <circle cx="19" cy="18" r="2.7" fill="#fde047" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="46" cy="18.5" r="2.7" fill="#7dd3fc" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="18.5" cy="45" r="2.7" fill="#6ee7b7" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="45.5" cy="45.5" r="2.7" fill="#fde047" stroke="#9d174d" strokeWidth="1.1" />
          {/* Center golden-pearl crown */}
          <circle cx="32" cy="32" r="6.2" fill={`url(#${id('pearl')})`} stroke="#92400e" strokeWidth="1.8" />
          <circle cx="30" cy="29.8" r="1.9" fill="#ffffff" opacity="0.92" />
        </svg>
      );

    case 'nougat':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <linearGradient id={id('shell')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f3e8ff" />
              <stop offset="30%" stopColor="#c084fc" />
              <stop offset="76%" stopColor="#9333ea" />
              <stop offset="100%" stopColor="#581c87" />
            </linearGradient>
            <linearGradient id={id('cream')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fffdf7" />
              <stop offset="55%" stopColor="#fdf4ff" />
              <stop offset="100%" stopColor="#e9d5ff" />
            </linearGradient>
          </defs>
          {/* Artisanal layered Torrone berry-nougat confection bar */}
          <rect x="6" y="7" width="52" height="50" rx="11" fill={`url(#${id('shell')})`} stroke="#581c87" strokeWidth="3.1" />
          <rect x="10" y="14" width="44" height="36" rx="7.5" fill={`url(#${id('cream')})`} stroke="rgba(126,34,206,0.58)" strokeWidth="1.9" />
          {/* Top wafer crust edge highlight */}
          <rect x="14" y="9.2" width="36" height="3.2" rx="1.6" fill="rgba(255,255,255,0.78)" />
          {/* Sculpted ruby cranberries, emerald pistachio halves & roasted almond slices */}
          <ellipse cx="21" cy="24.5" rx="5.2" ry="4" transform="rotate(-18 21 24.5)" fill="#e11d48" stroke="#881337" strokeWidth="1.3" />
          <ellipse cx="19.6" cy="23.2" rx="1.8" ry="1" transform="rotate(-18 19.6 23.2)" fill="#fda4af" />
          <ellipse cx="42.5" cy="40.5" rx="5" ry="3.8" transform="rotate(20 42.5 40.5)" fill="#e11d48" stroke="#881337" strokeWidth="1.3" />
          <ellipse cx="41.2" cy="39.3" rx="1.6" ry="0.9" transform="rotate(20 41.2 39.3)" fill="#fda4af" />
          <ellipse cx="42" cy="24.5" rx="5.6" ry="3.3" transform="rotate(28 42 24.5)" fill="#22c55e" stroke="#14532d" strokeWidth="1.3" />
          <ellipse cx="41" cy="23.6" rx="2.2" ry="1" transform="rotate(28 41 23.6)" fill="#bbf7d0" />
          <ellipse cx="21.5" cy="41" rx="5.4" ry="3.2" transform="rotate(-26 21.5 41)" fill="#22c55e" stroke="#14532d" strokeWidth="1.3" />
          <ellipse cx="20.5" cy="40.1" rx="2" ry="0.9" transform="rotate(-26 20.5 40.1)" fill="#bbf7d0" />
          <ellipse cx="32" cy="32.5" rx="6" ry="3.5" transform="rotate(-12 32 32.5)" fill="#f59e0b" stroke="#78350f" strokeWidth="1.3" />
          <ellipse cx="30.6" cy="31.3" rx="2.2" ry="1" transform="rotate(-12 30.6 31.3)" fill="#fef3c7" />
        </svg>
      );

    case 'meringue':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('body')} cx="35%" cy="28%" r="74%">
              <stop offset="0%" stopColor="#ecfdf5" />
              <stop offset="42%" stopColor="#6ee7b7" />
              <stop offset="80%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#065f46" />
            </radialGradient>
            <radialGradient id={id('gold')} cx="34%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="52%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
          </defs>
          {/* Authentic star-tip piped 8-flute French meringue kiss silhouette */}
          <path
            d="M32 5 L38.5 13.5 L49.5 11.5 L50.5 22.5 L59 29 L53 38.5 L55 49.5 L44 50.5 L37.5 59 L28 53 L17 55 L16 44 L7.5 37.5 L13.5 28 L11.5 17 L22.5 16 Z"
            fill={`url(#${id('body')})`}
            stroke="#064e3b"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Sculpted spiral piping flutes with shadow valleys & crisp white crests */}
          <g fill="none" stroke="rgba(6,78,59,0.42)" strokeWidth="3.4" strokeLinecap="round">
            <path d="M32 32 Q39 18 32 10" />
            <path d="M32 32 Q46 25 53 31" />
            <path d="M32 32 Q44 45 36 53" />
            <path d="M32 32 Q21 46 13 38" />
            <path d="M32 32 Q18 26 16 17" />
          </g>
          <g fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round">
            <path d="M32 31 Q37.5 19 32.5 12" />
            <path d="M33 32 Q45 26 51 31.5" />
            <path d="M32 33 Q42 44 35.5 51" />
            <path d="M31 32 Q21 44 15 37.5" />
            <path d="M31 31 Q19.5 26 17.5 19" />
          </g>
          {/* Gleaming gold dragee center crown */}
          <circle cx="32" cy="32" r="6.2" fill={`url(#${id('gold')})`} stroke="#064e3b" strokeWidth="1.7" />
          <circle cx="30" cy="30" r="1.8" fill="#ffffff" />
        </svg>
      );

    case 'cage':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('gold')} cx="34%" cy="28%" r="74%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="42%" stopColor="#fde047" />
              <stop offset="82%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </radialGradient>
            <linearGradient id={id('bar')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          {/* Woven forged licorice X-straps */}
          <path d="M12 12 L52 52 M52 12 L12 52" stroke="#090d16" strokeWidth="9" strokeLinecap="round" />
          <path d="M12 12 L52 52 M52 12 L12 52" stroke={`url(#${id('bar')})`} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M14 14 L50 50 M50 14 L14 50" stroke="#e0e7ff" strokeWidth="1.7" strokeDasharray="3.5 5.5" strokeLinecap="round" opacity="0.88" />
          {/* Outer locked frame */}
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#090d16" strokeWidth="7.6" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke={`url(#${id('bar')})`} strokeWidth="4.2" />
          <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="rgba(224,231,255,0.62)" strokeWidth="1.4" />
          {/* 4 gleaming brass corner rivets */}
          {[
            [11, 11],
            [53, 11],
            [11, 53],
            [53, 53],
          ].map(([rx, ry]) => (
            <g key={`${rx}-${ry}`}>
              <circle cx={rx} cy={ry} r="3.6" fill={`url(#${id('gold')})`} stroke="#0f172a" strokeWidth="1.4" />
              <circle cx={rx - 1} cy={ry - 1} r="1" fill="#ffffff" />
            </g>
          ))}
          {/* Center royal gold padlock shackle + escutcheon medallion */}
          <path d="M25.5 25 V20.5 A6.5 6.5 0 0 1 38.5 20.5 V25" fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
          <path d="M25.5 25 V20.5 A6.5 6.5 0 0 1 38.5 20.5 V25" fill="none" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="34" r="11.2" fill={`url(#${id('gold')})`} stroke="#0f172a" strokeWidth="2.7" />
          <circle cx="32" cy="34" r="8.2" fill="none" stroke="rgba(255,251,235,0.75)" strokeWidth="1.2" />
          <circle cx="32" cy="32" r="2.7" fill="#1e1b4b" />
          <path d="M30.4 33.2 H33.6 L34.6 39.2 H29.4 Z" fill="#1e1b4b" />
        </svg>
      );

    case 'truffle':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('cocoa')} cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#9a3412" />
              <stop offset="40%" stopColor="#581c0c" />
              <stop offset="82%" stopColor="#2c0d05" />
              <stop offset="100%" stopColor="#140603" />
            </radialGradient>
            <linearGradient id={id('cup')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          {/* Star-crimped 24k metallic gold bonbon wrapper */}
          <path
            d="M32 4 L37.5 8 L44 6.5 L47.5 12 L54 13.5 L55.5 20 L60 24.5 L58.5 31 L60 37.5 L55.5 42 L54 48.5 L47.5 50 L44 55.5 L37.5 54 L32 58 L26.5 54 L20 55.5 L16.5 50 L10 48.5 L8.5 42 L4 37.5 L5.5 31 L4 24.5 L8.5 20 L10 13.5 L16.5 12 L20 6.5 L26.5 8 Z"
            fill={`url(#${id('cup')})`}
            stroke="#451a03"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="31" r="22.5" fill="#78350f" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="32" cy="31" r="19.5" fill={`url(#${id('cocoa')})`} stroke="#1c0a04" strokeWidth="2.3" />
          {/* 3 gleaming 24k gold-leaf ganache ribbons */}
          <path d="M16 24 Q32 17 48 24" fill="none" stroke="#fef08a" strokeWidth="2.9" strokeLinecap="round" />
          <path d="M14 32 Q32 25 50 32" fill="none" stroke="#facc15" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M17 40 Q32 34 47 40" fill="none" stroke="#f59e0b" strokeWidth="2.7" strokeLinecap="round" />
          <ellipse cx="24.5" cy="20" rx="5.8" ry="2.6" transform="rotate(-24 24.5 20)" fill="rgba(255,251,235,0.68)" />
          <path d="M43 16 L44.4 19 L47.4 20.4 L44.4 21.8 L43 24.8 L41.6 21.8 L38.6 20.4 L41.6 19 Z" fill="#fef08a" />
        </svg>
      );

    case 'peppermint':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('base')} cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#fff1f2" />
              <stop offset="100%" stopColor="#fecdd3" />
            </radialGradient>
            <radialGradient id={id('core')} cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#be123c" />
            </radialGradient>
          </defs>
          {/* Pinched translucent crystal candy wrapper wings (unmistakable peppermint silhouette) */}
          <path d="M47 17 L56 6 L60 15 L53 23 Z" fill="rgba(255,255,255,0.78)" stroke="#9f1239" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M17 47 L8 58 L4 49 L11 41 Z" fill="rgba(255,255,255,0.78)" stroke="#9f1239" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="23.5" fill={`url(#${id('base')})`} stroke="#9f1239" strokeWidth="3.1" />
          <g fill="#e11d48" stroke="#9f1239" strokeWidth="0.9">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M32 32 Q35.5 21.5 43.5 15.5 A21 21 0 0 1 51 25 Q41.5 27.5 32 32 Z"
                transform={`rotate(${deg} 32 32)`}
              />
            ))}
          </g>
          <circle cx="32" cy="32" r="6" fill={`url(#${id('core')})`} stroke="#ffffff" strokeWidth="2" />
          <path d="M16.5 21 A18 18 0 0 1 34 13.5" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );

    case 'cupcake':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <linearGradient id={id('liner')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="52%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#115e59" />
            </linearGradient>
            <linearGradient id={id('frost')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff5f9" />
              <stop offset="46%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#be185d" />
            </linearGradient>
            <radialGradient id={id('cherry')} cx="34%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="40%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </radialGradient>
          </defs>
          {/* Pleated metallic-teal baking cup */}
          <path d="M12 36 H52 L46.5 57.5 H17.5 Z" fill={`url(#${id('liner')})`} stroke="#134e4a" strokeWidth="2.9" strokeLinejoin="round" />
          <path d="M22 37 L24.5 56 M32 37 V56 M42 37 L39.5 56" stroke="rgba(204,251,241,0.72)" strokeWidth="2" strokeLinecap="round" />
          {/* Sculpted 3-tier whipped buttercream swirl */}
          <path
            d="M10 34 C9 27 16 24 32 24 C48 24 55 27 54 34 C53 39 46 40 32 40 C18 40 11 39 10 34 Z"
            fill={`url(#${id('frost')})`}
            stroke="#9d174d"
            strokeWidth="2.5"
          />
          <path
            d="M15 26 C15 19.5 22 17 32 17 C42 17 49 19.5 49 26 C48 30 42 31.5 32 31.5 C22 31.5 16 30 15 26 Z"
            fill={`url(#${id('frost')})`}
            stroke="#9d174d"
            strokeWidth="2.3"
          />
          <path
            d="M22 19 C22 13.5 27 11.5 32 11.5 C37 11.5 42 13.5 42 19 C41 22 37 23 32 23 C27 23 23 22 22 19 Z"
            fill={`url(#${id('frost')})`}
            stroke="#9d174d"
            strokeWidth="2.1"
          />
          <path d="M16 30 Q26 27 38 29 M20 22 Q29 19.5 39 21.5" fill="none" stroke="rgba(255,255,255,0.82)" strokeWidth="2" strokeLinecap="round" />
          {/* Sprinkles & glossy cherry crown */}
          <circle cx="19" cy="34" r="1.9" fill="#fde047" />
          <circle cx="44" cy="33" r="1.9" fill="#67e8f9" />
          <circle cx="29" cy="35" r="1.8" fill="#ffffff" />
          <path d="M33 9 Q39 3.5 44 5.5" fill="none" stroke="#15803d" strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="32" cy="11.5" r="5.6" fill={`url(#${id('cherry')})`} stroke="#7f1d1d" strokeWidth="1.9" />
          <circle cx="30" cy="9.6" r="1.7" fill="#ffffff" opacity="0.92" />
        </svg>
      );

    case 'crystal':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <linearGradient id={id('main')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5f3ff" />
              <stop offset="40%" stopColor="#a78bfa" />
              <stop offset="78%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#3b0764" />
            </linearGradient>
            <linearGradient id={id('left')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="48%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#3730a3" />
            </linearGradient>
            <linearGradient id={id('right')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fae8ff" />
              <stop offset="48%" stopColor="#e879f9" />
              <stop offset="100%" stopColor="#86198f" />
            </linearGradient>
          </defs>
          {/* Side cobalt & fuchsia quartz-sugar spires */}
          <polygon points="15,19 26,28 28,56 13,56 8,32" fill={`url(#${id('left')})`} stroke="#3b0764" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="15,19 20,56 13,56 8,32" fill="rgba(255,255,255,0.34)" />
          <polygon points="49,17 56,31 51,56 36,56 38,27" fill={`url(#${id('right')})`} stroke="#3b0764" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="49,17 44,56 36,56 38,27" fill="rgba(255,255,255,0.28)" />
          {/* Tall center amethyst spire */}
          <polygon points="32,6 45,22 41.5,57 22.5,57 19,22" fill={`url(#${id('main')})`} stroke="#3b0764" strokeWidth="2.9" strokeLinejoin="round" />
          <polygon points="32,6 32,57 22.5,57 19,22" fill="rgba(255,255,255,0.38)" />
          <polygon points="32,6 45,22 32,26 19,22" fill="rgba(255,255,255,0.52)" />
          <line x1="32" y1="10" x2="32" y2="51" stroke="rgba(255,255,255,0.92)" strokeWidth="2" strokeLinecap="round" />
          {/* Prismatic twin starlets */}
          <path d="M23 11 L24.5 14.3 L27.8 15.8 L24.5 17.3 L23 20.6 L21.5 17.3 L18.2 15.8 L21.5 14.3 Z" fill="#ffffff" />
          <path d="M47 10 L48 12.2 L50.2 13.2 L48 14.2 L47 16.4 L46 14.2 L43.8 13.2 L46 12.2 Z" fill="#f5d0fe" />
        </svg>
      );

    case 'glaze':
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" className={svgClass}>
          <defs>
            <radialGradient id={id('space')} cx="35%" cy="28%" r="76%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="36%" stopColor="#3730a3" />
              <stop offset="72%" stopColor="#581c87" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
            <linearGradient id={id('nebula')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#e879f9" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#fef08a" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          {/* Faceted cosmic mirror-glaze jewel medallion */}
          <polygon
            points="17,6 47,6 58,17 58,47 47,58 17,58 6,47 6,17"
            fill={`url(#${id('space')})`}
            stroke="#1e1b4b"
            strokeWidth="3.1"
            strokeLinejoin="round"
          />
          <polygon
            points="19,10 45,10 54,19 54,45 45,54 19,54 10,45 10,19"
            fill="none"
            stroke="rgba(165,180,252,0.72)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Sweeping iridescent mirror-glaze nebula ribbon */}
          <path
            d="M12 41 C20 26 35 19 52 21 C45 34 32 45 16 47 Z"
            fill={`url(#${id('nebula')})`}
            opacity="0.72"
          />
          {/* Glossy curved glass mirror reflection */}
          <path d="M14 23 Q20 13 35 13" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="3.3" strokeLinecap="round" />
          {/* Gleaming gold constellation 4-point stars */}
          <path d="M43 15 L44.9 19.6 L49.5 21.5 L44.9 23.4 L43 28 L41.1 23.4 L36.5 21.5 L41.1 19.6 Z" fill="#fef08a" />
          <path d="M23 36 L24.2 38.8 L27 40 L24.2 41.2 L23 44 L21.8 41.2 L19 40 L21.8 38.8 Z" fill="#ffffff" />
          <circle cx="42" cy="44" r="2.5" fill="#f0abfc" />
          <circle cx="25" cy="22" r="1.9" fill="#7dd3fc" />
          <circle cx="34" cy="48" r="1.5" fill="#fef08a" />
        </svg>
      );

    default: {
      const _exhaustive: never = obstacle;
      return _exhaustive;
    }
  }
};
