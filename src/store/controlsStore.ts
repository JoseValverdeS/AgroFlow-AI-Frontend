import { create } from 'zustand';

/**
 * controlsStore — estado local de los actuadores físicos (aspersores, luces,
 * ventilación, válvulas, cámara live) por parcela.
 *
 * Es un MVP local: cada acción se aplica optimistamente al estado y se
 * conserva en memoria mientras dure la sesión. Cuando exista un backend de
 * actuadores (MQTT/HTTP a los gateways AgroNode), reemplazar las mutaciones
 * por llamadas reales y conciliar el resultado.
 *
 * Modelo: por (parcelId × controlId) guardamos estado on/off + último cambio.
 * Esto evita conflictos cuando dos parcelas comparten una clave de actuador.
 */

export type ControlId =
  | 'sprinklers'
  | 'lights'
  | 'fan'
  | 'mainValve'
  | 'cameraLive'
  | 'heater';

export interface ControlState {
  on: boolean;
  /** Último cambio en ms epoch. */
  changedAt: number;
}

interface ControlsStoreState {
  /** Mapa "<parcelId>::<controlId>" → estado. */
  states: Record<string, ControlState>;
  get: (parcelId: string, controlId: ControlId) => ControlState;
  setOn: (parcelId: string, controlId: ControlId, on: boolean) => void;
  toggle: (parcelId: string, controlId: ControlId) => void;
  resetParcel: (parcelId: string) => void;
}

function key(parcelId: string, controlId: ControlId) {
  return `${parcelId}::${controlId}`;
}

const DEFAULT_STATE: ControlState = { on: false, changedAt: 0 };

export const useControlsStore = create<ControlsStoreState>((set, get) => ({
  states: {},
  get: (parcelId, controlId) =>
    get().states[key(parcelId, controlId)] ?? DEFAULT_STATE,
  setOn: (parcelId, controlId, on) =>
    set((s) => ({
      states: {
        ...s.states,
        [key(parcelId, controlId)]: { on, changedAt: Date.now() },
      },
    })),
  toggle: (parcelId, controlId) => {
    const current = get().states[key(parcelId, controlId)] ?? DEFAULT_STATE;
    set((s) => ({
      states: {
        ...s.states,
        [key(parcelId, controlId)]: { on: !current.on, changedAt: Date.now() },
      },
    }));
  },
  resetParcel: (parcelId) =>
    set((s) => {
      const next = { ...s.states };
      for (const k of Object.keys(next)) {
        if (k.startsWith(`${parcelId}::`)) delete next[k];
      }
      return { states: next };
    }),
}));
