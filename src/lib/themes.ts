import type { CSSProperties } from 'react';
import type { ThemeId } from '../types';

export interface Theme {
  id: ThemeId;
  name: string;
  description: string;
  light: boolean;
  /** CSS background of the whole app */
  bg: string;
  /** WebGL fog / far colour */
  fog: string;
  gridCell: string;
  gridSection: string;
  sparkle: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  text: string;
  muted: string;
  faint: string;
  accent: string;
  accent2: string;
  panel: string;
  panelBorder: string;
  palette: string[];
}

export const THEMES: Record<ThemeId, Theme> = {
  nebula: {
    id: 'nebula',
    name: 'Nebula',
    description: 'Indaco profondo, luci fredde',
    light: false,
    bg: `radial-gradient(75% 60% at 12% 4%, rgba(56,189,248,0.16), transparent 62%),
         radial-gradient(60% 55% at 88% 8%, rgba(167,139,250,0.18), transparent 64%),
         radial-gradient(80% 70% at 55% 108%, rgba(244,114,182,0.10), transparent 62%),
         linear-gradient(180deg, #080d1b 0%, #050810 100%)`,
    fog: '#060a14',
    gridCell: 'rgba(99,130,190,0.16)',
    gridSection: 'rgba(125,165,235,0.30)',
    sparkle: '#a9c8ff',
    cardBg: 'rgba(14,21,39,0.80)',
    cardBorder: 'rgba(255,255,255,0.10)',
    cardShadow: '0 20px 44px rgba(0,0,0,0.48)',
    text: '#eaeefc',
    muted: '#9aa8c9',
    faint: '#68789b',
    accent: '#67e8f9',
    accent2: '#a78bfa',
    panel: 'rgba(10,16,31,0.74)',
    panelBorder: 'rgba(255,255,255,0.08)',
    palette: ['#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#34d399', '#fb7185', '#818cf8', '#2dd4bf'],
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora',
    description: 'Verdi boreali e teal',
    light: false,
    bg: `radial-gradient(70% 60% at 10% 0%, rgba(45,212,191,0.16), transparent 60%),
         radial-gradient(60% 55% at 92% 10%, rgba(163,230,53,0.12), transparent 62%),
         radial-gradient(80% 70% at 50% 110%, rgba(56,189,248,0.10), transparent 60%),
         linear-gradient(180deg, #06110f 0%, #040a09 100%)`,
    fog: '#04100d',
    gridCell: 'rgba(78,160,140,0.16)',
    gridSection: 'rgba(94,234,212,0.26)',
    sparkle: '#9df5df',
    cardBg: 'rgba(8,25,23,0.82)',
    cardBorder: 'rgba(255,255,255,0.09)',
    cardShadow: '0 20px 44px rgba(0,0,0,0.5)',
    text: '#e9fbf5',
    muted: '#95b9ae',
    faint: '#62867b',
    accent: '#5eead4',
    accent2: '#a3e635',
    panel: 'rgba(5,20,18,0.74)',
    panelBorder: 'rgba(255,255,255,0.08)',
    palette: ['#2dd4bf', '#a3e635', '#38bdf8', '#818cf8', '#facc15', '#34d399', '#22d3ee', '#c084fc'],
  },
  ember: {
    id: 'ember',
    name: 'Ember',
    description: 'Ambre calde e rosa',
    light: false,
    bg: `radial-gradient(70% 60% at 10% 0%, rgba(251,146,60,0.17), transparent 60%),
         radial-gradient(60% 55% at 90% 8%, rgba(244,63,94,0.15), transparent 62%),
         radial-gradient(80% 70% at 50% 110%, rgba(251,191,36,0.09), transparent 60%),
         linear-gradient(180deg, #170b08 0%, #0b0504 100%)`,
    fog: '#120806',
    gridCell: 'rgba(190,120,90,0.16)',
    gridSection: 'rgba(251,146,60,0.24)',
    sparkle: '#ffc49b',
    cardBg: 'rgba(31,15,12,0.82)',
    cardBorder: 'rgba(255,255,255,0.09)',
    cardShadow: '0 20px 44px rgba(0,0,0,0.5)',
    text: '#fff3ea',
    muted: '#c6a598',
    faint: '#8f6d60',
    accent: '#fb923c',
    accent2: '#f43f5e',
    panel: 'rgba(26,12,9,0.76)',
    panelBorder: 'rgba(255,255,255,0.08)',
    palette: ['#fb923c', '#f87171', '#fbbf24', '#f472b6', '#facc15', '#fb7185', '#fdba74', '#e879f9'],
  },
  daylight: {
    id: 'daylight',
    name: 'Daylight',
    description: 'Chiaro, pulito, leggibile',
    light: true,
    bg: `radial-gradient(70% 60% at 12% 0%, rgba(79,70,229,0.10), transparent 60%),
         radial-gradient(60% 55% at 90% 6%, rgba(8,145,178,0.10), transparent 62%),
         radial-gradient(70% 60% at 50% 110%, rgba(219,39,119,0.06), transparent 60%),
         linear-gradient(180deg, #f7f9ff 0%, #e9eef8 100%)`,
    fog: '#eef2fa',
    gridCell: 'rgba(70,90,130,0.14)',
    gridSection: 'rgba(60,80,125,0.24)',
    sparkle: '#7c8db5',
    cardBg: 'rgba(255,255,255,0.93)',
    cardBorder: 'rgba(23,32,58,0.09)',
    cardShadow: '0 16px 34px rgba(30,41,70,0.14)',
    text: '#17203a',
    muted: '#5c6a86',
    faint: '#8b97ad',
    accent: '#4f46e5',
    accent2: '#0891b2',
    panel: 'rgba(255,255,255,0.80)',
    panelBorder: 'rgba(23,32,58,0.09)',
    palette: ['#4f46e5', '#0891b2', '#db2777', '#d97706', '#059669', '#2563eb', '#7c3aed', '#dc2626'],
  },
};

export const THEME_LIST = Object.values(THEMES);

export function getTheme(id: ThemeId): Theme {
  return THEMES[id] ?? THEMES.nebula;
}

export function themeCssVars(theme: Theme): CSSProperties {
  return {
    '--bg': theme.bg,
    '--text': theme.text,
    '--muted': theme.muted,
    '--faint': theme.faint,
    '--accent': theme.accent,
    '--accent-2': theme.accent2,
    '--panel': theme.panel,
    '--panel-border': theme.panelBorder,
    '--card-bg': theme.cardBg,
    '--card-border': theme.cardBorder,
    '--card-shadow': theme.cardShadow,
    '--grid-cell': theme.gridCell,
    '--grid-section': theme.gridSection,
  } as CSSProperties;
}
