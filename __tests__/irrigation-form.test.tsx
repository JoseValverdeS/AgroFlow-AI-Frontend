import { render, fireEvent } from '@testing-library/react-native';
import { IrrigationForm, __test__ } from '@/features/irrigation/components/IrrigationForm';
import type {
  IrrigationConstraints,
  IrrigationFormProps,
  IrrigationPlan,
  IrrigationWarning,
} from '@/features/irrigation/types';

const baseConstraints: IrrigationConstraints = {
  maxValveDurationMin: 60,
  minValveDurationMin: 1,
  tankLitersAvailable: 4200,
  userCanIrrigateZone: true,
};

function basePlan(overrides: Partial<IrrigationPlan> = {}): IrrigationPlan {
  return {
    zoneId: 'zone-a',
    mode: 'manual',
    durationMinutes: 12,
    dosingMode: 'duration',
    startMode: 'now',
    status: 'idle',
    ...overrides,
  };
}

function renderForm(propsOverrides: Partial<IrrigationFormProps> = {}, mode: 'light' | 'dark' = 'light') {
  const onChange = jest.fn();
  const onSubmit = jest.fn();
  const onCancel = jest.fn();
  const onAckChange = jest.fn();
  const props: IrrigationFormProps = {
    value: basePlan(),
    onChange,
    onSubmit,
    onCancel,
    constraints: baseConstraints,
    warnings: [],
    acks: {},
    onAckChange,
    ...propsOverrides,
  };
  const utils = render(<IrrigationForm {...props} mode_theme={mode} />);
  return { ...utils, onChange, onSubmit, onCancel, onAckChange };
}

describe('IrrigationForm', () => {
  it('renderiza stepper de duración por defecto y permite +/-', () => {
    const { getByTestId, onChange } = renderForm();
    expect(getByTestId('irrigation-duration-input')).toBeTruthy();
    fireEvent.press(getByTestId('irrigation-duration-inc'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ durationMinutes: 13 }));
    fireEvent.press(getByTestId('irrigation-duration-dec'));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ durationMinutes: 11 }));
  });

  it('cambia a modo volumen y muestra stepper en L', () => {
    const { getByTestId, onChange } = renderForm();
    fireEvent.press(getByTestId('irrigation-dosing-volume'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ dosingMode: 'volume' }));
  });

  it('input numérico rechaza caracteres no válidos vía sanitizeNumeric', () => {
    expect(__test__.sanitizeNumeric('12abc')).toBe(12);
    expect(__test__.sanitizeNumeric('')).toBeUndefined();
    expect(__test__.sanitizeNumeric('-5')).toBe(5); // signo se ignora
  });

  it('submit deshabilitado cuando duración = 0', () => {
    const { getByTestId } = renderForm({ value: basePlan({ durationMinutes: 0 }) });
    const submit = getByTestId('irrigation-submit');
    expect(submit.props.accessibilityState.disabled).toBe(true);
    expect(getByTestId('irrigation-blocking-duration-min')).toBeTruthy();
  });

  it('submit deshabilitado cuando duración > tope físico', () => {
    const { getByTestId } = renderForm({ value: basePlan({ durationMinutes: 90 }) });
    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(true);
    expect(getByTestId('irrigation-blocking-duration-over-max')).toBeTruthy();
  });

  it('volumen mayor que tanque disponible bloquea con mensaje específico', () => {
    const { getByTestId, getByText } = renderForm({
      value: basePlan({ dosingMode: 'volume', volumeLiters: 5000, durationMinutes: undefined }),
    });
    expect(getByTestId('irrigation-blocking-tank')).toBeTruthy();
    expect(getByText(/Solo hay 4200 L disponibles/)).toBeTruthy();
    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(true);
  });

  it('zona sin permiso → bloqueante de permission', () => {
    const { getByTestId } = renderForm({
      constraints: { ...baseConstraints, userCanIrrigateZone: false },
    });
    expect(getByTestId('irrigation-blocking-permission')).toBeTruthy();
    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(true);
  });

  it('warnings con requiresAck mantienen submit deshabilitado hasta marcar todos', () => {
    const warnings: IrrigationWarning[] = [
      { id: 'conflict', kind: 'conflict', message: 'Conflicto con auto', requiresAck: true },
      { id: 'rain', kind: 'rain', message: 'Lluvia 8 mm', requiresAck: true },
    ];
    const { getByTestId, rerender, onAckChange } = renderForm({ warnings, acks: {} });
    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(true);

    fireEvent.press(getByTestId('irrigation-warning-ack-conflict'));
    expect(onAckChange).toHaveBeenCalledWith('conflict', true);

    rerender(
      <IrrigationForm
        value={basePlan()}
        onChange={jest.fn()}
        onSubmit={jest.fn()}
        constraints={baseConstraints}
        warnings={warnings}
        acks={{ conflict: true, rain: true }}
        onAckChange={jest.fn()}
        mode_theme="light"
      />,
    );
    expect(getByTestId('irrigation-submit').props.accessibilityState.disabled).toBe(false);
  });

  it('llama onSubmit cuando submit está habilitado', () => {
    const { getByTestId, onSubmit } = renderForm();
    fireEvent.press(getByTestId('irrigation-submit'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('llama onCancel cuando se pulsa cancelar', () => {
    const { getByTestId, onCancel } = renderForm();
    fireEvent.press(getByTestId('irrigation-cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renderiza conversión cruzada cuando se inyectan conversions', () => {
    const { getByTestId } = renderForm({
      conversions: { litersFromDuration: 480, mmFromDuration: 2.1 },
    });
    const node = getByTestId('irrigation-conversions');
    const text = Array.isArray(node.props.children) ? node.props.children.join('') : node.props.children;
    expect(text).toContain('480');
    expect(text).toContain('2.1');
  });

  it('cambia modo de inicio entre ahora y programar', () => {
    const { getByTestId, onChange } = renderForm();
    fireEvent.press(getByTestId('irrigation-start-scheduled'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ startMode: 'scheduled' }));
  });

  describe('validateBlocking helper', () => {
    it('captura múltiples reglas a la vez', () => {
      const errs = __test__.validateBlocking(
        basePlan({ dosingMode: 'volume', volumeLiters: 0 }),
        baseConstraints,
      );
      const ids = errs.map((e) => e.id);
      expect(ids).toContain('volume-min');
    });
  });
});
