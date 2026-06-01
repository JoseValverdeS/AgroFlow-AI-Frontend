import type {
  CropProfile,
  CropType,
  MetricThreshold,
  SensorMetric,
  ThresholdMap,
} from '@/types';

/**
 * Defaults agronómicos por cultivo.
 *
 * Filosofía:
 *  - Son **puntos de partida**, no verdad absoluta. El operador casi
 *    siempre va a ajustar para su microclima, variedad, etapa fenológica.
 *  - Mejor pecar de conservador (rangos amplios) que generar falsos
 *    positivos: una alerta que no era nada erosiona la confianza del usuario.
 *  - Los valores se basan en literatura de extensión agrícola (FAO,
 *    manuales de cultivos protegidos, USDA). Para producción seria, se
 *    debería curar con un agrónomo.
 *  - Cada métrica es opcional: si un cultivo no la usa (ej: `gdd_accumulated`
 *    en café perenne), simplemente no aparece en el map.
 *
 * Cómo se interpreta:
 *  - `criticalMin` / `criticalMax` ⇒ alerta `critical`.
 *  - `idealMin` / `idealMax`       ⇒ alerta `warning` si fuera del rango ideal
 *                                    pero dentro del crítico.
 *  - Sin alerta cuando la lectura está entre `idealMin` y `idealMax`.
 *
 * Unidades:
 *  - soil_moisture, humidity        : %
 *  - air_temperature, soil_temperature: °C
 *  - light_intensity                : lux
 *  - vpd                            : kPa
 *  - rainfall_24h                   : mm
 *  - wind_speed                     : km/h
 *  - ph                             : pH (0-14)
 *  - ec                             : mS/cm
 *  - gdd_accumulated                : °C·día
 */

/** Metadata por métrica (etiqueta, unidad, ícono Feather). Usada por la UI. */
export const METRIC_METADATA: Record<
  SensorMetric,
  { label: string; unit: string; icon: string; description: string }
> = {
  soil_moisture: {
    label: 'Humedad del suelo',
    unit: '%',
    icon: 'droplet',
    description: 'Cantidad de agua disponible en la zona radicular.',
  },
  soil_temperature: {
    label: 'Temperatura del suelo',
    unit: '°C',
    icon: 'thermometer',
    description: 'Temperatura medida a profundidad de raíz.',
  },
  air_temperature: {
    label: 'Temperatura del aire',
    unit: '°C',
    icon: 'sun',
    description: 'Temperatura ambiente a nivel del cultivo.',
  },
  humidity: {
    label: 'Humedad relativa',
    unit: '%',
    icon: 'cloud-drizzle',
    description: 'Humedad relativa del aire. Influye en hongos y transpiración.',
  },
  ph: {
    label: 'pH del suelo',
    unit: 'pH',
    icon: 'activity',
    description: 'Acidez del suelo. Afecta absorción de nutrientes.',
  },
  ec: {
    label: 'Conductividad (EC)',
    unit: 'mS/cm',
    icon: 'zap',
    description: 'Salinidad / fertilidad disuelta. Sube con fertilización.',
  },
  light_intensity: {
    label: 'Intensidad de luz',
    unit: 'lux',
    icon: 'sun',
    description: 'Iluminación recibida por el cultivo.',
  },
  vpd: {
    label: 'VPD',
    unit: 'kPa',
    icon: 'wind',
    description: 'Vapor Pressure Deficit. Mejor predictor de estrés hídrico.',
  },
  rainfall_24h: {
    label: 'Lluvia 24h',
    unit: 'mm',
    icon: 'cloud-rain',
    description: 'Acumulado de lluvia en 24h. Útil para suspender riego.',
  },
  wind_speed: {
    label: 'Velocidad del viento',
    unit: 'km/h',
    icon: 'wind',
    description: 'Vientos altos pueden dañar cultivos altos o detener aspersión.',
  },
  gdd_accumulated: {
    label: 'Grados-día (GDD)',
    unit: '°C·día',
    icon: 'trending-up',
    description: 'Acumulado térmico desde siembra. Predice fenología.',
  },
};

/** Helper compacto para construir un MetricThreshold. */
function t(
  metric: SensorMetric,
  values: Omit<MetricThreshold, 'metric' | 'unit' | 'enabled'> & { enabled?: boolean },
): MetricThreshold {
  return {
    metric,
    unit: METRIC_METADATA[metric].unit,
    enabled: values.enabled ?? true,
    criticalMin: values.criticalMin,
    idealMin: values.idealMin,
    idealMax: values.idealMax,
    criticalMax: values.criticalMax,
  };
}

