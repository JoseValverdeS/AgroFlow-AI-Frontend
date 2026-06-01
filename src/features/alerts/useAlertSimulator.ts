import { useEffect, useRef } from 'react';
import { useAlertsStore } from '@/store/alertsStore';
import { useAlertRulesStore } from '@/store/alertRulesStore';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useSensorsStore } from '@/store/sensorsStore';
import type { Farm, SensorMetric, SensorReading, Zone } from '@/types';
import { evaluateBatch, type EngineContext } from './alertEngine';

/**
 * Hook que inyecta lecturas simuladas y dispara el motor de alertas.
 *
 * Diseño dual:
 *
 *  1) **Modo simulador (`source: 'sim'`)** — modo dev. Cada `intervalMs`
 *     genera lecturas pseudo-aleatorias (con sesgo hacia salir del rango
 *     ideal de vez en cuando) para cada parcela con sensores y umbrales.
 *     Útil para ver el feed de alertas sin hardware.
 *
 *  2) **Modo live (`source: 'sensors'`)** — listo para producción. Lee del
 *     `sensorsStore.readingsByZone` actualizado por la capa real (cuando
 *     existan WebSocket/polling contra la Raspberry Pi). Solo procesa
 *     lecturas nuevas (compara contra `lastSeenAtByZone`).
 *
 * En ambos casos pasa las lecturas por `evaluateBatch` y aplica el
 * resultado al `alertsStore`. Cuando llegue el backend, el simulador deja
 * de tener sentido y se desactiva con `enabled: false`.
 *
 * No genera lecturas para métricas sin sensor profile o sin umbral; eso
 * mantiene el flujo realista (no se inventan datos donde no hay hardware).
 */

export interface AlertSimulatorOptions {
  /** True para arrancar el polling. Apagar al cerrar la pantalla. */
  enabled: boolean;
  /** Intervalo entre tics en ms. Default: 8s en sim. */
  intervalMs?: number;
  /** Fuente de lecturas. 'sim' = generadas; 'sensors' = leídas del store. */
  source?: 'sim' | 'sensors';
  /** Probabilidad (0..1) de que una lectura simulada caiga fuera del rango ideal. */
  outOfRangeBias?: number;
}

/* ─────────────────────────── helpers de simulación ─────────────────────────── */

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickValueForMetric(parcel: Zone, metric: SensorMetric, biasOut: number): number {
  const t = parcel.thresholds?.[metric];
  if (!t) return rand(0, 100); // sin umbral → ruido genérico

  const idealMin = t.idealMin ?? t.criticalMin ?? 0;
  const idealMax = t.idealMax ?? t.criticalMax ?? idealMin + 10;
  const cMin = t.criticalMin ?? idealMin - 10;
  const cMax = t.criticalMax ?? idealMax + 10;

  if (Math.random() < biasOut) {
    // Salir del rango: arriba o abajo aleatoriamente.
    if (Math.random() < 0.5) {
      return rand(cMin, idealMin);
    }
    return rand(idealMax, cMax);
  }
  return rand(idealMin, idealMax);
}

function unitForMetric(metric: SensorMetric): string {
  switch (metric) {
    case 'soil_moisture':
    case 'humidity':
      return '%';
    case 'soil_temperature':
    case 'air_temperature':
      return '°C';
    case 'light_intensity':
      return 'lux';
    case 'vpd':
      return 'kPa';
    case 'rainfall_24h':
      return 'mm';
    case 'wind_speed':
      return 'km/h';
    case 'ph':
      return 'pH';
    case 'ec':
      return 'mS/cm';
    case 'gdd_accumulated':
      return '°C·día';
  }
}

