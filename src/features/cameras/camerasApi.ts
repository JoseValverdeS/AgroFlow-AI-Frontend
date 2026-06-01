import type { CameraStream } from '@/types';

/**
 * Stub. Implementación real pendiente del backend (FastAPI + MediaMTX).
 * Mientras tanto la pantalla de cámara trabaja con su propio mock JSON.
 */
export async function fetchCameraStreams(zoneId: string): Promise<CameraStream[]> {
  void zoneId;
  return [];
}
