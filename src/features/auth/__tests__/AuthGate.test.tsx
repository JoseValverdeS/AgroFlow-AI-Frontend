import { render, waitFor, act } from '@testing-library/react-native';
import { Text } from 'react-native';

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

import { AuthGate } from '@/features/auth/AuthGate';
import { useAuthStore } from '@/store/authStore';
import { auth } from '@/features/auth/auth';
import type { User } from '@/types';

const sampleUser: User = {
  id: 'u_001',
  email: 'ana@agroflow.test',
  fullName: 'Ana Rivera',
  role: 'owner',
  farmIds: [],
  createdAt: '2026-01-15T10:00:00.000Z',
};

describe('AuthGate', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isHydrating: true,
      userId: undefined,
      sessionStatus: 'unknown',
    });
    (auth.restoreSession as jest.Mock).mockReset();
  });

  it('muestra splash mientras hidrata y luego renderiza children', async () => {
    let resolveRestore: (v: User | null) => void = () => {
      /* set on render */
    };
    (auth.restoreSession as jest.Mock).mockImplementationOnce(
      () =>
        new Promise<User | null>((r) => {
          resolveRestore = r;
        }),
    );

    const { queryByText, queryByTestId } = render(
      <AuthGate>
        <Text>app body</Text>
      </AuthGate>,
    );

    expect(queryByTestId('auth-gate-splash')).toBeTruthy();
    expect(queryByText('app body')).toBeNull();

    await act(async () => {
      resolveRestore(null);
    });

    await waitFor(() => {
      expect(queryByText('app body')).toBeTruthy();
    });
    expect(queryByTestId('auth-gate-splash')).toBeNull();
    expect(useAuthStore.getState().isHydrating).toBe(false);
  });

  it('hidrata el store con el user devuelto por restoreSession', async () => {
    (auth.restoreSession as jest.Mock).mockResolvedValueOnce(sampleUser);

    render(
      <AuthGate>
        <Text>app</Text>
      </AuthGate>,
    );

    await waitFor(() => {
      const state = useAuthStore.getState();
      expect(state.user?.id).toBe('u_001');
      expect(state.isAuthenticated).toBe(true);
      expect(state.isHydrating).toBe(false);
    });
  });

  it('si restoreSession lanza, deja al usuario anónimo y oculta el splash', async () => {
    (auth.restoreSession as jest.Mock).mockRejectedValueOnce(
      new Error('SecureStore corrupto'),
    );

    const { queryByText, queryByTestId } = render(
      <AuthGate>
        <Text>app body</Text>
      </AuthGate>,
    );

    await waitFor(() => {
      expect(queryByText('app body')).toBeTruthy();
    });
    expect(queryByTestId('auth-gate-splash')).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
