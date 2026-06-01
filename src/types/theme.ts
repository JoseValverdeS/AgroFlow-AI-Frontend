export type ThemeMode = 'light' | 'dark';

export type SpacingToken =
  | 'space0'
  | 'space1'
  | 'space2'
  | 'space3'
  | 'space4'
  | 'space5'
  | 'space6'
  | 'space7'
  | 'space8';

export type ThemeSpacing = Record<SpacingToken, number>;

export type RadiusToken = 'none' | 'sm' | 'md' | 'lg' | 'pill';

export type ThemeRadius = Record<RadiusToken, number>;

export type TextVariant =
  | 'display'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'body'
  | 'bodyEmphasis'
  | 'callout'
  | 'footnote'
  | 'caption'
  | 'metric';

export type FontWeight =
  | '400'
  | '500'
  | '600'
  | '700';

export interface TextStyleToken {
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
  letterSpacing?: number;
  fontVariant?: ReadonlyArray<'tabular-nums'>;
  /** Si false, NO se escala con Dynamic Type (caption, metric). */
  allowFontScaling: boolean;
}

export type ThemeTypography = Record<TextVariant, TextStyleToken>;

export interface StatusColorPair {
  /** Color de tinta (icono / borde / texto sobre canvas). */
  base: string;
  /** Fondo tinted (banner, badge surface). */
  surface: string;
  /** Texto/icono sobre `surface`. */
  on: string;
}

export interface ThemeColors {
  bg: {
    canvas: string;
    surface: string;
    surfaceRaised: string;
    muted: string;
  };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    inverse: string;
  };
  border: {
    subtle: string;
    strong: string;
  };
  brand: {
    primary: string;
    onPrimary: string;
  };
  status: {
    success: StatusColorPair;
    warning: StatusColorPair;
    danger: StatusColorPair;
    info: StatusColorPair;
    offline: StatusColorPair;
  };
  /** Paleta categórica para charts/mapas, daltónica-segura. */
  data: readonly [string, string, string, string, string, string];
}

export interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
  typography: ThemeTypography;
  fontFamily: string | undefined;
}
