import { create } from 'zustand';
import { mockData } from '@/mocks';
import type { DeviceTemplate } from '@/types';

/**
 * Store de DeviceTemplates (plantillas reutilizables de configuración de
 * Raspberry Pi). Hidrata desde `mockData.deviceTemplates` (presets del
 * sistema) y permite crear plantillas custom del usuario.
 *
 * Las plantillas con `isPreset: true` son read-only: `updateTemplate` y
 * `deleteTemplate` rechazan silenciosamente cualquier intento sobre ellas
 * (también validar en UI antes de permitir el botón).
 *
 * Selectores derivados: igual que en `devicesStore`, `find` está bien;
 * `filter`/`map` deben envolverse en `useMemo` en el componente.
 */

interface DeviceTemplatesState {
  templates: DeviceTemplate[];

  // Lookup estable
  templateById: (templateId: string) => DeviceTemplate | undefined;

  // Mutaciones
  createCustomTemplate: (
    input: Omit<DeviceTemplate, 'id' | 'isPreset'>,
  ) => DeviceTemplate;
  updateTemplate: (templateId: string, patch: Partial<DeviceTemplate>) => void;
  deleteTemplate: (templateId: string) => void;
}

function nextId(items: { id: string }[]): string {
  const customs = items.filter((t) => t.id.startsWith('dt_custom_'));
  let max = 0;
  for (const it of customs) {
    const m = /(\d+)$/.exec(it.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `dt_custom_${String(max + 1).padStart(3, '0')}`;
}

export const useDeviceTemplatesStore = create<DeviceTemplatesState>((set, get) => ({
  templates: mockData.deviceTemplates,

  templateById: (templateId) => get().templates.find((t) => t.id === templateId),

  createCustomTemplate: (input) => {
    const id = nextId(get().templates);
    const template: DeviceTemplate = { ...input, id, isPreset: false };
    set((s) => ({ templates: [...s.templates, template] }));
    return template;
  },

  updateTemplate: (templateId, patch) => {
    const target = get().templates.find((t) => t.id === templateId);
    if (!target || target.isPreset) return;
    set((s) => ({
      templates: s.templates.map((t) =>
        t.id === templateId ? { ...t, ...patch, isPreset: false } : t,
      ),
    }));
  },

  deleteTemplate: (templateId) => {
    const target = get().templates.find((t) => t.id === templateId);
    if (!target || target.isPreset) return;
    set((s) => ({ templates: s.templates.filter((t) => t.id !== templateId) }));
  },
}));

// ----- Selectores derivados -------------------------------------------------

export function selectPresets(templates: DeviceTemplate[]): DeviceTemplate[] {
  return templates.filter((t) => t.isPreset);
}

export function selectCustomTemplates(templates: DeviceTemplate[]): DeviceTemplate[] {
  return templates.filter((t) => !t.isPreset);
}
