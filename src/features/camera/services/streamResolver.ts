import type {
  CameraStream,
  CameraStreamStatus,
  ResolvedStream,
} from '@/features/camera/types';

/**
 * Capa de abstracción de streams.
 *
 * Hoy: HLS. Devuelve la URL .m3u8 lista para el adapter (`expo-video` /
 * `expo-av`) sin que el componente conozca el protocolo.
 *
 * Fase posterior / development build: WebRTC.
 *   `react-native-webrtc` no es compatible con Expo Go, requiere development
 *   build con config plugin. Mientras tanto, devolvemos `unsupported` con el
 *   motivo legible para que la UI muestre `CameraFallbackCard`.
 *
 * Esta función es PURA — no abre sockets, no hace fetch. La negociación
 * (Supabase Realtime, signaling, refresh de token) vive en otro módulo
 * para que el resolver sea trivial de testear.
 */
export function resolveStream(stream: CameraStream): ResolvedStream {
  switch (stream.protocol) {
    case 'hls':
      return {
        kind: 'hls',
        url: stream.url,
        posterUrl: stream.posterUrl,
      };
    case 'webrtc':
      return {
        kind: 'unsupported',
        reason: 'webrtc-requires-development-build',
        fallback: stream,
      };
    default: {
      // Exhaustiveness: si añadimos un protocolo y olvidamos el case, TS rompe.
      const _exhaustive: never = stream.protocol;
      void _exhaustive;
      return {
        kind: 'unsupported',
        reason: 'unknown-protocol',
        fallback: stream,
      };
    }
  }
}

/**
 * Heurística "stale" — compara `lastFrameAt` contra `nowIso` y degrada el
 * status cuando el frame es viejo, sin importar lo que diga el backend.
 *
 *  - <5s   → mantiene status reportado
 *  - 5–15s → buffering
 *  - >15s  → offline
 *
 * Se inyecta `nowIso` en lugar de leer Date.now() para tests deterministas.
 */
export function deriveStatusFromFreshness(
  reported: CameraStreamStatus,
  lastFrameAt: string | undefined,
  nowIso: string,
): CameraStreamStatus {
  if (reported === 'connecting' || reported === 'offline') return reported;
  if (!lastFrameAt) return reported;

  const ageMs = new Date(nowIso).getTime() - new Date(lastFrameAt).getTime();
  if (Number.isNaN(ageMs) || ageMs < 0) return reported;

  if (ageMs > 15_000) return 'offline';
  if (ageMs > 5_000) return 'buffering';
  return reported;
}
