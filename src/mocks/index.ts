import users from './users.json';
import farms from './farms.json';
import zonesRaw from './zones.json';
import sensorReadings from './sensorReadings.json';
import irrigationPlans from './irrigationPlans.json';
import alerts from './alerts.json';
import cameraStreams from './cameraStreams.json';
import harvests from './harvests.json';
import harvestCycles from './harvestCycles.json';
import sensorProfiles from './sensorProfiles.json';
import deviceTemplates from './deviceTemplates.json';
import devicesRaw from './devices.json';

import type {
  User,
  Farm,
  Zone,
  SensorReading,
  IrrigationPlan,
  Alert,
  CameraStream,
  Harvest,
  HarvestCycle,
  SensorProfile,
  DeviceTemplate,
  Device,
} from '@/types';

import { migrateZonesAndDevices } from './seedDevices';

// Las parcelas mock vienen del modelo viejo (sin `deviceIds`). Normalizamos
// con [] antes de pasar al migrador, que las completa con devices
// sinteticos cuando hay `sensorProfileId` legacy.
const zonesNormalized: Zone[] = (zonesRaw as unknown as Omit<Zone, 'deviceIds'>[]).map(
  (z) => ({ ...(z as Zone), deviceIds: [] }),
);

const { zones: zonesMigrated, devices: devicesMigrated } = migrateZonesAndDevices({
  zones: zonesNormalized,
  devices: devicesRaw as Device[],
});

export const mockData = {
  users: users as User[],
  farms: farms as Farm[],
  zones: zonesMigrated,
  sensorReadings: sensorReadings as SensorReading[],
  irrigationPlans: irrigationPlans as IrrigationPlan[],
  alerts: alerts as Alert[],
  cameraStreams: cameraStreams as CameraStream[],
  harvests: harvests as Harvest[],
  harvestCycles: harvestCycles as HarvestCycle[],
  sensorProfiles: sensorProfiles as SensorProfile[],
  deviceTemplates: deviceTemplates as DeviceTemplate[],
  devices: devicesMigrated,
};
