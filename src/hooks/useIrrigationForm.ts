import { useCallback, useMemo, useReducer } from 'react';
import type {
  IrrigationConstraints,
  IrrigationPlan,
  IrrigationWarning,
} from '@/features/irrigation/types';
import type {
  IrrigationBlockingId,
  IrrigationFormErrors,
  IrrigationFormSnapshot,
} from '@/types/store';

const DEFAULT_CONSTRAINTS: IrrigationConstraints = {
  maxValveDurationMin: 60,
  minValveDurationMin: 1,
  tankLitersAvailable: null,
  userCanIrrigateZone: true,
};

type Action =
  | { type: 'set'; patch: Partial<IrrigationPlan> }
  | { type: 'replace'; next: IrrigationPlan }
  | { type: 'ack'; warningId: string; value: boolean }
  | { type: 'reset'; initial: IrrigationPlan };

interface InternalState {
  draft: IrrigationPlan;
  acks: Record<string, boolean>;
}

function reducer(state: InternalState, action: Action): InternalState {
  switch (action.type) {
    case 'set':
      return { ...state, draft: { ...state.draft, ...action.patch } };
    case 'replace':
      return { ...state, draft: action.next };
    case 'ack':
      return {
        ...state,
        acks: { ...state.acks, [action.warningId]: action.value },
      };
    case 'reset':
      return { draft: action.initial, acks: {} };
  }
}

/** Reglas bloqueantes — espejan las del componente IrrigationForm. */
export function validateBlocking(
  draft: IrrigationPlan,
  c: IrrigationConstraints,
): IrrigationBlockingId[] {
  const errs: IrrigationBlockingId[] = [];

  if (!c.userCanIrrigateZone) errs.push('permission');

  const dosing = draft.dosingMode ?? 'duration';

  if (dosing === 'duration') {
    const d = draft.durationMinutes ?? 0;
    if (d < c.minValveDurationMin) errs.push('duration-min');
    if (d > c.maxValveDurationMin) errs.push('duration-max');
  } else {
    const v = draft.volumeLiters ?? 0;
    if (v <= 0) errs.push('volume-min');
    if (
      c.tankLitersAvailable !== null &&
      v > c.tankLitersAvailable
    ) {
      errs.push('tank');
    }
  }

  return errs;
}

export interface UseIrrigationFormApi extends IrrigationFormSnapshot {
  acks: Record<string, boolean>;
  setField: <K extends keyof IrrigationPlan>(
    key: K,
    value: IrrigationPlan[K],
  ) => void;
  setDraft: (next: IrrigationPlan) => void;
  ack: (warningId: string, value: boolean) => void;
  reset: () => void;
  submit: () => boolean;
}

/**
 * Estado del formulario de Riego.
 *
 * Vive en un useReducer local — NO en un store global — porque cada pantalla
 * de Riego puede tener un borrador distinto. Compartirlo en Zustand causaría
 * fugas entre zonas.
 *
 * Los warnings vienen de afuera (server-side: conflictos, lluvia, dosis
 * inusual). El hook solo gestiona ack/no-ack.
 */
export function useIrrigationForm(
  initial: IrrigationPlan,
  options?: {
    constraints?: IrrigationConstraints;
    warnings?: IrrigationWarning[];
    onSubmit?: (plan: IrrigationPlan) => void;
  },
): UseIrrigationFormApi {
  const constraints = options?.constraints ?? DEFAULT_CONSTRAINTS;
  const warnings = options?.warnings ?? [];

  const [state, dispatch] = useReducer(reducer, {
    draft: initial,
    acks: {},
  });

  const errors: IrrigationFormErrors = useMemo(() => {
    const blocking = validateBlocking(state.draft, constraints);
    const pendingAcks = warnings
      .filter((w) => w.requiresAck && !state.acks[w.id])
      .map((w) => w.id);
    return { blocking, pendingAcks };
  }, [state.draft, state.acks, constraints, warnings]);

  const isValid = errors.blocking.length === 0;
  const canSubmit = isValid && errors.pendingAcks.length === 0;

  const setField = useCallback(
    <K extends keyof IrrigationPlan>(key: K, value: IrrigationPlan[K]) => {
      dispatch({ type: 'set', patch: { [key]: value } as Partial<IrrigationPlan> });
    },
    [],
  );

  const setDraft = useCallback(
    (next: IrrigationPlan) => dispatch({ type: 'replace', next }),
    [],
  );

  const ack = useCallback(
    (warningId: string, value: boolean) =>
      dispatch({ type: 'ack', warningId, value }),
    [],
  );

  const reset = useCallback(
    () => dispatch({ type: 'reset', initial }),
    [initial],
  );

  const submit = useCallback((): boolean => {
    if (!canSubmit) return false;
    options?.onSubmit?.(state.draft);
    return true;
  }, [canSubmit, options, state.draft]);

  return {
    draft: state.draft,
    acks: state.acks,
    constraints,
    errors,
    isValid,
    canSubmit,
    setField,
    setDraft,
    ack,
    reset,
    submit,
  };
}
