import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type {
  ChartAdapterInput,
  SensorTrendCardProps,
  SensorTrendDirection,
  TimeRange,
} from '@/features/sensors/types';

interface Props extends SensorTrendCardProps {
  mode: ThemeMode;
}

const RANGE_OPTIONS: TimeRange[] = ['1h', '24h', '7d', '30d', 'custom'];
const RANGE_LABEL: Record<TimeRange, string> = {
  '1h': '1h',
  '24h': '24h',
  '7d': '7d',
  '30d': '30d',
  'custom': '⋯',
};
const DIRECTION_LABEL: Record<SensorTrendDirection, string> = {
  up: 'subiendo',
  down: 'bajando',
  stable: 'estable',
  unknown: 'sin tendencia',
};

export const SensorTrendCard = memo(function SensorTrendCard({
  range,
  direction,
  points,
  optimal,
  events,
  coverage,
  onChangeRange,
  renderChart,
  mode,
}: Props) {
  const theme = getTheme(mode);
  const hasData = points.length > 0;

  const chartInput: ChartAdapterInput = {
    points,
    optimal,
    events,
    range,
    coverage,
  };

  return (
    <View
      testID="sensor-trend-card"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          padding: theme.spacing.space4,
          gap: theme.spacing.space3,
        },
      ]}
    >
      <View style={styles.rangeRow} accessibilityRole="tablist">
        {RANGE_OPTIONS.map((opt) => {
          const selected = opt === range;
          return (
            <Pressable
              key={opt}
              onPress={() => onChangeRange(opt)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`Rango ${opt}`}
              testID={`sensor-trend-range-${opt}`}
              hitSlop={6}
              style={({ pressed }) => [
                styles.rangePill,
                {
                  backgroundColor: selected ? theme.colors.brand.primary : theme.colors.bg.muted,
                  borderRadius: theme.radius.pill,
                  paddingHorizontal: theme.spacing.space3,
                  paddingVertical: theme.spacing.space1,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  {
                    color: selected ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                    fontFamily: theme.fontFamily,
                  },
                ]}
              >
                {RANGE_LABEL[opt]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/*
        Chart adapter slot. Librería real pendiente de validación con datasets.
        Mientras tanto, render placeholder accesible. Cuando se inyecte
        renderChart, este nodo lo sustituye sin tocar el resto del card.
      */}
      <View
        testID="sensor-trend-chart-slot"
        style={[
          styles.chartSlot,
          {
            borderColor: theme.colors.border.subtle,
            borderRadius: theme.radius.sm,
            backgroundColor: theme.colors.bg.muted,
          },
        ]}
        accessibilityRole="image"
        accessibilityLabel={
          hasData
            ? `Gráfico de tendencia, ${points.length} lecturas, rango ${range}`
            : 'Gráfico sin datos disponibles'
        }
      >
        {!hasData && (
          <Text
            style={[
              textStyle(theme.typography.callout),
              { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
            ]}
            testID="sensor-trend-empty"
          >
            Aún no hay lecturas para mostrar
          </Text>
        )}
        {hasData && renderChart && renderChart(chartInput)}
        {hasData && !renderChart && (
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
            ]}
            allowFontScaling={theme.typography.caption.allowFontScaling}
            testID="sensor-trend-placeholder"
          >
            Gráfico no especificado · {points.length} puntos
          </Text>
        )}
      </View>

      {hasData && coverage.aggregated && (
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
          ]}
          allowFontScaling={theme.typography.caption.allowFontScaling}
          testID="sensor-trend-aggregated-note"
        >
          {coverage.aggregationLabel ?? 'Datos agregados por hora'}
        </Text>
      )}

      {hasData && coverage.ratio < 1 && (
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.status.warning.base, fontFamily: theme.fontFamily },
          ]}
          allowFontScaling={theme.typography.caption.allowFontScaling}
          testID="sensor-trend-coverage-note"
        >
          Cobertura: {Math.round(coverage.ratio * 100)} %
        </Text>
      )}

      <Text
        style={[
          textStyle(theme.typography.callout),
          { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
        ]}
        testID="sensor-trend-direction"
      >
        Tendencia {range}: {DIRECTION_LABEL[direction]}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { width: '100%' },
  rangeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rangePill: { minHeight: 32, justifyContent: 'center' },
  chartSlot: {
    minHeight: 160,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
});

export const __test__ = { RANGE_OPTIONS, RANGE_LABEL, DIRECTION_LABEL };
