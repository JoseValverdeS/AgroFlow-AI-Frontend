import { useAuthStore } from '@/store/authStore';
import type { User } from '@/types';

const sampleUser: User = {
  id: 'u_001',
  email: 'ana@agroflow.test',
  fullName: 'Ana Rivera',
  role: 'owner',
  farmIds: ['f_001'],
  createdAt: '2026-01-15T10:00:00.000Z',
};

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.getState().reset();
  });

  it('arranca sin usuario y con isHydrating en false tras reset', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isHydrating).toBe(false);
  });

  it('setUser con usuario marca autenticado y propaga sessionStatus', () => {
    useAuthStore.getState().setUser(sampleUser);
    const state = useAuthStore.getState();
    expect(state.user?.id).toBe('u_001');
    expect(state.isAuthenticated).toBe(true);
    expect(state.userId).toBe('u_001');
    expect(state.sessionStatus).toBe('authenticated');
  });

  it('setUser con null limpia y marca anonymous', () => {
    useAuthStore.getState().setUser(sampleUser);
    useAuthStore.getState().setUser(null);
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.sessionStatus).toBe('anonymous');
  });

  it('setHydrating refleja el flag sin tocar el resto', () => {
    useAuthStore.getState().setUser(sampleUser);
    useAuthStore.getState().setHydrating(true);
    const state = useAuthStore.getState();
    expect(state.isHydrating).toBe(true);
    expect(state.user?.id).toBe('u_001');
  });
});