/**
 * Tomate (Solanum lycopersicum).
 * Cultivo de clima templado-cálido. Requiere riego frecuente y luz alta.
 */
const TOMATO_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 25, idealMin: 60, idealMax: 80, criticalMax: 95 }),
  soil_temperature: t('soil_temperature', { criticalMin: 10, idealMin: 18, idealMax: 26, criticalMax: 32 }),
  air_temperature: t('air_temperature', { criticalMin: 8, idealMin: 18, idealMax: 28, criticalMax: 35 }),
  humidity: t('humidity', { criticalMin: 30, idealMin: 60, idealMax: 80, criticalMax: 90 }),
  ph: t('ph', { criticalMin: 5.0, idealMin: 6.0, idealMax: 6.8, criticalMax: 7.5 }),
  ec: t('ec', { criticalMin: 1.0, idealMin: 2.0, idealMax: 3.5, criticalMax: 5.0 }),
  light_intensity: t('light_intensity', { criticalMin: 5000, idealMin: 20000, idealMax: 70000, criticalMax: 100000 }),
  vpd: t('vpd', { criticalMin: 0.4, idealMin: 0.8, idealMax: 1.2, criticalMax: 1.6 }),
};

/**
 * Lechuga (Lactuca sativa).
 * Cultivo de clima fresco. Sensible al calor (espigado).
 */
const LETTUCE_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 30, idealMin: 65, idealMax: 85, criticalMax: 95 }),
  soil_temperature: t('soil_temperature', { criticalMin: 5, idealMin: 13, idealMax: 20, criticalMax: 28 }),
  air_temperature: t('air_temperature', { criticalMin: 4, idealMin: 12, idealMax: 22, criticalMax: 30 }),
  humidity: t('humidity', { criticalMin: 40, idealMin: 60, idealMax: 80, criticalMax: 92 }),
  ph: t('ph', { criticalMin: 5.5, idealMin: 6.0, idealMax: 7.0, criticalMax: 7.5 }),
  ec: t('ec', { criticalMin: 0.8, idealMin: 1.2, idealMax: 2.0, criticalMax: 3.0 }),
  light_intensity: t('light_intensity', { criticalMin: 3000, idealMin: 10000, idealMax: 35000, criticalMax: 60000 }),
};

/**
 * Fresa (Fragaria × ananassa).
 * Cultivo perenne, sensible a humedad excesiva (botritis).
 */
const STRAWBERRY_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 35, idealMin: 60, idealMax: 75, criticalMax: 88 }),
  soil_temperature: t('soil_temperature', { criticalMin: 5, idealMin: 14, idealMax: 22, criticalMax: 28 }),
  air_temperature: t('air_temperature', { criticalMin: 5, idealMin: 15, idealMax: 24, criticalMax: 30 }),
  humidity: t('humidity', { criticalMin: 40, idealMin: 60, idealMax: 75, criticalMax: 85 }),
  ph: t('ph', { criticalMin: 5.0, idealMin: 5.5, idealMax: 6.5, criticalMax: 7.2 }),
  ec: t('ec', { criticalMin: 0.8, idealMin: 1.2, idealMax: 2.2, criticalMax: 3.0 }),
  light_intensity: t('light_intensity', { criticalMin: 4000, idealMin: 15000, idealMax: 50000, criticalMax: 80000 }),
};

/**
 * Maíz (Zea mays).
 * Cultivo de gran escala, alta demanda hídrica en floración.
 */
const CORN_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 25, idealMin: 50, idealMax: 80, criticalMax: 95 }),
  soil_temperature: t('soil_temperature', { criticalMin: 10, idealMin: 16, idealMax: 30, criticalMax: 35 }),
  air_temperature: t('air_temperature', { criticalMin: 10, idealMin: 18, idealMax: 32, criticalMax: 38 }),
  humidity: t('humidity', { criticalMin: 30, idealMin: 50, idealMax: 80, criticalMax: 92 }),
  ph: t('ph', { criticalMin: 5.5, idealMin: 6.0, idealMax: 7.0, criticalMax: 7.8 }),
  ec: t('ec', { criticalMin: 0.8, idealMin: 1.2, idealMax: 2.5, criticalMax: 3.5 }),
  light_intensity: t('light_intensity', { criticalMin: 8000, idealMin: 25000, idealMax: 80000, criticalMax: 100000 }),
  rainfall_24h: t('rainfall_24h', { idealMax: 25, criticalMax: 60 }),
  wind_speed: t('wind_speed', { idealMax: 25, criticalMax: 50 }),
  gdd_accumulated: t('gdd_accumulated', { criticalMin: 0, idealMin: 0, idealMax: 1500, criticalMax: 1700 }),
};

