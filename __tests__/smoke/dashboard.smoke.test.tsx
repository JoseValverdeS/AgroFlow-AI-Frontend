/**
 * Smoke test del Dashboard.
 *
 * Objetivo: verificar que la pantalla **monta** sin lanzar y expone los
 * landmarks principales. NO valida lógica de negocio (eso vive en
 * `dashboard-screen.test.tsx`). Si este test pasa, podemos asumir que un
 * cambio invasivo en el árbol de Dashboard no rompe el render base.
 *
 * Por qué smoke vs. test de pantalla completo:
 *  - Smoke = barato, falla rápido, no se rompe con cambios menores de copy
 *    o assets. Es el primer test a correr en local antes de un PR.
 *  - El test funcional cubre estados (offline/stale/empty) y debe vivir
 *    aparte para no inflar este archivo.
 */

import { render } from '@testing-library/react-native';
import DashboardScreen from '@/app/dashboard';
import { buildViewModel } from '@/features/dashboard/useDashboardData';
import { mockData } from '@/mocks';

function makeVM() {
  const farm = mockData.farms[0];
  const parcel = mockData.zones.find((z) => z.farmId === farm.id)!;
  const alerts = mockData.alerts.filter((a) => a.zoneId === parcel.id);
  return buildViewModel({ farm, parcel, alerts });
}

describe('Dashboard · smoke', () => {
  it('monta sin errores y expone landmarks principales', () => {
    const vm = makeVM();
    const { getByTestId } = render(<DashboardScreen modeOverride="light" data={vm} />);
    expect(getByTestId('dashboard-screen')).toBeTruthy();
    expect(getByTestId('dashboard-hero-card')).toBeTruthy();
    expect(getByTestId('dashboard-kpi-grid')).toBeTruthy();
  });

  it('no expone quick actions tras la eliminación', () => {
    const vm = makeVM();
    const { queryByTestId } = render(<DashboardScreen modeOverride="light" data={vm} />);
    expect(queryByTestId('quick-action-irrigation')).toBeNull();
    expect(queryByTestId('quick-action-observe')).toBeNull();
    expect(queryByTestId('quick-action-report')).toBeNull();
    expect(queryByTestId('quick-action-scan')).toBeNull();
  });
});
