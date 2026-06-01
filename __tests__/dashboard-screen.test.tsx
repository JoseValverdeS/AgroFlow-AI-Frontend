import { render } from '@testing-library/react-native';
import DashboardScreen, { __test__ } from '@/app/dashboard';
import { buildViewModel } from '@/features/dashboard/useDashboardData';
import { mockData } from '@/mocks';
import type { DashboardViewModel } from '@/features/dashboard/types';

/**
 * Helper de test: construye un ViewModel completo a partir del mock data
 * (primera finca, primera parcela, alertas asociadas). Útil para inyectar
 * estados específicos vía la prop `data`.
 */
function makeVM(overrides: Partial<DashboardViewModel> = {}): DashboardViewModel {
  const farm = mockData.farms[0];
  const parcel = mockData.zones.find((z) => z.farmId === farm.id)!;
  const alerts = mockData.alerts.filter((a) => a.zoneId === parcel.id);
  const base = buildViewModel({ farm, parcel, alerts });
  return { ...base, ...overrides };
}

describe('DashboardScreen', () => {
  it('renderiza header, KPIs, tareas y series con el VM por defecto', () => {
    const vm = makeVM();
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(getByTestId('dashboard-screen')).toBeTruthy();
    expect(getByTestId('dashboard-hero-card')).toBeTruthy();
    expect(getByTestId('dashboard-kpi-grid')).toBeTruthy();
    expect(getByTestId('dashboard-tasks')).toBeTruthy();
    expect(getByTestId('dashboard-series-card')).toBeTruthy();
    expect(getByTestId('dashboard-heatmap-card')).toBeTruthy();
  });

  it('expone el FarmParcelPicker arriba', () => {
    const vm = makeVM();
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(getByTestId('farm-parcel-picker')).toBeTruthy();
    expect(getByTestId('farm-parcel-picker-farm')).toBeTruthy();
    expect(getByTestId('farm-parcel-picker-parcel')).toBeTruthy();
  });

  it('no renderiza quick actions (eliminadas del dashboard)', () => {
    const vm = makeVM();
    const { queryByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(queryByTestId('quick-action-irrigation')).toBeNull();
    expect(queryByTestId('quick-action-observe')).toBeNull();
    expect(queryByTestId('quick-action-report')).toBeNull();
    expect(queryByTestId('quick-action-scan')).toBeNull();
  });

  it('renderiza tabs de series temporales', () => {
    const vm = makeVM();
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(getByTestId('series-tab-soil_moisture')).toBeTruthy();
    expect(getByTestId('series-tab-air_temperature')).toBeTruthy();
    expect(getByTestId('series-tab-humidity')).toBeTruthy();
    expect(getByTestId('series-tab-rainfall_24h')).toBeTruthy();
  });

  it('renderiza una MetricCard por cada métrica del VM', () => {
    const vm = makeVM();
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    vm.metrics.forEach((m) => {
      expect(getByTestId(`metric-card-${m.id}`)).toBeTruthy();
    });
  });

  it('muestra banner offline cuando connection = "offline"', () => {
    const vm = makeVM({ connection: 'offline' });
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(getByTestId('status-banner-offline')).toBeTruthy();
  });

  it('muestra banner stale cuando connection = "stale"', () => {
    const vm = makeVM({ connection: 'stale' });
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(getByTestId('status-banner-stale')).toBeTruthy();
  });

  it('muestra banner critical cuando hay alerta crítica online', () => {
    const base = makeVM();
    const vm: DashboardViewModel = {
      ...base,
      connection: 'online',
      alerts: [
        {
          id: 'a-test',
          severity: 'critical',
          title: 'Alerta de prueba',
          detectedAtIso: new Date().toISOString(),
          primaryAction: { label: 'Ver', href: '/alerts/a-test' },
        },
      ],
    };
    const { getByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(getByTestId('status-banner-critical')).toBeTruthy();
  });

  it('no muestra banner cuando online y sin alertas críticas', () => {
    const base = makeVM();
    const vm: DashboardViewModel = {
      ...base,
      connection: 'online',
      alerts: [],
    };
    const { queryByTestId } = render(
      <DashboardScreen modeOverride="light" data={vm} />,
    );
    expect(queryByTestId('status-banner-offline')).toBeNull();
    expect(queryByTestId('status-banner-stale')).toBeNull();
    expect(queryByTestId('status-banner-critical')).toBeNull();
  });

  it('renderiza dark mode sin crashear', () => {
    const vm = makeVM();
    const { getByTestId } = render(
      <DashboardScreen modeOverride="dark" data={vm} />,
    );
    expect(getByTestId('dashboard-screen')).toBeTruthy();
  });

  describe('bannerFor selector', () => {
    it('prioriza offline sobre crítico', () => {
      const base = makeVM();
      const vm: DashboardViewModel = {
        ...base,
        connection: 'offline',
        alerts: [
          {
            id: 'a-x',
            severity: 'critical',
            title: 'Crítica',
            detectedAtIso: new Date().toISOString(),
            primaryAction: { label: 'Ver' },
          },
        ],
      };
      expect(__test__.bannerFor(vm)?.kind).toBe('offline');
    });
    it('null cuando online y sin críticas', () => {
      const base = makeVM();
      const vm: DashboardViewModel = {
        ...base,
        connection: 'online',
        alerts: [],
      };
      expect(__test__.bannerFor(vm)).toBeNull();
    });
  });
});
