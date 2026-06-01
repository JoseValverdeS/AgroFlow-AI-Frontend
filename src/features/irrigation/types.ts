/**
 * Tipos del feature Irrigation.
 *
 * NOTA: existe `IrrigationPlan` en `@/types/irrigation.ts` con shape distinta
 * (id, status: 'scheduled'|'running'|..., windows[]). Aquí se mantiene local —
 * no se re-exporta por `@/types` — porque corresponden al contrato de la
 * pantalla de Riego (modo + dosis + estado del comando), no al modelo de
 * dominio de planes persistidos.
 */

// ---- Modo y estados --------------------------------------------------------

export type IrrigationMode = 'manual' | 'automatic';

/** Modo extendido del segmented control en cada zona. */
export type IrrigationActiveMode = IrrigationMode | 'paused';

/** Estado del comando emitido. Spec §5. */
export type IrrigationCommandStatus =
  | 'idle'      // sin comando reciente
  | 'pending'   // enviado, sin ACK
  | 'success'   // ejecutado dentro de tolerancia
  | 'error';    // fallido (timeout, sin caudal, presión, etc.)

/** Estado extendido por zona (incluye en-ejecución y sin-permiso). */
export type IrrigationZoneStatus =
  | IrrigationCommandStatus
  | 'running'
  | 'forbidden';

export type IrrigationFrequency = 'daily' | 'weekly' | 'custom';

export type IrrigationDosingMode = 'duration' | 'volume';

export type IrrigationStartMode = 'now' | 'scheduled';

// ---- Planes y dominio ------------------------------------------------------

/**
 * Match con el tipo solicitado en el spec del prompt:
 *   { zoneId, mode, durationMinutes?, startAt?, frequency?, status }
 * Se extiende con campos visuales (no contractuales con backend) para soportar
 * el formulario; quedan opcionales para no cerrar contratos reales.
 */
export interface IrrigationPlan {
  zoneId: string;
  mode: IrrigationMode;
  durationMinutes?: number;
  startAt?: string;
  frequency?: IrrigationFrequency;
  status: IrrigationCommandStatus;

  // Extensiones visuales (todas opcionales — no especificadas a nivel backend):
  dosingMode?: IrrigationDosingMode;
  volumeLiters?: number;
  startMode?: IrrigationStartMode;
}

export interface IrrigationWarning {
  id: string;
  /** 'conflict' | 'rain' | 'dose' | 'window' | 'other' — libre, no exhaustivo. */
  kind: string;
  /** Mensaje user-facing. */
  message: string;
  /** Si true, el submit exige `ack === true`. */
  requiresAck: boolean;
}

export interface IrrigationBlockingError {
  id: string;
  field: 'duration' | 'volume' | 'permission' | 'tank' | 'other';
  message: string;
}

/**
 * Contexto físico/operativo que la UI consume para validar.
 * Todo `null` cuando no hay dato — no asumir cero.
 */
export interface IrrigationConstraints {
  /** Tope físico de la electroválvula en minutos. */
  maxValveDurationMin: number;
  /** Mínimo operativo (rechazar duraciones ridículas). */
  minValveDurationMin: number;
  /** Disponible en tanque ahora (L). */
  tankLitersAvailable: number | null;
  /** El usuario puede ejecutar manual en esta zona. */
  userCanIrrigateZone: boolean;
}

/**
 * Conversión cruzada (spec §3 "Conversión cruzada en vivo").
 * Calculada por el contenedor a partir de duración × caudal nominal de la zona,
 * o de volumen × área. Pasada al form ya resuelta para evitar lógica de negocio
 * en el componente.
 */
export interface IrrigationConversions {
  litersFromDuration?: number;
  mmFromDuration?: number;
  durationFromVolume?: number;
  mmFromVolume?: number;
}

// ---- Card de zona (resumen) ------------------------------------------------

export interface IrrigationZoneSummary {
  zoneId: string;
  zoneName: string;
  /** "Tomate Fase 3", "Lechuga", etc. */
  cropPhase: string;
  mode: IrrigationActiveMode;
  status: IrrigationZoneStatus;
  /** Plan vigente legible. */
  planLabel?: string;
  /** ISO 8601 de la próxima ejecución programada. */
  nextRunIso?: string | null;
  /** Humedad de suelo (%) y rango objetivo. */
  soilMoisturePct?: number | null;
  soilMoistureTargetMin?: number | null;
  soilMoistureTargetMax?: number | null;
  /** Cuando running: tiempo total y restante en seg. */
  runningTotalSec?: number;
  runningRemainingSec?: number;
  /** L/min en vivo cuando running. */
  flowLpm?: number | null;
  /** Volumen entregado vs estimado en L (running o success). */
  deliveredLiters?: number | null;
  estimatedLiters?: number | null;
  /** Causa legible del fallo cuando status='error'. */
  failureReason?: string;
  failureMinutesAgo?: number;
  /** Conflictos pendientes de reconocimiento. */
  hasConflict?: boolean;
}

export interface IrrigationGlobalState {
  fincaName: string;
  sectorName: string;
  zonesAuto: number;
  zonesManualRunning: number;
  zonesError: number;
  tankLitersAvailable: number;
  tankLitersCapacity: number;
  linePressureBar: number | null;
}

export interface IrrigationActivityEntry {
  id: string;
  /** ISO 8601. */
  timestamp: string;
  zoneName: string;
  message: string;
  status: IrrigationCommandStatus | 'running';
}

export interface IrrigationScreenData {
  global: IrrigationGlobalState;
  zones: IrrigationZoneSummary[];
  activity: IrrigationActivityEntry[];
}

// ---- Component prop types --------------------------------------------------

export interface IrrigationModeToggleProps {
  mode: IrrigationActiveMode;
  /**
   * Solicita un cambio de modo. El padre decide si abre el modal de
   * confirmación con la consecuencia explícita (spec §2c). El toggle
   * NO cambia el modo solo: el cambio es una acción confirmada.
   */
  onRequestChange: (next: IrrigationActiveMode) => void;
  disabled?: boolean;
  /** Si true, muestra badge "conflicto" junto al toggle. */
  conflict?: boolean;
}

/**
 * Match con el tipo solicitado en el spec del prompt; los demás props son
 * opcionales para soportar warnings, acks, conversión cruzada y cancel.
 */
export interface IrrigationFormProps {
  value: IrrigationPlan;
  onChange: (next: IrrigationPlan) => void;
  onSubmit: () => void;

  onCancel?: () => void;
  /** Restricciones físicas y de permisos. */
  constraints?: IrrigationConstraints;
  /** Lista de advertencias activas (no bloqueantes). */
  warnings?: IrrigationWarning[];
  /** Acks por warning.id. */
  acks?: Record<string, boolean>;
  onAckChange?: (warningId: string, value: boolean) => void;
  /** Conversiones derivadas calculadas por el contenedor. */
  conversions?: IrrigationConversions;
}

export interface IrrigationSummaryCardProps {
  zone: IrrigationZoneSummary;
  onRequestModeChange: (zoneId: string, next: IrrigationActiveMode) => void;
  onPressManual: (zoneId: string) => void;
  onPressViewPlan: (zoneId: string) => void;
  onPressHistory: (zoneId: string) => void;
  onPressStop: (zoneId: string) => void;
  onPressRetry: (zoneId: string) => void;
  onPressDiagnostic: (zoneId: string) => void;
  onPressRequestApproval: (zoneId: string) => void;
}
