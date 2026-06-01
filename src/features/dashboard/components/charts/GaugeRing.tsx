import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import type { MetricStatus } from '@/features/dashboard/types';

export interface GaugeRingProps {
  /** Valor actual a representar. */
  value: number;
  /** Valor máximo (default 100). */
  max?: number;
  /** Valor mínimo (default 0). */
  min?: number;
  /** Etiqueta principal (ej: "Salud del cultivo"). */
  label?: string;
  /** Sufijo opcional para el número grande (ej: '/100'). */
  suffix?: string;
  /** Tamaño del lienzo en px. Default 168. */
  size?: number;
  /** Grosor del anillo. Default 14. */
  strokeWidth?: number;
  /** Color/semántica explícita. Si se omite se infiere por valor sobre max. */
  status?: MetricStatus;
  /** Texto secundario debajo del número (ej: "Atención"). */
  caption?: string;
  testID?: string;
}

function classify(percent: number): MetricStatus {
  if (percent >= 0.8) return 'ok';
  if (percent >= 0.5) return 'warning';
  return 'critical';
}

export const GaugeRing = memo(function GaugeRing({
  value,
  max = 100,
  min = 0,
  label,
  suffix,
  size = 168,
  strokeWidth = 14,
  status,
  caption,
  testID,
}: GaugeRingProps) {
  const { theme } = useTheme();

  const clamped = Math.min(max, Math.max(min, value));
  const range = Math.max(0.0001, max - min);
  const percent = (clamped - min) / range;

  const effectiveStatus = status ?? classify(percent);

  const accent =
    effectiveStatus === 'critical'
      ? theme.colors.status.danger.base
      : effectiveStatus === 'warning'
        ? theme.colors.status.warning.base
        : effectiveStatus === 'offline'
          ? theme.colors.status.offline.base
          : theme.colors.status.success.base;

  const captionColor =
    effectiveStatus === 'critical'
      ? theme.colors.status.danger.on
      : effectiveStatus === 'warning'
        ? theme.colors.status.warning.on
        : effectiveStatus === 'offline'
          ? theme.colors.status.offline.on
          : theme.colors.status.success.on;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const dash = useMemo(() => circumference * percent, [circumference, percent]);
  const cx = size / 2;
  const cy = size / 2;

  return (
    <View
      style={[styles.container, { width: size, height: size + (label ? 22 : 0) + (caption ? 18 : 0) }]}
      testID={testID ?? 'gauge-ring'}
      accessibilityRole="summary"
      accessibilityLabel={`${label ?? 'Valor'}: ${Math.round(clamped)}${suffix ?? ''}`}
    >
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${cx}, ${cy}`}>
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={theme.colors.bg.muted}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={accent}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${dash}, ${circumference}`}
            strokeLinecap="round"
          />
        </G>
      </Svg>

      <View style={[styles.center, { width: size, height: size }]} pointerEvents="none">
        <Text
          style={[
            textStyle(theme.typography.display),
            { color: theme.colors.text.primary, fontWeight: '700' },
          ]}
        >
          {Math.round(clamped)}
          {suffix ? (
            <Text style={[textStyle(theme.typography.body), { color: theme.colors.text.tertiary }]}>
              {suffix}
            </Text>
          ) : null}
        </Text>
        {caption ? (
          <View
            style={[
              styles.captionPill,
              {
                backgroundColor:
                  effectiveStatus === 'critical'
                    ? theme.colors.status.danger.surface
                    : effectiveStatus === 'warning'
                      ? theme.colors.status.warning.surface
                      : effectiveStatus === 'offline'
                        ? theme.colors.status.offline.surface
                        : theme.colors.status.success.surface,
                borderRadius: theme.radius.pill,
              },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.caption),
                { color: captionColor, fontWeight: '600' },
              ]}
            >
              {caption}
            </Text>
          </View>
        ) : null}
      </View>

      {label ? (
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.secondary, marginTop: 6 },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
  },
});
