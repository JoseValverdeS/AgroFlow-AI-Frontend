import type { CropType } from '@/types';

/**
 * Paleta visual por tipo de cultivo. Define color de "tierra" (fill suave),
 * color de planta (puntos) y un acento para el chip/etiqueta. Está pensada
 * para combinar con el theme verde profundo de AgroFlow sin chocar.
 *
 * Los colores son fijos (no cambian entre light/dark) porque queremos que
 * el cultivo sea reconocible siempre. El contraste se mantiene gracias a
 * los tonos saturados pero no neon.
 */

export interface CropPaletteEntry {
  /** Etiqueta legible en español. */
  label: string;
  /** Emoji o glyph para listas compactas. */
  glyph: string;
  /** Tinte de fondo (parcela/chip). Debe ser legible sobre canvas. */
  surface: string;
  /** Color del punto de planta en el SVG. */
  plant: string;
  /** Color de acento (texto sobre surface, badges). */
  accent: string;
}

export const CROP_PALETTE: Record<CropType, CropPaletteEntry> = {
  tomato: {
    label: 'Tomate',
    glyph: '🍅',
    surface: '#F8E0DA',
    plant: '#C0392B',
    accent: '#7E2018',
  },
  lettuce: {
    label: 'Lechuga',
    glyph: '🥬',
    surface: '#E2EED3',
    plant: '#5B8B33',
    accent: '#2F5421',
  },
  strawberry: {
    label: 'Fresa',
    glyph: '🍓',
    surface: '#F8D7E0',
    plant: '#D14070',
    accent: '#7A1F3D',
  },
  corn: {
    label: 'Maíz',
    glyph: '🌽',
    surface: '#F4E5B6',
    plant: '#D7A11A',
    accent: '#6E5108',
  },
  coffee: {
    label: 'Café',
    glyph: '☕',
    surface: '#E5D8C8',
    plant: '#6B4423',
    accent: '#3F2410',
  },
  banana: {
    label: 'Banano',
    glyph: '🍌',
    surface: '#F5EBC0',
    plant: '#C7A22A',
    accent: '#6F580E',
  },
  pepper: {
    label: 'Chile',
    glyph: '🌶️',
    surface: '#F6D7D2',
    plant: '#A82D1F',
    accent: '#591710',
  },
  avocado: {
    label: 'Aguacate',
    glyph: '🥑',
    surface: '#DDE7C0',
    plant: '#4A6D2C',
    accent: '#27411A',
  },
  other: {
    label: 'Otro',
    glyph: '🌱',
    surface: '#E5E2D8',
    plant: '#5B6E64',
    accent: '#2D3833',
  },
};

export function paletteFor(crop: CropType): CropPaletteEntry {
  return CROP_PALETTE[crop] ?? CROP_PALETTE.other;
}
