/**
 * Migración local de datos mock: sincroniza el modelo viejo (`Zone.sensorProfileId`)
 * con el modelo nuevo (`Zone.deviceIds` + `Device[]`).
 *
 * Para cada parcela que trae `sensorProfileId` pero no tiene aún ningún
 * Device asignado, generamos un Device sintético `multipurpose` que apunta
 * a la plantilla equivalente (sp_basic → dt_multipurpose_basic, etc.). El
 * Device sintético adopta los `sensorIds` y `cameraStreamIds` declarados
 * en la parcela, para que la UI nueva pueda razonar sobre ellos sin perder
 * datos.
 *
 * Cuando el backend exista, esta migración correrá una sola vez del lado
 * servidor y se podrá borrar este archivo + el campo `sensorProfileId`.
 */

import type { Device, DeviceRole, Zone } from '@/types';

interface SeedInput {
  zones: Zone[];
  devices: Device[];
}

interface SeedOutput {
  zones: Zone[];
  devices: Device[];
}

const PROFILE_TO_TEMPLATE: Record<string, string> = {
  sp_basic: 'dt_multipurpose_basic',
  sp_standard: 'dt_multipurpose_standard',
  sp_advanced: 'dt_multipurpose_advanced',
};

/**
 * Devuelve copias migradas de zones y devices.
 *
 * - Toda zone tiene `deviceIds` poblado (al menos `[]`).
 * - Las zones que ya tenían un Device asignado en `devices` lo conservan.
 * - Las zones con `sensorProfileId` pero sin Device asignado reciben uno
 *   sintético con rol `multipurpose`, status `provisioning`.
 */
export function migrateZonesAndDevices({ zones, devices }: SeedInput): SeedOutput {
  // Indexamos los devices ya asignados por parcela
  const devicesByParcel = new Map<string, Device[]>();
  for (const d of devices) {
    if (!d.parcelId) continue;
    const list = devicesByParcel.get(d.parcelId) ?? [];
    list.push(d);
    devicesByParcel.set(d.parcelId, list);
  }

  const migratedDevices: Device[] = [...devices];
  const migratedZones: Zone[] = [];

  // Generamos IDs incrementales arrancando del último dev_NNN existente
  let cursor = devices.reduce((max, d) => {
    const m = /^dev_(\d+)$/.exec(d.id);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);

  for (const zone of zones) {
    const existing = devicesByParcel.get(zone.id) ?? [];
    const existingIds = existing.map((d) => d.id);

    // Si ya viene con deviceIds explícito, lo respetamos.
    if (zone.deviceIds && zone.deviceIds.length > 0) {
      migratedZones.push({ ...zone, deviceIds: zone.deviceIds });
      continue;
    }

    // Si tiene perfil viejo y no hay device multipurpose asignado, sintetizamos uno
    const hasMultipurpose = existing.some((d) => d.role === 'multipurpose');
    if (zone.sensorProfileId && !hasMultipurpose) {
      cursor += 1;
      const synthetic: Device = {
        id: `dev_${String(cursor).padStart(3, '0')}`,
        farmId: zone.farmId,
        parcelId: zone.id,
        templateId: PROFILE_TO_TEMPLATE[zone.sensorProfileId] ?? 'dt_multipurpose_standard',
        role: 'multipurpose' satisfies DeviceRole,
        name: `RPi-${zone.name}`,
        status: 'provisioning',
        sensorIds: zone.sensorIds ?? [],
        cameraStreamIds: zone.cameraStreamIds ?? [],
        actuatorIds: [],
        notes: 'Generado automáticamente desde el sensorProfileId legacy.',
        createdAt: zone.createdAt ?? new Date().toISOString(),
      };
      migratedDevices.push(synthetic);
      existingIds.push(synthetic.id);
    }

    migratedZones.push({
      ...zone,
      deviceIds: existingIds,
    });
  }

  return { zones: migratedZones, devices: migratedDevices };
}
