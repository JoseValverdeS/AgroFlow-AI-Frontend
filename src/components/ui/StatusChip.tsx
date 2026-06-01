import { Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type {
  BaseProps,
  ComponentSize,
  StatusVariant,
} from '@/types/components';

export interface StatusChipProps extends BaseProps {
  label: string;
  variant: StatusVariant;
  size?: ComponentSize;
  showDot?: boolean;
  pulse?: boolean;
}

export function StatusChip({
  label,
  variant,
  size = 'md',
  showDot = true,
  pulse = false,
  style,
  testID,
  accessibilityLabel,
  accessibilityHint,
}: StatusChipProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const palette = theme.colors.status[variant];
  const dotTestID = testID ? `${testID}-dot` : undefined;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? `${variant}: ${label}`}
      accessibilityHint={accessibilityHint}
      testID={testID}
      style={[
        styles.base,
        sizeStyle(styles, size),
        { backgroundColor: palette.surface },
        style,
      ]}
    >
      {showDot && (
        <View
          testID={dotTestID}
          style={[
            styles.dot,
            { backgroundColor: palette.base },
            pulse && styles.dotPulse,
          ]}
        />
      )}
      <Text
        allowFontScaling={theme.typography.footnote.allowFontScaling}
        numberOfLines={1}
        style={[styles.label, { color: palette.on }]}
      >
        {label}
      </Text>
    </View>
  );
}

function sizeStyle(styles: ReturnType<typeof makeStyles>, size: ComponentSize) {
  if (size === 'sm') return styles.size_sm;
  if (size === 'lg') return styles.size_lg;
  return styles.size_md;
}

const makeStyles = (t: Theme) => ({
  base: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    borderRadius: t.radius.pill,
    gap: t.spacing.space2,
  },
  size_sm: { paddingVertical: 2, paddingHorizontal: t.spacing.space2 },
  size_md: { paddingVertical: t.spacing.space1, paddingHorizontal: t.spacing.space3 },
  size_lg: { paddingVertical: t.spacing.space2, paddingHorizontal: t.spacing.space4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotPulse: { opacity: 0.85 },
  label: { ...textStyle(t.typography.footnote) },
});
