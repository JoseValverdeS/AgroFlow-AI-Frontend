import { Pressable, Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { BaseProps } from '@/types/components';

export interface SectionHeaderProps extends BaseProps {
  title: string;
  subtitle?: string;
  action?: { label: string; onPress: () => void };
}

export function SectionHeader({
  title,
  subtitle,
  action,
  style,
  testID,
  accessibilityLabel,
}: SectionHeaderProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const actionTestID = testID ? `${testID}-action` : undefined;

  return (
    <View
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel ?? title}
      testID={testID}
      style={[styles.row, style]}
    >
      <View style={styles.text}>
        <Text
          allowFontScaling={theme.typography.title3.allowFontScaling}
          style={styles.title}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            allowFontScaling={theme.typography.footnote.allowFontScaling}
            style={styles.subtitle}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          testID={actionTestID}
          onPress={action.onPress}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          hitSlop={8}
        >
          <Text
            allowFontScaling={theme.typography.callout.allowFontScaling}
            style={styles.actionLabel}
          >
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  row: {
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    justifyContent: 'space-between' as const,
    gap: t.spacing.space3,
    marginBottom: t.spacing.space3,
  },
  text: { flex: 1, gap: 2 },
  title: { ...textStyle(t.typography.title3), color: t.colors.text.primary },
  subtitle: { ...textStyle(t.typography.footnote), color: t.colors.text.secondary },
  action: { paddingVertical: t.spacing.space1, paddingHorizontal: t.spacing.space2 },
  actionPressed: { opacity: 0.6 },
  actionLabel: { ...textStyle(t.typography.callout), color: t.colors.brand.primary },
});
