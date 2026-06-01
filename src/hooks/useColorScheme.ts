import { useTheme } from '@/theme/useTheme';
import type { ThemeMode } from '@/types/theme';

/**
 * Devuelve el modo de color resuelto ('light' | 'dark') tomando en cuenta
 * tanto la preferencia del usuario (uiStore) como el sistema (Appearance).
 *
 * Mantenido como compat-shim: `useThemedStyles` lo consume y así toda la
 * librería de styles temados queda reactiva al ThemeSelector sin tocar
 * cada componente. Para nueva escritura, prefiere `useTheme()` directo.
 */
export function useColorScheme(): ThemeMode {
  return useTheme().mode;
}
