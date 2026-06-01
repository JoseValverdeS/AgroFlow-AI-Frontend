import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type { MetricCardProps, MetricStatus } from '@/features/dashboard/types';

interface Props extends MetricCardProps {
  mode: ThemeMode;
}

function statusBarColor(theme: ReturnType<typeof getTheme>, status: MetricStatus) {
  switch (status) {
    case 'ok':       return 'transparent';
    case 'warning':  return theme.colors.status.warning.base;
    case 'critical': return theme.colors.status.danger.base;
    case 'offline':  return theme.colors.status.offline.base;
  }
}

function formatDelta(delta: number | null | undefined): { text: string; sign: 'up' | 'down' | 'flat' } | null {
  if (delta === null || delta === undefined) return null;
  if (delta === 0) return { text: '0', sign: 'flat' };
  const sign = delta > 0 ? 'up' : 'down';
  const arrow = delta > 0 ? '▲' : '▼';
  return { text: `${arrow} ${Math.abs(delta)}`, sign };
}

export const MetricCard = memo(function MetricCard({ metric, onPress, mode }: Props) {
  const theme = getTheme(mode);
  const delta = formatDelta(metric.delta);
  const isOffline = metric.status === 'offline';
  const sideBar = statusBarColor(theme, metric.status);

  const a11yLabel =
    `${metric.label}, ${metric.value}${metric.unit ? ' ' + metric.unit : ''}` +
    (delta ? `, cambio ${delta.text}` : '') +
    (isOffline ? ', sin datos recientes' : '');

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={a11yLabel}
      testID={`metric-card-${metric.id}`}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          borderColor: theme.colors.border.subtle,
          padding: theme.spacing.space4,
          opacity: pressed && onPress ? 0.85 : 1,
        },
      ]}
    >
      {sideBar !== 'transparent' && (
        <View style={[styles.sideBar, { backgroundColor: sideBar }]} testID={`metric-card-${metric.id}-bar`} />
      )}

      <Text
        numberOfLines={1}
        style={[
          textStyle(theme.typography.callout),
          { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
        ]}
      >
        {metric.label}
      </Text>

      <View style={[styles.valueRow, { marginTop: theme.spacing.space2 }]}>
        <Text
          style={[
            textStyle(theme.typography.metric),
            { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
          ]}
          allowFontScaling={theme.typography.metric.allowFontScaling}
          testID={`metric-card-${metric.id}-value`}
        >
          {metric.value}
        </Text>
        {metric.unit && (
          <Text
            style={[
              textStyle(theme.typography.body),
              {
                color: theme.colors.text.secondary,
                fontFamily: theme.fontFamily,
                marginLeft: theme.spacing.space1,
              },
            ]}
          >
            {metric.unit}
          </Text>
        )}
      </View>

      {delta && (
        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color:
                delta.sign === 'up'
                  ? theme.colors.status.success.base
                  : delta.sign === 'down'
                    ? theme.colors.status.danger.base
                    : theme.colors.text.tertiary,
              fontFamily: theme.fontFamily,
              marginTop: theme.spacing.space1,
            },
          ]}
          testID={`metric-card-${metric.id}-delta`}
        >
          {delta.text}
        </Text>
      )}

      {isOffline && (
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.status.offline.base, fontFamily: theme.fontFamily, marginTop: theme.spacing.space2 },
          ]}
          allowFontScaling={theme.typography.caption.allowFontScaling}
        >
          Sin datos
        </Text>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    minHeight: 96,
  },
  sideBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  valueRow: { flexDirection: 'row', alignItems: 'baseline' },
});

export const __test__ = { formatDelta, statusBarColor };
