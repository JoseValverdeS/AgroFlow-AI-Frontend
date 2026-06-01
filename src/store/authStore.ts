import { create } from 'zustand';
import type { User } from '@/types';
import type { AuthState, SessionStatus } from '@/types/store';

/**
 * authStore — sesión en cliente (in-memory).
 *
 * No persiste con `zustand/middleware/persist` a propósito: la persistencia
 * de tokens y del último `User` cacheado vive en `expo-secure-store`,
 * gestionada por `features/auth/auth.ts`. `AuthGate` rehidrata este store
 * llamando a `auth.restoreSession()` al arrancar.
 *
 * `isHydrating` arranca en `true` para evitar que cualquier consumidor
 * (router, redirects) tome decisiones antes de que AuthGate termine de
 * resolver la sesión.
 */
interface AuthStore extends AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isHydrating: boolean;

  setUser: (user: User | null) => void;
  setHydrating: (hydrating: boolean) => void;
  /** Limpia el store (no toca SecureStore — eso lo hace `auth.signOut()`). */
  reset: () => void;
}

const anonymous = {
  user: null,
  isAuthenticated: false,
  userId: undefined,
  sessionStatus: 'anonymous' as SessionStatus,
};

export const useAuthStore = create<AuthStore>((set) => ({
  ...anonymous,
  isHydrating: true,
  sessionStatus: 'unknown',

  setUser: (user) => {
    if (user) {
      set({
        user,
        isAuthenticated: true,
        userId: user.id,
        sessionStatus: 'authenticated',
      });
    } else {
      set(anonymous);
    }
  },
  setHydrating: (isHydrating) => set({ isHydrating }),
  reset: () => set({ ...anonymous, isHydrating: false }),
}));

// ---- Selectores ------------------------------------------------------------

export const selectUserId = (s: AuthStore) => s.userId;
export const selectSessionStatus = (s: AuthStore) => s.sessionStatus;
export const selectIsAuthenticated = (s: AuthStore) => s.isAuthenticated;
export const selectIsHydrating = (s: AuthStore) => s.isHydrating;
export const selectAuthState = (s: AuthStore): AuthState => ({
  userId: s.userId,
  sessionStatus: s.sessionStatus,
});