function buildSimReadings(parcels: Zone[], biasOut: number): SensorReading[] {
  const out: SensorReading[] = [];
  const now = new Date().toISOString();
  for (const p of parcels) {
    const thresholds = p.thresholds;
    if (!thresholds) continue;
    for (const t of Object.values(thresholds)) {
      if (!t || !t.enabled) continue;
      out.push({
        id: `sim_${p.id}_${t.metric}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        zoneId: p.id,
        sensorId: `sim_sensor_${p.id}`,
        metric: t.metric,
        value: Math.round(pickValueForMetric(p, t.metric, biasOut) * 100) / 100,
        unit: unitForMetric(t.metric),
        takenAt: now,
      });
    }
  }
  return out;
}

/* ─────────────────────────── hook ─────────────────────────── */

export function useAlertSimulator(options: AlertSimulatorOptions) {
  const {
    enabled,
    intervalMs = 8000,
    source = 'sim',
    outOfRangeBias = 0.25,
  } = options;

  // Estos selectores son seguros (devuelven referencias estables del store).
  const parcels = useParcelsStore((s) => s.parcels);
  const farms = useFarmsStore((s) => s.farms);
  const rules = useAlertRulesStore((s) => s.rules);
  const alerts = useAlertsStore((s) => s.alerts);
  const apply = useAlertsStore((s) => s.applyEngineDecision);
  const readingsByZone = useSensorsStore((s) => s.readingsByZone);

  // Cursor para no reprocesar lecturas viejas en modo 'sensors'.
  const lastProcessedAtByZone = useRef<Record<string, string>>({});

  // Refs para tener la versión vigente sin re-suscribir el setInterval.
  const stateRef = useRef({
    parcels,
    farms,
    rules,
    alerts,
    apply,
    readingsByZone,
    source,
    outOfRangeBias,
  });
  stateRef.current = {
    parcels,
    farms,
    rules,
    alerts,
    apply,
    readingsByZone,
    source,
    outOfRangeBias,
  };

  useEffect(() => {
    if (!enabled) return;

    const tick = () => {
      const s = stateRef.current;
      const farmById = new Map<string, Farm>(s.farms.map((f) => [f.id, f]));

      let readings: SensorReading[] = [];
      if (s.source === 'sim') {
        readings = buildSimReadings(s.parcels, s.outOfRangeBias);
      } else {
        // Lee del sensorsStore solo lecturas nuevas.
        const cursor = lastProcessedAtByZone.current;
        for (const [zoneId, list] of Object.entries(s.readingsByZone)) {
          const last = cursor[zoneId];
          const fresh = last
            ? list.filter((r) => r.takenAt > last)
            : list;
          readings.push(...fresh);
          if (list.length > 0) {
            cursor[zoneId] = list.reduce(
              (acc, r) => (r.takenAt > acc ? r.takenAt : acc),
              cursor[zoneId] ?? '',
            );
          }
        }
      }

      if (readings.length === 0) return;

      // Agrupar por parcela para construir el contexto del motor.
      const byZone = new Map<string, SensorReading[]>();
      for (const r of readings) {
        const arr = byZone.get(r.zoneId) ?? [];
        arr.push(r);
        byZone.set(r.zoneId, arr);
      }

      let totalCreate: ReturnType<typeof evaluateBatch>['toCreate'] = [];
      let totalUpdate: ReturnType<typeof evaluateBatch>['toUpdate'] = [];

      for (const [zoneId, zoneReadings] of byZone.entries()) {
        const parcel = s.parcels.find((p) => p.id === zoneId);
        if (!parcel) continue;
        const farm = farmById.get(parcel.farmId);
        if (!farm) continue;

        const ctx: EngineContext = {
          parcel,
          farm,
          rules: s.rules,
          existingAlerts: s.alerts,
        };
        const decision = evaluateBatch(zoneReadings, ctx);
        totalCreate = [...totalCreate, ...decision.toCreate];
        totalUpdate = [...totalUpdate, ...decision.toUpdate];
      }

      if (totalCreate.length > 0 || totalUpdate.length > 0) {
        s.apply(totalCreate, totalUpdate);
      }
    };

    // Primer tic inmediato para que el dev vea algo enseguida.
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [enabled, intervalMs]);
}
