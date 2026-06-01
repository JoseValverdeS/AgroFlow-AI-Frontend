import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { textStyle, MIN_TOUCH_TARGET } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { SettingsRowItem } from '../types';

interface SettingsRowComponentProps {
  item: SettingsRowItem;
  /** Quita el separador inferior cuando es la última fila de la sección. */
  isLast?: boolean;
  /** Disparado para 'link' y 'value'. */
  onPress?: () => void;
  /** Disparado para 'toggle'. */
  onToggle?: (next: boolean) => void;
}

export function SettingsRow({
  item,
  isLast,
  onPress,
  onToggle,
}: SettingsRowComponentProps) {
  const { theme } = useTheme();
  const danger = !!item.danger;

  const labelColor = danger ? theme.colors.status.danger.base : theme.colors.text.primary;
  const testID = `settings-row-${item.testId ?? item.id}`;
  const separator = !isLast
    ? { borderBottomColor: theme.colors.border.subtle, borderBottomWidth: StyleSheet.hairlineWidth }
    : null;

  if (item.type === 'toggle') {
    const isOn = item.value === true;
    return (
      <View testID={testID} style={[styles.row, separator]}>
        <View style={styles.labels}>
          <Text style={[textStyle(theme.typography.body), { color: labelColor }]}>
            {item.label}
          </Text>
          {item.description ? (
            <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.text.tertiary }]}>
              {item.description}
            </Text>
          ) : null}
        </View>
        <Switch
          testID={`${testID}-switch`}
          value={isOn}
          disabled={item.locked}
          onValueChange={(next) => onToggle?.(next)}
          accessibilityRole="switch"
          accessibilityLabel={item.label}
          accessibilityState={{ checked: isOn, disabled: item.locked }}
        />
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      android_ripple={{ color: theme.colors.bg.muted }}
      style={({ pressed }) => [
        styles.row,
        separator,
        pressed && { backgroundColor: theme.colors.bg.muted },
      ]}
    >
      <View style={styles.labels}>
        <Text style={[textStyle(theme.typography.body), { color: labelColor }]}>
          {item.label}
        </Text>
        {item.description ? (
          <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.text.tertiary }]}>
            {item.description}
          </Text>
        ) : null}
      </View>

      <View style={styles.tail}>
        {item.type === 'value' && typeof item.value === 'string' ? (
          <Text
            testID={`${testID}-value`}
            style={[textStyle(theme.typography.body), { color: theme.colors.text.tertiary }]}
          >
            {item.value}
          </Text>
        ) : null}
        {!danger ? (
          <Text style={[textStyle(theme.typography.body), { color: theme.colors.text.tertiary }]}>
            ›
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labels: { flex: 1, gap: 2, marginRight: 12 },
  tail: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});