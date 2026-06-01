import { useEffect, useMemo } from 'react';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useAlertsStore } from '@/store/alertsStore';
import { useDashboardSelectionStore } from '@/store/dashboardSelectionStore';
import type { Alert, Farm, Zone } from '@/types';
import type {
  ConnectionStatus,
  DashboardAlert,
  DashboardCropInfo,
  DashboardHero,
  DashboardMetric,
  DashboardRecommendation,
  DashboardTasks,
  DashboardViewModel,
  DashboardWeatherSlot,
  GlobalCropStatus,
  HeatmapCell,
  MetricStatus,
  ParcelHeatmapData,
  TimeSeries,
  TimeSeriesMetricKey,
  TimeSeriesPoint,
} from './types';
import { cropTypeGlyph, cropTypeLabel } from './cropLabels';

/**
 * useDashboardData
 * ----------------
 * Devuelve el view-model completo del dashboard, derivado de:
 *  1. La selección activa (farmId + parcelId) del `dashboardSelectionStore`.
 *  2. Los datos reales de `farmsStore` y `parcelsStore` (entidades).
 *  3. Las alertas reales de `alertsStore` filtradas a la parcela.
 *  4. Métricas y series **mock determinísticas** derivadas del parcelId,
 *     hasta que exista backend de lecturas.
 *
 * Auto-selección: si no hay farm/parcel seleccionada, elige la primera
 * disponible (siempre que existan). Esto garantiza que el dashboard
 * arranque mostrando algo útil sin pedirle al operador que toque chips.
 *
 * El resultado se memoiza por (farmId, parcelId, alerts.length) para
 * evitar recomputos en cada render: `useDashboardData` se monta una vez
 * en `DashboardScreen` y queda observando los stores.
 */
export function useDashboardData(): {
  vm: DashboardViewModel | null;
  farms: Farm[];
  parcels: Zone[];
  hasFarms: boolean;
  hasParcels: boolean;
} {
  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);
  const alerts = useAlertsStore((s) => s.alerts);

  const selectedFarmId = useDashboardSelectionStore((s) => s.selectedFarmId);
  const selectedParcelId = useDashboardSelectionStore((s) => s.selectedParcelId);
  const setSelection = useDashboardSelectionStore((s) => s.setSelection);

  // Auto-selección defensiva. Si la finca seleccionada no existe (mock se
  // recargó, etc.) cae a la primera disponible. Idem parcela.
  useEffect(() => {
    if (farms.length === 0) return;

    const farmExists = !!selectedFarmId && farms.some((f) => f.id === selectedFarmId);
    const farmId = farmExists ? selectedFarmId! : farms[0].id;

    const parcelsOfFarm = parcels.filter((p) => p.farmId === farmId);
    if (parcelsOfFarm.length === 0) {
      if (selectedFarmId !== farmId || selectedParcelId !== null) {
        setSelection(farmId, null);
      }
      return;
    }

    const parcelExists =
      !!selectedParcelId && parcelsOfFarm.some((p) => p.id === selectedParcelId);
    const parcelId = parcelExists ? selectedParcelId! : parcelsOfFarm[0].id;

    if (farmId !== selectedFarmId || parcelId !== selectedParcelId) {
      setSelection(farmId, parcelId);
    }
  }, [farms, parcels, selectedFarmId, selectedParcelId, setSelection]);

  const vm = useMemo<DashboardViewModel | null>(() => {
    if (!selectedFarmId || !selectedParcelId) return null;
    const farm = farms.find((f) => f.id === selectedFarmId);
    const parcel = parcels.find((p) => p.id === selectedParcelId);
    if (!farm || !parcel) return null;

    const parcelAlerts = alerts.filter((a) => a.zoneId === parcel.id);

    return buildViewModel({ farm, parcel, alerts: parcelAlerts });
  }, [farms, parcels, alerts, selectedFarmId, selectedParcelId]);

  return {
    vm,
    farms,
    parcels,
    hasFarms: farms.length > 0,
    hasParcels: parcels.length > 0,
  };
}

// ---------- Construcción del view-model -------------------------------------

interface BuildViewModelInput {
  farm: Farm;
  parcel: Zone;
  alerts: Alert[];
}

