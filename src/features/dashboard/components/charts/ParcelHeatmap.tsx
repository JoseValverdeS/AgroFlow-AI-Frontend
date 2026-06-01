import { memo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import type { HeatmapCell, ParcelHeatmapData } from '@/features/dashboard/types';

export interface ParcelHeatmapProps {
  data: ParcelHeatmapData;
  /** Altura del lienzo en px. Default 180. */
  height?: number;
  /** Mostrar leyenda con escala de colores. Default true. */
  showLegend?: boolean;
  testID?: string;
}

function colorForStatus(theme: ReturnType<typeof useTheme>['theme'], cell: HeatmapCell): string {
  switch (cell.status) {
    case 'critical': return theme.colors.status.danger.base;
    case 'warning':  return theme.colors.status.warning.base;
    case 'offline':  return theme.colors.status.offline.base;
    case 'ok':
    default:         return theme.colors.status.success.base;
  }
}

export const ParcelHeatmap = memo(function ParcelHeatmap({
  data,
  height = 180,
  showLegend = true,
  testID,
}: ParcelHeatmapProps) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  const padding = 12;
  const innerW = Math.max(0, width - padding * 2);
  // El alto del lienzo es fijo; ajustamos el ancho de celda para que entren todas las cols.
  const cellWidth = data.cols > 0 ? innerW / data.cols : 0;
  const innerH = Math.max(0, height - padding * 2 - (showLegend ? 24 : 0));
  const cellHeight = data.rows > 0 ? innerH / data.rows : 0;

  // Mantener proporción razonable: si la grilla queda muy estirada, usamos
  // el menor de cellWidth/cellHeight. Las celdas se centran horizontal y
  // verticalmente.
  const cellSize = Math.min(cellWidth, cellHeight);
  const gridW = cellSize * data.cols;
  const gridH = cellSize * data.rows;
  const offsetX = (innerW - gridW) / 2 + padding;
  const offsetY = (innerH - gridH) / 2 + padding;

  return (
    <View onLayout={onLayout} style={styles.container} testID={testID ?? 'parcel-heatmap'}>
      <View style={styles.headerRow}>
        <Text
          style={[
            textStyle(theme.typography.bodyEmphasis),
            { color: theme.colors.text.primary },
          ]}
        >
          {data.label}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary },
          ]}
        >
          {data.rows} × {data.cols}
        </Text>
      </View>

      {width > 0 ? (
        <Svg width={width} height={height}>
          <G>
            {data.cells.map((cell, i) => {
              const fill = colorForStatus(theme, cell);
              // Suavizamos la opacidad por value (0–1) para crear textura
              // dentro del mismo status (más oscuro = más extremo).
              const opacity = 0.4 + cell.value * 0.5;
              return (
                <Rect
                  key={i}
                  x={offsetX + cell.col * cellSize + 1}
                  y={offsetY + cell.row * cellSize + 1}
                  width={Math.max(0, cellSize - 2)}
                  height={Math.max(0, cellSize - 2)}
                  rx={3}
                  ry={3}
                  fill={fill}
                  opacity={opacity}
                />
              );
            })}
          </G>
        </Svg>
      ) : null}

      {showLegend ? (
        <View style={styles.legendRow}>
          <LegendDot color={theme.colors.status.danger.base} label="Crítico" theme={theme} />
          <LegendDot color={theme.colors.status.warning.base} label="Atención" theme={theme} />
          <LegendDot color={theme.colors.status.success.base} label="Óptimo" theme={theme} />
        </View>
      ) : null}
    </View>
  );
});

interface LegendDotProps {
  color: string;
  label: string;
  theme: ReturnType<typeof useTheme>['theme'];
}

function LegendDot({ color, label, theme }: LegendDotProps) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: theme.colors.text.secondary },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
