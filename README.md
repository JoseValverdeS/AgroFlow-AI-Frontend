# AgroFlow AI

Aplicación móvil + web construida con **Expo SDK 54**, **React Native 0.81** y **expo-router** sobre `src/app`. Incluye un flujo de auth con dos modos (mock local + Supabase real), tema light/dark reactivo, y una arquitectura de pantallas unificada (un solo `<Header>`, una sola tab bar, un solo `<Screen>`).

## Requisitos

- **Node.js 20 LTS+** ([nodejs.org](https://nodejs.org))
- **Git** ([git-scm.com](https://git-scm.com))
- Para celular físico: app **Expo Go** actualizada al SDK 54 desde Play Store / App Store.
- (Opcional) **Android Studio** o **Xcode** (macOS) para emulador.

```bash
node -v   # >= 20
npm -v
```

## Cómo correr el proyecto

Hay **dos rutas** según las features que vayas a probar.

### (a) Expo Go con QR — recomendado para iteración rápida de UI

Limitaciones:
- No puede abrir builds que dependan de módulos nativos fuera de los que Expo Go incluye (todo lo declarado en `package.json` actualmente está soportado, pero al añadir uno nuevo hay que reevaluar).
- Reanimated 4 funciona **solo si Expo Go en el dispositivo está actualizado al SDK 54** y New Architecture está activa (ya configurado en `app.json` con `"newArchEnabled": true`). Una versión cacheada del SDK 53 mostrará UI rota o un crash en pantallas que usen worklets.

```bash
npm install
npm start
```

Escanea el QR con Expo Go. Si ves UI distinta a la del emulador o crashes raros: lee la sección **Troubleshooting** abajo.

### (b) Dev client / emulador — necesario para el resto

Cualquier cosa que use módulos nativos no incluidos en Expo Go (futuro: cámara real con WebRTC, push notifications, etc.) requiere construir un **development build**.

```bash
npm install
npm run android     # emulador Android
npm run ios         # simulador iOS (solo macOS)
npm run web         # navegador (web bundler de Metro)
```

Para construir un dev client standalone (cuando se necesite un APK / IPA con módulos extra):
```bash
npx expo prebuild           # genera carpetas android/ ios/
npx expo run:android        # build local + instala en emulador
```

## Variables de entorno

Crear `.env.local` en la raíz (está en `.gitignore`).

**Modo demo (default sin Supabase):** dejar las variables `EXPO_PUBLIC_SUPABASE_*` **vacías o no definidas**. El provider de auth detecta esto vía `isMockMode = !env.supabaseUrl || !env.supabaseAnonKey` y usa `src/features/auth/mock-auth.json`. La pantalla de login muestra un chip "MODO DEMO" como confirmación visual.

```ini
# .env.local — modo demo
EXPO_PUBLIC_API_BASE_URL=
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

Credenciales del mock (en `src/features/auth/mock-auth.json`):
- `emanuel@agroflow.dev` / `AgroFlow2026!`
- `ana@finca-andes.co` / `Cosecha2026`

**Modo real con Supabase:** poner las URLs y key reales, y reiniciar Metro con cache limpia (`-c`):

```ini
EXPO_PUBLIC_API_BASE_URL=https://api.tu-backend.com
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

```bash
npx expo start -c   # `-c` limpia caché de Metro tras cambiar env vars
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Arranca Metro y muestra QR / menú |
| `npm run android` | Abre en emulador Android |
| `npm run ios` | Abre en simulador iOS (macOS) |
| `npm run web` | Abre en navegador |
| `npm test` | Suite de jest (204 tests) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run doctor` | `expo-doctor && expo install --check` — gate de CI futuro |

## Troubleshooting

- **Emulador se queda cargando (splash infinito) pero el dispositivo físico funciona.** Suele ser SecureStore colgado o un Expo Go desactualizado. `AuthGate` corta la hidratación a los 5s y entra a login como anónimo, pero conviene atacar la causa:
    1. Actualiza Expo Go en el emulador a SDK 54 (desinstala e instala desde la Play Store del emulador, o `adb install` el APK del SDK 54).
    2. Si instalaste deps nativas recientemente, recompila el dev client: `npx expo run:android`.
    3. Limpia la caché de Metro: `npx expo start -c`.
- **El QR muestra UI distinta a la del emulador.** Casi siempre es Expo Go cacheado en el dispositivo con un SDK distinto al del proyecto. Actualiza Expo Go desde la store, mata el proceso, y desde el repo corre `npx expo start -c` para limpiar la caché de Metro.
- **Crash en pantallas con animaciones** (worklets de Reanimated 4). Confirma que `app.json` tiene `"newArchEnabled": true` (ya está). Si Expo Go en el dispositivo no soporta New Architecture, hay que pasar a dev client.
- **`EXPO_PUBLIC_*` no toman efecto.** Estas variables se inyectan en bundle time. Tras editar `.env.local`, reinicia Metro con `npx expo start -c`. Recargar la app sola no las recoge.
- **Login no autentica con `https://placeholder.supabase.co`.** Si pones URLs no-vacías pero falsas, `isMockMode` queda en `false` y el provider intenta hablar con un Supabase inexistente. Para modo demo deja las variables **vacías**.
- **`npm install` falla.** Borrar `node_modules` y `package-lock.json` y reintentar.
- **Puerto 8081 ocupado.** Matar Metro previo (`pkill -f metro` en macOS/Linux, en Windows cerrar la terminal) o pasar `--port 8082`.
- **Diff inesperado en `package.json` / `package-lock.json` después de `npx expo install`.** Es esperado — Expo alinea las versiones nativas con el SDK. Confirma con `npm run doctor`.

## Arquitectura — vista rápida

| Capa | Ruta |
|---|---|
| Rutas | [src/app/](src/app/) (expo-router) |
| Theme tokens + hook reactivo | [src/theme/](src/theme/), [src/theme/useTheme.ts](src/theme/useTheme.ts) |
| Primitivos UI | [src/components/ui/](src/components/ui/) (`Screen`, `Header`, `Button`, `Card`, `Input`, …) |
| Feature components | [src/features/<feature>/components/](src/features/) |
| Stores | [src/store/](src/store/) (zustand) |
| Auth provider | [src/features/auth/auth.ts](src/features/auth/auth.ts) (mock vs Supabase) |
| AuthGate | [src/features/auth/AuthGate.tsx](src/features/auth/AuthGate.tsx) |
| Tipos compartidos | [src/types/](src/types/) |

Documentos de auditoría y refactor en [docs/audit-ui-unificacion.md](docs/audit-ui-unificacion.md).

## TODOs pendientes

- **Assets de marca**: `app.json` no tiene `icon`, `splash.image`, ni `android.adaptiveIcon` definidos — Expo está usando los defaults. Agregarlos cuando los assets reales (1024×1024 icon, splash, foreground / background adaptive) estén disponibles. No se han añadido placeholders intencionalmente para no quemar tiempo en arte temporal.
- **Backend HTTP**: el stack `services/http/`, `services/realtime/`, `services/streams/` está construido pero ningún feature lo consume aún (todas las pantallas leen de `mock-*.json`). Cablear cuando el backend esté listo.
- **Eliminación de cuenta**: el item `delete-account` en Settings muestra un Alert "Función no disponible aún". El RPC + ventana de gracia están pendientes.

## Tests y calidad

```bash
npm run typecheck   # 0 errores
npm test            # 27 suites, 204 tests
npm run doctor      # 17/17 checks pasados, deps alineadas
```

CI futuro: el orden esperado es `typecheck → test → doctor` antes de cualquier merge a `main`.
