import { memo, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import type { TimeSeries } from '@/features/dashboard/types';

export interface AreaLineChartProps {
  series: TimeSeries;
  /** Altura del lienzo en px. Default 180. */
  height?: number;
  /** Mostrar banda ideal sombreada cuando idealMin/Max existen. Default true. */
  showIdealBand?: boolean;
  /** Mostrar líneas punteadas en umbrales críticos. Default true. */
  showCriticalLines?: boolean;
  /** Mostrar grid horizontal. Default true. */
  showGrid?: boolean;
  /** Decoración: si la última lectura supera umbrales, se pinta el área en rojo. */
  variant?: 'auto' | 'neutral';
  testID?: string;
}

interface Bounds {
  minY: number;
  maxY: number;
  minX: number;
  maxX: number;
}

function computeBounds(series: TimeSeries): Bounds {
  const ys = series.points.map((p) => p.v);
  const xs = series.points.map((p) => new Date(p.t).getTime());
  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);
  // Incluir umbrales en el dominio para que se vean en pantalla.
  if (series.idealMin !== undefined) minY = Math.min(minY, series.idealMin);
  if (series.idealMax !== undefined) maxY = Math.max(maxY, series.idealMax);
  if (series.criticalMin !== undefined) minY = Math.min(minY, series.criticalMin);
  if (series.criticalMax !== undefined) maxY = Math.max(maxY, series.criticalMax);
  const padY = Math.max(1, (maxY - minY) * 0.1);
  return {
    minY: minY - padY,
    maxY: maxY + padY,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
  };
}

function buildPath(
  series: TimeSeries,
  bounds: Bounds,
  width: number,
  height: number,
  pad: { l: number; r: number; t: number; b: number },
  closeArea: boolean,
): string {
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const xRange = Math.max(1, bounds.maxX - bounds.minX);
  const yRange = Math.max(0.001, bounds.maxY - bounds.minY);

  const coords = series.points.map((p) => {
    const x = pad.l + ((new Date(p.t).getTime() - bounds.minX) / xRange) * innerW;
    const y = pad.t + innerH - ((p.v - bounds.minY) / yRange) * innerH;
    return { x, y };
  });
  if (coords.length === 0) return '';

  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 1; i < coords.length; i++) {
    d += ` L ${coords[i].x.toFixed(2)} ${coords[i].y.toFixed(2)}`;
  }
  if (closeArea) {
    const baseY = pad.t + innerH;
    d += ` L ${coords[coords.length - 1].x.toFixed(2)} ${baseY.toFixed(2)}`;
    d += ` L ${coords[0].x.toFixed(2)} ${baseY.toFixed(2)} Z`;
  }
  return d;
}

function lastStatus(series: TimeSeries): 'ok' | 'warning' | 'critical' {
  if (series.points.length === 0) return 'ok';
  const last = series.points[series.points.length - 1].v;
  if (series.criticalMin !== undefined && last <= series.criticalMin) return 'critical';
  if (series.criticalMax !== undefined && last >= series.criticalMax) return 'critical';
  if (series.idealMin !== undefined && last < series.idealMin) return 'warning';
  if (series.idealMax !== undefined && last > series.idealMax) return 'warning';
  return 'ok';
}