export function buildViewModel({
  farm,
  parcel,
  alerts,
}: BuildViewModelInput): DashboardViewModel {
  const now = new Date();
  const series = buildAllSeries(parcel, now);
  const metrics = buildMetricsFromSeries(parcel, series, now);
  const heroStatus = computeHeroStatus(metrics);
  const healthIndex = computeHealthIndex(metrics);

  const hero: DashboardHero = {
    loteId: parcel.id,
    loteName: parcel.name,
    status: heroStatus,
    healthIndex,
    updatedAtIso: now.toISOString(),
  };

  const dashboardAlerts: DashboardAlert[] = alerts
    .filter((a) => a.status !== 'resolved')
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      severity: a.severity === 'info' ? 'warning' : a.severity,
      title: a.title,
      detectedAtIso: a.createdAt,
      primaryAction: { label: 'Ver', href: `/alerts/${a.id}` },
    }));

  const heatmap = buildHeatmap(parcel);
  const recommendation = buildRecommendation(parcel, metrics);
  const weather = buildWeather(parcel);
  const tasks: DashboardTasks = {
    todayCount: hash01(parcel.id, 'tasks-today') < 0.5 ? 2 : 4,
    pendingApprovalCount: hash01(parcel.id, 'tasks-pending') < 0.4 ? 0 : 1,
  };

  const connection: ConnectionStatus = 'online';

  const crop: DashboardCropInfo = {
    type: parcel.crop,
    label: cropTypeLabel(parcel.crop),
    variety: parcel.cropVariety,
    glyph: cropTypeGlyph(parcel.crop),
    daysSincePlanting: parcel.plantingDate
      ? Math.floor(
          (now.getTime() - new Date(parcel.plantingDate).getTime()) / 86_400_000,
        )
      : null,
    status: parcel.status,
    plantCount: parcel.plantCount,
    areaHectares: parcel.areaHectares,
  };

  return {
    farmId: farm.id,
    farmName: farm.name,
    parcelId: parcel.id,
    parcelName: parcel.name,
    crop,
    hero,
    alerts: dashboardAlerts,
    metrics,
    recommendation,
    weather,
    tasks,
    connection,
    series,
    heatmap,
  };
}

// ---------- Helpers ---------------------------------------------------------

/**
 * PRNG determinístico (xmur3 + mulberry32) sembrado por un string. Devuelve
 * un float en [0, 1). Lo usamos para que las series mock sean siempre las
 * mismas para una parcela dada — sin Math.random — y los re-renders no
 * cambien las gráficas.
 */
function rngFor(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Devuelve un float [0,1) determinístico para un (id, slot). */
function hash01(id: string, slot: string): number {
  return rngFor(`${id}::${slot}`)();
}

/** Genera 24 puntos horarios para una métrica con paseo aleatorio acotado. */
function generateSeries({
  parcelId,
  metric,
  base,
  drift,
  jitter,
  unit,
  label,
  idealMin,
  idealMax,
  criticalMin,
  criticalMax,
  now,
}: {
  parcelId: string;
  metric: TimeSeriesMetricKey;
  base: number;
  drift: number;
  jitter: number;
  unit: string;
  label: string;
  idealMin?: number;
  idealMax?: number;
  criticalMin?: number;
  criticalMax?: number;
  now: Date;
}): TimeSeries {
  const rnd = rngFor(`${parcelId}:${metric}`);
  const points: TimeSeriesPoint[] = [];
  let value = base;
  for (let i = 23; i >= 0; i--) {
    // Componente sinusoidal diaria (paso por máximo a media tarde).
    const hour = (24 - i) % 24;
    const cycle = Math.sin(((hour - 6) / 24) * Math.PI * 2) * drift;
    // Ruido determinístico.
    const noise = (rnd() - 0.5) * jitter * 2;
    value = base + cycle + noise;
    const t = new Date(now.getTime() - i * 60 * 60 * 1000).toISOString();
    points.push({ t, v: roundToOneDecimal(value) });
  }
  return {
    metric,
    label,
    unit,
    points,
    idealMin,
    idealMax,
    criticalMin,
    criticalMax,
  };
}

function roundToOneDecimal(n: number): number {
  return Math.round(n * 10) / 10;
}

function buildAllSeries(parcel: Zone, now: Date): TimeSeries[] {
  const t = parcel.thresholds ?? {};
  const moisture = t.soil_moisture;
  const airTemp = t.air_temperature;
  const humidity = t.humidity;
  const rain = t.rainfall_24h;

  const moistureBase = pickBase(moisture?.idealMin, moisture?.idealMax, 55);
  const tempBase = pickBase(airTemp?.idealMin, airTemp?.idealMax, 22);
  const humidityBase = pickBase(humidity?.idealMin, humidity?.idealMax, 70);

  // Para humedad de suelo simulamos una tendencia de bajada lenta (consumo de la planta).
  const moistureSeries = generateSeries({
    parcelId: parcel.id,
    metric: 'soil_moisture',
    base: moistureBase - 2,
    drift: 4,
    jitter: 1.5,
    unit: '%',
    label: 'Humedad de suelo',
    idealMin: moisture?.idealMin,
    idealMax: moisture?.idealMax,
    criticalMin: moisture?.criticalMin,
    criticalMax: moisture?.criticalMax,
    now,
  });

  const tempSeries = generateSeries({
    parcelId: parcel.id,
    metric: 'air_temperature',
    base: tempBase,
    drift: 5,
    jitter: 0.8,
    unit: '°C',
    label: 'Temperatura',
    idealMin: airTemp?.idealMin,
    idealMax: airTemp?.idealMax,
    criticalMin: airTemp?.criticalMin,
    criticalMax: airTemp?.criticalMax,
    now,
  });

  const humiditySeries = generateSeries({
    parcelId: parcel.id,
    metric: 'humidity',
    base: humidityBase,
    drift: 6,
    jitter: 1.5,
    unit: '%',
    label: 'Humedad relativa',
    idealMin: humidity?.idealMin,
    idealMax: humidity?.idealMax,
    criticalMin: humidity?.criticalMin,
    criticalMax: humidity?.criticalMax,
    now,
  });

  // Lluvia 24h: solo positiva, mayoritariamente cero, con algunos picos.
  const rnd = rngFor(`${parcel.id}:rain`);
  const rainPoints: TimeSeriesPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const r = rnd();
    const v = r > 0.85 ? Math.round(r * 8 * 10) / 10 : 0;
    rainPoints.push({
      t: new Date(now.getTime() - i * 60 * 60 * 1000).toISOString(),
      v,
    });
  }

  const rainSeries: TimeSeries = {
    metric: 'rainfall_24h',
    label: 'Lluvia (mm/h)',
    unit: 'mm',
    points: rainPoints,
    idealMax: rain?.idealMax,
    criticalMax: rain?.criticalMax,
  };

  return [moistureSeries, tempSeries, humiditySeries, rainSeries];
}

