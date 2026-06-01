import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { MIN_TOUCH_TARGET, textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type {
  BaseProps,
  ButtonVariant,
  ComponentSize,
  SlotProps,
} from '@/types/components';

export interface ButtonProps extends BaseProps, SlotProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ComponentSize;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  leading,
  trailing,
  style,
  testID,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const isInactive = disabled || loading;
  const labelColor = labelColorFor(theme, variant);
  const spinnerColor = labelColor;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      testID={testID}
      onPress={onPress}
      disabled={isInactive}
      style={({ pressed }) => [
        styles.base,
        sizeStyle(styles, size),
        variantStyle(styles, variant),
        fullWidth && styles.fullWidth,
        pressed && !isInactive && styles.pressed,
        isInactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator testID={testID ? `${testID}-spinner` : undefined} color={spinnerColor} />
      ) : (
        <View style={styles.row}>
          {leading}
          <Text
            allowFontScaling={theme.typography.bodyEmphasis.allowFontScaling}
            numberOfLines={1}
            style={[styles.label, { color: labelColor }]}
          >
            {label}
          </Text>
          {trailing}
        </View>
      )}
    </Pressable>
  );
}

function labelColorFor(theme: Theme, variant: ButtonVariant): string {
  switch (variant) {
    case 'primary':
      return theme.colors.brand.onPrimary;
    case 'secondary':
      return theme.colors.text.primary;
    case 'ghost':
      return theme.colors.brand.primary;
    case 'destructive':
      return theme.colors.status.danger.on;
  }
}

function sizeStyle(styles: ReturnType<typeof makeStyles>, size: ComponentSize) {
  if (size === 'sm') return styles.size_sm;
  if (size === 'lg') return styles.size_lg;
  return styles.size_md;
}

function variantStyle(styles: ReturnType<typeof makeStyles>, variant: ButtonVariant) {
  switch (variant) {
    case 'primary':
      return styles.variant_primary;
    case 'secondary':
      return styles.variant_secondary;
    case 'ghost':
      return styles.variant_ghost;
    case 'destructive':
      return styles.variant_destructive;
  }
}

const makeStyles = (t: Theme) => ({
  base: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: t.radius.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: t.spacing.space4,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: t.spacing.space2,
  },
  size_sm: { minHeight: 36, paddingHorizontal: t.spacing.space3 },
  size_md: { minHeight: 44 },
  size_lg: { minHeight: 52, paddingHorizontal: t.spacing.space5 },
  variant_primary: { backgroundColor: t.colors.brand.primary },
  variant_secondary: {
    backgroundColor: t.colors.bg.surface,
    borderWidth: 1,
    borderColor: t.colors.border.strong,
  },
  variant_ghost: { backgroundColor: 'transparent' as const },
  variant_destructive: { backgroundColor: t.colors.status.danger.base },
  fullWidth: { alignSelf: 'stretch' as const },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.4 },
  label: { ...textStyle(t.typography.bodyEmphasis), textAlign: 'center' as const },
});
