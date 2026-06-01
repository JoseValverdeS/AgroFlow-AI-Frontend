/**
 * Tipos para cosechas y ciclos productivos de una parcela.
 *
 * - HarvestCycle = ventana de tiempo entre siembra y cierre del cultivo.
 *   Agrupa cosechas y permite calcular ROI por ciclo.
 * - Harvest = evento puntual de recolección dentro (o fuera) de un ciclo.
 *   Trae cantidad, unidad, precio unitario y costo asociado para derivar
 *   ingresos, costos y ganancia neta.
 */

export type HarvestUnit = 'kg' | 'lb' | 'units' | 'crates' | 'tons';

export type CycleStatus = 'active' | 'closed' | 'aborted';

export interface HarvestCycle {
  id: string;
  parcelId: string;
  /** Etiqueta corta. Ej: "Ciclo 2026-Q1", "Verano-26". */
  label: string;
  /** Fecha de siembra (ISO). */
  startedAt: string;
  /** Fecha estimada de cierre (ISO). */
  expectedEndAt?: string;
  /** Fecha real de cierre (ISO). */
  closedAt?: string;
  status: CycleStatus;
  /** Costos fijos planificados del ciclo (semilla, mano de obra base, insumos). */
  budgetedCost?: number;
  notes?: string;
}

export interface Harvest {
  id: string;
  parcelId: string;
  /** Ciclo al que pertenece la cosecha. Puede ser null si fue puntual. */
  cycleId?: string;
  /** Fecha de la recolección (ISO). */
  harvestedAt: string;
  /** Cantidad cosechada en `unit`. */
  quantity: number;
  unit: HarvestUnit;
  /** Precio unitario por `unit` en moneda del usuario. */
  unitPrice?: number;
  /** Costos directos de esta cosecha (jornal, transporte). */
  cost?: number;
  /** Calidad subjetiva 1-5 (opcional). */
  qualityRating?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

/** Métricas derivadas de un conjunto de cosechas. */
export interface HarvestSummary {
  totalQuantity: number;
  unit: HarvestUnit;
  grossRevenue: number;
  totalCost: number;
  netProfit: number;
  harvestsCount: number;
  /** Promedio de calidad si hay ratings, null si no. */
  averageQuality: number | null;
}
