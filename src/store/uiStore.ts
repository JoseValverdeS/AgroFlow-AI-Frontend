import { create } from 'zustand';

type ColorScheme = 'light' | 'dark' | 'system';

interface UiState {
  colorScheme: ColorScheme;
  setColorScheme: (scheme: ColorScheme) => void;
}

export const useUiStore = create<UiState>((set) => ({
  colorScheme: 'system',
  setColorScheme: (colorScheme) => set({ colorScheme }),
}));
