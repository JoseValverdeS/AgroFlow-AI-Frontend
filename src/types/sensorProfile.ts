/**
 * Perfil de configuración para el dispositivo físico de sensado.
 *
 * Un perfil agrupa qué métricas mide un dispositivo, cada cuánto, y con qué
 * umbrales dispara alertas. El usuario asocia un perfil a la parcela cuando
 * la crea, y puede elegir entre presets o un perfil custom.
 */

import type { SensorMetric } from './sensor';

export type SensorProfileTier = 'basic' | 'standard' | 'advanced' | 'custom';

export interface SensorProfileChannel {
  metric: SensorMetric;
  /** Frecuencia de muestreo sugerida (minutos). */
  sampleEveryMinutes: number;
  /** Umbral de alerta inferior (opcional). Unidad implícita por la métrica. */
  warnBelow?: number;
  /** Umbral de alerta superior (opcional). */
  warnAbove?: number;
}

export interface SensorProfile {
  id: string;
  /** Nombre comercial del perfil. */
  name: string;
  /** Descripción corta para el selector. */
  description: string;
  tier: SensorProfileTier;
  /** Canales habilitados en el perfil. */
  channels: SensorProfileChannel[];
  /** Indica si requiere cámara IP además de sensores. */
  includesCamera: boolean;
  /** Etiqueta de hardware sugerida. Ej: "AgroNode Lite", "AgroNode Pro". */
  recommendedDevice?: string;
  /** True si es un preset del sistema (read-only). */
  isPreset: boolean;
}
