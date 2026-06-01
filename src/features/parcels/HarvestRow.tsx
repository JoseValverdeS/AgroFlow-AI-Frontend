import { Pressable, Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { Harvest } from '@/types';

interface HarvestRowProps {
  harvest: Harvest;
  onPress?: () => void;
  onLongPress?: () => void;
}

const UNIT_LABEL: Record<Harvest['unit'], string> = {
  kg: 'kg',
  lb: 'lb',
  units: 'u',
  crates: 'cajas',
  tons: 't',
};

/**
 * Fila para listado de cosechas. Muestra fecha, cantidad, ingresos y
 * ganancia neta calculada al vuelo. La calidad se indica con estrellitas
 * con caracter ★ para no depender de iconos.
 *
 * Si se pasa `onPress` u `onLongPress` se renderiza como Pressable; si no,
 * como View. Esto evita confundir al lector con efectos de tap inactivos.
 */
export function HarvestRow({ harvest, onPress, onLongPress }: HarvestRowProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const revenue = (harvest.unitPrice ?? 0) * harvest.quantity;
  const cost = harvest.cost ?? 0;
  const net = revenue - cost;
  const stars =
    typeof harvest.qualityRating === 'number'
      ? '★'.repeat(harvest.qualityRating) + '☆'.repeat(5 - harvest.qualityRating)
      : null;

  const dateLabel = new Date(harvest.harvestedAt).toLocaleDateString('es-CR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const Inner = (
    <>
      <View style={styles.left}>
        <Text style={styles.date} numberOfLines={1}>
          {dateLabel}
        </Text>
        {stars ? <Text style={styles.stars}>{stars}</Text> : null}
      </View>
      <View style={styles.center}>
        <Text style={styles.qty} numberOfLines={1}>
          {`${harvest.quantity} ${UNIT_LABEL[harvest.unit]}`}
        </Text>
        {harvest.unitPrice != null ? (
          <Text style={styles.unitPrice}>{`$${harvest.unitPrice.toFixed(2)} /u`}</Text>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text
          style={[
            styles.net,
            { color: net >= 0 ? theme.colors.status.success.base : theme.colors.status.danger.base },
          ]}
        >
          {`${net >= 0 ? '+' : '−'}$${Math.abs(net).toFixed(2)}`}
        </Text>
        {cost > 0 ? <Text style={styles.cost}>{`Costo $${cost.toFixed(2)}`}</Text> : null}
      </View>
    </>
  );

  if (onPress || onLongPress) {
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
      >
        {Inner}
      </Pressable>
    );
  }
  return <View style={styles.row}>{Inner}</View>;
}

const makeStyles = (t: Theme) => ({
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: t.spacing.space3,
    paddingVertical: t.spacing.space3,
    paddingHorizontal: t.spacing.space3,
    backgroundColor: t.colors.bg.surface,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border.subtle,
  },
  pressed: { opacity: 0.85 },
  left: { width: 96 },
  center: { flex: 1 },
  right: { alignItems: 'flex-end' as const },
  date: { ...textStyle(t.typography.footnote), color: t.colors.text.secondary },
  stars: { ...textStyle(t.typography.caption), color: t.colors.status.warning.base, marginTop: 2 },
  qty: { ...textStyle(t.typography.bodyEmphasis), color: t.colors.text.primary },
  unitPrice: { ...textStyle(t.typography.caption), color: t.colors.text.tertiary, marginTop: 2 },
  net: { ...textStyle(t.typography.bodyEmphasis) },
  cost: { ...textStyle(t.typography.caption), color: t.colors.text.tertiary, marginTop: 2 },
});
