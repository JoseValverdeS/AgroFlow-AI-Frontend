import { render, fireEvent } from '@testing-library/react-native';

const mockBack = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useLocalSearchParams: () => ({}),
    useRouter: () => ({ back: mockBack, push: mockPush, replace: jest.fn() }),
    Stack: { Screen: (_: { options?: unknown }) => React.createElement(React.Fragment) },
  };
});

import IrrigationScreen, { __test__ } from '@/app/irrigation/index';
import type { IrrigationScreenData } from '@/features/irrigation/types';
import mockJson from '@/features/irrigation/mock-irrigation.json';

const baseData = mockJson as IrrigationScreenData;

describe('IrrigationScreen', () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockPush.mockClear();
  });

  it('renderiza contexto, estado global, lista de zonas y actividad', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="light" />);
    expect(getByTestId('irrigation-screen')).toBeTruthy();
    expect(getByTestId('irrigation-context')).toBeTruthy();
    expect(getByTestId('irrigation-global')).toBeTruthy();
    expect(getByTestId('irrigation-zones-list')).toBeTruthy();
    expect(getByTestId('irrigation-activity')).toBeTruthy();
  });

  it('renderiza una card por zona', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="light" />);
    baseData.zones.forEach((z) => {
      expect(getByTestId(`irrigation-zone-${z.zoneId}`)).toBeTruthy();
    });
  });

  it('zone-b en running muestra bloque running y CTA Detener', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="light" />);
    expect(getByTestId('irrigation-zone-zone-b-running')).toBeTruthy();
    expect(getByTestId('irrigation-zone-zone-b-cta-stop')).toBeTruthy();
  });

  it('zone-c en error muestra bloque error y CTAs Diagnosticar + Reintentar', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="light" />);
    expect(getByTestId('irrigation-zone-zone-c-error')).toBeTruthy();
    expect(getByTestId('irrigation-zone-zone-c-cta-diagnostic')).toBeTruthy();
    expect(getByTestId('irrigation-zone-zone-c-cta-retry')).toBeTruthy();
  });

  it('zone-d sin permiso muestra forbidden + CTA Solicitar aprobación', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="light" />);
    expect(getByTestId('irrigation-zone-zone-d-forbidden')).toBeTruthy();
    expect(getByTestId('irrigation-zone-zone-d-cta-approval')).toBeTruthy();
  });

  it('zone-a (auto idle) tiene CTA "Iniciar riego manual"; al pulsarlo abre el form', () => {
    const { getByTestId, queryByTestId } = render(<IrrigationScreen modeOverride="light" />);
    expect(queryByTestId('irrigation-manual-panel')).toBeNull();

    fireEvent.press(getByTestId('irrigation-zone-zone-a-cta-manual'));

    expect(getByTestId('irrigation-manual-panel')).toBeTruthy();
    expect(getByTestId('irrigation-form')).toBeTruthy();
  });

  it('cancelar el form lo cierra', () => {
    const { getByTestId, queryByTestId } = render(<IrrigationScreen modeOverride="light" />);
    fireEvent.press(getByTestId('irrigation-zone-zone-a-cta-manual'));
    fireEvent.press(getByTestId('irrigation-cancel'));
    expect(queryByTestId('irrigation-manual-panel')).toBeNull();
  });

  it('marcar acks de los warnings habilita el submit', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="light" />);
    fireEvent.press(getByTestId('irrigation-zone-zone-a-cta-manual'));

    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(true);

    fireEvent.press(getByTestId('irrigation-warning-ack-conflict'));
    fireEvent.press(getByTestId('irrigation-warning-ack-rain'));

    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(false);
  });

  it('renderiza dark mode sin crashear', () => {
    const { getByTestId } = render(<IrrigationScreen modeOverride="dark" />);
    expect(getByTestId('irrigation-screen')).toBeTruthy();
  });

  describe('helpers', () => {
    it('emptyManualPlan da un plan manual válido por defecto', () => {
      const p = __test__.emptyManualPlan('zone-x');
      expect(p.zoneId).toBe('zone-x');
      expect(p.mode).toBe('manual');
      expect(p.status).toBe('idle');
      expect(p.dosingMode).toBe('duration');
      expect(p.startMode).toBe('now');
      expect(typeof p.durationMinutes).toBe('number');
    });

    it('deriveConversions calcula litros/mm desde duración', () => {
      const c = __test__.deriveConversions({
        zoneId: 'z',
        mode: 'manual',
        dosingMode: 'duration',
        durationMinutes: 12,
        status: 'idle',
      });
      expect(c.litersFromDuration).toBe(480);
      expect(c.mmFromDuration).toBeGreaterThan(0);
    });

    it('deriveConversions calcula minutos desde volumen', () => {
      const c = __test__.deriveConversions({
        zoneId: 'z',
        mode: 'manual',
        dosingMode: 'volume',
        volumeLiters: 480,
        status: 'idle',
      });
      expect(c.durationFromVolume).toBe(12);
    });
  });
});
