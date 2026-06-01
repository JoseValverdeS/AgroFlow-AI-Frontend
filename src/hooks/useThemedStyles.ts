import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { getTheme } from '@/theme';
import type { Theme } from '@/types/theme';
import { useColorScheme } from './useColorScheme';

type StyleFactory<T> = (theme: Theme) => T;

export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(
  factory: StyleFactory<T>,
): { styles: T; theme: Theme } {
  const mode = useColorScheme();
  const theme = useMemo(() => getTheme(mode), [mode]);
  const styles = useMemo(() => StyleSheet.create(factory(theme)), [theme, factory]);
  return { styles, theme };
}
