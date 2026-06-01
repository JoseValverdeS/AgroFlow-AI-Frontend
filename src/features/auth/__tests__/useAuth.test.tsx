import { renderHook, act } from '@testing-library/react-native';

// Mockeamos el provider antes de importar useAuth para que la
// implementación quede fija a stubs controlados (independiente de isMockMode).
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

import { useAuth } from '@/features/auth/useAuth';
import { useAuthStore } from '@/store/authStore';
import { auth } from '@/features/auth/auth';
import type { User } from '@/types';

const sampleUser: User = {
  id: 'u_001',
  email: 'ana@agroflow.test',
  fullName: 'Ana Rivera',
  role: 'owner',
  farmIds: ['f_001'],
  createdAt: '2026-01-15T10:00:00.000Z',
};

describe('useAuth', () => {
  beforeEach(() => {
    useAuthStore.getState().reset();
    (auth.signIn as jest.Mock).mockReset();
    (auth.signOut as jest.Mock).mockReset();
    (auth.signUp as jest.Mock).mockReset();
  });

  it('signIn ok hidrata el store y marca autenticado', async () => {
    (auth.signIn as jest.Mock).mockResolvedValueOnce(sampleUser);
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.signIn('ana@agroflow.test', 'pwd');
    });

    expect(auth.signIn).toHaveBeenCalledWith('ana@agroflow.test', 'pwd');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.id).toBe('u_001');
  });

  it('signIn con error propaga la excepción y deja al usuario fuera', async () => {
    const failure = new Error('Email o contraseña no coinciden.');
    (auth.signIn as jest.Mock).mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await expect(
        result.current.signIn('ana@agroflow.test', 'wrong'),
      ).rejects.toBe(failure);
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('signOut limpia el store y delega en el provider', async () => {
    useAuthStore.getState().setUser(sampleUser);
    (auth.signOut as jest.Mock).mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.signOut();
    });

    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('signUp ok marca autenticado igual que signIn', async () => {
    (auth.signUp as jest.Mock).mockResolvedValueOnce(sampleUser);
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.signUp('ana@agroflow.test', 'pwd', 'Ana');
    });

    expect(auth.signUp).toHaveBeenCalledWith('ana@agroflow.test', 'pwd', 'Ana');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });
});
