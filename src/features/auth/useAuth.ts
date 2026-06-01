import { useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { auth } from './auth';
import type { User } from '@/types';

export interface UseAuthResult {
  user: User | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (email: string, password: string, fullName?: string) => Promise<void>;
}

/**
 * View-model de la sesión.
 *
 * Las acciones (signIn/signOut/signUp) son async y propagan los errores
 * de `auth` (typically `AuthFailure`). El componente que las consume es
 * responsable de capturar el error y mostrarlo inline en su formulario.
 *
 * `isHydrating` lo controla `AuthGate` al arrancar; cualquier consumidor
 * debe respetarlo para no redirigir antes de tiempo.
 */
export function useAuth(): UseAuthResult {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const setUser = useAuthStore((s) => s.setUser);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const u = await auth.signIn(email, password);
      setUser(u);
    },
    [setUser],
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName?: string) => {
      const u = await auth.signUp(email, password, fullName);
      setUser(u);
    },
    [setUser],
  );

  const signOut = useCallback(async () => {
    await auth.signOut();
    setUser(null);
  }, [setUser]);

  return { user, isAuthenticated, isHydrating, signIn, signOut, signUp };
}
