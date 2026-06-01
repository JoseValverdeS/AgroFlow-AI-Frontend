import { Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type {
  BaseProps,
  StatusVariant,
  TrendDirection,
} from '@/types/components';
import { Card } from '@/components/ui/Card';

export interface MetricTrend {
  delta: number;
  direction: TrendDirection;
}

export interface MetricCardProps extends BaseProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: MetricTrend;
  status?: StatusVariant;
  variant?: 'compact' | 'expanded';
  onPress?: () => void;
}

export function MetricCard({
  label,
  value,
  unit,
  trend,
  status,
  variant = 'compact',
  onPress,
  style,
  testID,
  accessibilityLabel,
}: MetricCardProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const trendColor = status ? theme.colors.status[status].base : theme.colors.text.secondary;
  const a11y =
    accessibilityLabel ??
    [label, `${value}${unit ? ` ${unit}` : ''}`, trend ? `cambio ${trendArrow(trend.direction)} ${Math.abs(trend.delta)}` : null]
      .filter(Boolean)
      .join(', ');

  return (
    <Card
      testID={testID}
      onPress={onPress}
      accessibilityLabel={a11y}
      style={style}
      elevation={variant === 'expanded' ? 'elevated' : 'flat'}
    >
      <Text
        allowFontScaling={theme.typography.footnote.allowFontScaling}
        style={styles.label}
        numberOfLines={1}
      >
        {label}
      </Text>

      <View style={styles.valueRow}>
        <Text
          allowFontScaling={theme.typography.metric.allowFontScaling}
          style={styles.value}
          testID={testID ? `${testID}-value` : undefined}
        >
          {value}
        </Text>
        {unit ? (
          <Text
            allowFontScaling={theme.typography.callout.allowFontScaling}
            style={styles.unit}
          >
            {unit}
          </Text>
        ) : null}
      </View>

      {trend ? (
        <Text
          allowFontScaling={theme.typography.footnote.allowFontScaling}
          style={[styles.trend, { color: trendColor }]}
          testID={testID ? `${testID}-trend` : undefined}
        >
          {`${trendArrow(trend.direction)} ${Math.abs(trend.delta)}`}
        </Text>
      ) : null}
    </Card>
  );
}

function trendArrow(direction: TrendDirection): string {
  if (direction === 'up') return '▲';
  if (direction === 'down') return '▼';
  return '▬';
}

const makeStyles = (t: Theme) => ({
  label: { ...textStyle(t.typography.footnote), color: t.colors.text.secondary },
  valueRow: {
    flexDirection: 'row' as const,
    alignItems: 'baseline' as const,
    gap: t.spacing.space2,
    marginTop: t.spacing.space2,
  },
  value: { ...textStyle(t.typography.metric), color: t.colors.text.primary },
  unit: { ...textStyle(t.typography.callout), color: t.colors.text.tertiary },
  trend: { ...textStyle(t.typography.footnote), marginTop: t.spacing.space1 },
});