export const AreaLineChart = memo(function AreaLineChart({
  series,
  height = 180,
  showIdealBand = true,
  showCriticalLines = true,
  showGrid = true,
  variant = 'auto',
  testID,
}: AreaLineChartProps) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(0);

  const bounds = useMemo(() => computeBounds(series), [series]);
  const status = useMemo(() => lastStatus(series), [series]);

  const accent =
    variant === 'neutral'
      ? theme.colors.brand.primary
      : status === 'critical'
        ? theme.colors.status.danger.base
        : status === 'warning'
          ? theme.colors.status.warning.base
          : theme.colors.brand.primary;

  const gradId = `grad-${series.metric}`;

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  const padding = { l: 36, r: 12, t: 8, b: 22 };
  const innerW = Math.max(0, width - padding.l - padding.r);
  const innerH = Math.max(0, height - padding.t - padding.b);

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    if (innerH <= 0) return ticks;
    const stepCount = 4;
    for (let i = 0; i <= stepCount; i++) {
      ticks.push(bounds.minY + ((bounds.maxY - bounds.minY) * i) / stepCount);
    }
    return ticks;
  }, [bounds, innerH]);

  const lineD = width > 0 ? buildPath(series, bounds, width, height, padding, false) : '';
  const areaD = width > 0 ? buildPath(series, bounds, width, height, padding, true) : '';

  const last = series.points[series.points.length - 1];

  // Convertir un valor Y a coordenada para líneas de umbral.
  const yToCoord = (v: number) => {
    const yRange = Math.max(0.001, bounds.maxY - bounds.minY);
    return padding.t + innerH - ((v - bounds.minY) / yRange) * innerH;
  };

  return (
    <View
      onLayout={onLayout}
      style={styles.container}
      testID={testID ?? `area-chart-${series.metric}`}
      accessibilityLabel={`Serie ${series.label}, ${series.points.length} puntos. Último ${last?.v ?? '—'}${series.unit}.`}
    >
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={accent} stopOpacity="0.32" />
              <Stop offset="100%" stopColor={accent} stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {/* Banda ideal sombreada */}
          {showIdealBand && series.idealMin !== undefined && series.idealMax !== undefined ? (
            <Rect
              x={padding.l}
              y={Math.min(yToCoord(series.idealMin), yToCoord(series.idealMax))}
              width={innerW}
              height={Math.abs(yToCoord(series.idealMax) - yToCoord(series.idealMin))}
              fill={theme.colors.status.success.surface}
              opacity={0.55}
            />
          ) : null}

          {/* Grid horizontal y eje Y */}
          {showGrid
            ? yTicks.map((t, i) => {
                const y = yToCoord(t);
                return (
                  <G key={`tick-${i}`}>
                    <Line
                      x1={padding.l}
                      x2={padding.l + innerW}
                      y1={y}
                      y2={y}
                      stroke={theme.colors.border.subtle}
                      strokeWidth={0.5}
                    />
                    <SvgText
                      x={padding.l - 6}
                      y={y + 3}
                      fontSize={10}
                      fill={theme.colors.text.tertiary}
                      textAnchor="end"
                    >
                      {Math.round(t * 10) / 10}
                    </SvgText>
                  </G>
                );
              })
            : null}

          {/* Líneas críticas punteadas */}
          {showCriticalLines && series.criticalMin !== undefined ? (
            <Line
              x1={padding.l}
              x2={padding.l + innerW}
              y1={yToCoord(series.criticalMin)}
              y2={yToCoord(series.criticalMin)}
              stroke={theme.colors.status.danger.base}
              strokeWidth={1}
              strokeDasharray="4,3"
              opacity={0.7}
            />
          ) : null}
          {showCriticalLines && series.criticalMax !== undefined ? (
            <Line
              x1={padding.l}
              x2={padding.l + innerW}
              y1={yToCoord(series.criticalMax)}
              y2={yToCoord(series.criticalMax)}
              stroke={theme.colors.status.danger.base}
              strokeWidth={1}
              strokeDasharray="4,3"
              opacity={0.7}
            />
          ) : null}

          {/* Área */}
          {areaD ? <Path d={areaD} fill={`url(#${gradId})`} /> : null}
          {/* Línea principal */}
          {lineD ? (
            <Path d={lineD} stroke={accent} strokeWidth={2} fill="none" strokeLinecap="round" />
          ) : null}

          {/* Punto final */}
          {last && innerH > 0 && innerW > 0 ? (
            <G>
              <Line
                x1={padding.l + innerW}
                x2={padding.l + innerW}
                y1={padding.t}
                y2={padding.t + innerH}
                stroke={theme.colors.border.subtle}
                strokeWidth={0.5}
              />
            </G>
          ) : null}
        </Svg>
      ) : null}

      {/* Leyenda mínima */}
      <View style={styles.legendRow}>
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.secondary },
          ]}
        >
          {series.label}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.primary, fontWeight: '600' },
          ]}
        >
          {last ? `${last.v}${series.unit}` : '—'}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 4,
  },
});