function pickBase(min: number | undefined, max: number | undefined, fallback: number): number {
  if (min !== undefined && max !== undefined) return (min + max) / 2;
  if (min !== undefined) return min + 5;
  if (max !== undefined) return max - 5;
  return fallback;
}

function buildMetricsFromSeries(
  parcel: Zone,
  series: TimeSeries[],
  now: Date,
): DashboardMetric[] {
  const moisture = series.find((s) => s.metric === 'soil_moisture');
  const temp = series.find((s) => s.metric === 'air_temperature');
  const humidity = series.find((s) => s.metric === 'humidity');
  const rain = series.find((s) => s.metric === 'rainfall_24h');

  const last = (s?: TimeSeries) => (s?.points.length ? s.points[s.points.length - 1].v : null);
  const prev = (s?: TimeSeries) =>
    s?.points.length && s.points.length > 1 ? s.points[s.points.length - 2].v : null;

  const sparkOf = (s?: TimeSeries) => (s ? s.points.slice(-12).map((p) => p.v) : []);

  const moistureValue = last(moisture);
  const tempValue = last(temp);
  const humidityValue = last(humidity);
  const rain24h = rain ? rain.points.reduce((acc, p) => acc + p.v, 0) : 0;

  const metrics: DashboardMetric[] = [];

  if (moistureValue !== null) {
    metrics.push({
      id: 'soil-moisture',
      label: 'Humedad de suelo',
      value: Math.round(moistureValue),
      unit: '%',
      status: classifyByThreshold(moistureValue, parcel.thresholds?.soil_moisture),
      delta:
        prev(moisture) !== null
          ? Math.round((moistureValue - (prev(moisture) as number)) * 10) / 10
          : null,
      updatedAtIso: now.toISOString(),
      sparkline: sparkOf(moisture),
    });
  }

  if (tempValue !== null) {
    metrics.push({
      id: 'temperature',
      label: 'Temperatura',
      value: Math.round(tempValue),
      unit: '°C',
      status: classifyByThreshold(tempValue, parcel.thresholds?.air_temperature),
      delta:
        prev(temp) !== null
          ? Math.round((tempValue - (prev(temp) as number)) * 10) / 10
          : null,
      updatedAtIso: now.toISOString(),
      sparkline: sparkOf(temp),
    });
  }

  if (humidityValue !== null) {
    metrics.push({
      id: 'humidity',
      label: 'Humedad relativa',
      value: Math.round(humidityValue),
      unit: '%',
      status: classifyByThreshold(humidityValue, parcel.thresholds?.humidity),
      delta:
        prev(humidity) !== null
          ? Math.round((humidityValue - (prev(humidity) as number)) * 10) / 10
          : null,
      updatedAtIso: now.toISOString(),
      sparkline: sparkOf(humidity),
    });
  }

  metrics.push({
    id: 'rainfall-24h',
    label: 'Lluvia 24 h',
    value: Math.round(rain24h * 10) / 10,
    unit: 'mm',
    status: classifyByThreshold(rain24h, parcel.thresholds?.rainfall_24h),
    delta: null,
    updatedAtIso: now.toISOString(),
    sparkline: rain ? rain.points.slice(-12).map((p) => p.v) : [],
  });

  return metrics;
}

