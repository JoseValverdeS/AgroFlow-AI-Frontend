/**
 * Tipos del feature SensorDetail.
 *
 * NOTA: existe `SensorReading` en `@/types/sensor.ts` con shape distinta
 * (id, zoneId, takenAt). Aquí se mantiene local — no se re-exporta por
 * `@/types` para evitar colisión y porque son contratos del bloque B/C
 * de la pantalla, no del modelo de dominio compartido.
 */

export type SensorStatus = 'ok' | 'warning' | 'critical' | 'offline';

/** Lectura puntual usada por el hero (Bloque B del wireframe). */
export interface SensorReading {
  sensorId: string;
  metric: string;
  value: number;
  unit: string;
  /** ISO 8601. */
  timestamp: string;
  status: SensorStatus;
}

export interface SensorTrendPoint {
  /** ISO 8601. */
  timestamp: string;
  value: number;
}

export type SensorTrendDirection = 'up' | 'down' | 'stable' | 'unknown';

export type TimeRange = '1h' | '24h' | '7d' | '30d' | 'custom';

export interface SensorOptimalRange {
  min: number;
  max: number;
}

export interface SensorIdentity {
  sensorId: string;
  name: string;
  /** Tipo legible: "Humedad de suelo", "Temperatura", etc. */
  metricLabel: string;
  parcelName: string;
  locationSummary: string;
  /** ISO 8601 de la última sincronización. `null` si nunca. */
  lastSyncIso: string | null;
}

export interface SensorPeriodStats {
  min: number;
  max: number;
  avg: number;
  /** Minutos fuera de rango en la ventana actual. */
  outOfRangeMinutes: number;
  /** Minutos fuera de rango en el periodo anterior equivalente. */
  outOfRangeMinutesPrev: number;
}

export interface SensorTrendEvent {
  id: string;
  /** ISO 8601. */
  timestamp: string;
  /** "irrigation_start", "fertilization", "alert", etc. Libre por ahora. */
  kind: string;
  label: string;
}

/** Tipo de huecos en la serie (cobertura parcial). */
export interface SensorTrendCoverage {
  /** 0..1 — porcentaje del periodo con datos válidos. */
  ratio: number;
  /** true si la serie es agregada (promedios horarios/diarios) por rango largo. */
  aggregated: boolean;
  aggregationLabel?: string;
}

/**
 * Input que recibe el adapter de chart. La librería real se decide después.
 * Mantener este shape estable: cualquier swap (victory / svg-charts / skia)
 * adapta sólo dentro de `renderChart`.
 */
export interface ChartAdapterInput {
  points: SensorTrendPoint[];
  optimal: SensorOptimalRange | null;
  events: SensorTrendEvent[];
  range: TimeRange;
  coverage: SensorTrendCoverage;
}

export interface SensorDetailData {
  identity: SensorIdentity;
  reading: SensorReading;
  optimal: SensorOptimalRange | null;
  /** Delta vs lectura anterior. `null` si no hay previa. */
  delta: number | null;
  trend: {
    range: TimeRange;
    direction: SensorTrendDirection;
    points: SensorTrendPoint[];
    events: SensorTrendEvent[];
    coverage: SensorTrendCoverage;
    stats: SensorPeriodStats;
  };
  /** Metadatos del dispositivo. Sección colapsable del Bloque E. */
  device: {
    model: string;
    firmware: string;
    batteryPct: number | null;
    samplingIntervalSec: number;
  };
}

// ---- Component prop types --------------------------------------------------

export interface SensorHeroProps {
  reading: SensorReading;
  onRefresh?: () => void;
}

export interface SensorStatusChipProps {
  status: SensorStatus;
  /** Etiqueta opcional; por defecto la lista interna. */
  label?: string;
}

export interface SensorTrendCardProps {
  range: TimeRange;
  direction: SensorTrendDirection;
  points: SensorTrendPoint[];
  optimal: SensorOptimalRange | null;
  events: SensorTrendEvent[];
  coverage: SensorTrendCoverage;
  onChangeRange: (range: TimeRange) => void;
  /** Adapter del gráfico. Si se omite, render placeholder accesible. */
  renderChart?: (input: ChartAdapterInput) => React.ReactNode;
}
