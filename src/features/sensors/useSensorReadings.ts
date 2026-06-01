import { useEffect } from 'react';
import { useSensorsStore } from '@/store/sensorsStore';
import { fetchSensorReadings } from './sensorsApi';

export function useSensorReadings(zoneId: string) {
  const readings = useSensorsStore((s) => s.readingsByZone[zoneId] ?? []);
  const setReadings = useSensorsStore((s) => s.setReadings);

  useEffect(() => {
    fetchSensorReadings(zoneId).then((r) => setReadings(zoneId, r));
  }, [zoneId, setReadings]);

  return readings;
}
