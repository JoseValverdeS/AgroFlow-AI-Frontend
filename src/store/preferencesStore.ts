import { create } from 'zustand';

/**
 * preferencesStore — preferencias de la app accesibles desde la pantalla de
 * Ajustes (notificaciones, unidades, idioma, sincronización, IA, privacidad).
 *
 * Persistencia: por ahora vive en memoria. Cuando exista AsyncStorage o un
 * backend de preferencias por usuario, hidratar/persistir desde aquí sin
 * cambiar la API. Cualquier mutación es síncrona y optimista — los
 * componentes pueden suscribirse y reaccionar de inmediato.
 *
 * Diseño:
 *  - Los toggles individuales se exponen como flags planas para que las
 *    pantallas no tengan que destructurar objetos profundos.
 *  - Las acciones son atómicas; cualquier consumer puede hacer toggle de
 *    una sola flag sin afectar el resto.
 */

export type UnitSystem = 'metric' | 'imperial';
export type TemperatureUnit = 'celsius' | 'fahrenheit';
export type DateFormat = 'dmy' | 'mdy' | 'ymd';
export type LanguageCode = 'es' | 'en' | 'pt';
export type AiAutoApply = 'never' | 'lowRisk' | 'always';

export interface NotificationPrefs {
  pushEnabled: boolean;
  /** Alertas críticas no se pueden silenciar — se mantiene `true` y `locked`. */
  criticalAlerts: boolean;
  irrigationReminders: boolean;
  weeklyReports: boolean;
  productUpdates: boolean;
  quietHoursEnabled: boolean;
  /** Hora de inicio en formato 24h "HH:MM". */
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface UnitsPrefs {
  system: UnitSystem;
  temperature: TemperatureUnit;
  dateFormat: DateFormat;
  language: LanguageCode;
  /** Etiqueta de región / país (libre). */
  region: string;
}

export interface SyncPrefs {
  autoSync: boolean;
  /** Solo sincroniza con red Wi-Fi. */
  wifiOnly: boolean;
  /** Sincroniza al abrir la app. */
  syncOnLaunch: boolean;
  /** Subir lecturas de sensores cuando hay lote pendiente. */
  uploadSensorBatches: boolean;
  /** Última sincronización exitosa (ISO). null = nunca. */
  lastSyncIso: string | null;
}

export interface AiPrefs {
  /** Genera recomendaciones automáticas con IA. */
  recommendationsEnabled: boolean;
  /** Aplicar acciones sugeridas automáticamente. */
  autoApply: AiAutoApply;
  /** Confianza mínima (0-100) para mostrar recomendaciones. */
  confidenceThreshold: number;
  /** Permitir entrenar el modelo con datos anonimizados de la finca. */
  shareTrainingData: boolean;
}

export interface PrivacyPrefs {
  /** Telemetría de uso anónima. */
  analytics: boolean;
  /** Reportes de crash automáticos. */
  crashReports: boolean;
  /** Compartir ubicación de la finca con terceros aliados. */
  shareLocation: boolean;
  /** Sincroniza datos meteorológicos externos. */
  weatherSharing: boolean;
}

interface PreferencesState {
  notifications: NotificationPrefs;
  units: UnitsPrefs;
  sync: SyncPrefs;
  ai: AiPrefs;
  privacy: PrivacyPrefs;

  // Mutadores genéricos.
  setNotificationFlag: <K extends keyof NotificationPrefs>(
    key: K,
    value: NotificationPrefs[K],
  ) => void;
  setUnitsFlag: <K extends keyof UnitsPrefs>(key: K, value: UnitsPrefs[K]) => void;
  setSyncFlag: <K extends keyof SyncPrefs>(key: K, value: SyncPrefs[K]) => void;
  setAiFlag: <K extends keyof AiPrefs>(key: K, value: AiPrefs[K]) => void;
  setPrivacyFlag: <K extends keyof PrivacyPrefs>(
    key: K,
    value: PrivacyPrefs[K],
  ) => void;

  /** Marca una sincronización como ejecutada ahora. */
  markSyncedNow: () => void;
  /** Restablece todas las preferencias al default. */
  reset: () => void;
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  pushEnabled: true,
  criticalAlerts: true,
  irrigationReminders: true,
  weeklyReports: false,
  productUpdates: false,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '06:00',
};

const DEFAULT_UNITS: UnitsPrefs = {
  system: 'metric',
  temperature: 'celsius',
  dateFormat: 'dmy',
  language: 'es',
  region: 'Costa Rica',
};

const DEFAULT_SYNC: SyncPrefs = {
  autoSync: true,
  wifiOnly: true,
  syncOnLaunch: true,
  uploadSensorBatches: true,
  lastSyncIso: null,
};

const DEFAULT_AI: AiPrefs = {
  recommendationsEnabled: true,
  autoApply: 'lowRisk',
  confidenceThreshold: 70,
  shareTrainingData: false,
};

const DEFAULT_PRIVACY: PrivacyPrefs = {
  analytics: true,
  crashReports: true,
  shareLocation: false,
  weatherSharing: true,
};

export const usePreferencesStore = create<PreferencesState>((set) => ({
  notifications: DEFAULT_NOTIFICATIONS,
  units: DEFAULT_UNITS,
  sync: DEFAULT_SYNC,
  ai: DEFAULT_AI,
  privacy: DEFAULT_PRIVACY,

  setNotificationFlag: (key, value) =>
    set((s) => ({ notifications: { ...s.notifications, [key]: value } })),
  setUnitsFlag: (key, value) =>
    set((s) => ({ units: { ...s.units, [key]: value } })),
  setSyncFlag: (key, value) => set((s) => ({ sync: { ...s.sync, [key]: value } })),
  setAiFlag: (key, value) => set((s) => ({ ai: { ...s.ai, [key]: value } })),
  setPrivacyFlag: (key, value) =>
    set((s) => ({ privacy: { ...s.privacy, [key]: value } })),

  markSyncedNow: () =>
    set((s) => ({ sync: { ...s.sync, lastSyncIso: new Date().toISOString() } })),

  reset: () =>
    set({
      notifications: DEFAULT_NOTIFICATIONS,
      units: DEFAULT_UNITS,
      sync: DEFAULT_SYNC,
      ai: DEFAULT_AI,
      privacy: DEFAULT_PRIVACY,
    }),
}));

// ---------- Helpers de presentación ----------------------------------------

/** Etiqueta legible para el sistema de unidades. */
export function unitSystemLabel(s: UnitSystem): string {
  return s === 'metric' ? 'Métrico' : 'Imperial';
}

export function temperatureUnitLabel(t: TemperatureUnit): string {
  return t === 'celsius' ? '°C' : '°F';
}

export function languageLabel(l: LanguageCode): string {
  switch (l) {
    case 'es':
      return 'Español';
    case 'en':
      return 'English';
    case 'pt':
      return 'Português';
  }
}

export function dateFormatLabel(d: DateFormat): string {
  switch (d) {
    case 'dmy':
      return 'DD/MM/AAAA';
    case 'mdy':
      return 'MM/DD/AAAA';
    case 'ymd':
      return 'AAAA-MM-DD';
  }
}

export function aiAutoApplyLabel(a: AiAutoApply): string {
  switch (a) {
    case 'never':
      return 'Solo sugerir';
    case 'lowRisk':
      return 'Solo bajo riesgo';
    case 'always':
      return 'Siempre aplicar';
  }
}
