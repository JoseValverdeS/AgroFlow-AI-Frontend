import type { SensorMetric } from './sensor';
import type { CropType } from './zone';

/**
 * Rangos de tolerancia para una métrica. Definen 4 puntos de corte:
 *
 *  ──┬───── criticalMax  (>= ⇒ alerta crítica alta)
 *    │
 *    │  zona alerta alta (warning)
 *    │
 *  ──┼───── idealMax
 *    │
 *    │  zona ideal (sin alerta)
 *    │
 *  ──┼───── idealMin
 *    │
 *    │  zona alerta baja (warning)
 *    │
 *  ──┴───── criticalMin  (<= ⇒ alerta crítica baja)
 *
 * Si `enabled = false`, esta métrica se ignora completamente para esa
 * parcela (ni siquiera se generan reglas system). Se usa para apagar una
 * métrica que el sensor no puede medir físicamente.
 */
export interface MetricThreshold {
  metric: SensorMetric;
  unit: string;
  enabled: boolean;
  /** Por debajo de este valor → alerta crítica baja. Opcional. */
  criticalMin?: number;
  /** Por debajo de este valor (>= criticalMin) → alerta de advertencia baja. */
  idealMin?: number;
  /** Por encima de este valor (<= criticalMax) → alerta de advertencia alta. */
  idealMax?: number;
  /** Por encima de este valor → alerta crítica alta. Opcional. */
  criticalMax?: number;
}

/**
 * Conjunto de umbrales aplicables a una parcela. La forma es un mapa
 * parcial por métrica, lo que permite que un cultivo solo defina lo que
 * conoce (ej: café no usa GDD, lechuga no usa wind_speed).
 */
export type ThresholdMap = Partial<Record<SensorMetric, MetricThreshold>>;

/**
 * Perfil agronómico por defecto para un cultivo. Es un punto de partida;
 * el operador casi siempre va a ajustar valores según su microclima.
 *
 * Las fuentes son referencias agronómicas estándar (FAO, manuales de
 * extensión agrícola). Los rangos son aproximados y conservadores: un
 * agrónomo puede afinar para cada finca.
 */
export interface CropProfile {
  crop: CropType;
  /** Etiqueta legible. Coincide con la del cropPalette. */
  label: string;
  /** Resumen breve para el card. */
  summary: string;
  /** Umbrales sugeridos por métrica. */
  thresholds: ThresholdMap;
  /** Cosecha esperada en días desde la siembra (referencia, no obligatorio). */
  daysToHarvest?: { min: number; max: number };
  /** GDD totales para llegar a cosecha (si aplica). */
  totalGdd?: number;
}
