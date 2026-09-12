import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from '@react-navigation/native';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import type { Theme } from './index';

export function navigationTheme(t: Theme): NavigationTheme {
  const base = t.isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: t.colors.primary,
      background: t.colors.background,
      card: t.colors.surface,
      text: t.colors.text,
      border: t.colors.divider,
      notification: t.colors.error,
    },
    fonts: {
      regular: { fontFamily: t.fonts.regular, fontWeight: '400' },
      medium: { fontFamily: t.fonts.medium, fontWeight: '500' },
      bold: { fontFamily: t.fonts.bold, fontWeight: '700' },
      heavy: { fontFamily: t.fonts.bold, fontWeight: '800' },
    },
  };
}

export function stackScreenOptions(t: Theme): NativeStackNavigationOptions {
  return {
    headerStyle: { backgroundColor: t.colors.surface },
    headerShadowVisible: false,
    headerTintColor: t.colors.primary,
    headerTitleStyle: { fontFamily: t.fonts.semibold, fontSize: 17, color: t.colors.text },
    headerBackTitleStyle: { fontFamily: t.fonts.regular },
  };
}
