import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { getTheme } from '@/theme';
import { useUiStore } from '@/store/uiStore';
import type { Theme, ThemeMode } from '@/types/theme';

export interface UseThemeResult {
  /** Modo resuelto, listo para `getTheme()` o decidir StatusBar style. */
  mode: ThemeMode;
  /** Theme ya construido a partir de `mode`. */
  theme: Theme;
  /** Preferencia cruda del usuario en uiStore (incluye 'system'). */
  preference: 'light' | 'dark' | 'system';
}

function resolveSystemMode(): ThemeMode {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

/**
 * Resuelve el theme efectivo combinando preferencia del usuario (uiStore)
 * con el esquema del sistema (Appearance). Reactivo a cambios en ambos:
 *
 *   - Si `preference !== 'system'`, solo cambia con uiStore.
 *   - Si `preference === 'system'`, además se suscribe a Appearance.
 *
 * Usar este hook en lugar de `useColorScheme()` directo de RN para que el
 * `ThemeSelector` de Settings tenga efecto inmediato en toda la app.
 */
export function useTheme(): UseThemeResult {
  const preference = useUiStore((s) => s.colorScheme);
  const [systemMode, setSystemMode] = useState<ThemeMode>(resolveSystemMode);

  useEffect(() => {
    if (preference !== 'system') return;
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemMode(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, [preference]);

  const mode: ThemeMode = preference === 'system' ? systemMode : preference;
  return { mode, theme: getTheme(mode), preference };
}
