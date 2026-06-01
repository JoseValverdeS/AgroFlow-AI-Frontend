/**
 * Provider de auth — modo demo (mock).
 *
 * Estado actual del proyecto: el backend real (FastAPI + JWT propio + MQTT)
 * todavía no está implementado. Mientras tanto la app opera 100% contra
 * `mock-auth.json` con latencia simulada (~400 ms) y persistencia en
 * SecureStore para que `AuthGate.restoreSession()` rehidrate al reabrir.
 *
 * Las claves de SecureStore están prefijadas con `agroflow.` para no
 * colisionar con otras apps en el dispositivo.
 *
 * Cuando el backend exista, agregar aquí un `fastApiProvider` que cumpla
 * la misma interfaz `AuthProvider` y selección dinámica vía `isMockMode`.
 */
import { secureStorage } from '@/services/storage/secureStore';
import { env } from '@/services/config/env';
import mockData from './mock-auth.json';
import type { AuthMockData } from './types';
import type { User } from '@/types';

const MOCK_LATENCY_MS = 400;

/**
 * Modo demo activo cuando no hay backend configurado.
 * Mientras `EXPO_PUBLIC_API_BASE_URL` esté vacío, la app usa el provider
 * mock (lectura de `mock-auth.json`). El día que se cablee FastAPI, esta
 * misma bandera selecciona entre mock y provider real.
 */
export const isMockMode = !env.apiBaseUrl;

export const SECURE_KEYS = {
  accessToken: 'agroflow.access_token',
  refreshToken: 'agroflow.refresh_token',
  user: 'agroflow.user',
} as const;

export type AuthFailureCode =
  | 'invalid_credentials'
  | 'email_taken'
  | 'network'
  | 'unknown';

export class AuthFailure extends Error {
  code: AuthFailureCode;
  constructor(code: AuthFailureCode, message: string) {
    super(message);
    this.name = 'AuthFailure';
    this.code = code;
  }
}

// ---- Mock provider ---------------------------------------------------------

const mock = mockData as AuthMockData;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mockUserToUser(m: (typeof mock.users)[number]): User {
  return {
    id: m.id,
    email: m.email,
    fullName: m.fullName,
    role: 'owner',
    farmIds: [],
    createdAt: m.createdAt,
  };
}

/**
 * Lectura defensiva de SecureStore.
 *
 * Algunos emuladores Android sin keystore válido hacen que
 * `SecureStore.getItemAsync` se cuelgue o lance — devolviendo `null` aquí
 * dejamos que el flujo trate al usuario como anónimo en lugar de bloquear
 * el arranque de la app.
 */
async function safeGet(key: string): Promise<string | null> {
  try {
    return await secureStorage.get(key);
  } catch (err) {
    if (__DEV__) console.warn(`[auth] SecureStore.get("${key}") failed:`, err);
    return null;
  }
}

async function persistSession(user: User, accessToken: string, refreshToken: string) {
  await secureStorage.set(SECURE_KEYS.accessToken, accessToken);
  await secureStorage.set(SECURE_KEYS.refreshToken, refreshToken);
  await secureStorage.set(SECURE_KEYS.user, JSON.stringify(user));
}

async function clearSession() {
  await secureStorage.remove(SECURE_KEYS.accessToken);
  await secureStorage.remove(SECURE_KEYS.refreshToken);
  await secureStorage.remove(SECURE_KEYS.user);
}

async function mockSignIn(email: string, password: string): Promise<User> {
  await delay(MOCK_LATENCY_MS);
  const match = mock.users.find(
    (u) =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.passwordHash === `mock::${password}`,
  );
  if (!match) {
    throw new AuthFailure('invalid_credentials', 'Email o contraseña no coinciden.');
  }
  const user = mockUserToUser(match);
  await persistSession(user, `mock_token_${user.id}`, `mock_refresh_${user.id}`);
  return user;
}

async function mockSignUp(
  email: string,
  password: string,
  fullName?: string,
): Promise<User> {
  await delay(MOCK_LATENCY_MS);
  const exists = mock.users.some(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  );
  if (exists) {
    throw new AuthFailure('email_taken', 'Esta cuenta ya existe. ¿Quieres entrar?');
  }
  if (password.length < mock.passwordRules.minLength) {
    throw new AuthFailure(
      'unknown',
      `La contraseña debe tener al menos ${mock.passwordRules.minLength} caracteres.`,
    );
  }
  const user: User = {
    id: `usr_mock_${Date.now()}`,
    email,
    fullName: fullName ?? email.split('@')[0] ?? 'Usuario',
    role: 'owner',
    farmIds: [],
    createdAt: new Date().toISOString(),
  };
  await persistSession(user, `mock_token_${user.id}`, `mock_refresh_${user.id}`);
  return user;
}

async function mockSignOut(): Promise<void> {
  await clearSession();
}

async function mockRestoreSession(): Promise<User | null> {
  const token = await safeGet(SECURE_KEYS.accessToken);
  if (!token) return null;
  const userJson = await safeGet(SECURE_KEYS.user);
  if (!userJson) return null;
  try {
    return JSON.parse(userJson) as User;
  } catch {
    return null;
  }
}

async function mockRequestPasswordReset(_email: string): Promise<void> {
  await delay(MOCK_LATENCY_MS);
  // No-op: nunca revelamos si el email existe (UX §3).
}

// ---- Public API ------------------------------------------------------------

export interface AuthProvider {
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (email: string, password: string, fullName?: string) => Promise<User>;
  signOut: () => Promise<void>;
  restoreSession: () => Promise<User | null>;
  requestPasswordReset: (email: string) => Promise<void>;
  /** Suscripción a cambios externos (refresh, expiración). Devuelve unsubscribe. */
  subscribeAuthChanges: (handler: (user: User | null) => void) => () => void;
}

const mockProvider: AuthProvider = {
  signIn: mockSignIn,
  signUp: mockSignUp,
  signOut: mockSignOut,
  restoreSession: mockRestoreSession,
  requestPasswordReset: mockRequestPasswordReset,
  subscribeAuthChanges: () => () => {
    // El provider mock no emite eventos: no hay refresh ni expiración real.
  },
};

/**
 * Provider activo. Hoy siempre es el mock; cuando exista FastAPI se
 * seleccionará dinámicamente: `isMockMode ? mockProvider : fastApiProvider`.
 */
export const auth: AuthProvider = mockProvider;
