import type { SensorMetric } from './sensor';
import type { AlertSeverity, AlertCategory } from './alert';

/**
 * Reglas de alerta — la *configuración* que evalúa el motor contra cada
 * lectura entrante. Una regla puede ser:
 *
 *  - `system` : auto-generada al guardar umbrales de cultivo en una parcela.
 *               Es read-only en la UI: el usuario solo la habilita/deshabilita.
 *               Sus valores se sincronizan con `Zone.thresholds`.
 *  - `user`   : creada manualmente por el operador para casos extra
 *               (alertas de mantenimiento, condiciones específicas, etc).
 *
 * Diseño inmutable amigable: la regla guarda su `comparator` y los
 * umbrales necesarios. El motor las evalúa en O(N reglas × M lecturas).
 */

export type AlertRuleSource = 'system' | 'user';

export type AlertRuleScope =
  /** Aplica a todas las parcelas de la finca. */
  | { kind: 'farm'; farmId: string }
  /** Aplica solo a una parcela. */
  | { kind: 'parcel'; farmId: string; parcelId: string }
  /** Aplica a todas las fincas del usuario (regla global). */
  | { kind: 'global' };

/** Operador de comparación contra el(los) umbral(es). */
export type AlertRuleComparator =
  /** lectura < threshold. */
  | 'below'
  /** lectura > threshold. */
  | 'above'
  /** lectura fuera de [thresholdMin, thresholdMax]. */
  | 'out_of_range'
  /** lectura == threshold (poco común, p.ej. estados discretos). */
  | 'equals';

/** Canales de notificación (placeholder, integración futura). */
export type AlertChannel = 'in_app' | 'push' | 'email' | 'sms';

export interface AlertRule {
  id: string;
  /** Nombre legible. Ej: "Humedad de suelo crítica baja". */
  name: string;
  /** Descripción opcional (mostrada en detalle). */
  description?: string;
  source: AlertRuleSource;
  /** Si la regla está activa. Read-only en system → solo on/off. */
  enabled: boolean;
  scope: AlertRuleScope;
  /** Métrica leída que se evalúa. */
  metric: SensorMetric;
  category: AlertCategory;
  severity: AlertSeverity;
  comparator: AlertRuleComparator;
  /** Umbral único (para below/above/equals). Unidad implícita por métrica. */
  threshold?: number;
  /** Umbral mínimo (para out_of_range). */
  thresholdMin?: number;
  /** Umbral máximo (para out_of_range). */
  thresholdMax?: number;
  /**
   * Duración mínima en minutos durante la cual la condición debe mantenerse
   * antes de disparar la alerta. Default 0 (dispara con la primera lectura).
   * Útil para evitar falsos positivos por picos transitorios.
   */
  durationMinutes: number;
  /**
   * Tiempo en minutos durante el cual la regla NO vuelve a disparar después
   * de generar una alerta activa. Default 30. Evita inundar el inbox.
   */
  cooldownMinutes: number;
  /** Canales por los que se notifica al disparar. */
  channels: AlertChannel[];
  /**
   * Plantilla de título/mensaje. Acepta tokens:
   *  {parcel}  → nombre de parcela
   *  {farm}    → nombre de finca
   *  {value}   → valor leído con unidad
   *  {min}     → thresholdMin
   *  {max}     → thresholdMax
   *  {threshold} → threshold
   * El motor las resuelve antes de crear la Alert.
   */
  titleTemplate?: string;
  messageTemplate?: string;
  /**
   * Vínculo a la parcela origen, cuando `source = system`. Permite regenerar
   * la regla cuando cambian los umbrales del cultivo.
   */
  sourceParcelId?: string;
  /** Métrica clave en system rules (ej. 'soil_moisture:critical_low'). */
  sourceKind?: string;
  createdAt: string;
  updatedAt: string;
}
