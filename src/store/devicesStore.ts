import { create } from 'zustand';
import { mockData } from '@/mocks';
import type { Device, DeviceRole, DeviceStatus } from '@/types';

/**
 * Store de Devices (nodos físicos: Raspberry Pi, ESP32, etc.).
 *
 * Hidratación inicial desde `mockData.devices`, que ya incluye los devices
 * sintéticos generados por la migración legacy (`mocks/seedDevices.ts`).
 *
 * IMPORTANTE — selectores y bucles infinitos:
 *  Igual que `parcelsStore`, este store solo expone datos crudos
 *  referencialmente estables y lookups por `find`. Cualquier derivación
 *  con `.filter/.map/.sort` o construcción de objetos nuevos debe vivir en
 *  selectores `useMemo` dentro del componente, suscritos al array crudo.
 *
 * Las acciones que mutan (`assignToParcel`, `unassignFromParcel`) NO tocan
 * `parcelsStore`: el contrato es que el caller que asigne un Device debe
 * llamar también `parcelsStore.updateParcel({ deviceIds })`. Esto evita
 * dependencia circular entre stores. Si en el futuro queremos
 * consistencia automática, hacerlo en una acción de orquestación de UI.
 */

interface DevicesState {
  devices: Device[];

  // Lookups estables (find) — seguros como selectores
  deviceById: (deviceId: string) => Device | undefined;

  // Mutaciones
  createDevice: (input: Omit<Device, 'id' | 'createdAt' | 'status'> & { status?: DeviceStatus }) => Device;
  updateDevice: (deviceId: string, patch: Partial<Device>) => void;
  deleteDevice: (deviceId: string) => void;
  assignToParcel: (deviceId: string, parcelId: string | undefined) => void;
  setRole: (deviceId: string, role: DeviceRole) => void;
  setStatus: (deviceId: string, status: DeviceStatus, lastSeenAt?: string) => void;
}

function nextId(prefix: string, items: { id: string }[]): string {
  let max = 0;
  for (const it of items) {
    const m = /(\d+)$/.exec(it.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const useDevicesStore = create<DevicesState>((set, get) => ({
  devices: mockData.devices,

  deviceById: (deviceId) => get().devices.find((d) => d.id === deviceId),

  createDevice: (input) => {
    const id = nextId('dev_', get().devices);
    const device: Device = {
      ...input,
      id,
      status: input.status ?? 'provisioning',
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ devices: [...s.devices, device] }));
    return device;
  },

  updateDevice: (deviceId, patch) => {
    set((s) => ({
      devices: s.devices.map((d) => (d.id === deviceId ? { ...d, ...patch } : d)),
    }));
  },

  deleteDevice: (deviceId) => {
    set((s) => ({ devices: s.devices.filter((d) => d.id !== deviceId) }));
  },

  assignToParcel: (deviceId, parcelId) => {
    set((s) => ({
      devices: s.devices.map((d) =>
        d.id === deviceId ? { ...d, parcelId: parcelId ?? undefined } : d,
      ),
    }));
  },

  setRole: (deviceId, role) => {
    set((s) => ({
      devices: s.devices.map((d) => (d.id === deviceId ? { ...d, role } : d)),
    }));
  },

  setStatus: (deviceId, status, lastSeenAt) => {
    set((s) => ({
      devices: s.devices.map((d) =>
        d.id === deviceId
          ? { ...d, status, lastSeenAt: lastSeenAt ?? d.lastSeenAt }
          : d,
      ),
    }));
  },
}));

// ----- Selectores derivados (NO usar como selector directo de useStore) ------
// Llamar dentro de `useMemo` con `useDevicesStore((s) => s.devices)` como dep.

/** Devices de una finca. */
export function selectDevicesByFarmId(devices: Device[], farmId: string): Device[] {
  return devices.filter((d) => d.farmId === farmId);
}

/** Devices asignados a una parcela. */
export function selectDevicesByParcelId(devices: Device[], parcelId: string): Device[] {
  return devices.filter((d) => d.parcelId === parcelId);
}

/** Devices de una finca aún no asignados a ninguna parcela. */
export function selectUnassignedByFarmId(devices: Device[], farmId: string): Device[] {
  return devices.filter((d) => d.farmId === farmId && !d.parcelId);
}
