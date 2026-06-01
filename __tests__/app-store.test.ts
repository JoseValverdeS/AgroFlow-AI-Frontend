import {
  selectActiveFarmId,
  selectAppStatus,
  selectHasCriticalAlerts,
  selectIsOnline,
  selectLastSyncAt,
  useAppStore,
} from '@/store/appStore';

describe('appStore', () => {
  beforeEach(() => {
    useAppStore.getState().reset();
  });

  it('arranca con isOnline=true y sin finca activa', () => {
    const s = useAppStore.getState();
    expect(s.isOnline).toBe(true);
    expect(s.activeFarmId).toBeUndefined();
    expect(s.hasCriticalAlerts).toBe(false);
  });

  it('setOnline alterna conectividad sin tocar otros campos', () => {
    useAppStore.getState().setActiveFarm('farm-1');
    useAppStore.getState().setOnline(false);
    const s = useAppStore.getState();
    expect(s.isOnline).toBe(false);
    expect(s.activeFarmId).toBe('farm-1');
  });

  it('markSync sin argumento usa now()', () => {
    const before = Date.now();
    useAppStore.getState().markSync();
    const at = useAppStore.getState().lastSyncAt;
    expect(at).toBeDefined();
    expect(new Date(at as string).getTime()).toBeGreaterThanOrEqual(before);
  });

  it('markSync acepta ISO explícito', () => {
    useAppStore.getState().markSync('2026-05-04T10:00:00.000Z');
    expect(useAppStore.getState().lastSyncAt).toBe('2026-05-04T10:00:00.000Z');
  });

  it('setActiveFarm acepta undefined para limpiar', () => {
    useAppStore.getState().setActiveFarm('farm-1');
    expect(useAppStore.getState().activeFarmId).toBe('farm-1');
    useAppStore.getState().setActiveFarm(undefined);
    expect(useAppStore.getState().activeFarmId).toBeUndefined();
  });

  it('setCriticalAlerts levanta el flag', () => {
    useAppStore.getState().setCriticalAlerts(true);
    expect(useAppStore.getState().hasCriticalAlerts).toBe(true);
  });

  it('reset vuelve al estado inicial', () => {
    useAppStore.getState().setActiveFarm('farm-1');
    useAppStore.getState().setOnline(false);
    useAppStore.getState().setCriticalAlerts(true);
    useAppStore.getState().reset();
    const s = useAppStore.getState();
    expect(s.isOnline).toBe(true);
    expect(s.activeFarmId).toBeUndefined();
    expect(s.hasCriticalAlerts).toBe(false);
    expect(s.lastSyncAt).toBeUndefined();
  });

  describe('selectores', () => {
    it('selectAppStatus devuelve solo los campos del status (sin acciones)', () => {
      useAppStore.getState().setActiveFarm('farm-7');
      useAppStore.getState().markSync('2026-05-04T10:00:00.000Z');
      const status = selectAppStatus(useAppStore.getState());
      expect(status).toEqual({
        isOnline: true,
        activeFarmId: 'farm-7',
        lastSyncAt: '2026-05-04T10:00:00.000Z',
        hasCriticalAlerts: false,
      });
    });

    it('selectores atómicos no leen campos extra', () => {
      useAppStore.getState().setActiveFarm('farm-9');
      useAppStore.getState().setOnline(false);
      useAppStore.getState().setCriticalAlerts(true);
      const s = useAppStore.getState();
      expect(selectIsOnline(s)).toBe(false);
      expect(selectActiveFarmId(s)).toBe('farm-9');
      expect(selectLastSyncAt(s)).toBeUndefined();
      expect(selectHasCriticalAlerts(s)).toBe(true);
    });
  });
});
