import type { TextStyle } from 'react-native';
import type { Theme, ThemeMode, TextStyleToken } from '@/types/theme';
import { darkColors, lightColors } from './colors';
import { radius } from './radius';
import { spacing } from './spacing';
import { fontFamily, typography } from './typography';

/**
 * Convierte un TextStyleToken (incluye `allowFontScaling`, que es una prop
 * de <Text>) en un TextStyle puro válido para `style={...}`.
 * `allowFontScaling` debe pasarse como prop, separado del style.
 */
export function textStyle(token: TextStyleToken): TextStyle {
  return {
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    fontWeight: token.fontWeight,
    letterSpacing: token.letterSpacing,
    fontVariant: token.fontVariant ? [...token.fontVariant] : undefined,
  };
}

export const lightTheme: Theme = {
  mode: 'light',
  colors: lightColors,
  spacing,
  radius,
  typography,
  fontFamily,
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: darkColors,
  spacing,
  radius,
  typography,
  fontFamily,
};

export function getTheme(mode: ThemeMode): Theme {
  return mode === 'dark' ? darkTheme : lightTheme;
}

export { darkColors, lightColors } from './colors';
export { radius } from './radius';
export { spacing, MIN_TOUCH_TARGET } from './spacing';
export { fontFamily, typography } from './typography';
export type {
  Theme,
  ThemeColors,
  ThemeMode,
  ThemeRadius,
  ThemeSpacing,
  ThemeTypography,
  TextVariant,
  TextStyleToken,
  StatusColorPair,
  SpacingToken,
  RadiusToken,
} from '@/types/theme';
