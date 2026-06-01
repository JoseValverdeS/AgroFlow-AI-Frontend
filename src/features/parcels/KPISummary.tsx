import { Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';

export interface KPI {
  label: string;
  value: string;
  /** Subtítulo o trend en texto. */
  hint?: string;
  /** Color de acento para el valor. Default text.primary. */
  accent?: string;
}

interface KPISummaryProps {
  items: KPI[];
  /** Columnas de la grilla. Default 2. */
  columns?: 2 | 3;
}

/**
 * Grilla compacta de KPIs (label + value + hint). Pensada para encabezados
 * de detalle de parcela / finca: producción, ganancia, plantas, ciclo, etc.
 * Usa Card-like surface raised sin importar Card para que cada celda tenga
 * borde individual sin doble anidamiento.
 */
export function KPISummary({ items, columns = 2 }: KPISummaryProps) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.grid}>
      {items.map((kpi, idx) => (
        <View
          key={`${kpi.label}-${idx}`}
          style={[
            styles.cell,
            { width: columns === 2 ? '48.5%' : '32%' },
          ]}
        >
          <Text style={styles.label} numberOfLines={1}>
            {kpi.label}
          </Text>
          <Text
            style={[styles.value, kpi.accent ? { color: kpi.accent } : null]}
            numberOfLines={1}
          >
            {kpi.value}
          </Text>
          {kpi.hint ? (
            <Text style={styles.hint} numberOfLines={1}>
              {kpi.hint}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: t.spacing.space2,
  },
  cell: {
    backgroundColor: t.colors.bg.surface,
    borderColor: t.colors.border.subtle,
    borderWidth: 1,
    borderRadius: t.radius.md,
    padding: t.spacing.space3,
    gap: 2,
  },
  label: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
  },
  value: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  hint: {
    ...textStyle(t.typography.caption),
    color: t.colors.text.tertiary,
    marginTop: 2,
  },
});
