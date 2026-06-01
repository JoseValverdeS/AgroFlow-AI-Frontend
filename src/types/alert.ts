import type { SensorMetric } from './sensor';

/**
 * Severidad: nivel de urgencia para el operador.
 *  - info     : informativa, no requiere acción.
 *  - warning  : atender en horas; valor fuera del rango ideal.
 *  - critical : atender ya; valor fuera del rango crítico o acción
 *               preventiva fallida (ej: válvula no abrió).
 */
export type AlertSeverity = 'info' | 'warning' | 'critical';

/**
 * Origen lógico de la alerta. Los filtros de la UI agrupan por categoría.
 *  - sensor     : disparada por una lectura física fuera de umbrales.
 *  - irrigation : asociada al subsistema de riego.
 *  - camera     : asociada a un stream de cámara (caída de feed, detección).
 *  - system     : alertas del sistema (sync, batería de nodo, conectividad).
 */
export type AlertCategory = 'sensor' | 'irrigation' | 'camera' | 'system';

/**
 * Ciclo de vida de la alerta. La regla la genera con `active`. El operador
 * la mueve a `acknowledged` (vista pero pendiente) o directamente a
 * `resolved`. Una alerta `snoozed` queda silenciada hasta `snoozedUntil`
 * (útil para mantenimientos planeados). El motor nunca crea duplicados de
 * una alerta activa para la misma regla+parcela mientras dure el cooldown.
 */
export type AlertStatus = 'active' | 'acknowledged' | 'resolved' | 'snoozed';

/**
 * Comparador de la condición evaluada. Refleja qué tipo de violación
 * disparó la alerta. La UI lo usa para componer copy ("por debajo de",
 * "por encima de", "fuera de rango").
 */
export type AlertComparator = 'below' | 'above' | 'out_of_range' | 'equals';

/**
 * Contexto numérico capturado en el momento del disparo. Permite mostrar en
 * la UI "Lectura 28% — umbral mínimo 35%" sin tener que rebuscar en el
 * histórico de lecturas.
 */
export interface AlertTriggerContext {
  metric: SensorMetric;
  /** Valor leído que disparó la alerta. */
  value: number;
  /** Unidad de la lectura (ej: '%', '°C', 'lux'). */
  unit: string;
  /** Comparador usado al evaluar la regla. */
  comparator: AlertComparator;
  /** Umbral relevante (el que se rompió). */
  thresholdValue?: number;
  /** Umbral inferior, cuando la regla es de rango. */
  thresholdMin?: number;
  /** Umbral superior, cuando la regla es de rango. */
  thresholdMax?: number;
}

/**
 * Alerta = evento. La regla es la *configuración*; la alerta es la
 * *ocurrencia*. Las alertas son inmutables salvo por su ciclo de vida
 * (status + timestamps de acknowledge/resolve).
 */
export interface Alert {
  id: string;
  farmId: string;
  zoneId?: string;
  /** Regla que originó la alerta. Vacío si fue manual o de sistema. */
  ruleId?: string;
  category: AlertCategory;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  /** Detalles del valor que disparó la alerta (si aplica). */
  trigger?: AlertTriggerContext;
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  /** Si la alerta está silenciada hasta este ISO timestamp. */
  snoozedUntil?: string;
}
