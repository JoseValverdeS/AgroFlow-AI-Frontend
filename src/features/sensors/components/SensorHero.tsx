import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import { SensorStatusChip } from './SensorStatusChip';
import type {
  SensorHeroProps,
  SensorOptimalRange,
  SensorStatus,
} from '@/features/sensors/types';

interface Props extends SensorHeroProps {
  mode: ThemeMode;
  optimal?: SensorOptimalRange | null;
  /** Delta vs lectura anterior. `null` = no aplica. */
  delta?: number | null;
}

function relativeMin(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (diff < 1) return 'hace instantes';
  if (diff < 60) return `hace ${diff} min`;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m === 0 ? `hace ${h} h` : `hace ${h}h ${m}min`;
}

function bgForStatus(theme: ReturnType<typeof getTheme>, status: SensorStatus) {
  switch (status) {
    case 'ok':       return theme.colors.bg.surface;
    case 'warning':  return theme.colors.status.warning.surface;
    case 'critical': return theme.colors.status.danger.surface;
    case 'offline':  return theme.colors.bg.muted;
  }
}

function formatDelta(delta: number | null | undefined): string | null {
  if (delta === null || delta === undefined) return null;
  if (delta === 0) return '0';
  const arrow = delta > 0 ? '↑' : '↓';
  const sign = delta > 0 ? '+' : '−';
  return `${arrow} ${sign}${Math.abs(delta)}`;
}

export const SensorHero = memo(function SensorHero({
  reading,
  onRefresh,
  mode,
  optimal,
  delta,
}: Props) {
  const theme = getTheme(mode);
  const isOffline = reading.status === 'offline';
  const deltaText = formatDelta(delta);

  return (
    <View
      accessibilityRole="summary"
      testID="sensor-hero"
      style={[
        styles.container,
        {
          backgroundColor: bgForStatus(theme, reading.status),
          borderRadius: theme.radius.md,
          padding: theme.spacing.space4,
          gap: theme.spacing.space2,
        },
      ]}
    >
      <View style={styles.topRow}>
        <SensorStatusChip status={reading.status} mode={mode} />
        {onRefresh && (
          <Pressable
            onPress={onRefresh}
            accessibilityRole="button"
            accessibilityLabel="Refrescar lectura"
            hitSlop={12}
            testID="sensor-hero-refresh"
            style={({ pressed }) => [styles.refresh, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
              ]}
            >
              ↻ Refrescar
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.valueRow}>
        <Text
          style={[
            textStyle(theme.typography.display),
            {
              color: isOffline ? theme.colors.text.tertiary : theme.colors.text.primary,
              fontFamily: theme.fontFamily,
            },
          ]}
          allowFontScaling={theme.typography.display.allowFontScaling}
          testID="sensor-hero-value"
        >
          {reading.value}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.title2),
            {
              color: theme.colors.text.secondary,
              fontFamily: theme.fontFamily,
              marginLeft: theme.spacing.space2,
            },
          ]}
        >
          {reading.unit}
        </Text>
        {deltaText && !isOffline && (
          <Text
            style={[
              textStyle(theme.typography.body),
              {
                color: theme.colors.text.secondary,
                fontFamily: theme.fontFamily,
                marginLeft: theme.spacing.space3,
              },
            ]}
            testID="sensor-hero-delta"
          >
            {deltaText}
          </Text>
        )}
      </View>

      {optimal && (
        <Text
          style={[
            textStyle(theme.typography.callout),
            { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
          ]}
          testID="sensor-hero-optimal"
        >
          Óptimo ({optimal.min}–{optimal.max} {reading.unit})
        </Text>
      )}

      <Text
        style={[
          textStyle(theme.typography.footnote),
          { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
        ]}
        testID="sensor-hero-timestamp"
      >
        {isOffline
          ? `Última lectura: ${relativeMin(reading.timestamp)}`
          : `Actualizado ${relativeMin(reading.timestamp)}`}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { width: '100%' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refresh: { paddingHorizontal: 8, paddingVertical: 4, minHeight: 32 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
});

export const __test__ = { relativeMin, formatDelta, bgForStatus };
