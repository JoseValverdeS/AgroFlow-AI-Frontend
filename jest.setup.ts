// Setup global de Jest. Mocks compartidos van aquí cuando se necesiten.

// Stub de variables de entorno para que el módulo `env` levante con valores
// determinísticos en tests. IMPORTANTE: usar notación de bracket para evitar
// que el plugin de Expo (`babel-plugin-transform-inline-environment-variables`)
// inline el acceso a `process.env.EXPO_PUBLIC_*` y descarte las asignaciones.
const envAny = process.env as Record<string, string | undefined>;
envAny['EXPO_PUBLIC_API_BASE_URL'] =
  envAny['EXPO_PUBLIC_API_BASE_URL'] || 'https://api.test.local';

export {};
