import type { Harvest, HarvestCycle, HarvestSummary, Zone } from '@/types';

/**
 * Selectores puros para parcelas, ciclos y cosechas.
 *
 * IMPORTANTE: estos NO deben llamarse como selectores de Zustand
 * (`useStore(s => filterParcelsByFarm(s.parcels, farmId))`). Cada llamada
 * crea un array/objeto nuevo, lo que dispara el bucle infinito de
 * `useSyncExternalStore`.
 *
 * Uso correcto: suscribirse a los datos crudos en el componente y llamar
 * estos helpers dentro de `useMemo([data, dep1, dep2])`. Así el resultado
 * solo cambia cuando cambian los datos de verdad.
 */

export function filterParcelsByFarm(parcels: Zone[], farmId: string): Zone[] {
  return parcels.filter((p) => p.farmId === farmId);
}

export function filterCyclesByParcel(cycles: HarvestCycle[], parcelId: string): HarvestCycle[] {
  return cycles
    .filter((c) => c.parcelId === parcelId)
    .sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt));
}

export function findActiveCycle(
  cycles: HarvestCycle[],
  parcelId: string,
): HarvestCycle | undefined {
  return cycles.find((c) => c.parcelId === parcelId && c.status === 'active');
}

export function filterHarvestsByParcel(harvests: Harvest[], parcelId: string): Harvest[] {
  return harvests
    .filter((h) => h.parcelId === parcelId)
    .sort((a, b) => +new Date(b.harvestedAt) - +new Date(a.harvestedAt));
}

export function filterHarvestsByCycle(harvests: Harvest[], cycleId: string): Harvest[] {
  return harvests
    .filter((h) => h.cycleId === cycleId)
    .sort((a, b) => +new Date(b.harvestedAt) - +new Date(a.harvestedAt));
}

export function summarizeHarvests(harvests: Harvest[]): HarvestSummary {
  if (harvests.length === 0) {
    return {
      totalQuantity: 0,
      unit: 'kg',
      grossRevenue: 0,
      totalCost: 0,
      netProfit: 0,
      harvestsCount: 0,
      averageQuality: null,
    };
  }
  // Si las unidades son heterogéneas, usamos la unidad más frecuente y
  // sumamos solo las que coincidan; el resto queda fuera del total para
  // no mezclar kg con units. (En la UI mostramos un disclaimer si pasa.)
  const unitCounts = new Map<string, number>();
  for (const h of harvests) unitCounts.set(h.unit, (unitCounts.get(h.unit) ?? 0) + 1);
  const dominantUnit = [...unitCounts.entries()].sort((a, b) => b[1] - a[1])[0][0] as Harvest['unit'];

  let totalQuantity = 0;
  let grossRevenue = 0;
  let totalCost = 0;
  let qualitySum = 0;
  let qualityN = 0;
  for (const h of harvests) {
    if (h.unit === dominantUnit) totalQuantity += h.quantity;
    grossRevenue += (h.unitPrice ?? 0) * h.quantity;
    totalCost += h.cost ?? 0;
    if (typeof h.qualityRating === 'number') {
      qualitySum += h.qualityRating;
      qualityN += 1;
    }
  }
  return {
    totalQuantity: round2(totalQuantity),
    unit: dominantUnit,
    grossRevenue: round2(grossRevenue),
    totalCost: round2(totalCost),
    netProfit: round2(grossRevenue - totalCost),
    harvestsCount: harvests.length,
    averageQuality: qualityN > 0 ? round2(qualitySum / qualityN) : null,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
