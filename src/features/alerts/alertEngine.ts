/**
 * Motor de alertas — función pura.
 *
 * Diseño:
 *  - `evaluateReading` recibe una lectura, las reglas aplicables y el estado
 *    actual de alertas activas, y devuelve qué alertas crear y cuáles
 *    actualizar (sin tocar nada externo).
 *  - No tiene dependencia con stores, fetch, ni timers. Eso vive en el
 *    hook `useAlertSimulator` (dev) o donde se conecte el feed real.
 *  - Soporta cooldown: si ya existe una alerta `active`/`acknowledged` para
 *    la misma regla en la misma parcela y el cooldown no expiró, la regla
 *    no vuelve a disparar.
 *  - Soporta plantillas con tokens `{value}`, `{parcel}`, `{farm}`, `{min}`,
 *    `{max}`, `{threshold}`.
 *
 * Cuando llegue el feed real (sensorsStore o webhook desde la Raspberry Pi),
 * basta con llamar `evaluateReading` por cada lectura nueva y aplicar el
 * `EngineDecision` resultante al `alertsStore`.
 */

import type {
  Alert,
  AlertCategory,
  AlertRule,
  AlertRuleScope,
  AlertSeverity,
  AlertStatus,
  AlertTriggerContext,
  Farm,
  SensorMetric,
  SensorReading,
  ThresholdMap,
  Zone,
} from '@/types';

export interface EngineContext {
  /** Parcela donde se tomó la lectura. Necesaria para filtrar reglas y rellenar plantillas. */
  parcel: Zone;
  /** Finca a la que pertenece la parcela. */
  farm: Farm;
  /** Reglas candidatas (idealmente ya pre-filtradas por farmId). */
  rules: AlertRule[];
  /**
   * Alertas existentes que pueden colisionar con esta evaluación. Para
   * evitar duplicados, basta pasar las que estén `active` o `acknowledged`
   * para la misma parcela.
   */
  existingAlerts: Alert[];
  /** "Ahora" — inyectable para tests. Por defecto Date.now(). */
  now?: Date;
}

export interface AlertCandidate {
  ruleId: string;
  alert: Omit<Alert, 'id'>;
}

export interface EngineDecision {
  /** Alertas nuevas a crear (sin id; el store lo asigna). */
  toCreate: AlertCandidate[];
  /**
   * Alertas existentes que deberían actualizarse (típicamente: bajar
   * severidad o auto-resolver cuando la lectura volvió al rango).
   */
  toUpdate: { id: string; patch: Partial<Alert> }[];
}

/* ─────────────────────────── helpers públicos ─────────────────────────── */

/** Determina si una regla aplica a la parcela/finca de la lectura. */
export function ruleAppliesToParcel(scope: AlertRuleScope, parcel: Zone): boolean {
  switch (scope.kind) {
    case 'global':
      return true;
    case 'farm':
      return scope.farmId === parcel.farmId;
    case 'parcel':
      return scope.parcelId === parcel.id;
  }
}

/**
 * Evalúa el comparador de la regla contra el valor de la lectura. Devuelve
 * `null` si la condición no se cumple, o un `AlertTriggerContext` si sí.
 */
export function evaluateCondition(
  rule: AlertRule,
  reading: SensorReading,
): AlertTriggerContext | null {
  if (rule.metric !== reading.metric) return null;
  const v = reading.value;

  switch (rule.comparator) {
    case 'below':
      if (rule.threshold === undefined) return null;
      if (v < rule.threshold) {
        return {
          metric: reading.metric,
          value: v,
          unit: reading.unit,
          comparator: 'below',
          thresholdValue: rule.threshold,
        };
      }
      return null;
    case 'above':
      if (rule.threshold === undefined) return null;
      if (v > rule.threshold) {
        return {
          metric: reading.metric,
          value: v,
          unit: reading.unit,
          comparator: 'above',
          thresholdValue: rule.threshold,
        };
      }
      return null;
    case 'equals':
      if (rule.threshold === undefined) return null;
      if (v === rule.threshold) {
        return {
          metric: reading.metric,
          value: v,
          unit: reading.unit,
          comparator: 'equals',
          thresholdValue: rule.threshold,
        };
      }
      return null;
    case 'out_of_range': {
      if (rule.thresholdMin === undefined || rule.thresholdMax === undefined) return null;
      if (v < rule.thresholdMin || v > rule.thresholdMax) {
        return {
          metric: reading.metric,
          value: v,
          unit: reading.unit,
          comparator: 'out_of_range',
          thresholdMin: rule.thresholdMin,
          thresholdMax: rule.thresholdMax,
        };
      }
      return null;
    }
  }
}

