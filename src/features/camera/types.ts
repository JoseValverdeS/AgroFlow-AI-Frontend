/**
 * Tipos del feature CameraLive.
 *
 * El tipo de dominio compartido vive en `@/types/camera.ts` y describe el
 * inventario de cámaras (id/zone/name/etc). Aquí modelamos el contrato de
 * *ejecución* del stream — el shape que consumen el player, el overlay y la
 * pantalla — que es más rico (status granular, lastFrameAt, posters).
 *
 * No re-exportamos por `@/types` para no colisionar con `CameraStream` del
 * dominio (ese tiene `id`, `zoneId`, `name`...).
 */

export type CameraStreamProtocol = 'hls' | 'webrtc';

/**
 * Status alineado con los 5 estados del wireframe (Cowork Desing FRONT 5):
 *  - connecting: 0–3s tras abrir, sin frames aún
 *  - live: estado óptimo
 *  - buffering: interrupción transitoria (<5s) durante stream activo
 *  - degraded: live con calidad/latencia reducida
 *  - offline: >15s sin frames o error permanente
 */
export type CameraStreamStatus =
  | 'connecting'
  | 'live'
  | 'buffering'
  | 'degraded'
  | 'offline';

export interface CameraStream {
  cameraId: string;
  protocol: CameraStreamProtocol;
  /** Para HLS: URL .m3u8. Para WebRTC: signaling endpoint (fase posterior). */
  url: string;
  status: CameraStreamStatus;
  /** ISO 8601 del último frame recibido. Se usa para timestamp y fallback. */
  lastFrameAt?: string;
  /** Imagen de la última captura cacheada (fallback "Ver última imagen"). */
  posterUrl?: string;
  /** Etiqueta humana — "Invernadero Sector 2", "Cámara Norte". */
  label?: string;
}

export interface CameraPlayerProps {
  stream: CameraStream;
  allowFullscreen?: boolean;
  onRetry?: () => void;
  /**
   * Inyectable para tests y para sustituir el adapter HLS concreto
   * (expo-video / expo-av) sin tocar el componente.
   */
  renderVideo?: (input: VideoSurfaceInput) => React.ReactNode;
  /** Callback cuando el usuario abre fullscreen. Fase posterior si null. */
  onRequestFullscreen?: () => void;
}

/**
 * Lo que el resolver entrega al CameraPlayer para que dibuje la superficie
 * de video. Es el ÚNICO punto donde el componente conoce el protocolo.
 */
export interface VideoSurfaceInput {
  url: string;
  protocol: CameraStreamProtocol;
  posterUrl?: string;
  /** Hint para que el adapter empiece bufferizando. */
  autoPlay: boolean;
}

// ---- Resolver --------------------------------------------------------------

export interface ResolvedStreamHls {
  kind: 'hls';
  url: string;
  posterUrl?: string;
  /** Headers opcionales que el adapter HLS deba incluir (ej. token firmado). */
  headers?: Record<string, string>;
}

export interface ResolvedStreamUnsupported {
  kind: 'unsupported';
  reason: 'webrtc-requires-development-build' | 'unknown-protocol';
  /** Stream original — útil para mostrar fallback con poster. */
  fallback: CameraStream;
}

export type ResolvedStream = ResolvedStreamHls | ResolvedStreamUnsupported;

// ---- Component prop types --------------------------------------------------

export interface CameraStateOverlayProps {
  status: CameraStreamStatus;
  /** "Ahora · 09:42" o "Última imagen · hace 4 min". Se calcula afuera. */
  timestampLabel: string;
  onRetry?: () => void;
  onShowLastImage?: () => void;
  /** Si false, "Ver última imagen" no se muestra (no hay caché). */
  hasCachedFrame?: boolean;
  /** Inyectable para tests deterministas (Date.now() fijo). */
  nowIso?: string;
}

export interface CameraFallbackCardProps {
  /** Cuándo se tomó la última imagen (ISO 8601). */
  capturedAtIso: string;
  posterUrl?: string;
  onRetryLive: () => void;
  /** Razón opcional para "WebRTC no soportado en Expo Go", etc. */
  reason?: 'webrtc-requires-development-build' | 'no-signal' | 'permanent-error';
  /** Mensaje custom override. */
  message?: string;
}