/**
 * Café (Coffea arabica).
 * Cultivo perenne de altura, requiere sombra parcial.
 */
const COFFEE_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 30, idealMin: 50, idealMax: 80, criticalMax: 92 }),
  soil_temperature: t('soil_temperature', { criticalMin: 10, idealMin: 17, idealMax: 24, criticalMax: 28 }),
  air_temperature: t('air_temperature', { criticalMin: 10, idealMin: 18, idealMax: 24, criticalMax: 30 }),
  humidity: t('humidity', { criticalMin: 50, idealMin: 65, idealMax: 85, criticalMax: 92 }),
  ph: t('ph', { criticalMin: 4.5, idealMin: 5.5, idealMax: 6.5, criticalMax: 7.2 }),
  ec: t('ec', { criticalMin: 0.5, idealMin: 1.0, idealMax: 2.0, criticalMax: 3.0 }),
  light_intensity: t('light_intensity', { criticalMin: 5000, idealMin: 15000, idealMax: 40000, criticalMax: 70000 }),
  rainfall_24h: t('rainfall_24h', { idealMax: 30, criticalMax: 80 }),
};

/**
 * Banano (Musa paradisiaca).
 * Cultivo tropical de gran porte, requiere mucha agua.
 */
const BANANA_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 35, idealMin: 60, idealMax: 85, criticalMax: 95 }),
  soil_temperature: t('soil_temperature', { criticalMin: 15, idealMin: 22, idealMax: 28, criticalMax: 32 }),
  air_temperature: t('air_temperature', { criticalMin: 15, idealMin: 22, idealMax: 30, criticalMax: 36 }),
  humidity: t('humidity', { criticalMin: 50, idealMin: 70, idealMax: 90, criticalMax: 95 }),
  ph: t('ph', { criticalMin: 5.5, idealMin: 6.0, idealMax: 7.0, criticalMax: 7.8 }),
  ec: t('ec', { criticalMin: 0.5, idealMin: 1.0, idealMax: 2.0, criticalMax: 3.0 }),
  light_intensity: t('light_intensity', { criticalMin: 10000, idealMin: 30000, idealMax: 80000, criticalMax: 100000 }),
  wind_speed: t('wind_speed', { idealMax: 30, criticalMax: 50 }),
};

/**
 * Chile / Pimiento (Capsicum spp.).
 * Similar a tomate pero algo más tolerante al calor.
 */
const PEPPER_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 25, idealMin: 55, idealMax: 80, criticalMax: 92 }),
  soil_temperature: t('soil_temperature', { criticalMin: 12, idealMin: 20, idealMax: 28, criticalMax: 33 }),
  air_temperature: t('air_temperature', { criticalMin: 12, idealMin: 20, idealMax: 30, criticalMax: 36 }),
  humidity: t('humidity', { criticalMin: 30, idealMin: 55, idealMax: 75, criticalMax: 88 }),
  ph: t('ph', { criticalMin: 5.5, idealMin: 6.0, idealMax: 6.8, criticalMax: 7.5 }),
  ec: t('ec', { criticalMin: 1.0, idealMin: 1.8, idealMax: 3.0, criticalMax: 4.5 }),
  light_intensity: t('light_intensity', { criticalMin: 6000, idealMin: 20000, idealMax: 70000, criticalMax: 100000 }),
  vpd: t('vpd', { criticalMin: 0.5, idealMin: 1.0, idealMax: 1.5, criticalMax: 2.0 }),
};

/**
 * Aguacate (Persea americana).
 * Árbol perenne, sensible a anegamiento.
 */
const AVOCADO_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 30, idealMin: 50, idealMax: 75, criticalMax: 88 }),
  soil_temperature: t('soil_temperature', { criticalMin: 10, idealMin: 18, idealMax: 25, criticalMax: 30 }),
  air_temperature: t('air_temperature', { criticalMin: 5, idealMin: 16, idealMax: 28, criticalMax: 35 }),
  humidity: t('humidity', { criticalMin: 40, idealMin: 60, idealMax: 80, criticalMax: 92 }),
  ph: t('ph', { criticalMin: 5.0, idealMin: 5.5, idealMax: 7.0, criticalMax: 7.8 }),
  ec: t('ec', { criticalMin: 0.5, idealMin: 1.0, idealMax: 2.0, criticalMax: 3.0 }),
  light_intensity: t('light_intensity', { criticalMin: 8000, idealMin: 25000, idealMax: 80000, criticalMax: 100000 }),
  wind_speed: t('wind_speed', { idealMax: 25, criticalMax: 45 }),
};

