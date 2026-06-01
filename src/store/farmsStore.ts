import { create } from 'zustand';
import { mockData } from '@/mocks';
import type { Farm } from '@/types';

interface FarmsState {
  farms: Farm[];
  selectedFarmId: string | null;
  setFarms: (farms: Farm[]) => void;
  selectFarm: (id: string | null) => void;
  farmById: (id: string) => Farm | undefined;
  createFarm: (input: Omit<Farm, 'id' | 'createdAt' | 'zoneIds'>) => Farm;
  updateFarm: (id: string, patch: Partial<Farm>) => void;
  deleteFarm: (id: string) => void;
}

function nextId(prefix: string, items: { id: string }[]): string {
  let max = 0;
  for (const it of items) {
    const m = /(\d+)$/.exec(it.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const useFarmsStore = create<FarmsState>((set, get) => ({
  farms: mockData.farms,
  selectedFarmId: null,
  setFarms: (farms) => set({ farms }),
  selectFarm: (id) => set({ selectedFarmId: id }),
  farmById: (id) => get().farms.find((f) => f.id === id),
  createFarm: (input) => {
    const id = nextId('f_', get().farms);
    const farm: Farm = {
      ...input,
      id,
      zoneIds: [],
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ farms: [...s.farms, farm] }));
    return farm;
  },
  updateFarm: (id, patch) => {
    set((s) => ({ farms: s.farms.map((f) => (f.id === id ? { ...f, ...patch } : f)) }));
  },
  deleteFarm: (id) => {
    set((s) => ({
      farms: s.farms.filter((f) => f.id !== id),
      selectedFarmId: s.selectedFarmId === id ? null : s.selectedFarmId,
    }));
  },
}));
