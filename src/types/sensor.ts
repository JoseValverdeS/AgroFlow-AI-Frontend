/**
 * Métricas físicas que el sistema puede leer de un sensor o calcular como
 * derivadas. Cada parcela puede tener umbrales por cultivo definidos para
 * cualquiera de estas métricas; el motor de alertas evalúa cada lectura
 * contra esos umbrales.
 *
 * - `soil_moisture`     Humedad volumétrica del suelo (%).
 * - `soil_temperature`  Temperatura del suelo (°C).
 * - `air_temperature`   Temperatura del aire (°C).
 * - `humidity`          Humedad relativa del aire (%).
 * - `ph`                pH del suelo (0-14).
 * - `ec`                Conductividad eléctrica del suelo (mS/cm).
 * - `light_intensity`   Intensidad de luz fotosintética (lux).
 * - `vpd`               Vapor Pressure Deficit (kPa). Derivada de temp + HR.
 * - `rainfall_24h`      Lluvia acumulada en 24h (mm).
 * - `wind_speed`        Velocidad del viento (km/h).
 * - `gdd_accumulated`   Grados-día acumulados desde la siembra (°C·día).
 */
export type SensorMetric =
  | 'soil_moisture'
  | 'soil_temperature'
  | 'air_temperature'
  | 'humidity'
  | 'ph'
  | 'ec'
  | 'light_intensity'
  | 'vpd'
  | 'rainfall_24h'
  | 'wind_speed'
  | 'gdd_accumulated';

export interface SensorReading {
  id: string;
  zoneId: string;
  sensorId: string;
  metric: SensorMetric;
  value: number;
  unit: string;
  takenAt: string;
}
