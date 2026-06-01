import type { Zone } from '@/types';

/**
 * Stub. Implementación real pendiente del backend (FastAPI).
 * Mientras tanto las zonas se modelan localmente.
 */
export async function fetchZonesByFarm(farmId: string): Promise<Zone[]> {
  void farmId;
  return [];
}
