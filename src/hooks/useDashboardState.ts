import { useCallback, useEffect } from 'react';
import {
  selectDashboardData,
  selectDashboardError,
  selectDashboardFetchedAt,
  selectDashboardStatus,
  useDashboardStore,
} from '@/store/dashboardStore';
import {
  selectActiveFarmId,
  selectHasCriticalAlerts,
  selectIsOnline,
  selectLastSyncAt,
  useAppStore,
} from '@/store/appStore';
import type { DashboardData } from '@/features/dashboard/types';

export interface UseDashboardStateResult {
  data: DashboardData | null;
  status: ReturnType<typeof selectDashboardStatus>;
  error: string | null;
  fetchedAt: string | null;
  isOnline: boolean;
  hasCriticalAlerts: boolean;
  lastSyncAt: string | undefined;
  activeFarmId: string | undefined;
  refresh: () => Promise<void>;
}

/**
 * View-model del Dashboard. Compone appStore + dashboardStore y expone
 * `refresh()` que el contenedor puede inyectar (DI por parámetro) para
 * mantener este hook puro a nivel de side-effects de red.
 *
 * Pasar `fetcher` permite testear sin tocar la red.
 */
export function useDashboardState(
  fetcher?: (farmId: string) => Promise<DashboardData>,
  options?: { autoFetch?: boolean },
): UseDashboardStateResult {
  const data = useDashboardStore(selectDashboardData);
  const status = useDashboardStore(selectDashboardStatus);
  const error = useDashboardStore(selectDashboardError);
  const fetchedAt = useDashboardStore(selectDashboardFetchedAt);
  const startLoading = useDashboardStore((s) => s.startLoading);
  const setData = useDashboardStore((s) => s.setData);
  const setError = useDashboardStore((s) => s.setError);

  const isOnline = useAppStore(selectIsOnline);
  const hasCriticalAlerts = useAppStore(selectHasCriticalAlerts);
  const lastSyncAt = useAppStore(selectLastSyncAt);
  const activeFarmId = useAppStore(selectActiveFarmId);
  const markSync = useAppStore((s) => s.markSync);

  const refresh = useCallback(async () => {
    if (!fetcher || !activeFarmId) return;
    startLoading();
    try {
      const next = await fetcher(activeFarmId);
      const now = new Date().toISOString();
      setData(next, now);
      markSync(now);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unknown');
    }
  }, [fetcher, activeFarmId, startLoading, setData, setError, markSync]);

  useEffect(() => {
    if (options?.autoFetch && status === 'idle') {
      void refresh();
    }
  }, [options?.autoFetch, status, refresh]);

  return {
    data,
    status,
    error,
    fetchedAt,
    isOnline,
    hasCriticalAlerts,
    lastSyncAt,
    activeFarmId,
    refresh,
  };
}
