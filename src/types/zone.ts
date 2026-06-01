/**
 * Zone (presentado al usuario como "Parcela").
 *
 * Aunque internamente conservamos el nombre `Zone` por compatibilidad con
 * el store, las pantallas y rutas existentes, en la UI se etiqueta como
 * "Parcela". Una parcela es la unidad minima de cultivo dentro de una finca:
 * tiene dimensiones fisicas, un cultivo principal, sensores asociados,
 * un historial de ciclos de cosecha y un set de **umbrales por metrica**
 * que el motor de alertas usa para disparar avisos automaticos.
 */

import type { ThresholdMap } from './cropProfile';

export type CropType =
  | 'tomato'
  | 'lettuce'
  | 'strawberry'
  | 'corn'
  | 'coffee'
  | 'banana'
  | 'pepper'
  | 'avocado'
  | 'other';

export type ParcelStatus = 'planning' | 'growing' | 'harvesting' | 'fallow';

/** Forma simple de la parcela. Por ahora rectangular. */
export interface ParcelDimensions {
  /** Ancho en metros. */
  widthMeters: number;
  /** Largo en metros. */
  lengthMeters: number;
  /** Distancia entre plantas en metros. */
  plantSpacingMeters?: number;
}

export interface Zone {
  id: string;
  farmId: string;
  /** Nombre amigable de la parcela. */
  name: string;
  /** Cultivo principal. */
  crop: CropType;
  /** Variedad o nombre especifico. */
  cropVariety?: string;
  /** Area calculada en hectareas. */
  areaHectares: number;
  /** Dimensiones fisicas. */
  dimensions?: ParcelDimensions;
  /** Cantidad total de plantas registradas en la parcela. */
  plantCount: number;
  /** Fecha en que se sembro el ciclo actual (ISO). */
  plantingDate?: string;
  /** Estado operativo actual. */
  status: ParcelStatus;
  /**
   * @deprecated Reemplazado por `deviceIds`. Se mantiene durante la
   * migracion: si una parcela mock trae `sensorProfileId` pero `deviceIds`
   * vacio, la hidratacion crea un Device sintetico con rol `multipurpose`.
   * Eliminar cuando los datos vivan en backend.
   */
  sensorProfileId?: string;
  /**
   * IDs de los Devices (Raspberry Pi / nodos fisicos) asignados a la
   * parcela. Relacion N:1 - una parcela puede tener varios devices con
   * roles distintos (camara, sensores, riego). Para el MVP tipicamente
   * hay uno solo con rol `multipurpose`. Normalizado a `[]` en hidratacion.
   */
  deviceIds: string[];
  /** IDs de sensores fisicos vinculados. */
  sensorIds: string[];
  /** Streams de camara asociados. */
  cameraStreamIds: string[];
  /** Notas libres del operador. */
  notes?: string;
  /**
   * Umbrales por metrica para esta parcela. El motor de alertas usa
   * este objeto + las reglas system derivadas para evaluar lecturas.
   */
  thresholds?: ThresholdMap;
  /** Fecha de creacion de la parcela. */
  createdAt: string;
}
