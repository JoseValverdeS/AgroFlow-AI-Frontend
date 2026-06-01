import { ActivityIndicator, Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { BaseProps, LoadingVariant } from '@/types/components';

export interface LoadingStateProps extends BaseProps {
  message?: string;
  fullScreen?: boolean;
  variant?: LoadingVariant;
}

export function LoadingState({
  message,
  fullScreen = false,
  variant = 'spinner',
  style,
  testID,
  accessibilityLabel,
}: LoadingStateProps) {
  const { styles, theme } = useThemedStyles(makeStyles);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      accessibilityLabel={accessibilityLabel ?? message ?? 'Cargando'}
      testID={testID}
      style={[styles.container, fullScreen && styles.fullScreen, style]}
    >
      {variant === 'skeleton' ? (
        <View style={styles.skeleton}>
          <View style={[styles.skeletonLine, styles.skeletonLineLg]} />
          <View style={[styles.skeletonLine, styles.skeletonLineMd]} />
          <View style={[styles.skeletonLine, styles.skeletonLineSm]} />
        </View>
      ) : (
        <ActivityIndicator color={theme.colors.brand.primary} />
      )}
      {message ? (
        <Text
          allowFontScaling={theme.typography.footnote.allowFontScaling}
          style={styles.message}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  container: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: t.spacing.space5,
    gap: t.spacing.space3,
  },
  fullScreen: { flex: 1 },
  message: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
    textAlign: 'center' as const,
  },
  skeleton: { width: '100%' as const, gap: t.spacing.space2 },
  skeletonLine: {
    height: 12,
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.bg.muted,
  },
  skeletonLineLg: { width: '90%' as const },
  skeletonLineMd: { width: '70%' as const },
  skeletonLineSm: { width: '45%' as const },
});
