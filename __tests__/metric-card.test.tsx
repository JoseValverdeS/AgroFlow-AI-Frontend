import { render, fireEvent } from '@testing-library/react-native';
import { MetricCard, __test__ } from '@/features/dashboard/components/MetricCard';
import type { DashboardMetric } from '@/features/dashboard/types';

const baseMetric: DashboardMetric = {
  id: 'soil-moisture',
  label: 'Humedad de suelo',
  value: 32,
  unit: '%',
  status: 'warning',
  delta: -4,
  updatedAtIso: '2026-05-04T13:55:00.000Z',
};

describe('MetricCard', () => {
  it('renderiza label, valor, unidad y delta', () => {
    const { getByTestId, getByText } = render(
      <MetricCard metric={baseMetric} mode="light" />,
    );
    expect(getByText('Humedad de suelo')).toBeTruthy();
    expect(getByTestId('metric-card-soil-moisture-value').props.children).toBe(32);
    expect(getByText('%')).toBeTruthy();
    expect(getByTestId('metric-card-soil-moisture-delta').props.children).toBe('▼ 4');
  });

  it('expone barra lateral solo cuando status != ok', () => {
    const { queryByTestId, rerender } = render(
      <MetricCard metric={baseMetric} mode="light" />,
    );
    expect(queryByTestId('metric-card-soil-moisture-bar')).toBeTruthy();

    rerender(<MetricCard metric={{ ...baseMetric, status: 'ok' }} mode="light" />);
    expect(queryByTestId('metric-card-soil-moisture-bar')).toBeNull();
  });

  it('muestra "Sin datos" en status offline', () => {
    const { getByText } = render(
      <MetricCard metric={{ ...baseMetric, status: 'offline' }} mode="light" />,
    );
    expect(getByText('Sin datos')).toBeTruthy();
  });

  it('llama onPress cuando se toca y solo si está habilitado', () => {
    const onPress = jest.fn();
    const { getByTestId, rerender } = render(
      <MetricCard metric={baseMetric} mode="light" onPress={onPress} />,
    );
    fireEvent.press(getByTestId('metric-card-soil-moisture'));
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(<MetricCard metric={baseMetric} mode="light" />);
    fireEvent.press(getByTestId('metric-card-soil-moisture'));
    expect(onPress).toHaveBeenCalledTimes(1); // sin onPress no debe disparar
  });

  it('genera accessibilityLabel con label, valor, unidad y delta', () => {
    const { getByTestId } = render(<MetricCard metric={baseMetric} mode="light" />);
    expect(getByTestId('metric-card-soil-moisture').props.accessibilityLabel).toBe(
      'Humedad de suelo, 32 %, cambio ▼ 4',
    );
  });

  it('renderiza correctamente en modo dark sin crashear', () => {
    const { getByTestId } = render(<MetricCard metric={baseMetric} mode="dark" />);
    expect(getByTestId('metric-card-soil-moisture')).toBeTruthy();
  });

  describe('formatDelta helper', () => {
    it('null/undefined → null', () => {
      expect(__test__.formatDelta(null)).toBeNull();
      expect(__test__.formatDelta(undefined)).toBeNull();
    });
    it('positivo / negativo / cero', () => {
      expect(__test__.formatDelta(2)).toEqual({ text: '▲ 2', sign: 'up' });
      expect(__test__.formatDelta(-4)).toEqual({ text: '▼ 4', sign: 'down' });
      expect(__test__.formatDelta(0)).toEqual({ text: '0', sign: 'flat' });
    });
  });
});
