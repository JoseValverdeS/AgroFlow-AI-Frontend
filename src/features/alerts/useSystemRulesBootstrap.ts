import { useEffect } from 'react';
import { useAlertRulesStore } from '@/store/alertRulesStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { buildSystemRulesForParcel } from './alertEngine';

/**
 * Asegura que las reglas `system` derivadas de los umbrales de cada parcela
 * existan en el store al iniciar la app. Se ejecuta una sola vez por mount
 * en el `_layout` raíz.
 *
 * Diseño:
 *  - Toma una sola foto de los stores (no se suscribe), porque las
 *    actualizaciones posteriores las maneja `parcelsStore.syncSystemRules`
 *    (al crear/editar parcela) y los listeners directos del usuario en la
 *    pantalla de reglas.
 *  - Preserva el campo `enabled` que el usuario pudo haber tocado, por la
 *    semántica del `replaceSystemRulesForParcel`.
 *
 * Cuando llegue el backend este hook desaparece (las reglas vendrán
 * persistidas).
 */
export function useSystemRulesBootstrap() {
  useEffect(() => {
    const parcels = useParcelsStore.getState().parcels;
    const replace = useAlertRulesStore.getState().replaceSystemRulesForParcel;
    for (const parcel of parcels) {
      if (!parcel.thresholds || Object.keys(parcel.thresholds).length === 0) continue;
      const next = buildSystemRulesForParcel({
        parcel,
        thresholds: parcel.thresholds,
      });
      replace(parcel.id, next);
    }
    // intentionally empty deps: solo en mount inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
