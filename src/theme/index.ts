import type { TextStyle, ViewStyle } from 'react-native';
import { common, forest, gradients, navy, shadows, slate, status } from './primitives';

export type ThemeMode = 'light' | 'dark';

export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
} as const;

export type FontWeight = keyof typeof fonts;

function surfaces(isLight: boolean) {
  return isLight
    ? {
        background: slate[50],
        surface: common.white,
        surfaceAlt: slate[100],
        text: slate[900],
        textSecondary: slate[600],
        textMuted: slate[400],
        divider: slate[200],
        border: slate[300],
        brandMain: forest[800],
        brandLight: forest[500],
        brandDark: forest[900],
        brandOn: common.white,
        brandMuted: forest[700],
        success: status.successOnLight,
        warning: status.warningOnLight,
        error: status.errorOnLight,
        shadowCard: shadows.card,
        shadowElevated: shadows.elevated,
        shadowButton: shadows.button,
      }
    : {
        background: navy[900],
        surface: navy[800],
        surfaceAlt: navy[750],
        text: navy[50],
        textSecondary: navy[300],
        textMuted: navy[500],
        divider: navy[700],
        border: navy[600],
        brandMain: forest[400],
        brandLight: forest[200],
        brandDark: forest[500],
        brandOn: forest[900],
        brandMuted: forest[500],
        success: status.successOnDark,
        warning: status.warningOnDark,
        error: status.errorOnDark,
        shadowCard: shadows.none,
        shadowElevated: shadows.none,
        shadowButton: shadows.none,
      };
}

const typography = {
  h1: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  h3: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodySm: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 15, letterSpacing: 1, textTransform: 'uppercase' },
  button: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
  buttonSm: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

const radii = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;
const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export interface Theme {
  mode: ThemeMode;
  isDark: boolean;
  colors: {
    background: string;
    surface: string;
    surfaceAlt: string;
    overlay: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    onPrimary: string;
    onGradient: string;
    border: string;
    divider: string;
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
  };
  gradients: { brand: readonly [string, string]; logo: readonly [string, string] };
  typography: typeof typography;
  fonts: typeof fonts;
  radii: typeof radii;
  spacing: typeof spacing;
  shadows: { card: ViewStyle; elevated: ViewStyle; button: ViewStyle; logo: ViewStyle };
}

export type ThemeColor = keyof Theme['colors'];

export function buildTheme(mode: ThemeMode): Theme {
  const isDark = mode === 'dark';
  const s = surfaces(!isDark);

  return {
    mode,
    isDark,
    colors: {
      background: s.background,
      surface: s.surface,
      surfaceAlt: s.surfaceAlt,
      overlay: alpha(common.black, 0.45),
      text: s.text,
      textSecondary: s.textSecondary,
      textMuted: s.textMuted,
      onPrimary: s.brandOn,
      onGradient: common.white,
      border: s.border,
      divider: s.divider,
      primary: s.brandMain,
      primaryLight: s.brandLight,
      primaryDark: s.brandDark,
      secondary: s.brandMuted,
      success: s.success,
      warning: s.warning,
      error: s.error,
    },
    gradients: { brand: gradients.brandVertical, logo: gradients.logo },
    typography,
    fonts,
    radii,
    spacing,
    shadows: {
      card: s.shadowCard,
      elevated: s.shadowElevated,
      button: s.shadowButton,
      logo: shadows.logo,
    },
  };
}

export function alpha(hex: string, opacity: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full.slice(0, 6), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${opacity})`;
}
