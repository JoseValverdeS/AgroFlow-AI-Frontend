import { act, renderHook } from '@testing-library/react-native';
import {
  useIrrigationForm,
  validateBlocking,
} from '@/hooks/useIrrigationForm';
import type {
  IrrigationConstraints,
  IrrigationPlan,
  IrrigationWarning,
} from '@/features/irrigation/types';

const constraints: IrrigationConstraints = {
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

describe('validateBlocking', () => {
  it('captura permission cuando el usuario no puede regar', () => {
    const errs = validateBlocking(basePlan(), {
      ...constraints,
      userCanIrrigateZone: false,
    });
    expect(errs).toContain('permission');
  });

  it('duración 0 dispara duration-min', () => {
    const errs = validateBlocking(basePlan({ durationMinutes: 0 }), constraints);
    expect(errs).toContain('duration-min');
  });

  it('duración > tope físico dispara duration-max', () => {
    const errs = validateBlocking(basePlan({ durationMinutes: 90 }), constraints);
    expect(errs).toContain('duration-max');
  });

  it('volumen sobre tanque disponible dispara tank', () => {
    const errs = validateBlocking(
      basePlan({ dosingMode: 'volume', volumeLiters: 5000 }),
      constraints,
    );
    expect(errs).toContain('tank');
  });

  it('volumen 0 dispara volume-min', () => {
    const errs = validateBlocking(
      basePlan({ dosingMode: 'volume', volumeLiters: 0 }),
      constraints,
    );
    expect(errs).toContain('volume-min');
  });

  it('plan válido no genera bloqueos', () => {
    expect(validateBlocking(basePlan(), constraints)).toEqual([]);
  });
});

describe('useIrrigationForm', () => {
  it('arranca con el draft inicial y sin acks', () => {
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints }),
    );
    expect(result.current.draft.durationMinutes).toBe(12);
    expect(result.current.acks).toEqual({});
    expect(result.current.isValid).toBe(true);
    expect(result.current.canSubmit).toBe(true);
  });

  it('setField actualiza un único campo del draft', () => {
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints }),
    );
    act(() => result.current.setField('durationMinutes', 30));
    expect(result.current.draft.durationMinutes).toBe(30);
    expect(result.current.draft.zoneId).toBe('zone-a');
  });

  it('setDraft reemplaza el plan completo', () => {
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints }),
    );
    act(() =>
      result.current.setDraft(
        basePlan({ dosingMode: 'volume', volumeLiters: 100, durationMinutes: undefined }),
      ),
    );
    expect(result.current.draft.dosingMode).toBe('volume');
    expect(result.current.draft.volumeLiters).toBe(100);
  });

  it('marca canSubmit=false cuando falta ack de warning bloqueante', () => {
    const warnings: IrrigationWarning[] = [
      { id: 'rain', kind: 'rain', message: 'Lluvia 8 mm', requiresAck: true },
    ];
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints, warnings }),
    );
    expect(result.current.isValid).toBe(true);
    expect(result.current.canSubmit).toBe(false);
    expect(result.current.errors.pendingAcks).toEqual(['rain']);

    act(() => result.current.ack('rain', true));
    expect(result.current.canSubmit).toBe(true);
  });

  it('warnings sin requiresAck no bloquean submit', () => {
    const warnings: IrrigationWarning[] = [
      { id: 'info', kind: 'dose', message: 'Dosis alta', requiresAck: false },
    ];
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints, warnings }),
    );
    expect(result.current.canSubmit).toBe(true);
  });

  it('submit invoca onSubmit solo si canSubmit', () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan({ durationMinutes: 0 }), {
        constraints,
        onSubmit,
      }),
    );
    let returned = true;
    act(() => {
      returned = result.current.submit();
    });
    expect(returned).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();

    act(() => result.current.setField('durationMinutes', 10));
    act(() => {
      result.current.submit();
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ durationMinutes: 10 }),
    );
  });

  it('reset vuelve al draft inicial y limpia acks', () => {
    const warnings: IrrigationWarning[] = [
      { id: 'rain', kind: 'rain', message: 'Lluvia', requiresAck: true },
    ];
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints, warnings }),
    );
    act(() => result.current.setField('durationMinutes', 45));
    act(() => result.current.ack('rain', true));

    act(() => result.current.reset());
    expect(result.current.draft.durationMinutes).toBe(12);
    expect(result.current.acks).toEqual({});
  });

  it('errors.blocking refleja la validación cruzada en vivo', () => {
    const { result } = renderHook(() =>
      useIrrigationForm(basePlan(), { constraints }),
    );
    act(() => result.current.setField('durationMinutes', 999));
    expect(result.current.errors.blocking).toContain('duration-max');
    expect(result.current.canSubmit).toBe(false);
  });
});
