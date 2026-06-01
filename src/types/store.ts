/**
 * Contratos del estado global y de los formularios.
 *
 * Diseño:
 *  - AppStatus: estado transversal mínimo (red, sync, finca activa, alertas).
 *  - AuthState: sesión user-side. El token NO vive aquí; vive en SecureStore.
 *  - DashboardStoreState: view-model del dashboard (loading + payload).
 *  - IrrigationDraft / IrrigationFormErrors: estado local del formulario de
 *    riego — vive en un useReducer dentro del hook, no en Zustand, para que
 *    cada pantalla tenga su propio borrador sin colisionar.
 *
 * Convención: separamos `*State` (datos) de `*Actions` (mutadores) y
 * exportamos `*Store = *State & *Actions` para que selectores y tests
 * puedan tipar sobre el shape de datos sin arrastrar las funciones.
 */

import type { DashboardData } from '@/features/dashboard/types';
import type {
  IrrigationConstraints,
  IrrigationPlan,
} from '@/features/irrigation/types';

// ============================================================================
// AppStatus
// ============================================================================

/** Estado transversal de la app que cualquier pantalla puede consultar. */
export interface AppStatus {
  isOnline: boolean;
  /** ISO 8601 de la última sincronización exitosa. */
  lastSyncAt?: string;
  /** Finca activa (multi-tenant). Persistido. */
  activeFarmId?: string;
  /** Hay >=1 alerta crítica sin reconocer. Recalculado por alertsStore. */
  hasCriticalAlerts: boolean;
}

export interface AppActions {
  setOnline: (online: boolean) => void;
  markSync: (atIso?: string) => void;
  setActiveFarm: (farmId: string | undefined) => void;
  setCriticalAlerts: (has: boolean) => void;
  reset: () => void;
}

export type AppStoreState = AppStatus & AppActions;

// ============================================================================
// Auth
// ============================================================================

export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';

/** Contrato pedido en el spec del prompt. */
export interface AuthState {
  userId?: string;
  sessionStatus: SessionStatus;
}

// ============================================================================
// Dashboard
// ============================================================================

export type DashboardLoadingStatus = 'idle' | 'loading' | 'success' | 'error';

export interface DashboardState {
  status: DashboardLoadingStatus;
  data: DashboardData | null;
  error: string | null;
  /** ISO 8601 del último fetch terminado (con éxito). */
  fetchedAt: string | null;
}

export interface DashboardActions {
  startLoading: () => void;
  setData: (data: DashboardData, atIso?: string) => void;
  setError: (message: string) => void;
  reset: () => void;
}

export type DashboardStoreState = DashboardState & DashboardActions;

// ============================================================================
// Irrigation form (local, no global)
// ============================================================================

export type IrrigationDraft = IrrigationPlan;

export type IrrigationBlockingId =
  | 'duration-min'
  | 'duration-max'
  | 'volume-min'
  | 'tank'
  | 'permission';

export interface IrrigationFormErrors {
  blocking: IrrigationBlockingId[];
  /** IDs de warnings con `requiresAck` aún sin reconocer. */
  pendingAcks: string[];
}

export interface IrrigationFormSnapshot {
  draft: IrrigationDraft;
  constraints: IrrigationConstraints;
  errors: IrrigationFormErrors;
  isValid: boolean;
  canSubmit: boolean;
}
