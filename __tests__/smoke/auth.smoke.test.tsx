/**
 * Smoke test de Auth (Login).
 *
 * Objetivo: la pantalla monta, los inputs principales existen y un submit
 * vacío no crashea (validación inline funciona). NO cubre el flujo
 * completo de auth — eso vive en `login-screen.test.tsx`.
 *
 * Los mocks de `useAuth`, el provider y `expo-router` se declaran aquí
 * (no en el setup compartido) porque otras suites como `navigation.test.tsx`
 * usan los módulos reales y un mock global los rompe.
 */

import { fireEvent, render } from '@testing-library/react-native';

const mockSignIn = jest.fn();

jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isHydrating: false,
    signIn: mockSignIn,
    signOut: jest.fn(),
    signUp: jest.fn(),
  }),
}));

jest.mock('@/features/auth/auth', () => ({
  isMockMode: true,
  auth: {
    signIn: jest.fn(),
    signOut: jest.fn(),
    signUp: jest.fn(),
    restoreSession: jest.fn(),
    requestPasswordReset: jest.fn(),
    subscribeAuthChanges: () => () => {
      /* noop */
    },
  },
}));

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    Link: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
    Stack: { Screen: () => React.createElement(React.Fragment) },
  };
});

import LoginScreen from '@/app/(auth)/login';
import mockAuth from '@/features/auth/mock-auth.json';
import type { AuthMockData } from '@/features/auth/types';

const data = mockAuth as AuthMockData;

describe('Auth · smoke', () => {
  beforeEach(() => {
    mockSignIn.mockReset();
  });

  it('monta el login con título e inputs principales', () => {
    const { getByText, getByTestId } = render(<LoginScreen />);
    expect(getByText(data.copy.login.title)).toBeTruthy();
    expect(getByTestId('login-form-input-email')).toBeTruthy();
    expect(getByTestId('login-form-input-password')).toBeTruthy();
  });

  it('submit vacío activa validación inline sin crashear', () => {
    const { getByText, getByTestId } = render(<LoginScreen />);
    // Limpiamos los inputs por si el pre-fill DEV (TODO(dev-prefill)) está activo.
    fireEvent.changeText(getByTestId('login-form-input-email'), '');
    fireEvent.changeText(getByTestId('login-form-input-password'), '');
    fireEvent.press(getByText(data.copy.login.submit));
    expect(getByTestId('login-form-error-email')).toBeTruthy();
    expect(getByTestId('login-form-error-password')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });
});
