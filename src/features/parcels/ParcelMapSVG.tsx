import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import type { CropType, ParcelDimensions } from '@/types';
import { useTheme } from '@/theme/useTheme';
import { paletteFor } from './cropPalette';

/**
 * Renderiza la parcela como un rectángulo a escala con plantas como puntos.
 *
 * El componente nunca asume tamaño en pantalla; usa un viewBox cuadrado de
 * referencia y deja que el padre fije ancho. La escala interna mantiene la
 * relación de aspecto real (width/length en metros) y centra la parcela.
 *
 * Cuando `compact=true` se ocultan etiquetas y se reduce el grid para que
 * encaje bien dentro de una card de listado.
 */

interface ParcelMapSVGProps {
  dimensions: ParcelDimensions;
  crop: CropType;
  plantCount: number;
  /** Tamaño en px del lado mayor del lienzo. Default 320. */
  size?: number;
  /** Versión sin etiquetas y con menos puntos para tarjetas pequeñas. */
  compact?: boolean;
  /** Mostrar etiqueta de dimensiones. Default true (no compact). */
  showDimensions?: boolean;
}

export function ParcelMapSVG({
  dimensions,
  crop,
  plantCount,
  size = 320,
  compact = false,
  showDimensions,
}: ParcelMapSVGProps) {
  const { theme } = useTheme();
  const palette = paletteFor(crop);
  const labelsVisible = showDimensions ?? !compact;

  const layout = useMemo(() => {
    const padding = compact ? 8 : 22;
    const innerSize = size - padding * 2;
    const ratio = dimensions.widthMeters / Math.max(1, dimensions.lengthMeters);

    let plotWidth: number;
    let plotHeight: number;
    if (ratio >= 1) {
      plotWidth = innerSize;
      plotHeight = innerSize / ratio;
    } else {
      plotHeight = innerSize;
      plotWidth = innerSize * ratio;
    }

    const plotX = (size - plotWidth) / 2;
    const plotY = (size - plotHeight) / 2;

    // Grid de plantas: nunca más de ~max puntos para no saturar el SVG.
    const max = compact ? 80 : 280;
    const desired = Math.max(1, Math.min(plantCount, max));

    // Buscamos cols x rows que se aproximen a `desired` y respeten el ratio
    // del plot. Esto hace que filas y columnas se vean uniformes.
    const colsRaw = Math.sqrt(desired * (plotWidth / plotHeight));
    const cols = Math.max(2, Math.round(colsRaw));
    const rows = Math.max(2, Math.round(desired / cols));

    const cellW = plotWidth / cols;
    const cellH = plotHeight / rows;
    const dotR = Math.max(1.4, Math.min(cellW, cellH) * 0.22);

    const dots: { cx: number; cy: number }[] = [];
    let placed = 0;
    const target = Math.min(plantCount, cols * rows, max);
    for (let r = 0; r < rows && placed < target; r += 1) {
      for (let c = 0; c < cols && placed < target; c += 1) {
        dots.push({
          cx: plotX + cellW * (c + 0.5),
          cy: plotY + cellH * (r + 0.5),
        });
        placed += 1;
      }
    }

    return { padding, plotX, plotY, plotWidth, plotHeight, dots, dotR, cols, rows };
  }, [dimensions, plantCount, size, compact]);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Parcela de ${dimensions.widthMeters} por ${dimensions.lengthMeters} metros, ${plantCount} plantas de ${palette.label.toLowerCase()}`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Borde exterior tipo "tierra" */}
        <Rect
          x={layout.plotX - 4}
          y={layout.plotY - 4}
          width={layout.plotWidth + 8}
          height={layout.plotHeight + 8}
          rx={6}
          ry={6}
          fill={theme.colors.bg.muted}
          stroke={theme.colors.border.strong}
          strokeWidth={1}
        />
        {/* Cama de cultivo */}
        <Rect
          x={layout.plotX}
          y={layout.plotY}
          width={layout.plotWidth}
          height={layout.plotHeight}
          rx={4}
          ry={4}
          fill={palette.surface}
          stroke={palette.accent}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
        {/* Líneas de surco horizontales (suaves) */}
        {!compact &&
          Array.from({ length: layout.rows - 1 }, (_, i) => {
            const y = layout.plotY + (layout.plotHeight / layout.rows) * (i + 1);
            return (
              <Line
                key={`row-${i}`}
                x1={layout.plotX}
                y1={y}
                x2={layout.plotX + layout.plotWidth}
                y2={y}
                stroke={palette.accent}
                strokeOpacity={0.08}
                strokeWidth={1}
              />
            );
          })}
        {/* Plantas */}
        <G>
          {layout.dots.map((d, i) => (
            <Circle
              key={`p-${i}`}
              cx={d.cx}
              cy={d.cy}
              r={layout.dotR}
              fill={palette.plant}
              opacity={0.95}
            />
          ))}
        </G>

        {labelsVisible && (
          <>
            {/* Largo (vertical) */}
            <SvgText
              x={layout.plotX - 8}
              y={layout.plotY + layout.plotHeight / 2}
              fontSize={11}
              fill={theme.colors.text.secondary}
              textAnchor="middle"
              transform={`rotate(-90, ${layout.plotX - 8}, ${layout.plotY + layout.plotHeight / 2})`}
            >
              {`${dimensions.lengthMeters} m`}
            </SvgText>
            {/* Ancho (horizontal) */}
            <SvgText
              x={layout.plotX + layout.plotWidth / 2}
              y={layout.plotY + layout.plotHeight + 14}
              fontSize={11}
              fill={theme.colors.text.secondary}
              textAnchor="middle"
            >
              {`${dimensions.widthMeters} m`}
            </SvgText>
          </>
        )}
      </Svg>
    </View>
  );
}
