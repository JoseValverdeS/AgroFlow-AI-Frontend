/**
 * Lectura de variables de entorno.
 *
 * Por qué notación de bracket: `babel-plugin-transform-inline-environment-variables`
 * (incluido por el preset de Expo) inline `process.env.EXPO_PUBLIC_X` con el
 * valor presente AL COMPILAR. Para que la lectura sea dinámica (necesario en
 * tests, donde `jest.setup.ts` setea valores antes de cargar el módulo),
 * accedemos via `process.env['EXPO_PUBLIC_X']` — no inlinable.
 */
const e = process.env as Record<string, string | undefined>;

export const env = {
  apiBaseUrl: e['EXPO_PUBLIC_API_BASE_URL'] ?? '',
};
