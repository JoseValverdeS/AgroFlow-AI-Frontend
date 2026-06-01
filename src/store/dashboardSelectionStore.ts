import { create } from 'zustand';

/**
 * dashboardSelectionStore — selección activa del Dashboard (finca + parcela).
 *
 * Se separa del `dashboardStore` (que cachea el view-model) porque la
 * selección sobrevive a los refetch y porque varias pantallas pueden
 * leerla (ej: alertas con filtro inicial sincronizado al dashboard).
 *
 * No persiste todavía: cuando exista AsyncStorage hookeado al store, esto
 * se rehidrata. Por ahora el primer render selecciona automáticamente la
 * primera finca y su primera parcela vía `useDashboardData`.
 *
 * Antibucles: solo expone valores primitivos y mutadores. Cualquier
 * derivado vive en el hook que combina con farmsStore/parcelsStore.
 */

interface DashboardSelectionState {
  selectedFarmId: string | null;
  selectedParcelId: string | null;
  setFarm: (farmId: string | null) => void;
  setParcel: (parcelId: string | null) => void;
  setSelection: (farmId: string | null, parcelId: string | null) => void;
  reset: () => void;
}

export const useDashboardSelectionStore = create<DashboardSelectionState>((set) => ({
  selectedFarmId: null,
  selectedParcelId: null,
  setFarm: (farmId) =>
    // Cambiar finca limpia parcela: la parcela anterior puede no pertenecer a la
    // nueva finca, y la lógica de auto-select del hook decide la siguiente.
    set({ selectedFarmId: farmId, selectedParcelId: null }),
  setParcel: (parcelId) => set({ selectedParcelId: parcelId }),
  setSelection: (selectedFarmId, selectedParcelId) =>
    set({ selectedFarmId, selectedParcelId }),
  reset: () => set({ selectedFarmId: null, selectedParcelId: null }),
}));

// Selectores estables (primitives) — seguros para useStore.
export const selectSelectedFarmId = (s: DashboardSelectionState) => s.selectedFarmId;
export const selectSelectedParcelId = (s: DashboardSelectionState) => s.selectedParcelId;
