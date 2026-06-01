import type { SensorReading } from '@/types';

export function formatSensorReading(reading: SensorReading): string {
  return `${reading.value.toFixed(1)} ${reading.unit}`;
}
