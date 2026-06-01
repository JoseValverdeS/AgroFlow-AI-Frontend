import { create } from 'zustand';
import type { AlertRule } from '@/types';

/**
 * Store de **reglas** de alerta. Separado del store de alertas (eventos)
 * porque su ciclo de vida es distinto:
 *
 *  - Las reglas son configuración estable: el usuario las crea, edita,
 *    deshabilita. Se reflejan en la UI de "Reglas de alerta".
 *  - Las alertas son eventos: el motor las genera al evaluar lecturas.
 *
 * Las reglas con `source: 'system'` son auto-generadas a partir de los
 * umbrales del cultivo en una parcela. La UI las muestra como read-only
 * (solo permite enable/disable). El método `replaceSystemRulesForParcel`
 * es la API canónica para sincronizarlas cuando cambian los umbrales.
 *
 * Hidratación:
 *  - Por ahora arranca vacío. El primer turn-on es desde el ParcelForm
 *    (al guardar una parcela con thresholds, se llama a
 *    `replaceSystemRulesForParcel`). En el futuro se puede sembrar con
 *    `mockData.alertRules` si agregamos el archivo mock.
 */

interface AlertRulesState {
  rules: AlertRule[];

  // Lookups
  ruleById: (id: string) => AlertRule | undefined;

  // CRUD
  setRules: (rules: AlertRule[]) => void;
  createRule: (input: Omit<AlertRule, 'id' | 'createdAt' | 'updatedAt'>) => AlertRule;
  updateRule: (id: string, patch: Partial<AlertRule>) => void;
  deleteRule: (id: string) => void;
  toggleRule: (id: string, enabled?: boolean) => void;

  /**
   * Reemplaza el conjunto completo de reglas `system` para una parcela.
   * Borra las que ya no apliquen, agrega las nuevas, actualiza las que
   * cambiaron umbrales. Preserva el campo `enabled` del usuario para
   * cualquier regla cuyo `id` se mantenga (así no se reactiva una regla
   * que el usuario apagó manualmente).
   */
  replaceSystemRulesForParcel: (parcelId: string, nextRules: AlertRule[]) => void;

  /** Borra todas las reglas system asociadas a una parcela. */
  removeSystemRulesForParcel: (parcelId: string) => void;
}

function nextId(prefix: string, items: { id: string }[]): string {
  let max = 0;
  for (const it of items) {
    const m = /(\d+)$/.exec(it.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const useAlertRulesStore = create<AlertRulesState>((set, get) => ({
  rules: [],

  ruleById: (id) => get().rules.find((r) => r.id === id),

  setRules: (rules) => set({ rules }),

  createRule: (input) => {
    let created: AlertRule = {
      ...input,
      id: '',
      createdAt: '',
      updatedAt: '',
    };
    set((s) => {
      const userRules = s.rules.filter((r) => r.source === 'user');
      const id = nextId('ar_user_', userRules);
      const now = new Date().toISOString();
      created = { ...input, id, createdAt: now, updatedAt: now };
      return { rules: [...s.rules, created] };
    });
    return created;
  },

  updateRule: (id, patch) => {
    set((s) => ({
      rules: s.rules.map((r) =>
        r.id === id
          ? { ...r, ...patch, updatedAt: new Date().toISOString() }
          : r,
      ),
    }));
  },

  deleteRule: (id) => {
    set((s) => ({ rules: s.rules.filter((r) => r.id !== id) }));
  },

  toggleRule: (id, enabled) => {
    set((s) => ({
      rules: s.rules.map((r) =>
        r.id === id
          ? {
              ...r,
              enabled: enabled ?? !r.enabled,
              updatedAt: new Date().toISOString(),
            }
          : r,
      ),
    }));
  },

  replaceSystemRulesForParcel: (parcelId, nextRules) => {
    set((s) => {
      // Mantener overrides de enabled hechos por el usuario.
      const previousById = new Map(
        s.rules
          .filter((r) => r.source === 'system' && r.sourceParcelId === parcelId)
          .map((r) => [r.id, r] as const),
      );
      const merged = nextRules.map((next) => {
        const prev = previousById.get(next.id);
        if (!prev) return next;
        return {
          ...next,
          enabled: prev.enabled,
          createdAt: prev.createdAt, // preservar
        };
      });
      const others = s.rules.filter(
        (r) => !(r.source === 'system' && r.sourceParcelId === parcelId),
      );
      return { rules: [...others, ...merged] };
    });
  },

  removeSystemRulesForParcel: (parcelId) => {
    set((s) => ({
      rules: s.rules.filter(
        (r) => !(r.source === 'system' && r.sourceParcelId === parcelId),
      ),
    }));
  },
}));
