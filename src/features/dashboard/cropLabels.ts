import type { CropType } from '@/types';

/**
 * Etiquetas e iconos legibles para cada CropType. Centralizado acá para
 * compartir entre dashboard, alerts y selectores. Mantener corto: el icono
 * es un emoji-stand-in hasta que se incorpore expo-symbols.
 */

const CROP_NAMES: Record<CropType, string> = {
  tomato: 'Tomate',
  lettuce: 'Lechuga',
  strawberry: 'Fresa',
  corn: 'Maíz',
  coffee: 'Café',
  banana: 'Banano',
  pepper: 'Chile',
  avocado: 'Aguacate',
  other: 'Otro',
};

const CROP_GLYPHS: Record<CropType, string> = {
  tomato: '🍅',
  lettuce: '🥬',
  strawberry: '🍓',
  corn: '🌽',
  coffee: '☕',
  banana: '🍌',
  pepper: '🌶️',
  avocado: '🥑',
  other: '🌱',
};

/** Devuelve el nombre legible del cultivo. */
export function cropTypeLabel(crop: CropType): string {
  return CROP_NAMES[crop] ?? CROP_NAMES.other;
}

/** Devuelve el glifo (emoji) del cultivo. */
export function cropTypeGlyph(crop: CropType): string {
  return CROP_GLYPHS[crop] ?? CROP_GLYPHS.other;
}

/**
 * Etiqueta combinada para mostrar al usuario.
 * Si hay variedad: "Tomate Cherry"; si no: "Tomate".
 */
export function cropDisplayLabel(crop: CropType, variety?: string): string {
  const base = cropTypeLabel(crop);
  if (!variety) return base;
  // Evitar duplicar el nombre del cultivo si la variedad ya lo incluye
  // (ej: "Tomate Cherry" → "Tomate Cherry", no "Tomate Tomate Cherry").
  if (variety.toLowerCase().startsWith(base.toLowerCase())) return variety;
  return `${base} ${variety}`;
}

export const __test__ = { CROP_NAMES, CROP_GLYPHS };
