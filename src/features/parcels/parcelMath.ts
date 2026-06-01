import type { ParcelDimensions, Zone } from '@/types';

/**
 * Utilidades de geometría y métricas para parcelas. Centraliza las
 * conversiones para que el render del SVG y los KPIs hablen el mismo idioma.
 */

const M2_PER_HECTARE = 10_000;

/** Devuelve el área de la parcela en m². Prioriza dimensions si existen. */
export function areaSquareMeters(parcel: Pick<Zone, 'areaHectares' | 'dimensions'>): number {
  if (parcel.dimensions) {
    return parcel.dimensions.widthMeters * parcel.dimensions.lengthMeters;
  }
  return parcel.areaHectares * M2_PER_HECTARE;
}

/** Devuelve el área en hectáreas, con 4 decimales. */
export function areaHectares(parcel: Pick<Zone, 'areaHectares' | 'dimensions'>): number {
  return roundN(areaSquareMeters(parcel) / M2_PER_HECTARE, 4);
}

/** Densidad de plantas (plantas/m²). */
export function plantDensity(parcel: Pick<Zone, 'plantCount' | 'areaHectares' | 'dimensions'>): number {
  const m2 = areaSquareMeters(parcel);
  if (m2 <= 0) return 0;
  return roundN(parcel.plantCount / m2, 2);
}

/**
 * Plantas teóricas por grid según spacing y dimensiones. Útil para sugerir
 * `plantCount` cuando el usuario crea la parcela.
 */
export function gridPlantCount(dim: ParcelDimensions): number {
  const spacing = dim.plantSpacingMeters && dim.plantSpacingMeters > 0 ? dim.plantSpacingMeters : 1;
  const cols = Math.max(1, Math.floor(dim.widthMeters / spacing));
  const rows = Math.max(1, Math.floor(dim.lengthMeters / spacing));
  return cols * rows;
}

/** Devuelve dimensiones inferidas para parcelas sin medidas (asume rectángulo 4:3). */
export function inferredDimensions(parcel: Pick<Zone, 'areaHectares'>): ParcelDimensions {
  const m2 = parcel.areaHectares * M2_PER_HECTARE;
  // ratio 4:3 por defecto. width = sqrt(m2 * 4 / 3); length = m2/width
  const width = Math.sqrt((m2 * 4) / 3);
  const length = m2 > 0 ? m2 / width : 0;
  return {
    widthMeters: roundN(width, 1),
    lengthMeters: roundN(length, 1),
    plantSpacingMeters: 1,
  };
}

/** Días desde plantingDate hasta hoy. Null si no hay fecha. */
export function daysSincePlanting(parcel: Pick<Zone, 'plantingDate'>): number | null {
  if (!parcel.plantingDate) return null;
  const start = new Date(parcel.plantingDate).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
}

function roundN(n: number, decimals: number): number {
  const m = Math.pow(10, decimals);
  return Math.round(n * m) / m;
}
