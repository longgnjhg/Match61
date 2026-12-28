import type { VisualThemeCategory, VisualThemeId } from './types';

export interface VisualThemeSpec {
  id: VisualThemeId;
  category: VisualThemeCategory;
  name: string;
  shortName: string;
  tagline: string;
  isDark: boolean;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
  // Canvas board styling
  boardFrameFill: string;
  boardOuterGlow?: string;
  tileEvenFill: string;
  tileOddFill: string;
  tileBorderStroke: string;
  // HUD & UI Tailwind tokens (no backdrop-blur over Canvas!)
  hudStripClass: string;
  hudDockClass: string;
  hudScoreTextClass: string;
  hudSubTextClass: string;
  hudTrackBgClass: string;
  hudObjWellClass: string;
  hudObjContainerClass?: string;
  hudObjRingColor?: string;
  hudObjTrackColor?: string;
  hudObjBadgeClass?: string;
  hudMovesBoxClass: string;
  hudMovesNumClass: string;
  hudPauseBtnClass?: string;
  hudMascotClass?: string;
  hudFeverBarClass?: string;
  hudFeverTrackClass?: string;
  hudDailyBtnClass: string;
  hudDailyReadyBtnClass?: string;
  hudWinBadgeClass: string;
  hudDockUtilClass: string;
  hudDockBoosterClass?: string;
  hudDockDividerClass: string;
  titleStatsClass: string;
  titleSecondaryBtnClass: string;
  titleHintClass: string;
  modalCardClass: string;
  modalHeadingClass: string;
  modalSecondaryBtnClass: string;
}

