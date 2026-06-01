import type { Alert } from '@/types';

/**
 * Stub. Implementación real pendiente del backend (FastAPI + MQTT).
 * Mientras tanto la pantalla de alertas trabaja con su propio mock JSON.
 */
export async function fetchAlerts(farmId: string): Promise<Alert[]> {
  void farmId;
  return [];
}
