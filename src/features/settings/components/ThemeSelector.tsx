import { Pressable, StyleSheet, Text, View } from 'react-native';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { SettingsThemeMode, ThemeSelectorProps } from '../types';

const OPTIONS: { id: SettingsThemeMode; label: string }[] = [
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Oscuro' },
  { id: 'system', label: 'Auto' },
];

/**
 * Selector segmentado para el tema (Claro / Oscuro / Auto).
 *
 * El default debe ser 'system' (spec UX §5: vista previa instantánea).
 * El cambio aplica en vivo, no requiere reinicio.
 */
export function ThemeSelector({ value, onChange, testID }: ThemeSelectorProps) {
  const { theme } = useTheme();

  return (
    <View
      testID={testID ?? 'theme-selector'}
      accessibilityRole="radiogroup"
      style={[
        styles.wrap,
        {
          backgroundColor: theme.colors.bg.muted,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      {OPTIONS.map((opt) => {
        const selected = value === opt.id;
        return (
          <Pressable
            key={opt.id}
            testID={`theme-selector-${opt.id}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={opt.label}
            onPress={() => onChange(opt.id)}
            style={[
              styles.option,
              { borderRadius: theme.radius.sm },
              selected && { backgroundColor: theme.colors.bg.surface },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.body),
                {
                  color: selected ? theme.colors.text.primary : theme.colors.text.secondary,
                  fontWeight: selected ? '600' : '400',
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: 4 },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
});