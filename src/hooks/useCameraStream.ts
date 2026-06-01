import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CameraStream, CameraStreamStatus } from '@/features/camera/types';
import { deriveStatusFromFreshness } from '@/features/camera/services/streamResolver';

export interface UseCameraStreamResult {
  stream: CameraStream | null;
  status: CameraStreamStatus;
  error: string | null;
  retry: () => void;
}

/**
 * Ciclo de vida de un stream de cámara.
 *
 * Compone:
 *  - `fetcher` (DI) → resuelve el `CameraStream` del backend.
 *  - `deriveStatusFromFreshness` → degrada el status si `lastFrameAt` se
 *     queda atrás (5–15s buffering, >15s offline).
 *
 * El intervalo de evaluación es configurable para tests deterministas.
 */
export function useCameraStream(
  cameraId: string,
  fetcher: (id: string) => Promise<CameraStream>,
  opts?: { tickMs?: number; nowProvider?: () => string },
): UseCameraStreamResult {
  const [stream, setStream] = useState<CameraStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const cancelled = useRef(false);

  const load = useCallback(async () => {
    cancelled.current = false;
    setError(null);
    try {
      const next = await fetcher(cameraId);
      if (!cancelled.current) setStream(next);
    } catch (e) {
      if (!cancelled.current) {
        setError(e instanceof Error ? e.message : 'unknown');
        setStream((prev) =>
          prev ? { ...prev, status: 'offline' } : prev,
        );
      }
    }
  }, [cameraId, fetcher]);

  useEffect(() => {
    void load();
    return () => {
      cancelled.current = true;
    };
  }, [load]);

  useEffect(() => {
    const ms = opts?.tickMs ?? 5_000;
    const id = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [opts?.tickMs]);

  const status: CameraStreamStatus = useMemo(() => {
    if (!stream) return 'connecting';
    const now = opts?.nowProvider?.() ?? new Date().toISOString();
    void tick;
    return deriveStatusFromFreshness(stream.status, stream.lastFrameAt, now);
  }, [stream, opts, tick]);

  return { stream, status, error, retry: () => void load() };
}
