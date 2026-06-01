/**
 * Contratos del transporte (HTTP + Realtime + Streams).
 *
 * Estos tipos describen la **wire-shape** — lo que viaja por la red.
 * No se exportan desde `@/types` para evitar colisiones con los tipos de
 * dominio (`@/types/sensor`, `@/types/alert`...). Los mappers de cada
 * `*Api` traducen `*Response` (wire) → tipos de feature/dominio (UI).
 *
 * Convención: `*Request` se envía, `*Response` se recibe, `*Ack` confirma
 * un comando asíncrono procesado por el backend.
 */

// ============================================================================
// Errores
// ============================================================================

export type ApiErrorKind =
  | 'network'      // sin conectividad / timeout
  | 'auth'         // 401/403
  | 'not-found'    // 404
  | 'validation'   // 400/422
  | 'conflict'     // 409 (e.g. comando inválido en estado actual)
  | 'server'       // 5xx
  | 'unknown';

export interface ApiError {
  kind: ApiErrorKind;
  status?: number;
  message: string;
  /** Correlation id devuelto por el backend (header `x-request-id`). */
  requestId?: string;
}

// ============================================================================
// Dashboard
// ============================================================================

export type DashboardMetricStatus = 'ok' | 'warning' | 'critical' | 'offline';

export interface DashboardMetricDto {
  key: string;
  value: number | string;
  unit?: string;
  status: DashboardMetricStatus;
  /** Delta vs. lectura previa. `null` cuando no aplica. */
  delta?: number | null;
  updatedAt?: string | null;
  sparkline?: number[];
}

/** Contrato pedido en el spec. */
export interface DashboardResponse {
  farmId: string;
  updatedAt: string;
  metrics: DashboardMetricDto[];
}

// ============================================================================
// Irrigation
// ============================================================================

export type IrrigationCommandMode = 'manual' | 'automatic';

/** Contrato pedido en el spec. */
export interface IrrigationCommandRequest {
  zoneId: string;
  mode: IrrigationCommandMode;
  durationMinutes?: number;
  /** ISO 8601 si la orden es programada. */
  schedule?: string;
}

export type CommandStatus = 'pending' | 'accepted' | 'executed' | 'failed';

/** Contrato pedido en el spec. */
export interface CommandAck {
  commandId: string;
  status: CommandStatus;
  /** ISO 8601 — instante en que el backend transicionó al status actual. */
  timestamp: string;
  /** Detalle libre cuando status='failed'. */
  reason?: string;
}

// ============================================================================
// Camera streams
// ============================================================================

export type StreamProtocol = 'hls' | 'webrtc';

/**
 * Handle devuelto por `streamService.openStream()`.
 *
 * - `hls`: URL m3u8 lista para `expo-video`/`expo-av`. Compatible con Expo Go.
 * - `webrtc`: signaling URL — requiere development build con
 *   `react-native-webrtc`. En Expo Go devolvemos `unsupported`.
 */
export interface StreamHandleHls {
  kind: 'hls';
  cameraId: string;
  url: string;
  posterUrl?: string;
  /** Token firmado de corta duración. Refrescar antes de expiración. */
  expiresAt?: string;
}

export interface StreamHandleUnsupported {
  kind: 'unsupported';
  cameraId: string;
  reason: 'webrtc-requires-development-build' | 'unknown-protocol';
  posterUrl?: string;
}

export type StreamHandle = StreamHandleHls | StreamHandleUnsupported;

export interface CameraStreamResponse {
  cameraId: string;
  protocol: StreamProtocol;
  url: string;
  posterUrl?: string;
  expiresAt?: string;
}

// ============================================================================
// Realtime envelopes
// ============================================================================

export type RealtimeEventKind = 'insert' | 'update' | 'delete';

/** Envelope alineado con `postgres_changes` de Supabase Realtime. */
export interface RealtimeEvent<T> {
  kind: RealtimeEventKind;
  /** Nombre de tabla. Útil para multiplexar canales. */
  table: string;
  /** Row nuevo (insert/update) o viejo (delete). */
  row: T;
}

export type Unsubscribe = () => void;