/** Reemplaza tokens en un template string. Tokens desconocidos quedan tal cual. */
export function renderTemplate(
  template: string,
  ctx: { parcel: Zone; farm: Farm; trigger: AlertTriggerContext },
): string {
  const valueStr = `${ctx.trigger.value}${ctx.trigger.unit}`;
  return template
    .replace(/\{parcel\}/g, ctx.parcel.name)
    .replace(/\{farm\}/g, ctx.farm.name)
    .replace(/\{value\}/g, valueStr)
    .replace(/\{min\}/g, ctx.trigger.thresholdMin?.toString() ?? '')
    .replace(/\{max\}/g, ctx.trigger.thresholdMax?.toString() ?? '')
    .replace(/\{threshold\}/g, ctx.trigger.thresholdValue?.toString() ?? '');
}

/**
 * Devuelve true si la regla está en cooldown contra alertas previas
 * (existe una alerta no resuelta para la misma regla+parcela dentro del
 * período de cooldown).
 */
export function isInCooldown(
  rule: AlertRule,
  parcelId: string,
  existing: Alert[],
  now: Date,
): boolean {
  const cooldownMs = rule.cooldownMinutes * 60_000;
  return existing.some((a) => {
    if (a.ruleId !== rule.id) return false;
    if (a.zoneId !== parcelId) return false;
    if (a.status === 'resolved') return false;
    const created = new Date(a.createdAt).getTime();
    return now.getTime() - created < cooldownMs;
  });
}

/* ─────────────────────────── decisión principal ─────────────────────────── */

/**
 * Evalúa una sola lectura. Devuelve qué alertas crear y cuáles actualizar.
 *
 * Reglas de auto-resolución: si la última alerta de una regla está activa
 * pero la condición ya no se cumple, la marca como `resolved` con
 * `resolvedAt = now`. Esto evita inboxes con basura cuando el clima vuelve
 * a la normalidad sin que el operador toque nada.
 */
