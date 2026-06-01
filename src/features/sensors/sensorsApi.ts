import type { SensorReading } from '@/types';

/**
 * Stub. Implementación real pendiente del backend (FastAPI + MQTT live).
 * Mientras tanto la pantalla de sensores trabaja con su propio mock JSON.
 */
export async function fetchSensorReadings(zoneId: string): Promise<SensorReading[]> {
  void zoneId;
  return [];
}
