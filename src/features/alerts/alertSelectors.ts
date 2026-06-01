import type { Alert, AlertSeverity, AlertStatus, Farm, Zone } from '@/types';
import { compareAlertPriority } from './alertPriority';

/**
 * Selectores derivados sobre el array de alertas. Vienen como funciones
 * puras para usar dentro de `useMemo` en el componente. NUNCA llamar como
 * selector directo de zustand, porque devuelven referencias nuevas en cada
 * render y disparan loops infinitos con `useSyncExternalStore`.
 */

export interface AlertFilters {
  severity?: AlertSeverity[];
  farmId?: string;
  zoneId?: string;
  /** Texto libre que se busca en title/message/parcel/farm. */
  query?: string;
}

/** Devuelve solo las alertas activas (status='active'). */
export function selectActive(alerts: Alert[], now = new Date()): Alert[] {
  return alerts
    .filter((a) => {
      if (a.status === 'active') return true;
      if (a.status === 'snoozed' && a.snoozedUntil) {
        return new Date(a.snoozedUntil).getTime() <= now.getTime();
      }
      return false;
    })
    .sort(compareAlertPriority);
}

/** Devuelve alertas reconocidas pero no resueltas. */
export function selectAcknowledged(alerts: Alert[]): Alert[] {
  return alerts.filter((a) => a.status === 'acknowledged').sort(compareAlertPriority);
}

/** Devuelve alertas resueltas o snoozed sin vencer (historial). */
export function selectHistory(alerts: Alert[]): Alert[] {
  return alerts
    .filter((a) => a.status === 'resolved')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Aplica filtros de UI sobre cualquier subset. */
export function applyFilters(alerts: Alert[], f: AlertFilters): Alert[] {
  let out = alerts;
  if (f.severity && f.severity.length > 0) {
    out = out.filter((a) => f.severity!.includes(a.severity));
  }
  if (f.farmId) out = out.filter((a) => a.farmId === f.farmId);
  if (f.zoneId) out = out.filter((a) => a.zoneId === f.zoneId);
  if (f.query && f.query.trim().length > 0) {
    const q = f.query.toLowerCase();
    out = out.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || a.message.toLowerCase().includes(q),
    );
  }
  return out;
}

/** Cuenta alertas que requieren atención (active + critical). */
export function countNeedsAttention(alerts: Alert[]): number {
  return alerts.filter(
    (a) => a.status === 'active' && a.severity === 'critical',
  ).length;
}

/** Resumen de severidad para badges. */
export function severityCounts(alerts: Alert[]): Record<AlertSeverity, number> {
  const out: Record<AlertSeverity, number> = { critical: 0, warning: 0, info: 0 };
  for (const a of alerts) {
    if (a.status === 'resolved') continue;
    out[a.severity]++;
  }
  return out;
}

/** Filtros estándar por estado para construir tabs. */
export const STATUS_TAB_FILTERS: Record<'active' | 'acknowledged' | 'history', AlertStatus[]> = {
  active: ['active', 'snoozed'],
  acknowledged: ['acknowledged'],
  history: ['resolved'],
};

/**
 * Estructura de agrupación: una finca con N parcelas, cada parcela con sus
 * alertas. Las alertas vienen ordenadas por prioridad dentro de cada
 * parcela. Un grupo "Sin parcela" recoge alertas con `zoneId` vacío
 * (típicamente alertas de sistema o de toda la finca).
 */
export interface ParcelGroup {
  parcelId: string | null;
  parcelName: string;
  cropLabel?: string;
  alerts: Alert[];
  /** Conteos por severidad para el header del grupo. */
  counts: Record<AlertSeverity, number>;
}

export interface FarmGroup {
  farmId: string;
  farmName: string;
  parcels: ParcelGroup[];
  /** Total de alertas en la finca (suma de todas las parcelas). */
  total: number;
  counts: Record<AlertSeverity, number>;
}

interface GroupContext {
  farms: Farm[];
  parcels: Zone[];
  cropLabel?: (parcel: Zone) => string;
}

function emptyCounts(): Record<AlertSeverity, number> {
  return { critical: 0, warning: 0, info: 0 };
}

/**
 * Agrupa alertas en estructura jerárquica Finca → Parcela. Usar dentro de
 * `useMemo`: devuelve referencias nuevas en cada llamada por diseño.
 *
 * Si una alerta apunta a una finca/parcela inexistente (mock desincronizado)
 * se agrupa bajo "Finca desconocida" / "Sin parcela" para que el operador
 * la vea igual en lugar de perderla.
 */
export function groupAlertsByFarmParcel(
  alerts: Alert[],
  ctx: GroupContext,
): FarmGroup[] {
  const farmMap = new Map(ctx.farms.map((f) => [f.id, f]));
  const parcelMap = new Map(ctx.parcels.map((p) => [p.id, p]));

  const farmAcc = new Map<string, FarmGroup>();

  for (const a of alerts) {
    const farm = farmMap.get(a.farmId);
    const farmKey = a.farmId;
    let farmGroup = farmAcc.get(farmKey);
    if (!farmGroup) {
      farmGroup = {
        farmId: farmKey,
        farmName: farm?.name ?? 'Finca desconocida',
        parcels: [],
        total: 0,
        counts: emptyCounts(),
      };
      farmAcc.set(farmKey, farmGroup);
    }

    const parcelKey = a.zoneId ?? '__none__';
    let parcelGroup = farmGroup.parcels.find((p) => (p.parcelId ?? '__none__') === parcelKey);
    if (!parcelGroup) {
      const parcel = a.zoneId ? parcelMap.get(a.zoneId) : undefined;
      parcelGroup = {
        parcelId: a.zoneId ?? null,
        parcelName: parcel?.name ?? (a.zoneId ? 'Parcela desconocida' : 'Sin parcela'),
        cropLabel: parcel && ctx.cropLabel ? ctx.cropLabel(parcel) : undefined,
        alerts: [],
        counts: emptyCounts(),
      };
      farmGroup.parcels.push(parcelGroup);
    }

    parcelGroup.alerts.push(a);
    parcelGroup.counts[a.severity]++;
    farmGroup.counts[a.severity]++;
    farmGroup.total++;
  }

  // Ordenar alertas dentro de cada parcela; ordenar parcelas por #críticas
  // descendente; ordenar fincas igual.
  for (const fg of farmAcc.values()) {
    for (const pg of fg.parcels) {
      pg.alerts.sort(compareAlertPriority);
    }
    fg.parcels.sort((a, b) => b.counts.critical - a.counts.critical || a.parcelName.localeCompare(b.parcelName));
  }
  return Array.from(farmAcc.values()).sort(
    (a, b) => b.counts.critical - a.counts.critical || a.farmName.localeCompare(b.farmName),
  );
}