/**
 * Cultivo "otro" / desconocido. Rangos genéricos amplios.
 * Pensado para que el usuario los ajuste a mano.
 */
const OTHER_THRESHOLDS: ThresholdMap = {
  soil_moisture: t('soil_moisture', { criticalMin: 20, idealMin: 50, idealMax: 80, criticalMax: 95 }),
  soil_temperature: t('soil_temperature', { criticalMin: 5, idealMin: 15, idealMax: 28, criticalMax: 35 }),
  air_temperature: t('air_temperature', { criticalMin: 5, idealMin: 15, idealMax: 30, criticalMax: 38 }),
  humidity: t('humidity', { criticalMin: 30, idealMin: 50, idealMax: 85, criticalMax: 95 }),
  ph: t('ph', { criticalMin: 5.0, idealMin: 6.0, idealMax: 7.0, criticalMax: 8.0 }),
  ec: t('ec', { criticalMin: 0.5, idealMin: 1.0, idealMax: 3.0, criticalMax: 5.0 }),
  light_intensity: t('light_intensity', { criticalMin: 3000, idealMin: 15000, idealMax: 70000, criticalMax: 100000 }),
};

export const CROP_PROFILES: Record<CropType, CropProfile> = {
  tomato: {
    crop: 'tomato',
    label: 'Tomate',
    summary: 'Hortaliza solanácea de fruto. Demanda alta de luz y riego frecuente.',
    thresholds: TOMATO_THRESHOLDS,
    daysToHarvest: { min: 60, max: 90 },
  },
  lettuce: {
    crop: 'lettuce',
    label: 'Lechuga',
    summary: 'Hortaliza de hoja. Clima fresco; alta humedad ambiente sin saturar.',
    thresholds: LETTUCE_THRESHOLDS,
    daysToHarvest: { min: 45, max: 75 },
  },
  strawberry: {
    crop: 'strawberry',
    label: 'Fresa',
    summary: 'Frutilla perenne. Sensible a botritis: vigilar humedad alta.',
    thresholds: STRAWBERRY_THRESHOLDS,
    daysToHarvest: { min: 90, max: 120 },
  },
  corn: {
    crop: 'corn',
    label: 'Maíz',
    summary: 'Cereal C4 de gran escala. Demanda hídrica alta en floración.',
    thresholds: CORN_THRESHOLDS,
    daysToHarvest: { min: 90, max: 130 },
    totalGdd: 1500,
  },
  coffee: {
    crop: 'coffee',
    label: 'Café',
    summary: 'Perenne de altura, sombra parcial. Vigilar humedad por roya.',
    thresholds: COFFEE_THRESHOLDS,
  },
  banana: {
    crop: 'banana',
    label: 'Banano',
    summary: 'Tropical perenne de gran porte. Mucho agua, vientos fuertes lo derriban.',
    thresholds: BANANA_THRESHOLDS,
  },
  pepper: {
    crop: 'pepper',
    label: 'Chile',
    summary: 'Solanácea pariente del tomate. Tolera más calor.',
    thresholds: PEPPER_THRESHOLDS,
    daysToHarvest: { min: 70, max: 100 },
  },
  avocado: {
    crop: 'avocado',
    label: 'Aguacate',
    summary: 'Árbol perenne. Sensible a anegamiento y vientos fuertes.',
    thresholds: AVOCADO_THRESHOLDS,
  },
  other: {
    crop: 'other',
    label: 'Otro',
    summary: 'Cultivo no clasificado. Rangos genéricos: ajustar a mano.',
    thresholds: OTHER_THRESHOLDS,
  },
};

/** Devuelve un perfil completo o el de 'other' como fallback. */
export function profileFor(crop: CropType): CropProfile {
  return CROP_PROFILES[crop] ?? CROP_PROFILES.other;
}

/**
 * Devuelve una **copia** de los umbrales por defecto del cultivo. Es copia
 * porque la usamos como inicialización mutable en el form de parcela.
 */
export function defaultThresholdsFor(crop: CropType): ThresholdMap {
  const map = profileFor(crop).thresholds;
  const out: ThresholdMap = {};
  for (const [k, v] of Object.entries(map)) {
    if (v) out[k as SensorMetric] = { ...v };
  }
  return out;
}