export function evaluateReading(
  reading: SensorReading,
  ctx: EngineContext,
): EngineDecision {
  const now = ctx.now ?? new Date();
  const decision: EngineDecision = { toCreate: [], toUpdate: [] };

  const applicable = ctx.rules.filter(
    (r) =>
      r.enabled &&
      r.metric === reading.metric &&
      ruleAppliesToParcel(r.scope, ctx.parcel),
  );

  for (const rule of applicable) {
    const triggered = evaluateCondition(rule, reading);
    const lastForRule = ctx.existingAlerts
      .filter((a) => a.ruleId === rule.id && a.zoneId === ctx.parcel.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

    if (triggered) {
      // Cooldown: no duplicar si ya hay una alerta abierta reciente.
      if (isInCooldown(rule, ctx.parcel.id, ctx.existingAlerts, now)) continue;

      const title = rule.titleTemplate
        ? renderTemplate(rule.titleTemplate, {
            parcel: ctx.parcel,
            farm: ctx.farm,
            trigger: triggered,
          })
        : rule.name;
      const message = rule.messageTemplate
        ? renderTemplate(rule.messageTemplate, {
            parcel: ctx.parcel,
            farm: ctx.farm,
            trigger: triggered,
          })
        : `${rule.metric} = ${triggered.value}${triggered.unit}`;

      decision.toCreate.push({
        ruleId: rule.id,
        alert: {
          farmId: ctx.parcel.farmId,
          zoneId: ctx.parcel.id,
          ruleId: rule.id,
          category: rule.category,
          severity: rule.severity,
          status: 'active',
          title,
          message,
          trigger: triggered,
          createdAt: now.toISOString(),
        },
      });
    } else if (lastForRule && (lastForRule.status === 'active' || lastForRule.status === 'acknowledged')) {
      // Auto-resolución: la condición ya no se cumple ⇒ cerrar.
      decision.toUpdate.push({
        id: lastForRule.id,
        patch: { status: 'resolved' as AlertStatus, resolvedAt: now.toISOString() },
      });
    }
  }

  return decision;
}

/**
 * Procesa varias lecturas en lote. Útil para el simulador o para una
 * sincronización por bloques desde la Raspberry Pi.
 */
export function evaluateBatch(
  readings: SensorReading[],
  ctx: EngineContext,
): EngineDecision {
  let acc: EngineDecision = { toCreate: [], toUpdate: [] };
  let virtualExisting = ctx.existingAlerts;
  for (const r of readings) {
    const d = evaluateReading(r, { ...ctx, existingAlerts: virtualExisting });
    acc = {
      toCreate: [...acc.toCreate, ...d.toCreate],
      toUpdate: [...acc.toUpdate, ...d.toUpdate],
    };
    // Inyectar virtualmente las recién creadas para que el cooldown aplique
    // dentro del mismo lote.
    virtualExisting = [
      ...virtualExisting,
      ...d.toCreate.map((c, i) => ({
        ...c.alert,
        id: `__virtual_${i}_${c.ruleId}`,
      })),
    ];
  }
  return acc;
}

/* ─────────────────────────── derivación de reglas system ─────────────────────────── */

/**
 * Construye las reglas `system` correspondientes a los umbrales de una
 * parcela. Por cada métrica habilitada genera hasta 4 reglas:
 *
 *   - critical_low  (severity=critical, comparator=below, threshold=criticalMin)
 *   - low           (severity=warning,  comparator=below, threshold=idealMin)
 *   - high          (severity=warning,  comparator=above, threshold=idealMax)
 *   - critical_high (severity=critical, comparator=above, threshold=criticalMax)
 *
 * Solo emite las que tengan umbral definido. El llamador (parcelsStore) se
 * encarga de hacer diff con las existentes para crear/actualizar/borrar.
 */
export function buildSystemRulesForParcel(args: {
  parcel: Zone;
  thresholds: ThresholdMap;
  now?: Date;
}): AlertRule[] {
  const now = (args.now ?? new Date()).toISOString();
  const out: AlertRule[] = [];

  for (const threshold of Object.values(args.thresholds)) {
    if (!threshold || !threshold.enabled) continue;
    const metric = threshold.metric;

    const baseId = `ar_sys_${args.parcel.id}_${metric}`;
    const baseScope: AlertRuleScope = {
      kind: 'parcel',
      farmId: args.parcel.farmId,
      parcelId: args.parcel.id,
    };
    const category: AlertCategory = 'sensor';

    const make = (
      kind: 'critical_low' | 'low' | 'high' | 'critical_high',
      severity: AlertSeverity,
      comparator: 'below' | 'above',
      threshold_v: number,
    ): AlertRule => ({
      id: `${baseId}_${kind}`,
      name: titleFor(metric, kind),
      description: `Regla automática derivada del cultivo (${kind}).`,
      source: 'system',
      enabled: true,
      scope: baseScope,
      metric,
      category,
      severity,
      comparator,
      threshold: threshold_v,
      durationMinutes: 0,
      cooldownMinutes: severity === 'critical' ? 15 : 30,
      channels: ['in_app'],
      titleTemplate: titleTemplateFor(metric, kind),
      messageTemplate: messageTemplateFor(metric, kind),
      sourceParcelId: args.parcel.id,
      sourceKind: `${metric}:${kind}`,
      createdAt: now,
      updatedAt: now,
    });

    if (threshold.criticalMin !== undefined) {
      out.push(make('critical_low', 'critical', 'below', threshold.criticalMin));
    }
    if (threshold.idealMin !== undefined) {
      out.push(make('low', 'warning', 'below', threshold.idealMin));
    }
    if (threshold.idealMax !== undefined) {
      out.push(make('high', 'warning', 'above', threshold.idealMax));
    }
    if (threshold.criticalMax !== undefined) {
      out.push(make('critical_high', 'critical', 'above', threshold.criticalMax));
    }
  }

  return out;
}

const METRIC_LABEL_ES: Partial<Record<SensorMetric, string>> = {
  soil_moisture: 'Humedad de suelo',
  soil_temperature: 'Temperatura de suelo',
  air_temperature: 'Temperatura del aire',
  humidity: 'Humedad relativa',
  ph: 'pH del suelo',
  ec: 'Conductividad (EC)',
  light_intensity: 'Intensidad de luz',
  vpd: 'VPD',
  rainfall_24h: 'Lluvia 24h',
  wind_speed: 'Velocidad del viento',
  gdd_accumulated: 'Grados-día',
};

function labelFor(metric: SensorMetric): string {
  return METRIC_LABEL_ES[metric] ?? metric;
}

function titleFor(
  metric: SensorMetric,
  kind: 'critical_low' | 'low' | 'high' | 'critical_high',
): string {
  const label = labelFor(metric);
  switch (kind) {
    case 'critical_low':
      return `${label} crítica baja`;
    case 'low':
      return `${label} baja`;
    case 'high':
      return `${label} alta`;
    case 'critical_high':
      return `${label} crítica alta`;
  }
}

function titleTemplateFor(
  metric: SensorMetric,
  kind: 'critical_low' | 'low' | 'high' | 'critical_high',
): string {
  const t = titleFor(metric, kind);
  return `${t} en {parcel}`;
}

function messageTemplateFor(
  metric: SensorMetric,
  kind: 'critical_low' | 'low' | 'high' | 'critical_high',
): string {
  const label = labelFor(metric).toLowerCase();
  switch (kind) {
    case 'critical_low':
      return `${label} en {value}, por debajo del mínimo crítico ({threshold}).`;
    case 'low':
      return `${label} en {value}, por debajo del mínimo ideal ({threshold}).`;
    case 'high':
      return `${label} en {value}, por encima del máximo ideal ({threshold}).`;
    case 'critical_high':
      return `${label} en {value}, por encima del máximo crítico ({threshold}).`;
  }
}
