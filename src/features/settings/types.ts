/**
 * Tipos del feature Settings.
 *
 * Diseño dirigido por intención del usuario (spec UX):
 * Account → Preferencias → Privacidad → Ayuda → Acciones destacadas.
 *
 * Los valores de toggle/value se mantienen serializables para que
 * `mock-settings.json` pueda ser fuente de verdad en tests y onboarding offline.
 */

// ---- Row primitivo (contrato pedido en el prompt) -------------------------

export type SettingsRowType = 'link' | 'toggle' | 'value';

export interface SettingsRowItem {
  id: string;
  label: string;
  type: SettingsRowType;
  /** 'value' → string mostrado a la derecha. 'toggle' → boolean. 'link' → undefined. */
  value?: string | boolean;
  /** Acción destructiva (logout, eliminar cuenta). Aplica color de advertencia. */
  danger?: boolean;

  // ---- Extensiones opcionales (no rompen el contrato base) ----
  /** Subtítulo en una línea (spec: explicación corta debajo del label). */
  description?: string;
  /** Nombre lógico de icono (mapeo a SF Symbol / Lucide se resuelve fuera). */
  icon?: string;
  /** Ruta Expo Router cuando type='link'. */
  href?: string;
  /** Estado contextual para permisos. */
  status?: 'granted' | 'whileInUse' | 'denied' | 'unknown';
  /** Si true, deshabilita el toggle (p.ej. notificaciones críticas bloqueadas). */
  locked?: boolean;
  /** ID estable para tests (`settings-row-${testId}`). Default: `id`. */
  testId?: string;
}

// ---- Sección (contrato pedido en el prompt) -------------------------------

export interface SettingsSectionProps {
  title: string;
  items: SettingsRowItem[];

  // ---- Extensiones opcionales ----
  /** Texto secundario debajo del título. */
  hint?: string;
  /** Handler unificado para items 'link' y 'value'. */
  onPressItem?: (item: SettingsRowItem) => void;
  /** Handler para 'toggle' (item, nuevoValor). */
  onToggle?: (item: SettingsRowItem, next: boolean) => void;
}

// ---- Modelo de pantalla ---------------------------------------------------

export type SettingsThemeMode = 'light' | 'dark' | 'system';

export interface AccountSummary {
  /** UUID Supabase. */
  id: string;
  fullName: string;
  email: string;
  /** 'productor' | 'tecnico' | 'admin' — fuente: tabla `profiles.role` (Supabase). */
  role: string;
  /** Plan comercial — backend no especificado. */
  plan?: string;
  avatarUrl?: string | null;
}

export interface SettingsSection {
  id: string;
  title: string;
  hint?: string;
  items: SettingsRowItem[];
}

export interface SettingsData {
  account: AccountSummary;
  /** Versión legible (ej. '1.0.0'). Inyectada por el contenedor. */
  appVersion: string;
  sections: SettingsSection[];
}

// ---- Props de componentes auxiliares -------------------------------------

export interface ThemeSelectorProps {
  value: SettingsThemeMode;
  onChange: (next: SettingsThemeMode) => void;
  testID?: string;
}