import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockSignIn = jest.fn();
const mockReplace = jest.fn();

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
    useRouter: () => ({ push: jest.fn(), replace: mockReplace, back: jest.fn() }),
    Stack: { Screen: () => React.createElement(React.Fragment) },
  };
});

import LoginScreen from '@/app/(auth)/login';
import mockAuth from '@/features/auth/mock-auth.json';
import type { AuthMockData } from '@/features/auth/types';

const data = mockAuth as AuthMockData;

describe('LoginScreen', () => {
  beforeEach(() => {
    mockSignIn.mockReset();
    mockReplace.mockReset();
  });

  it('renderiza título, subtítulo y links de footer', () => {
    const { getByText, getByTestId } = render(<LoginScreen />);
    expect(getByText(data.copy.login.title)).toBeTruthy();
    expect(getByText(data.copy.login.subtitle)).toBeTruthy();
    expect(getByTestId('login-forgot-link')).toBeTruthy();
    expect(getByTestId('login-switch-register')).toBeTruthy();
  });

  it('muestra el banner MODO DEMO cuando isMockMode es true', () => {
    const { getByTestId } = render(<LoginScreen />);
    expect(getByTestId('login-demo-banner')).toBeTruthy();
  });

  it('bloquea submit con campos vacíos y NO llama a signIn', () => {
    const { getByText, getByTestId } = render(<LoginScreen />);
    // Limpiamos los inputs por si el pre-fill DEV (TODO(dev-prefill)) está activo.
    fireEvent.changeText(getByTestId('login-form-input-email'), '');
    fireEvent.changeText(getByTestId('login-form-input-password'), '');
    fireEvent.press(getByText(data.copy.login.submit));
    expect(getByTestId('login-form-error-email')).toBeTruthy();
    expect(getByTestId('login-form-error-password')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('en modo demo + __DEV__ los inputs renderizan con credenciales precargadas', () => {
    const { getByTestId } = render(<LoginScreen />);
    expect(getByTestId('login-form-input-email').props.value).toBe(
      'emanuel@gmail.com',
    );
    expect(getByTestId('login-form-input-password').props.value).toBe(
      '123456789',
    );
    expect(getByTestId('login-dev-prefill-hint')).toBeTruthy();
  });

  it('con credenciales válidas llama signIn(email, password) y navega al dashboard', async () => {
    mockSignIn.mockResolvedValueOnce(undefined);
    const { getByText, getByTestId } = render(<LoginScreen />);

    fireEvent.changeText(getByTestId('login-form-input-email'), 'a@b.co');
    fireEvent.changeText(getByTestId('login-form-input-password'), 'secret123');
    fireEvent.press(getByText(data.copy.login.submit));

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('a@b.co', 'secret123');
    });
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/(tabs)/dashboard');
    });
  });

  it('cuando signIn rechaza, muestra el mensaje de error inline y NO navega', async () => {
    mockSignIn.mockRejectedValueOnce(
      new Error('Email o contraseña no coinciden.'),
    );
    const { getByText, getByTestId, queryByTestId } = render(<LoginScreen />);

    fireEvent.changeText(getByTestId('login-form-input-email'), 'noexiste@x.co');
    fireEvent.changeText(getByTestId('login-form-input-password'), 'wrong1234');
    fireEvent.press(getByText(data.copy.login.submit));

    await waitFor(() => {
      expect(queryByTestId('login-form-form-error')?.props.children).toBe(
        'Email o contraseña no coinciden.',
      );
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
