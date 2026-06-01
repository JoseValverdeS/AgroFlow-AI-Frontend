/**
 * Setup compartido para todos los tests (corre en `setupFilesAfterEnv`).
 *
 * Convención:
 *  - Solo va aquí lo que es **seguro de aplicar a TODA la suite**:
 *    silenciadores de warnings ruidosos y mocks de módulos nativos
 *    universales (safe-area).
 *  - NO mockeamos `expo-router` globalmente: `__tests__/navigation.test.tsx`
 *    usa el `expo-router/testing-library` real y un mock global lo rompe.
 *    Los tests que necesiten un router stub (smoke, screens) declaran su
 *    propio `jest.mock('expo-router', ...)` por archivo.
 *  - Las stubs de variables de entorno viven en `jest.setup.ts` raíz
 *    (corre en `setupFiles`, antes de cargar módulos).
 */

// Mock global de react-native-safe-area-context. Cualquier componente que
// llame `useSafeAreaInsets` (p.ej. el Header) sin SafeAreaProvider montado
// reciba `{ top: 0, bottom: 0, left: 0, right: 0 }` en lugar de lanzar.
// El mock oficial del paquete preserva los contextos reales por si algún
// test sí monta un SafeAreaProvider con métricas explícitas.
jest.mock('react-native-safe-area-context', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('react-native-safe-area-context/jest/mock').default,
);

const originalWarn = console.warn;
const originalError = console.error;

/**
 * Patrones de mensajes que se filtran del log de tests.
 *
 *  - Reanimated / useNativeDriver / Animated: ruido conocido de RN cuando
 *    los hooks de animación no encuentran el driver nativo en Jest.
 *  - "An update to Icon inside a test was not wrapped in act": las fuentes
 *    de `@expo/vector-icons` se cargan asíncronas y disparan un setState
 *    fuera del `act()` del testing-library. No se puede envolver desde
 *    nuestro lado sin parchar la librería.
 *  - "[AuthGate] restoreSession failed": el AuthGate hace `console.warn`
 *    legítimo cuando captura un error al rehidratar la sesión. Los tests
 *    de AuthGate inyectan errores a propósito para verificar ese camino,
 *    así que el warning aparece varias veces en logs aunque sea exitoso.
 *
 * Si añadís un filtro nuevo, comentá aquí por qué — para que no terminemos
 * tapando warnings reales por accidente.
 */
const SILENCED_WARN = /Reanimated|useNativeDriver|Animated:|\[AuthGate\] restoreSession failed/i;
const SILENCED_ERROR = /An update to Icon inside a test was not wrapped in act/i;

beforeAll(() => {
  console.warn = (...args: unknown[]) => {
    const msg = String(args[0] ?? '');
    if (SILENCED_WARN.test(msg)) return;
    originalWarn(...(args as []));
  };
  console.error = (...args: unknown[]) => {
    const msg = String(args[0] ?? '');
    if (SILENCED_ERROR.test(msg)) return;
    originalError(...(args as []));
  };
});
afterAll(() => {
  console.warn = originalWarn;
  console.error = originalError;
});

export {};
