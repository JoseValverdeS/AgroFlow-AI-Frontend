import { useEffect, useMemo, useState, useCallback } from 'react';
import { useSensorsStore } from '@/store/sensorsStore';
import type { SensorMetric, SensorReading } from '@/types';

export type SensorDetailStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseSensorDetailResult {
  readings: SensorReading[];
  latest: SensorReading | undefined;
  status: SensorDetailStatus;
  error: string | null;
  retry: () => void;
}

/**
 * Detalle de un sensor: filtra readings por (zoneId, metric), expone la
 * lectura más reciente y un retry sobre el fetcher inyectado.
 *
 * El fetcher se inyecta para mantener el hook puro y testeable.
 */
export function useSensorDetail(
  zoneId: string,
  metric: SensorMetric,
  fetcher?: (zoneId: string) => Promise<SensorReading[]>,
): UseSensorDetailResult {
  const allReadings = useSensorsStore((s) => s.readingsByZone[zoneId] ?? []);
  const setReadings = useSensorsStore((s) => s.setReadings);
  const [status, setStatus] = useState<SensorDetailStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const readings = useMemo(
    () =>
      [...allReadings]
        .filter((r) => r.metric === metric)
        .sort(
          (a, b) =>
            new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime(),
        ),
    [allReadings, metric],
  );

  const latest = readings[0];

  const fetch = useCallback(async () => {
    if (!fetcher) return;
    setStatus('loading');
    setError(null);
    try {
      const next = await fetcher(zoneId);
      setReadings(zoneId, next);
      setStatus('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unknown');
      setStatus('error');
    }
  }, [fetcher, zoneId, setReadings]);

  useEffect(() => {
    void fetch();
  }, [fetch]);

  return { readings, latest, status, error, retry: () => void fetch() };
}
