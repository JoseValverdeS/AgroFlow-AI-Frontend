import type { ThemeTypography } from '@/types/theme';

/**
 * fontFamily a nivel de theme, no de variante. Mantener en undefined para
 * usar el sistema (SF Pro / Roboto) y conservar compatibilidad con Expo Go
 * sin cargar fuentes en bootstrap. Cuando se incorpore @expo-google-fonts/inter
 * sustituir por 'Inter_400Regular' / etc. y ampliar este archivo con weights.
 */
export const fontFamily: string | undefined = undefined;

export const typography: ThemeTypography = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  title1: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  title2: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  title3: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '400',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  bodyEmphasis: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  callout: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '400',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  footnote: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
    fontVariant: ['tabular-nums'],
    allowFontScaling: true,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    allowFontScaling: false,
  },
  metric: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    allowFontScaling: false,
  },
};
