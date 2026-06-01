import { create } from 'zustand';
import type { SensorReading } from '@/types';

interface SensorsState {
  readingsByZone: Record<string, SensorReading[]>;
  setReadings: (zoneId: string, readings: SensorReading[]) => void;
}

export const useSensorsStore = create<SensorsState>((set) => ({
  readingsByZone: {},
  setReadings: (zoneId, readings) =>
    set((state) => ({
      readingsByZone: { ...state.readingsByZone, [zoneId]: readings },
    })),
}));
