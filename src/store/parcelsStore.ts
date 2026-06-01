import { create } from 'zustand';
import { mockData } from '@/mocks';
import type {
  Zone,
  Harvest,
  HarvestCycle,
  SensorProfile,
} from '@/types';
import { buildSystemRulesForParcel } from '@/features/alerts/alertEngine';
import { useAlertRulesStore } from './alertRulesStore';

/**
 * Store unificado de parcelas (Zone), ciclos de cosecha y cosechas.
 *
 * Por ahora se hidrata con datos quemados de `mockData`. Cuando exista el
 * backend, sustituir el bloque de inicialización por una hidratación
 * desde la capa farms/zones API y exponer las acciones como mutations.
 *
 * IMPORTANTE — selectores y bucles infinitos:
 *  Este store expone SOLO datos crudos referencialmente estables y lookups
 *  por `find` (que devuelven la misma referencia mientras no cambie el
 *  array). Cualquier derivado que requiera `.filter()/.sort()/.map()` o
 *  construya un objeto literal NO debe vivir aquí: si se usa como selector
 *  de `useStore`, dispara `getSnapshot should be cached → infinite loop`
 *  porque `useSyncExternalStore` ve un snapshot nuevo en cada render.
 *
 *  Para esos derivados, usa `parcelSelectors.ts` dentro de `useMemo` en el
 *  componente, suscrito al array crudo (`s.parcels`, `s.harvests`, etc).
 */

interface ParcelsState {
  parcels: Zone[];
  cycles: HarvestCycle[];
  harvests: Harvest[];
  sensorProfiles: SensorProfile[];

  // Lookups estables (find) — seguros como selectores
  parcelById: (parcelId: string) => Zone | undefined;
  profileById: (profileId: string | undefined) => SensorProfile | undefined;

  // Mutaciones - parcelas
  createParcel: (input: Omit<Zone, 'id' | 'createdAt'>) => Zone;
  updateParcel: (parcelId: string, patch: Partial<Zone>) => void;
  deleteParcel: (parcelId: string) => void;

  // Mutaciones - ciclos
  startCycle: (input: Omit<HarvestCycle, 'id' | 'status'>) => HarvestCycle;
  closeCycle: (cycleId: string, closedAt?: string) => void;

  // Mutaciones - cosechas
  addHarvest: (input: Omit<Harvest, 'id'>) => Harvest;
  deleteHarvest: (harvestId: string) => void;

  // Perfiles custom
  createCustomProfile: (input: Omit<SensorProfile, 'id' | 'isPreset' | 'tier'>) => SensorProfile;
}

function nextId(prefix: string, items: { id: string }[]): string {
  let max = 0;
  for (const it of items) {
    const m = /(\d+)$/.exec(it.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const useParcelsStore = create<ParcelsState>((set, get) => ({
  parcels: mockData.zones,
  cycles: mockData.harvestCycles,
  harvests: mockData.harvests,
  sensorProfiles: mockData.sensorProfiles,

  parcelById: (parcelId) => get().parcels.find((p) => p.id === parcelId),
  profileById: (profileId) =>
    profileId ? get().sensorProfiles.find((p) => p.id === profileId) : undefined,

  createParcel: (input) => {
    const id = nextId('z_', get().parcels);
    const parcel: Zone = {
      ...input,
      id,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ parcels: [...s.parcels, parcel] }));
    syncSystemRules(parcel);
    return parcel;
  },

  updateParcel: (parcelId, patch) => {
    set((s) => ({
      parcels: s.parcels.map((p) => (p.id === parcelId ? { ...p, ...patch } : p)),
    }));
    const updated = get().parcels.find((p) => p.id === parcelId);
    if (updated) syncSystemRules(updated);
  },

  deleteParcel: (parcelId) => {
    set((s) => ({
      parcels: s.parcels.filter((p) => p.id !== parcelId),
      cycles: s.cycles.filter((c) => c.parcelId !== parcelId),
      harvests: s.harvests.filter((h) => h.parcelId !== parcelId),
    }));
    // Limpiar reglas system asociadas.
    useAlertRulesStore.getState().removeSystemRulesForParcel(parcelId);
  },

  startCycle: (input) => {
    const id = nextId('hc_', get().cycles);
    const cycle: HarvestCycle = { ...input, id, status: 'active' };
    set((s) => ({ cycles: [...s.cycles, cycle] }));
    return cycle;
  },

  closeCycle: (cycleId, closedAt) => {
    const iso = closedAt ?? new Date().toISOString();
    set((s) => ({
      cycles: s.cycles.map((c) =>
        c.id === cycleId ? { ...c, status: 'closed' as const, closedAt: iso } : c,
      ),
    }));
  },

  addHarvest: (input) => {
    const id = nextId('h_', get().harvests);
    const harvest: Harvest = { ...input, id };
    set((s) => ({ harvests: [...s.harvests, harvest] }));
    return harvest;
  },

  deleteHarvest: (harvestId) => {
    set((s) => ({ harvests: s.harvests.filter((h) => h.id !== harvestId) }));
  },

  createCustomProfile: (input) => {
    const customs = get().sensorProfiles.filter((p) => p.id.startsWith('sp_custom_'));
    const id = nextId('sp_custom_', customs);
    const profile: SensorProfile = { ...input, id, isPreset: false, tier: 'custom' };
    set((s) => ({ sensorProfiles: [...s.sensorProfiles, profile] }));
    return profile;
  },
}));

/**
 * Sincroniza las reglas `system` del store de reglas con los umbrales de la
 * parcela recién creada/actualizada. Si la parcela no tiene umbrales,
 * elimina las reglas system existentes para ella.
 *
 * Vive fuera del store (no como acción) para evitar que el set/get del
 * parcelsStore quede acoplado al alertRulesStore. Se llama explícitamente
 * desde createParcel y updateParcel.
 */
function syncSystemRules(parcel: Zone) {
  const rulesStore = useAlertRulesStore.getState();
  if (!parcel.thresholds || Object.keys(parcel.thresholds).length === 0) {
    rulesStore.removeSystemRulesForParcel(parcel.id);
    return;
  }
  const nextRules = buildSystemRulesForParcel({
    parcel,
    thresholds: parcel.thresholds,
  });
  rulesStore.replaceSystemRulesForParcel(parcel.id, nextRules);
}
