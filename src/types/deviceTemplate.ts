/**
 * DeviceTemplate
 * --------------
 * Plantilla reutilizable de configuración para un nodo de campo (Raspberry Pi 4
 * + periféricos). Describe qué hardware viene cableado y qué métricas se
 * reportan. Una plantilla se aplica luego a múltiples `Device`s reales.
 *
 * Reemplaza al viejo `SensorProfile`: este último queda absorbido como
 * `peripherals.sensors` (parte lógica) más metadata de hardware (board,
 * conectividad, alimentación, cámaras y actuadores).
 *
 * Los presets del sistema (`isPreset: true`) son read-only desde la UI.
 */

import type { SensorMetric } from './sensor';

export type BoardModel =
  | 'rpi4-2gb'
  | 'rpi4-4gb'
  | 'rpi4-8gb'
  | 'rpi5'
  | 'esp32'
  | 'custom';

export type Connectivity = 'wifi' | 'ethernet' | '4g' | 'lora' | 'zigbee';

export type PowerSource = 'mains' | 'battery' | 'solar' | 'mains+ups';

export type CameraModel = 'imx500' | 'imx708' | 'usb' | 'rtsp-external';

export type ActuatorKind = 'pump' | 'sprinkler' | 'light' | 'valve' | 'fan' | 'heater';

export interface TemplateCamera {
  model: CameraModel;
  count: number;
  /** Indica que la cámara hace inferencia AI on-device (ej. IMX500). */
  aiOnDevice?: boolean;
}

export interface TemplateSensorChannel {
  metric: SensorMetric;
  count: number;
  sampleEveryMinutes: number;
  warnBelow?: number;
  warnAbove?: number;
}

export interface TemplateActuator {
  kind: ActuatorKind;
  count: number;
}

export interface DeviceTemplatePeripherals {
  cameras: TemplateCamera[];
  sensors: TemplateSensorChannel[];
  actuators: TemplateActuator[];
}

export interface DeviceTemplateHardware {
  boardModel: BoardModel;
  connectivity: Connectivity[];
  powerSource: PowerSource;
}

export interface DeviceTemplate {
  id: string;
  /** Nombre visible en la lista de plantillas. Ej: "RPi-Hortaliza-Pequeña". */
  name: string;
  description: string;
  hardware: DeviceTemplateHardware;
  peripherals: DeviceTemplatePeripherals;
  /** Roles para los que esta plantilla es apta (ver DeviceRole). */
  suggestedRoles: import('./device').DeviceRole[];
  /** True si es preset del sistema (read-only). */
  isPreset: boolean;
}
