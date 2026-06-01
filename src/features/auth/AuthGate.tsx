import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { Screen } from '@/components/ui/Screen';
import { LoadingState } from '@/components/domain/LoadingState';
import { auth } from './auth';
import type { User } from '@/types';

interface AuthGateProps {
  children: ReactNode;
}

const HYDRATION_TIMEOUT_MS = 5000;

const HYDRATION_TIMEOUT = Symbol('auth-hydration-timeout');

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | typeof HYDRATION_TIMEOUT> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(HYDRATION_TIMEOUT), ms);
    p.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Barrera de autenticación al arrancar la app.
 *
 * - Llama a `auth.restoreSession()` (lee SecureStore vía el provider) y,
 *   si encuentra usuario, hidrata el store.
 * - Mientras `isHydrating` es true, NO renderiza children — devuelve un
 *   splash a pantalla completa con `LoadingState` para evitar que el
 *   redirect de `app/index.tsx` parpadee entre login y dashboard.
 * - Se suscribe a cambios externos vía `auth.subscribeAuthChanges` para
 *   captar refresh o expiraciones que ocurran fuera del control del
 *   propio hook (p. ej. token revocado en otro dispositivo).
 *
 * Defensivo: la restauración corre con un timeout duro de 5s. Si el
 * provider o SecureStore se cuelgan (visto en algunos emuladores Android
 * sin keystore), tratamos al usuario como anónimo en lugar de dejar la
 * app atascada en el splash.
 */
export function AuthGate({ children }: AuthGateProps) {
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const setUser = useAuthStore((s) => s.setUser);
  const setHydrating = useAuthStore((s) => s.setHydrating);

  useEffect(() => {
    let mounted = true;

    (async () => {
      let restored: User | null = null;
      try {
        const result = await withTimeout(auth.restoreSession(), HYDRATION_TIMEOUT_MS);
        if (result === HYDRATION_TIMEOUT) {
          if (__DEV__) {
            console.warn(
              `[AuthGate] restoreSession timed out after ${HYDRATION_TIMEOUT_MS}ms; continuing as anonymous`,
            );
          }
        } else {
          restored = result;
        }
      } catch (err) {
        if (__DEV__) console.warn('[AuthGate] restoreSession failed:', err);
      } finally {
        if (mounted) {
          setUser(restored);
          setHydrating(false);
          if (__DEV__) {
            console.log('[AuthGate] hydrated, auth =', restored !== null);
          }
        }
      }
    })();

    const unsubscribe = auth.subscribeAuthChanges((user) => {
      if (mounted) setUser(user);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [setUser, setHydrating]);

  if (isHydrating) {
    return (
      <Screen padded={false} safeArea>
        <LoadingState
          fullScreen
          message="Cargando sesión…"
          testID="auth-gate-splash"
        />
      </Screen>
    );
  }

  return <>{children}</>;
}