function classifyByThreshold(
  value: number,
  threshold:
    | { idealMin?: number; idealMax?: number; criticalMin?: number; criticalMax?: number }
    | undefined,
): MetricStatus {
  if (!threshold) return 'ok';
  const { idealMin, idealMax, criticalMin, criticalMax } = threshold;
  if (criticalMin !== undefined && value <= criticalMin) return 'critical';
  if (criticalMax !== undefined && value >= criticalMax) return 'critical';
  if (idealMin !== undefined && value < idealMin) return 'warning';
  if (idealMax !== undefined && value > idealMax) return 'warning';
  return 'ok';
}

function computeHealthIndex(metrics: DashboardMetric[]): number {
  if (metrics.length === 0) return 0;
  const score = metrics.reduce((acc, m) => {
    switch (m.status) {
      case 'ok':       return acc + 100;
      case 'warning':  return acc + 65;
      case 'critical': return acc + 25;
      case 'offline':  return acc + 50;
    }
  }, 0);
  return Math.round(score / metrics.length);
}

function computeHeroStatus(metrics: DashboardMetric[]): GlobalCropStatus {
  const hasCritical = metrics.some((m) => m.status === 'critical');
  if (hasCritical) return 'critico';
  const hasWarning = metrics.some((m) => m.status === 'warning');
  if (hasWarning) return 'atencion';
  return 'optimo';
}

function buildHeatmap(parcel: Zone): ParcelHeatmapData {
  // Dimensionado: si tenemos `dimensions`, usamos un grid proporcional;
  // si no, 4×6 por defecto. Cap a 6×8 para que renderice rápido en móvil.
  const w = parcel.dimensions?.widthMeters ?? 30;
  const l = parcel.dimensions?.lengthMeters ?? 40;
  const ratio = w / l;
  let rows: number;
  let cols: number;
  if (ratio >= 1) {
    cols = 6;
    rows = Math.max(3, Math.min(8, Math.round(6 / ratio)));
  } else {
    rows = 6;
    cols = Math.max(3, Math.min(8, Math.round(6 * ratio)));
  }

  const rnd = rngFor(`${parcel.id}:heatmap`);
  const cells: HeatmapCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const value = rnd();
      const status: MetricStatus =
        value < 0.15 ? 'critical' : value < 0.4 ? 'warning' : value < 0.85 ? 'ok' : 'warning';
      cells.push({ row: r, col: c, value, status });
    }
  }

  return {
    rows,
    cols,
    metric: 'soil_moisture',
    label: 'Humedad de suelo por sector',
    unit: '%',
    cells,
  };
}

function buildRecommendation(
  parcel: Zone,
  metrics: DashboardMetric[],
): DashboardRecommendation | null {
  const dryMoisture = metrics.find((m) => m.id === 'soil-moisture' && m.status !== 'ok');
  if (dryMoisture) {
    return {
      id: `rec-${parcel.id}-irrigation`,
      text: `Adelantar riego de ${parcel.name} en las próximas 2 h.`,
      confidence: dryMoisture.status === 'critical' ? 'high' : 'medium',
      reason: `Humedad de suelo en ${dryMoisture.value}${dryMoisture.unit ?? ''} — fuera del rango ideal del cultivo.`,
    };
  }
  const hotTemp = metrics.find((m) => m.id === 'temperature' && m.status !== 'ok');
  if (hotTemp) {
    return {
      id: `rec-${parcel.id}-shade`,
      text: `Activar sombreo en ${parcel.name}.`,
      confidence: 'medium',
      reason: `Temperatura fuera del rango ideal (${hotTemp.value}${hotTemp.unit ?? ''}).`,
    };
  }
  return null;
}

function buildWeather(parcel: Zone): DashboardWeatherSlot[] {
  const rnd = rngFor(`${parcel.id}:weather`);
  const tNow = 22 + Math.round(rnd() * 6);
  const tNext = tNow + Math.round((rnd() - 0.5) * 6);
  const rain3d = rnd() < 0.5 ? 0 : Math.round(rnd() * 30);
  return [
    { label: 'now', temperatureC: tNow, summary: 'Despejado' },
    { label: 'next12h', temperatureC: tNext, summary: 'Soleado' },
    {
      label: 'next3d',
      rainMm: rain3d,
      summary: rain3d === 0 ? 'Sin lluvia' : `Lluvia ${rain3d} mm`,
    },
  ];
}

export const __test__ = {
  buildViewModel,
  classifyByThreshold,
  computeHeroStatus,
  computeHealthIndex,
  rngFor,
};
