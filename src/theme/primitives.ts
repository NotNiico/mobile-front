import type { ViewStyle } from 'react-native';

export const common = {
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const forest = {
  100: '#D7FFF1',
  200: '#AAFCB8',
  400: '#8CD790',
  500: '#77AF9C',
  700: '#4A7566',
  800: '#285943',
  900: '#1B3E2E',
} as const;

export const slate = {
  50: '#F8FAFC',
  100: '#F1F5F9',
  200: '#E2E8F0',
  300: '#CBD5E1',
  400: '#94A3B8',
  500: '#64748B',
  600: '#475569',
  900: '#0F172A',
} as const;

export const navy = {
  50: '#E2EAF4',
  300: '#8BA7C0',
  500: '#4A6580',
  600: '#2A4560',
  700: '#1E3347',
  750: '#1A2F42',
  800: '#122032',
  900: '#0D1B2A',
} as const;

export const status = {
  successOnLight: '#15803D',
  successOnDark: '#4ADE80',
  warningOnLight: '#B45309',
  warningOnDark: '#FBBF24',
  errorOnLight: '#C53030',
  errorOnDark: '#F87171',
} as const;

export const gradients = {
  brandVertical: [forest[800], forest[900]] as const,
  logo: [forest[700], forest[900]] as const,
};

type Shadow = Pick<ViewStyle, 'shadowColor' | 'shadowOpacity' | 'shadowRadius' | 'shadowOffset' | 'elevation'>;

export const shadows = {
  none: {
    shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 }, elevation: 0,
  },
  card: {
    shadowColor: slate[900], shadowOpacity: 0.06, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  elevated: {
    shadowColor: slate[900], shadowOpacity: 0.1, shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 }, elevation: 4,
  },
  button: {
    shadowColor: forest[900], shadowOpacity: 0.25, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  logo: {
    shadowColor: forest[900], shadowOpacity: 0.5, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
} satisfies Record<string, Shadow>;