export const VISUAL_THEMES: VisualThemeSpec[] = [
  {
    id: 'neon-pulse',
    category: 'neon',
    name: 'Cyber Candy Pulse',
    shortName: 'Cyber Pulse',
    tagline: 'Electric cyan & magenta laser grid',
    isDark: true,
    swatchPrimary: '#090b24',
    swatchSecondary: '#00f5ff',
    swatchAccent: '#ff2a9d',
    boardFrameFill: 'rgba(18, 24, 62, 0.36)',
    boardOuterGlow: 'rgba(0, 245, 255, 0.68)',
    tileEvenFill: 'rgba(24, 34, 78, 0.7)',
    tileOddFill: 'rgba(36, 46, 102, 0.7)',
    tileBorderStroke: 'rgba(103, 245, 255, 0.46)',
    hudStripClass:
      'border-cyan-400/50 bg-[#080c24]/70 shadow-[0_8px_28px_rgba(0,245,255,0.22)]',
    hudDockClass:
      'border-fuchsia-400/50 bg-[#080c24]/70 shadow-[0_10px_30px_rgba(255,42,157,0.26)]',
    hudScoreTextClass: 'text-cyan-50',
    hudSubTextClass: 'text-cyan-300',
    hudTrackBgClass: 'bg-[#171e4a]',
    hudObjWellClass: 'bg-[#131840]',
    hudMovesBoxClass: 'border-fuchsia-400/50 bg-[#1a1342] text-fuchsia-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass:
      'border-cyan-400/45 bg-[#0d1538]/95 text-cyan-100 hover:bg-[#152154]',
    hudWinBadgeClass:
      'border-amber-400/50 bg-[#221238]/95 text-amber-300',
    hudDockUtilClass:
      'border-cyan-400/45 bg-[#111942] text-cyan-300 hover:bg-[#1a2761]',
    hudDockDividerClass: 'bg-cyan-400/35',
    titleStatsClass:
      'border-cyan-400/50 bg-[#080c24]/94 text-cyan-100 shadow-[0_6px_22px_rgba(0,245,255,0.2)]',
    titleSecondaryBtnClass:
      'border-cyan-400/45 bg-[#0e1538]/95 text-cyan-50 hover:bg-[#172257]',
    titleHintClass:
      'text-cyan-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]',
    modalCardClass: 'border-cyan-400/50 bg-[#0b102c]',
    modalHeadingClass: 'text-white',
    modalSecondaryBtnClass:
      'border-cyan-400/35 bg-[#131b45] text-cyan-100 hover:bg-[#1c2863]',
  },
  {
    id: 'neon-prism',
    category: 'neon',
    name: 'Tokyo Neon Glow',
    shortName: 'Tokyo Glow',
    tagline: 'Hot pink, gold & mint arcade tubes',
    isDark: true,
    swatchPrimary: '#16072b',
    swatchSecondary: '#ff3b9a',
    swatchAccent: '#ffbe0b',
    boardFrameFill: 'rgba(38, 16, 68, 0.36)',
    boardOuterGlow: 'rgba(255, 86, 178, 0.68)',
    tileEvenFill: 'rgba(48, 20, 82, 0.7)',
    tileOddFill: 'rgba(64, 28, 104, 0.7)',
    tileBorderStroke: 'rgba(255, 134, 202, 0.46)',
    hudStripClass:
      'border-pink-400/50 bg-[#150729]/70 shadow-[0_8px_28px_rgba(255,59,154,0.24)]',
    hudDockClass:
      'border-amber-400/50 bg-[#150729]/70 shadow-[0_10px_30px_rgba(255,190,11,0.22)]',
    hudScoreTextClass: 'text-pink-50',
    hudSubTextClass: 'text-pink-300',
    hudTrackBgClass: 'bg-[#2e104f]',
    hudObjWellClass: 'bg-[#260e42]',
    hudMovesBoxClass: 'border-amber-400/50 bg-[#2d1245] text-amber-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass:
      'border-pink-400/45 bg-[#220b3d]/95 text-pink-100 hover:bg-[#311157]',
    hudWinBadgeClass:
      'border-amber-400/55 bg-[#2e143d]/95 text-amber-300',
    hudDockUtilClass:
      'border-pink-400/45 bg-[#260e45] text-pink-300 hover:bg-[#381663]',
    hudDockDividerClass: 'bg-pink-400/35',
    titleStatsClass:
      'border-pink-400/50 bg-[#150729]/94 text-pink-100 shadow-[0_6px_22px_rgba(255,59,154,0.22)]',
    titleSecondaryBtnClass:
      'border-pink-400/45 bg-[#210b3d]/95 text-pink-50 hover:bg-[#311257]',
    titleHintClass:
      'text-pink-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]',
    modalCardClass: 'border-pink-400/50 bg-[#16082c]',
    modalHeadingClass: 'text-pink-50',
    modalSecondaryBtnClass:
      'border-pink-400/35 bg-[#250f47] text-pink-100 hover:bg-[#361763]',
  },
  {
    id: 'neon-aurora',
    category: 'neon',
    name: 'Volt Neon Aurora',
    shortName: 'Volt Aurora',
    tagline: 'Electric lime, aqua & violet aurora',
    isDark: true,
    swatchPrimary: '#04161c',
    swatchSecondary: '#39ff88',
    swatchAccent: '#00e5ff',
    boardFrameFill: 'rgba(12, 42, 54, 0.36)',
    boardOuterGlow: 'rgba(77, 255, 166, 0.66)',
    tileEvenFill: 'rgba(18, 52, 66, 0.7)',
    tileOddFill: 'rgba(26, 68, 84, 0.7)',
    tileBorderStroke: 'rgba(102, 255, 178, 0.46)',
    hudStripClass:
      'border-emerald-400/50 bg-[#051820]/70 shadow-[0_8px_28px_rgba(57,255,136,0.22)]',
    hudDockClass:
      'border-teal-400/50 bg-[#051820]/70 shadow-[0_10px_30px_rgba(0,229,255,0.22)]',
    hudScoreTextClass: 'text-emerald-50',
    hudSubTextClass: 'text-emerald-300',
    hudTrackBgClass: 'bg-[#0e323d]',
    hudObjWellClass: 'bg-[#0b2a33]',
    hudMovesBoxClass: 'border-emerald-400/50 bg-[#0b2e36] text-emerald-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass:
      'border-emerald-400/45 bg-[#08242e]/95 text-emerald-100 hover:bg-[#0e3745]',
    hudWinBadgeClass:
      'border-amber-400/50 bg-[#122634]/95 text-amber-300',
    hudDockUtilClass:
      'border-emerald-400/45 bg-[#0a2a35] text-emerald-300 hover:bg-[#11404f]',
    hudDockDividerClass: 'bg-emerald-400/35',
    titleStatsClass:
      'border-emerald-400/50 bg-[#051820]/94 text-emerald-100 shadow-[0_6px_22px_rgba(57,255,136,0.2)]',
    titleSecondaryBtnClass:
      'border-emerald-400/45 bg-[#09242e]/95 text-emerald-50 hover:bg-[#103847]',
    titleHintClass:
      'text-emerald-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]',
    modalCardClass: 'border-emerald-400/50 bg-[#061b24]',
    modalHeadingClass: 'text-emerald-50',
    modalSecondaryBtnClass:
      'border-emerald-400/35 bg-[#0b2d38] text-emerald-100 hover:bg-[#124252]',
  },
  {
    id: 'neon-sunset',
    category: 'neon',
    name: 'Miami Neon Sunset',
    shortName: 'Miami Neon',
    tagline: 'Coral sunset, palms & chrome tide',
    isDark: true,
    swatchPrimary: '#140624',
    swatchSecondary: '#ff6b35',
    swatchAccent: '#00f5d4',
    boardFrameFill: 'rgba(46, 18, 66, 0.36)',
    boardOuterGlow: 'rgba(255, 138, 82, 0.68)',
    tileEvenFill: 'rgba(54, 22, 74, 0.7)',
    tileOddFill: 'rgba(72, 28, 92, 0.7)',
    tileBorderStroke: 'rgba(255, 162, 118, 0.46)',
    hudStripClass:
      'border-orange-400/50 bg-[#160726]/70 shadow-[0_8px_28px_rgba(255,107,53,0.24)]',
    hudDockClass:
      'border-teal-400/50 bg-[#160726]/70 shadow-[0_10px_30px_rgba(0,245,212,0.22)]',
    hudScoreTextClass: 'text-orange-50',
    hudSubTextClass: 'text-orange-300',
    hudTrackBgClass: 'bg-[#301147]',
    hudObjWellClass: 'bg-[#280e3b]',
    hudMovesBoxClass: 'border-orange-400/50 bg-[#2e1140] text-orange-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass:
      'border-orange-400/45 bg-[#240c36]/95 text-orange-100 hover:bg-[#36134f]',
    hudWinBadgeClass:
      'border-amber-400/55 bg-[#2e1238]/95 text-amber-300',
    hudDockUtilClass:
      'border-orange-400/45 bg-[#280f3c] text-orange-300 hover:bg-[#3a1657]',
    hudDockDividerClass: 'bg-orange-400/35',
    titleStatsClass:
      'border-orange-400/50 bg-[#160726]/94 text-orange-100 shadow-[0_6px_22px_rgba(255,107,53,0.22)]',
    titleSecondaryBtnClass:
      'border-orange-400/45 bg-[#220b34]/95 text-orange-50 hover:bg-[#33124d]',
    titleHintClass:
      'text-orange-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]',
    modalCardClass: 'border-orange-400/50 bg-[#170829]',
    modalHeadingClass: 'text-orange-50',
    modalSecondaryBtnClass:
      'border-orange-400/35 bg-[#281040] text-orange-100 hover:bg-[#381759]',
  },
  {
    id: 'neon-circuit',
    category: 'neon',
    name: 'Cobalt Laser Matrix',
    shortName: 'Laser Matrix',
    tagline: 'Electric cobalt & violet laser rays',
    isDark: true,
    swatchPrimary: '#040a1e',
    swatchSecondary: '#38bdf8',
    swatchAccent: '#e879f9',
    boardFrameFill: 'rgba(14, 30, 72, 0.36)',
    boardOuterGlow: 'rgba(86, 212, 255, 0.68)',
    tileEvenFill: 'rgba(20, 42, 92, 0.7)',
    tileOddFill: 'rgba(30, 56, 114, 0.7)',
    tileBorderStroke: 'rgba(125, 220, 255, 0.48)',
    hudStripClass:
      'border-sky-400/50 bg-[#050d26]/70 shadow-[0_8px_28px_rgba(56,189,248,0.24)]',
    hudDockClass:
      'border-fuchsia-400/50 bg-[#050d26]/70 shadow-[0_10px_30px_rgba(232,121,249,0.22)]',
    hudScoreTextClass: 'text-sky-50',
    hudSubTextClass: 'text-sky-300',
    hudTrackBgClass: 'bg-[#102454]',
    hudObjWellClass: 'bg-[#0c1d45]',
    hudMovesBoxClass: 'border-sky-400/50 bg-[#0f224f] text-sky-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass:
      'border-sky-400/45 bg-[#0a193d]/95 text-sky-100 hover:bg-[#11285e]',
    hudWinBadgeClass:
      'border-amber-400/50 bg-[#191642]/95 text-amber-300',
    hudDockUtilClass:
      'border-sky-400/45 bg-[#0d1f4a] text-sky-300 hover:bg-[#15306e]',
    hudDockDividerClass: 'bg-sky-400/35',
    titleStatsClass:
      'border-sky-400/50 bg-[#050d26]/94 text-sky-100 shadow-[0_6px_22px_rgba(56,189,248,0.22)]',
    titleSecondaryBtnClass:
      'border-sky-400/45 bg-[#0a183b]/95 text-sky-50 hover:bg-[#12275c]',
    titleHintClass:
      'text-sky-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.92)]',
    modalCardClass: 'border-sky-400/50 bg-[#060f2b]',
    modalHeadingClass: 'text-sky-50',
    modalSecondaryBtnClass:
      'border-sky-400/35 bg-[#0e1f4d] text-sky-100 hover:bg-[#162f70]',
  },
  {
    id: 'classic',
    category: 'classic',
    name: 'Pastel Rainbow',
    shortName: 'Pastel',
    tagline: 'Iridescent rainbow & pearl glass',
    isDark: false,
    swatchPrimary: '#c084fc',
    swatchSecondary: '#ff8cc6',
    swatchAccent: '#67e8f9',
    boardFrameFill: 'rgba(44, 28, 103, 0.62)',
    boardOuterGlow: 'rgba(255, 228, 250, 0.85)',
    tileEvenFill: 'rgba(66, 40, 150, 0.7)',
    tileOddFill: 'rgba(84, 56, 176, 0.7)',
    tileBorderStroke: 'rgba(218, 208, 255, 0.29)',
    hudStripClass:
      'border-white/95 bg-gradient-to-r from-[#521077]/70 via-[#381282]/70 to-[#102f82]/70 shadow-[0_6px_0_rgba(126,34,206,0.7),0_12px_28px_rgba(126,34,206,0.28)]',
    hudDockClass:
      'border-white/95 bg-gradient-to-r from-[#521077]/70 via-[#381282]/70 to-[#102f82]/70 shadow-[0_6px_0_rgba(126,34,206,0.7),0_14px_30px_rgba(126,34,206,0.34)]',
    hudScoreTextClass: 'text-white [text-shadow:0_1.5px_2px_rgba(88,28,135,0.72)]',
    hudSubTextClass: 'text-purple-50',
    hudTrackBgClass: 'bg-[#581c87]/45',
    hudObjWellClass: 'bg-gradient-to-b from-[#fffdf8] via-[#fdf4ff] to-[#f3e8ff] shadow-[0_2px_6px_rgba(88,28,135,0.34)]',
    hudObjContainerClass:
      'rounded-full border-2 border-white bg-gradient-to-r from-[#db2777] via-[#7e22ce] to-[#0284c7] px-3.5 py-1.5 shadow-[inset_0_2px_7px_rgba(59,7,100,0.42)]',
    hudObjRingColor: '#a855f7',
    hudObjTrackColor: '#f3e8ff',
    hudObjBadgeClass: 'border-purple-200 bg-[#fdf4ff] text-[#6b21a8]',
    hudMovesBoxClass:
      'border-white/95 bg-gradient-to-b from-[#fffef7] to-[#f3e8ff] text-[#6b21a8] shadow-inner',
    hudMovesNumClass: 'text-[#7e22ce]',
    hudPauseBtnClass:
      'rounded-full border-white/95 bg-gradient-to-b from-[#f472b6] via-[#a855f7] to-[#6366f1] text-white shadow-[0_2px_0_#4338ca]',
    hudMascotClass:
      'border-[#fff9eb] bg-gradient-to-b from-[#fdf4ff] via-[#fae8ff] to-[#e0f2fe] shadow-[0_3px_10px_rgba(126,34,206,0.3)]',
    hudFeverBarClass:
      'border-purple-100/95 bg-gradient-to-r from-[#ec4899] via-[#a855f7] to-[#0ea5e9]',
    hudFeverTrackClass: 'bg-[#4c1d95]/50',
    hudDailyBtnClass:
      'border-purple-200 bg-white/95 text-[#6b21a8] hover:bg-purple-50',
    hudDailyReadyBtnClass:
      'border-purple-200 bg-gradient-to-b from-white to-[#f3e8ff] text-[#6b21a8] hover:brightness-105',
    hudWinBadgeClass:
      'border-amber-300 bg-amber-50/96 text-amber-900',
    hudDockUtilClass:
      'border-white/95 bg-gradient-to-b from-[#fdf4ff] to-[#e9d5ff] text-[#6b21a8] hover:brightness-105',
    hudDockBoosterClass:
      'rounded-full border-white/95 bg-gradient-to-b from-[#a78bfa] via-[#c084fc] to-[#ec4899] shadow-[0_3px_0_#7e22ce,0_4px_12px_rgba(126,34,206,0.35)]',
    hudDockDividerClass: 'bg-white/55',
    titleStatsClass:
      'border-purple-200 bg-white/94 text-[#4c1d95] shadow-[0_6px_20px_rgba(126,34,206,0.2)]',
    titleSecondaryBtnClass:
      'border-purple-200 bg-white/95 text-[#4c1d95] hover:bg-purple-50',
    titleHintClass:
      'text-[#3b1259] [text-shadow:0_1px_8px_rgba(255,255,255,0.96),0_0_2px_rgba(255,255,255,0.95)]',
    modalCardClass: 'border-purple-200 bg-[#fdf8ff]',
    modalHeadingClass: 'text-[#4c1d95]',
    modalSecondaryBtnClass:
      'border-purple-200 bg-white text-[#4c1d95] hover:bg-purple-50',
  },
  {
    id: 'sunlit-citrus',
    category: 'classic',
    name: 'Sunlit Citrus',
    shortName: 'Citrus',
    tagline: 'Golden honey & sunny lemon bloom',
    isDark: false,
    swatchPrimary: '#fbbf24',
    swatchSecondary: '#fb923c',
    swatchAccent: '#fef08a',
    boardFrameFill: 'rgba(136, 98, 52, 0.36)',
    boardOuterGlow: 'rgba(255, 248, 210, 0.72)',
    tileEvenFill: 'rgba(118, 86, 48, 0.7)',
    tileOddFill: 'rgba(136, 100, 56, 0.7)',
    tileBorderStroke: 'rgba(255, 255, 255, 0.42)',
    hudStripClass:
      'border-amber-100/95 bg-gradient-to-b from-[#fcd34d]/70 via-[#f59e0b]/70 to-[#ea580c]/70 shadow-[0_6px_0_rgba(194,65,12,0.7),0_10px_24px_rgba(217,119,6,0.3)]',
    hudDockClass:
      'border-amber-100/95 bg-gradient-to-b from-[#fde047]/70 via-[#fb923c]/70 to-[#ea580c]/70 shadow-[0_6px_0_rgba(194,65,12,0.7),0_12px_26px_rgba(217,119,6,0.34)]',
    hudScoreTextClass: 'text-white [text-shadow:0_1.5px_2px_rgba(124,45,18,0.72)]',
    hudSubTextClass: 'text-amber-50',
    hudTrackBgClass: 'bg-[#9a3412]/45',
    hudObjWellClass: 'bg-gradient-to-b from-[#fffbeb] via-[#fef3c7] to-[#fde68a] shadow-[0_2px_6px_rgba(146,64,14,0.34)]',
    hudObjContainerClass:
      'rounded-full border-2 border-amber-100 bg-gradient-to-b from-[#ea580c] to-[#c2410c] px-3 py-1.5 shadow-[inset_0_2px_6px_rgba(124,45,18,0.42)]',
    hudObjRingColor: '#ea580c',
    hudObjTrackColor: '#fef3c7',
    hudObjBadgeClass: 'border-amber-200 bg-[#fffbeb] text-[#9a3412]',
    hudMovesBoxClass:
      'border-amber-100/90 bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] text-amber-800 shadow-inner',
    hudMovesNumClass: 'text-[#b45309]',
    hudPauseBtnClass:
      'rounded-full border-white/90 bg-gradient-to-b from-[#fcd34d] to-[#d97706] text-white shadow-[0_2px_0_#92400e]',
    hudMascotClass:
      'border-[#fffbeb] bg-gradient-to-b from-[#fffbeb] to-[#fde68a] shadow-[0_3px_10px_rgba(180,83,9,0.28)]',
    hudFeverBarClass:
      'border-amber-200/90 bg-gradient-to-b from-[#f59e0b] to-[#c2410c]',
    hudFeverTrackClass: 'bg-[#7c2d12]/50',
    hudDailyBtnClass:
      'border-amber-200 bg-white/95 text-amber-900 hover:bg-amber-50',
    hudDailyReadyBtnClass:
      'border-amber-200 bg-gradient-to-b from-white to-[#fef3c7] text-[#9a3412] hover:brightness-105',
    hudWinBadgeClass:
      'border-amber-300 bg-amber-50/96 text-amber-950',
    hudDockUtilClass:
      'border-white/90 bg-gradient-to-b from-[#fffbeb] to-[#fde68a] text-amber-800 hover:brightness-105',
    hudDockBoosterClass:
      'rounded-full border-white/95 bg-gradient-to-b from-[#fde047] via-[#fb923c] to-[#ea580c] shadow-[0_3px_0_#9a3412,0_4px_10px_rgba(234,88,12,0.35)]',
    hudDockDividerClass: 'bg-white/45',
    titleStatsClass:
      'border-amber-200 bg-white/94 text-amber-950 shadow-[0_6px_20px_rgba(217,119,6,0.2)]',
    titleSecondaryBtnClass:
      'border-amber-200 bg-white/95 text-amber-950 hover:bg-amber-50',
    titleHintClass:
      'text-[#451a03] [text-shadow:0_1px_8px_rgba(255,255,255,0.96),0_0_2px_rgba(255,255,255,0.95)]',
    modalCardClass: 'border-amber-200 bg-[#fffdf5]',
    modalHeadingClass: 'text-amber-950',
    modalSecondaryBtnClass:
      'border-amber-200 bg-white text-amber-900 hover:bg-amber-50',
  },
  {
    id: 'sakura-breeze',
    category: 'classic',
    name: 'Sakura Breeze',
    shortName: 'Sakura',
    tagline: 'Cherry blossoms & berry cream sky',
    isDark: false,
    swatchPrimary: '#fb7185',
    swatchSecondary: '#fbcfe8',
    swatchAccent: '#7dd3fc',
    boardFrameFill: 'rgba(132, 86, 114, 0.36)',
    boardOuterGlow: 'rgba(255, 240, 248, 0.72)',
    tileEvenFill: 'rgba(114, 76, 102, 0.7)',
    tileOddFill: 'rgba(132, 90, 118, 0.7)',
    tileBorderStroke: 'rgba(255, 255, 255, 0.4)',
    hudStripClass:
      'border-rose-100/95 bg-gradient-to-b from-[#fda4af]/70 via-[#fb7185]/70 to-[#e11d48]/70 shadow-[0_6px_0_rgba(190,18,60,0.7),0_10px_24px_rgba(225,29,72,0.3)]',
    hudDockClass:
      'border-rose-100/95 bg-gradient-to-b from-[#fecdd3]/70 via-[#fb7185]/70 to-[#e11d48]/70 shadow-[0_6px_0_rgba(190,18,60,0.7),0_12px_26px_rgba(225,29,72,0.34)]',
    hudScoreTextClass: 'text-white [text-shadow:0_1.5px_2px_rgba(136,19,55,0.72)]',
    hudSubTextClass: 'text-rose-50',
    hudTrackBgClass: 'bg-[#9f1239]/45',
    hudObjWellClass: 'bg-gradient-to-b from-[#fff5fa] via-[#fce7f3] to-[#f9d8eb] shadow-[0_2px_6px_rgba(131,24,67,0.34)]',
    hudObjContainerClass:
      'rounded-full border-2 border-pink-100 bg-gradient-to-b from-[#d9387b] to-[#be185d] px-3 py-1.5 shadow-[inset_0_2px_6px_rgba(88,12,48,0.38)]',
    hudObjRingColor: '#f43f5e',
    hudObjTrackColor: '#fce7f3',
    hudObjBadgeClass: 'border-amber-200 bg-[#fff9eb] text-[#9d174d]',
    hudMovesBoxClass:
      'border-rose-100/90 bg-gradient-to-b from-[#fff1f2] to-[#ffe4e6] text-rose-800 shadow-inner',
    hudMovesNumClass: 'text-[#be123c]',
    hudPauseBtnClass:
      'rounded-full border-white/90 bg-gradient-to-b from-[#fda4af] to-[#e11d48] text-white shadow-[0_2px_0_#9f1239]',
    hudMascotClass:
      'border-[#fff4d6] bg-gradient-to-b from-[#ffe4f0] to-[#ffc2dc] shadow-[0_3px_10px_rgba(190,24,93,0.3)]',
    hudFeverBarClass:
      'border-pink-200/90 bg-gradient-to-b from-[#ec4899] to-[#be185d]',
    hudFeverTrackClass: 'bg-[#831843]/50',
    hudDailyBtnClass:
      'border-rose-200 bg-white/95 text-rose-900 hover:bg-rose-50',
    hudDailyReadyBtnClass:
      'border-pink-200 bg-gradient-to-b from-white to-[#ffe4f0] text-[#be185d] hover:brightness-105',
    hudWinBadgeClass:
      'border-amber-300 bg-amber-50/96 text-amber-900',
    hudDockUtilClass:
      'border-white/90 bg-gradient-to-b from-[#fff1f2] to-[#fecdd3] text-rose-800 hover:brightness-105',
    hudDockBoosterClass:
      'rounded-full border-white/95 bg-gradient-to-b from-[#7dd3fc] via-[#38bdf8] to-[#0284c7] shadow-[0_3px_0_#0369a1,0_4px_10px_rgba(2,132,199,0.35)]',
    hudDockDividerClass: 'bg-white/45',
    titleStatsClass:
      'border-rose-200 bg-white/94 text-rose-950 shadow-[0_6px_20px_rgba(225,29,72,0.18)]',
    titleSecondaryBtnClass:
      'border-rose-200 bg-white/95 text-rose-950 hover:bg-rose-50',
    titleHintClass:
      'text-[#4c0519] [text-shadow:0_1px_8px_rgba(255,255,255,0.96),0_0_2px_rgba(255,255,255,0.95)]',
    modalCardClass: 'border-rose-200 bg-[#fff9fa]',
    modalHeadingClass: 'text-rose-950',
    modalSecondaryBtnClass:
      'border-rose-200 bg-white text-rose-900 hover:bg-rose-50',
  },
  {
    id: 'midnight-velvet',
    category: 'dark',
    name: 'Midnight Velvet',
    shortName: 'Midnight',
    tagline: 'Moonlit sapphire night sky',
    isDark: true,
    swatchPrimary: '#131c3d',
    swatchSecondary: '#2c1545',
    swatchAccent: '#38bdf8',
    boardFrameFill: 'rgba(6, 10, 26, 0.56)',
    boardOuterGlow: 'rgba(125, 211, 252, 0.62)',
    tileEvenFill: 'rgba(17, 24, 48, 0.7)',
    tileOddFill: 'rgba(24, 33, 63, 0.7)',
    tileBorderStroke: 'rgba(125, 211, 252, 0.22)',
    hudStripClass: 'border-indigo-400/35 bg-[#101833]/70 shadow-[0_8px_24px_rgba(2,6,23,0.58)]',
    hudDockClass: 'border-indigo-400/35 bg-[#101833]/70 shadow-[0_10px_28px_rgba(2,6,23,0.65)]',
    hudScoreTextClass: 'text-slate-100',
    hudSubTextClass: 'text-indigo-300',
    hudTrackBgClass: 'bg-indigo-950',
    hudObjWellClass: 'bg-[#1a254d]',
    hudMovesBoxClass: 'border-sky-400/35 bg-[#19244a] text-sky-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass: 'border-indigo-400/35 bg-[#152044]/95 text-indigo-100 hover:bg-[#1e2d5c]',
    hudWinBadgeClass: 'border-amber-400/40 bg-[#241c38]/95 text-amber-300',
    hudDockUtilClass: 'border-indigo-400/30 bg-[#1a264d] text-sky-300 hover:bg-[#243466]',
    hudDockDividerClass: 'bg-indigo-400/30',
    titleStatsClass: 'border-indigo-400/35 bg-[#101833]/92 text-indigo-100',
    titleSecondaryBtnClass: 'border-indigo-400/35 bg-[#141f42]/95 text-slate-100 hover:bg-[#1c2b59]',
    titleHintClass: 'text-indigo-100/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]',
    modalCardClass: 'border-indigo-400/40 bg-[#111936]',
    modalHeadingClass: 'text-white',
    modalSecondaryBtnClass: 'border-indigo-400/30 bg-[#1a254a] text-indigo-100 hover:bg-[#233261]',
  },
  {
    id: 'obsidian-cocoa',
    category: 'dark',
    name: 'Obsidian Cocoa',
    shortName: 'Cocoa',
    tagline: 'Gilded dark truffle lounge',
    isDark: true,
    swatchPrimary: '#24120c',
    swatchSecondary: '#431f10',
    swatchAccent: '#f59e0b',
    boardFrameFill: 'rgba(16, 8, 5, 0.58)',
    boardOuterGlow: 'rgba(251, 191, 36, 0.62)',
    tileEvenFill: 'rgba(31, 17, 12, 0.7)',
    tileOddFill: 'rgba(42, 23, 16, 0.7)',
    tileBorderStroke: 'rgba(251, 191, 36, 0.24)',
    hudStripClass: 'border-amber-500/35 bg-[#1e100b]/70 shadow-[0_8px_24px_rgba(12,4,2,0.62)]',
    hudDockClass: 'border-amber-500/35 bg-[#1e100b]/70 shadow-[0_10px_28px_rgba(12,4,2,0.68)]',
    hudScoreTextClass: 'text-amber-50',
    hudSubTextClass: 'text-amber-300/80',
    hudTrackBgClass: 'bg-[#361c14]',
    hudObjWellClass: 'bg-[#2e1811]',
    hudMovesBoxClass: 'border-amber-500/35 bg-[#2d1710] text-amber-300',
    hudMovesNumClass: 'text-amber-50',
    hudDailyBtnClass: 'border-amber-500/35 bg-[#29150e]/95 text-amber-100 hover:bg-[#3a1f15]',
    hudWinBadgeClass: 'border-amber-400/45 bg-[#331a0d]/95 text-amber-300',
    hudDockUtilClass: 'border-amber-500/30 bg-[#2d1810] text-amber-300 hover:bg-[#3e2217]',
    hudDockDividerClass: 'bg-amber-500/30',
    titleStatsClass: 'border-amber-500/35 bg-[#1e100b]/92 text-amber-100',
    titleSecondaryBtnClass: 'border-amber-500/35 bg-[#28150e]/95 text-amber-50 hover:bg-[#381e14]',
    titleHintClass: 'text-amber-100/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.88)]',
    modalCardClass: 'border-amber-500/40 bg-[#1e100b]',
    modalHeadingClass: 'text-amber-50',
    modalSecondaryBtnClass: 'border-amber-500/30 bg-[#2d1811] text-amber-100 hover:bg-[#3e2218]',
  },
  {
    id: 'nebula-prism',
    category: 'dark',
    name: 'Nebula Prism',
    shortName: 'Nebula',
    tagline: 'Cosmic aurora galaxy',
    isDark: true,
    swatchPrimary: '#1a0b38',
    swatchSecondary: '#0b1b3a',
    swatchAccent: '#e879f9',
    boardFrameFill: 'rgba(10, 6, 26, 0.56)',
    boardOuterGlow: 'rgba(232, 121, 249, 0.62)',
    tileEvenFill: 'rgba(24, 14, 48, 0.7)',
    tileOddFill: 'rgba(34, 20, 64, 0.7)',
    tileBorderStroke: 'rgba(232, 121, 249, 0.24)',
    hudStripClass: 'border-fuchsia-400/35 bg-[#140b2b]/70 shadow-[0_8px_24px_rgba(8,3,22,0.62)]',
    hudDockClass: 'border-fuchsia-400/35 bg-[#140b2b]/70 shadow-[0_10px_28px_rgba(8,3,22,0.68)]',
    hudScoreTextClass: 'text-fuchsia-50',
    hudSubTextClass: 'text-fuchsia-300/85',
    hudTrackBgClass: 'bg-[#2a1554]',
    hudObjWellClass: 'bg-[#231247]',
    hudMovesBoxClass: 'border-fuchsia-400/35 bg-[#231247] text-fuchsia-300',
    hudMovesNumClass: 'text-white',
    hudDailyBtnClass: 'border-fuchsia-400/35 bg-[#1e103d]/95 text-fuchsia-100 hover:bg-[#2b1757]',
    hudWinBadgeClass: 'border-amber-400/45 bg-[#261442]/95 text-amber-300',
    hudDockUtilClass: 'border-fuchsia-400/30 bg-[#241347] text-fuchsia-300 hover:bg-[#321b63]',
    hudDockDividerClass: 'bg-fuchsia-400/30',
    titleStatsClass: 'border-fuchsia-400/35 bg-[#140b2b]/92 text-fuchsia-100',
    titleSecondaryBtnClass: 'border-fuchsia-400/35 bg-[#1d103b]/95 text-fuchsia-50 hover:bg-[#291752]',
    titleHintClass: 'text-fuchsia-100/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.88)]',
    modalCardClass: 'border-fuchsia-400/40 bg-[#140b2b]',
    modalHeadingClass: 'text-fuchsia-50',
    modalSecondaryBtnClass: 'border-fuchsia-400/30 bg-[#221245] text-fuchsia-100 hover:bg-[#301a5e]',
  },
];

export const DEFAULT_VISUAL_THEME: VisualThemeId = 'classic';

export function isValidVisualThemeId(value: unknown): value is VisualThemeId {
  return VISUAL_THEMES.some((t) => t.id === value);
}

export function getVisualTheme(id: VisualThemeId): VisualThemeSpec {
  return VISUAL_THEMES.find((t) => t.id === id) ?? VISUAL_THEMES[0];
}

export function getThemesByCategory(
  category: VisualThemeCategory | 'all',
): VisualThemeSpec[] {
  if (category === 'all') return VISUAL_THEMES;
  return VISUAL_THEMES.filter((t) => t.category === category);
}

export function cycleVisualTheme(current: VisualThemeId): VisualThemeId {
  const idx = VISUAL_THEMES.findIndex((t) => t.id === current);
  return VISUAL_THEMES[(idx + 1) % VISUAL_THEMES.length].id;
}
