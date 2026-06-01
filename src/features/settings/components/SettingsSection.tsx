import { StyleSheet, Text, View } from 'react-native';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { SettingsSectionProps } from '../types';
import { SettingsRow } from './SettingsRow';

export function SettingsSection({
  title,
  hint,
  items,
  onPressItem,
  onToggle,
}: SettingsSectionProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.wrap} testID={`settings-section-${title}`}>
      <Text
        accessibilityRole="header"
        style={[
          textStyle(theme.typography.caption),
          styles.heading,
          { color: theme.colors.text.tertiary },
        ]}
      >
        {title}
      </Text>

      {hint ? (
        <Text
          style={[
            textStyle(theme.typography.footnote),
            styles.hint,
            { color: theme.colors.text.tertiary },
          ]}
        >
          {hint}
        </Text>
      ) : null}

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderColor: theme.colors.border.subtle,
          },
        ]}
      >
        {items.map((item, idx) => (
          <SettingsRow
            key={item.id}
            item={item}
            isLast={idx === items.length - 1}
            onPress={() => onPressItem?.(item)}
            onToggle={(next) => onToggle?.(item, next)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 24 },
  heading: { marginBottom: 6, paddingHorizontal: 4, letterSpacing: 0.6 },
  hint: { marginBottom: 8, paddingHorizontal: 4 },
  card: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
});