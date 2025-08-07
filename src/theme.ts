// src/theme.ts
import { ColorSchemeName } from 'react-native';

// Material Design 3 inspired palettes and tokens
export const lightColors = {
  primary: '#6200EE',
  primaryContainer: '#EADDFF',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#21005D',

  secondary: '#625B71',
  secondaryContainer: '#E8DEF8',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#1D192B',

  background: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceVariant: '#F3EDF7',
  onSurface: 'rgba(0,0,0,0.87)',
  onSurfaceVariant: 'rgba(0,0,0,0.6)',

  outline: 'rgba(0,0,0,0.12)',
  error: '#B00020',
  success: '#1AAE9F',
  warning: '#F9A825',
};

export const darkColors = {
  primary: '#BB86FC',
  primaryContainer: '#4F378B',
  onPrimary: '#381E72',
  onPrimaryContainer: '#EADDFF',

  secondary: '#CCC2DC',
  secondaryContainer: '#4A4458',
  onSecondary: '#332D41',
  onSecondaryContainer: '#E8DEF8',

  background: '#121212',
  surface: '#1E1E1E',
  surfaceVariant: '#1D1B20',
  onSurface: 'rgba(255,255,255,0.87)',
  onSurfaceVariant: 'rgba(255,255,255,0.6)',

  outline: 'rgba(255,255,255,0.12)',
  error: '#CF6679',
  success: '#4CC9B0',
  warning: '#FFD54F',
};

export type ThemeColors = typeof lightColors;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
} as const;

// Basic elevation tokens (RN: elevation for Android, shadow for iOS)
export const elevation = {
  level0: { elevation: 0, shadowColor: '#00000000' },
  level1: { elevation: 1, shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3 },
  level2: { elevation: 2, shadowColor: '#000', shadowOpacity: 0.12, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6 },
  level3: { elevation: 4, shadowColor: '#000', shadowOpacity: 0.16, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8 },
  level4: { elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowOffset: { width: 0, height: 8 }, shadowRadius: 16 },
} as const;

export const typography = {
  title: { fontSize: 20, fontWeight: '700' as const },
  headline: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
} as const;

export type Theme = {
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  elevation: typeof elevation;
  typography: typeof typography;
  scheme: ColorSchemeName;
};

export const buildTheme = (scheme: ColorSchemeName): Theme => {
  const isDark = scheme === 'dark';
  return {
    colors: isDark ? darkColors : lightColors,
    spacing,
    radius,
    elevation,
    typography,
    scheme,
  };
};

// Minimal theme hook/provider without external libs
import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

const ThemeContext = createContext<Theme | null>(null);

type ThemeProviderProps = {
  children?: React.ReactNode;
  forceScheme?: ColorSchemeName;
};

export function ThemeProvider({ children, forceScheme }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const scheme = forceScheme ?? systemScheme ?? 'light';
  const value = useMemo(() => buildTheme(scheme), [scheme]);
  // Avoid JSX in a .ts file: use React.createElement to render the provider
  return React.createElement(ThemeContext.Provider, { value }, children as any);
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
