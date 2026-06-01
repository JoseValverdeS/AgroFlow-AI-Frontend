/**
 * Device
 * ------
 * Nodo físico instanciado en campo (Raspberry Pi específico, ESP32, etc.).
 * Cada Device aplica una `DeviceTemplate` y vive vinculado a una finca y,
 * opcionalmente, a una parcela. La relación con la parcela es N:1 — una
 * parcela puede tener múltiples Devices con roles distintos (cámara,
 * sensores, riego, etc.). Para el MVP se usa principalmente `multipurpose`.
 *
 * Esta entidad es la que se correlaciona con el broker MQTT (vía
 * `mqttClientId`), reporta firmware, status y heartbeat. Al asignar un
 * Device a una parcela, sus periféricos (sensorIds, cameraStreamIds,
 * actuatorIds) quedan "expuestos" a la lógica de la parcela.
 */

export type DeviceRole =
  /** RPi dedicado a cámaras AI (IMX500 + MediaMTX). */
  | 'camera'
  /** RPi de sensado ambiental (humedad, pH, luz, etc.). */
  | 'sensors'
  /** RPi que controla bomba, aspersores, válvulas. */
  | 'irrigation'
  /** RPi para reglas avanzadas / orquestación local. */
  | 'automation'
  /** RPi redundante / failover de otro nodo. */
  | 'backup'
  /** Todo en uno: sensores + cámara + actuadores. Caso típico del MVP. */
  | 'multipurpose';

export type DeviceStatus =
  /** Conectado al broker y reportando heartbeat reciente. */
  | 'online'
  /** Sin heartbeat reciente. */
  | 'offline'
  /** Registrado en la app pero aún no se conectó por primera vez. */
  | 'provisioning'
  /** Reportó un error que requiere intervención. */
  | 'error';

export interface Device {
  id: string;
  farmId: string;
  /** Parcela a la que está asignado el dispositivo. Puede estar sin asignar. */
  parcelId?: string;
  templateId: string;
  role: DeviceRole;
  /** Nombre amigable. Ej: "RPi-Lote-Norte-01". */
  name: string;
  serialNumber?: string;
  macAddress?: string;
  firmwareVersion?: string;
  status: DeviceStatus;
  /** ISO datetime del último heartbeat o mensaje MQTT recibido. */
  lastSeenAt?: string;
  /** Identificador de cliente MQTT (correlaciona con el broker). */
  mqttClientId?: string;
  /** IDs de sensores físicos cableados a este Device. */
  sensorIds: string[];
  /** IDs de streams de cámara hosteados por este Device. */
  cameraStreamIds: string[];
  /** IDs de actuadores controlados por este Device. */
  actuatorIds: string[];
  /** Notas libres del operador. */
  notes?: string;
  createdAt: string;
}
