import { create } from 'zustand';
import type { DashboardStoreState } from '@/types/store';

/**
 * dashboardStore — view-model del Dashboard.
 *
 * No se persiste: el dashboard se rehidrata al abrir la app vía `useDashboardState`.
 * Solo cachea la última respuesta válida para que la pantalla pueda renderizar
 * mientras se hace el siguiente refresh (stale-while-revalidate manual).
 */
export const useDashboardStore = create<DashboardStoreState>()((set) => ({
  status: 'idle',
  data: null,
  error: null,
  fetchedAt: null,
  startLoading: () => set({ status: 'loading', error: null }),
  setData: (data, atIso) =>
    set({
      status: 'success',
      data,
      error: null,
      fetchedAt: atIso ?? new Date().toISOString(),
    }),
  setError: (message) => set({ status: 'error', error: message }),
  reset: () => set({ status: 'idle', data: null, error: null, fetchedAt: null }),
}));

// ---- Selectores ------------------------------------------------------------

export const selectDashboardData = (s: DashboardStoreState) => s.data;
export const selectDashboardStatus = (s: DashboardStoreState) => s.status;
export const selectDashboardError = (s: DashboardStoreState) => s.error;
export const selectDashboardFetchedAt = (s: DashboardStoreState) => s.fetchedAt;
