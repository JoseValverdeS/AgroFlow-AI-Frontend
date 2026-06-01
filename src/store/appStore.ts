import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { secureStorage } from '@/services/storage/secureStore';
import type { AppStoreState, AppStatus } from '@/types/store';

const initialStatus: AppStatus = {
  isOnline: true,
  lastSyncAt: undefined,
  activeFarmId: undefined,
  hasCriticalAlerts: false,
};

/**
 * Adapter SecureStore → StateStorage de Zustand.
 * SecureStore tiene límite ~2KB/iOS; aquí solo persistimos campos pequeños.
 */
const secureStateStorage: StateStorage = {
  getItem: (name) => secureStorage.get(name),
  setItem: async (name, value) => {
    await secureStorage.set(name, value);
  },
  removeItem: async (name) => {
    await secureStorage.remove(name);
  },
};

export const useAppStore = create<AppStoreState>()(
  persist(
    (set) => ({
      ...initialStatus,
      setOnline: (online) => set({ isOnline: online }),
      markSync: (atIso) => set({ lastSyncAt: atIso ?? new Date().toISOString() }),
      setActiveFarm: (farmId) => set({ activeFarmId: farmId }),
      setCriticalAlerts: (has) => set({ hasCriticalAlerts: has }),
      reset: () => set({ ...initialStatus }),
    }),
    {
      name: 'agroflow.app',
      storage: createJSONStorage(() => secureStateStorage),
      partialize: (s) => ({
        activeFarmId: s.activeFarmId,
        lastSyncAt: s.lastSyncAt,
      }),
      version: 1,
    },
  ),
);

// ---- Selectores ------------------------------------------------------------

export const selectIsOnline = (s: AppStoreState) => s.isOnline;
export const selectActiveFarmId = (s: AppStoreState) => s.activeFarmId;
export const selectLastSyncAt = (s: AppStoreState) => s.lastSyncAt;
export const selectHasCriticalAlerts = (s: AppStoreState) => s.hasCriticalAlerts;
export const selectAppStatus = (s: AppStoreState): AppStatus => ({
  isOnline: s.isOnline,
  lastSyncAt: s.lastSyncAt,
  activeFarmId: s.activeFarmId,
  hasCriticalAlerts: s.hasCriticalAlerts,
});
