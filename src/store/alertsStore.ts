import { create } from 'zustand';
import { mockData } from '@/mocks';
import type { Alert, AlertStatus } from '@/types';
import type { AlertCandidate as EngineCandidate } from '@/features/alerts/alertEngine';

/**
 * Store de alertas (eventos). Reemplaza la versión mínima previa.
 *
 * Ámbito:
 *  - Persiste el feed de alertas activas/históricas en memoria. Por ahora
 *    se hidrata desde mocks; cuando exista backend, sustituir el bloque
 *    inicial por una llamada `fetchAlerts(...)` y exponer las acciones
 *    como mutations.
 *  - El motor (`alertEngine`) calcula candidatos; este store es la capa
 *    de persistencia. Eso mantiene al engine puro y testeable.
 *
 * Concurrencia / IDs:
 *  - Generamos ids a partir del último mock (`a_NNN`). Para producción usar
 *    crypto.randomUUID o el id devuelto por la API.
 *
 * Antibucles infinitos:
 *  - Igual que `parcelsStore`, este store solo expone arrays crudos y
 *    lookups por `find`. Cualquier derivado con filter/sort se hace en
 *    `alertSelectors.ts` con `useMemo` desde el componente.
 */

interface AlertsState {
  alerts: Alert[];

  // Lookups estables
  alertById: (id: string) => Alert | undefined;

  // Mutaciones bulk (engine / hidratación)
  setAlerts: (alerts: Alert[]) => void;
  applyEngineDecision: (
    create: EngineCandidate[],
    update: { id: string; patch: Partial<Alert> }[],
  ) => Alert[];

  // CRUD
  createAlert: (input: Omit<Alert, 'id'>) => Alert;
  updateAlert: (id: string, patch: Partial<Alert>) => void;
  deleteAlert: (id: string) => void;

  // Acciones de ciclo de vida
  acknowledge: (id: string, at?: string) => void;
  resolve: (id: string, at?: string) => void;
  snooze: (id: string, until: string) => void;
  reopen: (id: string) => void;
}

function nextId(prefix: string, items: { id: string }[]): string {
  let max = 0;
  for (const it of items) {
    const m = /(\d+)$/.exec(it.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const useAlertsStore = create<AlertsState>((set, get) => ({
  alerts: mockData.alerts,

  alertById: (id) => get().alerts.find((a) => a.id === id),

  setAlerts: (alerts) => set({ alerts }),

  applyEngineDecision: (create, update) => {
    let createdNow: Alert[] = [];
    set((s) => {
      // Crear: asignar ids estables sobre el array actual + lo nuevo.
      const seed = [...s.alerts];
      createdNow = create.map((c) => {
        const id = nextId('a_', seed);
        const alert: Alert = { ...c.alert, id };
        seed.push(alert);
        // empujar inmediatamente para que el siguiente nextId sea único.
        return alert;
      });
      // Actualizar
      const updateMap = new Map(update.map((u) => [u.id, u.patch]));
      const next = seed.map((a) => {
        const patch = updateMap.get(a.id);
        return patch ? { ...a, ...patch } : a;
      });
      return { alerts: next };
    });
    return createdNow;
  },

  createAlert: (input) => {
    let created: Alert = { ...input, id: '' };
    set((s) => {
      const id = nextId('a_', s.alerts);
      created = { ...input, id };
      return { alerts: [...s.alerts, created] };
    });
    return created;
  },

  updateAlert: (id, patch) => {
    set((s) => ({
      alerts: s.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  },

  deleteAlert: (id) => {
    set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) }));
  },

  acknowledge: (id, at) => {
    const iso = at ?? new Date().toISOString();
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, status: 'acknowledged' as AlertStatus, acknowledgedAt: iso } : a,
      ),
    }));
  },

  resolve: (id, at) => {
    const iso = at ?? new Date().toISOString();
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, status: 'resolved' as AlertStatus, resolvedAt: iso } : a,
      ),
    }));
  },

  snooze: (id, until) => {
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, status: 'snoozed' as AlertStatus, snoozedUntil: until } : a,
      ),
    }));
  },

  reopen: (id) => {
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id
          ? {
              ...a,
              status: 'active' as AlertStatus,
              acknowledgedAt: undefined,
              resolvedAt: undefined,
              snoozedUntil: undefined,
            }
          : a,
      ),
    }));
  },
}));

