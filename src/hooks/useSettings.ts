import { useCallback } from 'react';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import type { SettingsThemeMode } from '@/features/settings/types';

export interface UseSettingsResult {
  colorScheme: SettingsThemeMode;
  setColorScheme: (next: SettingsThemeMode) => void;
  user: ReturnType<typeof useAuthStore.getState>['user'];
  signOut: () => void;
}

/**
 * View-model de la pantalla Settings: tema + sesión.
 *
 * `signOut` resetea también `appStore` para no dejar `activeFarmId` colgando
 * de la sesión anterior. La limpieza del token (cliente HTTP) la hace fuera
 * el componente que llame a este hook, vía interceptor.
 */
export function useSettings(): UseSettingsResult {
  const colorScheme = useUiStore((s) => s.colorScheme);
  const setColorScheme = useUiStore((s) => s.setColorScheme);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const resetApp = useAppStore((s) => s.reset);

  const signOut = useCallback(() => {
    setUser(null);
    resetApp();
  }, [setUser, resetApp]);

  return { colorScheme, setColorScheme, user, signOut };
}
