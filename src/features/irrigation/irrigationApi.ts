import type { IrrigationPlan } from '@/types';

/**
 * Stub. Implementación real pendiente del backend (FastAPI + MQTT).
 * Mientras tanto la pantalla de riego trabaja con su propio mock JSON.
 */
export async function fetchIrrigationPlans(zoneId: string): Promise<IrrigationPlan[]> {
  void zoneId;
  return [];
}
