import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { BaseProps, EmptyVariant } from '@/types/components';
import { Button } from '@/components/ui/Button';

export interface EmptyStateProps extends BaseProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  cta?: { label: string; onPress: () => void };
  variant?: EmptyVariant;
}

export function EmptyState({
  title,
  description,
  icon,
  cta,
  variant = 'first-use',
  style,
  testID,
  accessibilityLabel,
}: EmptyStateProps) {
  const { styles, theme } = useThemedStyles(makeStyles);

  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={accessibilityLabel ?? `${title}${description ? `. ${description}` : ''}`}
      testID={testID}
      style={[styles.container, style]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text
        allowFontScaling={theme.typography.title3.allowFontScaling}
        style={styles.title}
      >
        {title}
      </Text>
      {description ? (
        <Text
          allowFontScaling={theme.typography.body.allowFontScaling}
          style={styles.description}
        >
          {description}
        </Text>
      ) : null}
      {cta ? (
        <View style={styles.cta}>
          <Button
            label={cta.label}
            onPress={cta.onPress}
            variant={variant === 'error' ? 'destructive' : 'primary'}
            size="md"
            testID={testID ? `${testID}-cta` : undefined}
          />
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  container: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: t.spacing.space6,
    paddingHorizontal: t.spacing.space5,
    gap: t.spacing.space2,
  },
  icon: { marginBottom: t.spacing.space2 },
  title: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
    textAlign: 'center' as const,
  },
  description: {
    ...textStyle(t.typography.body),
    color: t.colors.text.secondary,
    textAlign: 'center' as const,
  },
  cta: { marginTop: t.spacing.space4 },
});
