import { Platform, StyleSheet } from 'react-native';

/**
 * Concert-Go Warm Editorial Design Tokens ("Coklat Krem-an")
 * Selaras 100% dengan web concert-go-fe/app/globals.css
 */
export const Palette = {
  // Surfaces
  bgPrimary: '#FAF6F0',
  bgSecondary: '#F3ECE1',
  bgCard: '#FFFDF9',
  bgMuted: '#E7DDD0',
  bgSoft: '#F6EFE1',

  // Primary Ink
  espresso: '#2A1C14',
  espressoMid: '#3E271B',
  cocoa: '#4A3426',
  mocha: '#7A5E4B',
  latte: '#A58B76',

  // Accents
  caramel: '#B87A4B',
  terracotta: '#9A5530',
  gold: '#D4A977',
  goldSoft: 'rgba(212, 169, 119, 0.18)',
  goldBorder: 'rgba(212, 169, 119, 0.42)',

  // Semantic Status
  sage: '#5A6E4C',
  sageBg: '#EBF0E6',
  lowText: '#9A5530',
  lowBg: '#F7E8DE',
  vipText: '#8A5126',
  vipBg: '#F4E7D5',
  danger: '#B42318',
  dangerBg: '#FEECEB',

  // Borders & Pure Neutrals
  borderSubtle: 'rgba(42, 28, 20, 0.11)',
  borderStrong: 'rgba(42, 28, 20, 0.22)',
  white: '#FFFFFF',
  black: '#111111',
  overlayDark: 'rgba(42, 28, 20, 0.62)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 9999,
} as const;

export const Fonts = Platform.select({
  ios: {
    serif: 'Georgia',
    sans: 'System',
    mono: 'Menlo',
  },
  android: {
    serif: 'serif',
    sans: 'sans-serif',
    mono: 'monospace',
  },
  default: {
    serif: 'Georgia, serif',
    sans: 'system-ui, -apple-system, sans-serif',
    mono: 'monospace',
  },
});

export const Shadows = StyleSheet.create({
  sm: {
    shadowColor: Palette.espresso,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  md: {
    shadowColor: Palette.espresso,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.09,
    shadowRadius: 18,
    elevation: 4,
  },
  lg: {
    shadowColor: Palette.espresso,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.15,
    shadowRadius: 28,
    elevation: 8,
  },
});

// Compatibility export if any Expo template hook references Colors
export const Colors = {
  light: {
    text: Palette.espresso,
    background: Palette.bgPrimary,
    backgroundElement: Palette.bgSecondary,
    backgroundSelected: Palette.bgMuted,
    textSecondary: Palette.mocha,
  },
  dark: {
    text: Palette.espresso,
    background: Palette.bgPrimary,
    backgroundElement: Palette.bgSecondary,
    backgroundSelected: Palette.bgMuted,
    textSecondary: Palette.mocha,
  },
};
