/**
 * Tipos del Dashboard (MVP, iOS-first).
 * Mantener estables: cualquier renombre rompe el contrato del mock JSON.
 */

export type MetricStatus = 'ok' | 'warning' | 'critical' | 'offline';

export interface DashboardMetric {
  id: string;
  label: string;
  value: number | string;
  unit?: string;
  status: MetricStatus;
  /** Delta vs. ayer/lectura previa. Positivo = subió. `null` si no aplica. */
  delta?: number | null;
  /** ISO 8601 de la lectura. `null` si nunca llegó. */
  updatedAtIso?: string | null;
  /** Serie corta opcional (24 h) para sparkline. Vacía = no renderizar. */
  sparkline?: number[];
}

export interface MetricCardProps {
  metric: DashboardMetric;
  onPress?: () => void;
}

export type GlobalCropStatus = 'optimo' | 'atencion' | 'critico';

export interface DashboardHero {
  loteId: string;
  loteName: string;
  status: GlobalCropStatus;
  /** 0–100. */
  healthIndex: number;
  updatedAtIso: string;
}

export type AlertSeverity = 'critical' | 'warning';

export interface DashboardAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  detectedAtIso: string;
  primaryAction: { label: string; href?: string };
}

export type QuickActionId = 'irrigation' | 'observe' | 'report' | 'scan';

export interface QuickAction {
  id: QuickActionId;
  label: string;
  /** SF Symbol name (iOS-first). Lucide fallback en Android queda fuera de MVP. */
  icon: string;
  /** Acción crítica que requiere confirmación. */
  destructive?: boolean;
  /** Si true, se deshabilita visiblemente con tooltip cuando connection != 'online'. */
  requiresOnline?: boolean;
}

export type ConnectionStatus = 'online' | 'offline' | 'stale';

export type BannerKind = 'offline' | 'stale' | 'critical';

export interface BannerState {
  kind: BannerKind;
  message: string;
  /** ISO timestamp de la última sincronización exitosa. */
  lastSyncIso?: string;
  /** CTA opcional ("Reintentar" / "Atender ahora"). */
  cta?: { label: string };
}

export interface DashboardRecommendation {
  id: string;
  text: string;
  confidence: 'low' | 'medium' | 'high';
  reason: string;
}

export interface DashboardWeatherSlot {
  label: 'now' | 'next12h' | 'next3d';
  temperatureC?: number;
  rainMm?: number;
  summary: string;
}

export interface DashboardTasks {
  todayCount: number;
  pendingApprovalCount: number;
}

export interface DashboardData {
  hero: DashboardHero;
  alerts: DashboardAlert[];
  metrics: DashboardMetric[];
  recommendation: DashboardRecommendation | null;
  weather: DashboardWeatherSlot[];
  tasks: DashboardTasks;
  connection: ConnectionStatus;
}

// ---- Series temporales y heatmap (extensión v2) ----------------------------
//
// El dashboard rediseñado introduce series ricas para gráficos de área y un
// heatmap por sector de la parcela. Estas estructuras viven aparte de
// `DashboardData` para no romper el contrato actual del mock JSON.

export type TimeSeriesMetricKey =
  | 'soil_moisture'
  | 'air_temperature'
  | 'humidity'
  | 'rainfall_24h';

export interface TimeSeriesPoint {
  /** Timestamp ISO 8601 del punto. */
  t: string;
  /** Valor leído. */
  v: number;
}

export interface TimeSeries {
  metric: TimeSeriesMetricKey;
  /** Etiqueta legible (ej: "Humedad de suelo"). */
  label: string;
  /** Unidad para el eje (ej: '%', '°C', 'mm'). */
  unit: string;
  /** Puntos ordenados ascendente por tiempo. */
  points: TimeSeriesPoint[];
  /** Banda ideal opcional para sombrear la zona "saludable". */
  idealMin?: number;
  idealMax?: number;
  /** Umbrales críticos opcionales para marcar líneas de referencia. */
  criticalMin?: number;
  criticalMax?: number;
}

/** Celda del heatmap de la parcela. */
export interface HeatmapCell {
  /** Coordenada en la grilla (0-indexed). */
  row: number;
  col: number;
  /** Valor normalizado 0–1, para la rampa de color. */
  value: number;
  /** Estado discreto (override del color si se prefiere semántica). */
  status?: MetricStatus;
}

export interface ParcelHeatmapData {
  /** Filas y columnas de la grilla. */
  rows: number;
  cols: number;
  /** Métrica representada. */
  metric: TimeSeriesMetricKey;
  /** Etiqueta legible para la leyenda. */
  label: string;
  /** Unidad para los tooltips. */
  unit: string;
  /** Celdas. Si falta una (row,col) se renderiza vacía. */
  cells: HeatmapCell[];
}

/** Información de cultivo consumida por el hero. */
export interface DashboardCropInfo {
  /** CropType crudo (tomato, coffee, etc.). */
  type: string;
  /** Nombre legible (Tomate, Café…). */
  label: string;
  /** Variedad opcional (Cherry, Caturra…). */
  variety?: string;
  /** Glifo/emoji para la chip. */
  glyph: string;
  /** Días desde la siembra (negativo si está en planificación). `null` si no hay fecha. */
  daysSincePlanting: number | null;
  /** Estado operativo de la parcela (planning, growing…). */
  status: string;
  /** Cantidad de plantas registradas. */
  plantCount: number;
  /** Área en hectáreas. */
  areaHectares: number;
}

/**
 * View-model extendido del dashboard. Incluye todo lo de `DashboardData`
 * más las nuevas series + cultivo + meta de finca/parcela. Es lo que el
 * hook `useDashboardData` retorna.
 */
export interface DashboardViewModel extends DashboardData {
  farmId: string;
  farmName: string;
  parcelId: string;
  parcelName: string;
  crop: DashboardCropInfo;
  series: TimeSeries[];
  heatmap: ParcelHeatmapData;
}
