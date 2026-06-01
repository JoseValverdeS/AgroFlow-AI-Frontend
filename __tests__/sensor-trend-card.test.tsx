import { render, fireEvent } from '@testing-library/react-native';
import { SensorTrendCard } from '@/features/sensors/components/SensorTrendCard';
import type {
  SensorTrendCoverage,
  SensorTrendPoint,
  TimeRange,
} from '@/features/sensors/types';

const points: SensorTrendPoint[] = [
  { timestamp: '2026-05-04T12:00:00.000Z', value: 41 },
  { timestamp: '2026-05-04T13:00:00.000Z', value: 42 },
  { timestamp: '2026-05-04T14:00:00.000Z', value: 43 },
];

const fullCoverage: SensorTrendCoverage = { ratio: 1, aggregated: false };

function renderCard(overrides: Partial<React.ComponentProps<typeof SensorTrendCard>> = {}) {
  const onChangeRange = jest.fn();
  const utils = render(
    <SensorTrendCard
      mode="light"
      range="24h"
      direction="stable"
      points={points}
      optimal={{ min: 35, max: 55 }}
      events={[]}
      coverage={fullCoverage}
      onChangeRange={onChangeRange}
      {...overrides}
    />,
  );
  return { ...utils, onChangeRange };
}

describe('SensorTrendCard', () => {
  it('renderiza las 5 opciones de rango', () => {
    const { getByTestId } = renderCard();
    (['1h', '24h', '7d', '30d', 'custom'] as TimeRange[]).forEach((r) => {
      expect(getByTestId(`sensor-trend-range-${r}`)).toBeTruthy();
    });
  });

  it('marca como selected sólo el rango activo', () => {
    const { getByTestId } = renderCard({ range: '7d' });
    expect(getByTestId('sensor-trend-range-7d').props.accessibilityState.selected).toBe(true);
    expect(getByTestId('sensor-trend-range-24h').props.accessibilityState.selected).toBe(false);
  });

  it('llama onChangeRange con el rango tocado', () => {
    const { getByTestId, onChangeRange } = renderCard();
    fireEvent.press(getByTestId('sensor-trend-range-7d'));
    expect(onChangeRange).toHaveBeenCalledWith('7d');
  });

  it('muestra placeholder cuando no se inyecta renderChart', () => {
    const { getByTestId } = renderCard();
    expect(getByTestId('sensor-trend-placeholder')).toBeTruthy();
  });

  it('renderiza el adapter cuando se inyecta renderChart', () => {
    const { getByTestId, queryByTestId } = renderCard({
      renderChart: () => <></>, // no-op; suficiente para verificar que oculta el placeholder
    });
    expect(queryByTestId('sensor-trend-placeholder')).toBeNull();
    expect(getByTestId('sensor-trend-chart-slot')).toBeTruthy();
  });

  it('muestra estado vacío cuando points = []', () => {
    const { getByTestId, queryByTestId } = renderCard({ points: [] });
    expect(getByTestId('sensor-trend-empty')).toBeTruthy();
    expect(queryByTestId('sensor-trend-placeholder')).toBeNull();
  });

  it('muestra nota de cobertura cuando ratio < 1', () => {
    const { getByTestId } = renderCard({
      coverage: { ratio: 0.6, aggregated: false },
    });
    expect(getByTestId('sensor-trend-coverage-note').props.children.join('')).toContain('60');
  });

  it('muestra nota de agregación cuando aggregated=true', () => {
    const { getByTestId } = renderCard({
      coverage: { ratio: 1, aggregated: true, aggregationLabel: 'Datos agregados por día' },
    });
    expect(getByTestId('sensor-trend-aggregated-note').props.children).toBe('Datos agregados por día');
  });

  it('renderiza la dirección de tendencia con label legible', () => {
    const { getByTestId } = renderCard({ direction: 'up', range: '24h' });
    const node = getByTestId('sensor-trend-direction');
    const text = Array.isArray(node.props.children) ? node.props.children.join('') : node.props.children;
    expect(text).toContain('subiendo');
  });

  it('renderiza dark mode sin crashear', () => {
    const { getByTestId } = renderCard({ mode: 'dark' });
    expect(getByTestId('sensor-trend-card')).toBeTruthy();
  });
});
