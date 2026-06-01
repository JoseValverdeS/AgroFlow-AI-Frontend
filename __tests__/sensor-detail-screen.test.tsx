import { render, fireEvent } from '@testing-library/react-native';

const mockBack = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useLocalSearchParams: () => ({ sensorId: 'sensor-001' }),
    useRouter: () => ({ back: mockBack, push: jest.fn(), replace: jest.fn() }),
    Stack: { Screen: (_: { options?: unknown }) => React.createElement(React.Fragment) },
  };
});

import SensorDetailScreen, { __test__ } from '@/app/sensors/[sensorId]';
import type { SensorDetailData } from '@/features/sensors/types';
import mockJson from '@/features/sensors/mock-sensor-detail.json';

const baseData = mockJson as SensorDetailData;

describe('SensorDetailScreen', () => {
  beforeEach(() => mockBack.mockClear());

  it('renderiza los 5 bloques (identidad, hero, trend, stats, actions)', () => {
    const { getByTestId } = render(<SensorDetailScreen modeOverride="light" />);
    expect(getByTestId('sensor-detail-screen')).toBeTruthy();
    expect(getByTestId('sensor-identity')).toBeTruthy();
    expect(getByTestId('sensor-hero')).toBeTruthy();
    expect(getByTestId('sensor-trend-card')).toBeTruthy();
    expect(getByTestId('sensor-period-stats')).toBeTruthy();
    expect(getByTestId('sensor-actions')).toBeTruthy();
  });

  it('muestra el nombre del sensor en el header', () => {
    const { getByText } = render(<SensorDetailScreen modeOverride="light" />);
    expect(getByText('Sensor Humedad Suelo')).toBeTruthy();
  });

  it('botón back llama router.back()', () => {
    const { getByTestId } = render(<SensorDetailScreen modeOverride="light" />);
    fireEvent.press(getByTestId('sensor-identity-back'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('CTA primario depende del estado: ok → "Ver historial completo"', () => {
    const { getByTestId } = render(<SensorDetailScreen modeOverride="light" />);
    expect(getByTestId('sensor-cta-primary').props.accessibilityLabel).toBe('Ver historial completo');
  });

  it('CTA primario en offline → "Diagnosticar conexión"', () => {
    const data: SensorDetailData = {
      ...baseData,
      reading: { ...baseData.reading, status: 'offline' },
    };
    const { getByTestId } = render(<SensorDetailScreen modeOverride="light" data={data} />);
    expect(getByTestId('sensor-cta-primary').props.accessibilityLabel).toBe('Diagnosticar conexión');
  });

  it('CTA primario con humedad fuera de rango → "Activar riego"', () => {
    const data: SensorDetailData = {
      ...baseData,
      reading: { ...baseData.reading, status: 'warning', metric: 'soil_moisture' },
    };
    const { getByTestId } = render(<SensorDetailScreen modeOverride="light" data={data} />);
    expect(getByTestId('sensor-cta-primary').props.accessibilityLabel).toBe('Activar riego');
  });

  it('renderiza pantalla "no encontrado" cuando sensorIdOverride no coincide', () => {
    const { getByTestId } = render(
      <SensorDetailScreen modeOverride="light" sensorIdOverride="sensor-XXX" />,
    );
    expect(getByTestId('sensor-detail-not-found')).toBeTruthy();
  });

  it('cambiar el rango del trend card actualiza el estado interno', () => {
    const { getByTestId } = render(<SensorDetailScreen modeOverride="light" />);
    expect(getByTestId('sensor-trend-range-24h').props.accessibilityState.selected).toBe(true);
    fireEvent.press(getByTestId('sensor-trend-range-7d'));
    expect(getByTestId('sensor-trend-range-7d').props.accessibilityState.selected).toBe(true);
    expect(getByTestId('sensor-trend-range-24h').props.accessibilityState.selected).toBe(false);
  });

  it('renderiza dark mode sin crashear', () => {
    const { getByTestId } = render(<SensorDetailScreen modeOverride="dark" />);
    expect(getByTestId('sensor-detail-screen')).toBeTruthy();
  });

  describe('helpers', () => {
    it('formatOutOfRange', () => {
      expect(__test__.formatOutOfRange(0)).toBe('0 min');
      expect(__test__.formatOutOfRange(45)).toBe('45 min');
      expect(__test__.formatOutOfRange(60)).toBe('1 h');
      expect(__test__.formatOutOfRange(90)).toBe('1h 30min');
    });
    it('primaryCtaFor', () => {
      expect(__test__.primaryCtaFor({ ...baseData, reading: { ...baseData.reading, status: 'ok' } })).toBe('Ver historial completo');
      expect(__test__.primaryCtaFor({ ...baseData, reading: { ...baseData.reading, status: 'critical', metric: 'temperature' } })).toBe('Acción correctiva');
    });
  });
});
