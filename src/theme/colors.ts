import type { ThemeColors } from '@/types/theme';

/**
 * Tokens de color light/dark.
 *
 * Reglas:
 *  - Ningún componente debe importar hex directos: siempre via theme.colors.*
 *  - brand.primary es PROVISIONAL hasta que branding cierre. Verde profundo
 *    desaturado tipo "verde pino mojado" como placeholder.
 *  - Light usa fondo hueso, no blanco puro (reduce glare al sol).
 *  - Dark usa negro carbón #0B0F0E como canvas, grafito como surface.
 *  - Status: rojo terracota, no rojo puro. Cada uno con base/surface/on.
 */

export const lightColors: ThemeColors = {
  bg: {
    canvas: '#F7F5EE',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    muted: '#EFECE2',
  },
  text: {
    primary: '#0E1311',
    secondary: '#4A5450',
    tertiary: '#8A938E',
    inverse: '#F7F5EE',
  },
  border: {
    subtle: '#E5E2D8',
    strong: '#B9B5A6',
  },
  brand: {
    primary: '#2F5D3A',
    onPrimary: '#F7F5EE',
  },
  status: {
    success: {
      base: '#4F8B3B',
      surface: '#E6F0DD',
      on: '#2C5421',
    },
    warning: {
      base: '#C77A0E',
      surface: '#F8E9CE',
      on: '#6E430A',
    },
    danger: {
      base: '#B5432A',
      surface: '#F5DDD5',
      on: '#5E2114',
    },
    info: {
      base: '#2C6E91',
      surface: '#D9E8F0',
      on: '#173A4D',
    },
    offline: {
      base: '#6B7A85',
      surface: '#E1E5E9',
      on: '#2F3940',
    },
  },
  data: ['#2C6E91', '#C77A0E', '#4F8B3B', '#8A4F8B', '#B5432A', '#2A8784'],
};

export const darkColors: ThemeColors = {
  bg: {
    canvas: '#0B0F0E',
    surface: '#161B19',
    surfaceRaised: '#1F2624',
    muted: '#101413',
  },
  text: {
    primary: '#E8EBE7',
    secondary: '#A8B0AC',
    tertiary: '#6F7773',
    inverse: '#0E1311',
  },
  border: {
    subtle: '#232826',
    strong: '#3E4541',
  },
  brand: {
    primary: '#4A8B5C',
    onPrimary: '#0E1311',
  },
  status: {
    success: {
      base: '#6FB04E',
      surface: '#1E2D1A',
      on: '#C8E2B6',
    },
    warning: {
      base: '#E09A35',
      surface: '#332512',
      on: '#F2D9A9',
    },
    danger: {
      base: '#D9613E',
      surface: '#331813',
      on: '#F2C2B3',
    },
    info: {
      base: '#5BA0C2',
      surface: '#142732',
      on: '#BCDCEB',
    },
    offline: {
      base: '#8B98A2',
      surface: '#1A1F23',
      on: '#C8CFD4',
    },
  },
  data: ['#5BA0C2', '#E09A35', '#6FB04E', '#B07AB0', '#D9613E', '#4FB0AE'],
};
