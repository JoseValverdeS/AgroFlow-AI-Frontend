import { Pressable, Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { Zone, ParcelStatus } from '@/types';
import { ParcelMapSVG } from './ParcelMapSVG';
import { paletteFor } from './cropPalette';
import { Chip } from '@/components/ui/Chip';
import { areaHectares, daysSincePlanting, inferredDimensions } from './parcelMath';

interface ParcelCardProps {
  parcel: Zone;
  onPress?: () => void;
  /** Resumen opcional para mostrar producción/ganancia. */
  summary?: { netProfit: number; harvestsCount: number };
}

const STATUS_LABEL: Record<ParcelStatus, string> = {
  planning: 'Planificación',
  growing: 'En crecimiento',
  harvesting: 'En cosecha',
  fallow: 'En descanso',
};

const STATUS_TONE: Record<ParcelStatus, 'success' | 'warning' | 'info' | 'offline'> = {
  planning: 'info',
  growing: 'success',
  harvesting: 'warning',
  fallow: 'offline',
};

/**
 * Card de parcela para los listados. Muestra mini-SVG a la izquierda,
 * info principal en el centro (nombre, cultivo, dimensiones, estado) y un
 * footer con KPIs si se pasa `summary`.
 */
export function ParcelCard({ parcel, onPress, summary }: ParcelCardProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const palette = paletteFor(parcel.crop);
  const dims = parcel.dimensions ?? inferredDimensions(parcel);
  const ha = areaHectares(parcel);
  const days = daysSincePlanting(parcel);
  const tone = STATUS_TONE[parcel.status];
  const statusColor = theme.colors.status[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Parcela ${parcel.name}, ${palette.label}`}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.row}>
        <View style={styles.svgWrap}>
          <ParcelMapSVG
            dimensions={dims}
            crop={parcel.crop}
            plantCount={parcel.plantCount}
            size={96}
            compact
          />
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {parcel.name}
          </Text>
          <Text style={styles.crop} numberOfLines={1}>
            {palette.glyph} {parcel.cropVariety ?? palette.label}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>
              {`${dims.widthMeters}×${dims.lengthMeters} m`}
            </Text>
            <Text style={styles.metaSep}>·</Text>
            <Text style={styles.metaText}>{`${ha} ha`}</Text>
            <Text style={styles.metaSep}>·</Text>
            <Text style={styles.metaText}>{`${parcel.plantCount} plantas`}</Text>
          </View>
          <View style={styles.chipRow}>
            <Chip
              label={STATUS_LABEL[parcel.status]}
              surfaceColor={statusColor.surface}
              textColor={statusColor.on}
            />
            {days != null ? (
              <Chip label={`${days} días`} />
            ) : null}
          </View>
        </View>
      </View>
      {summary ? (
        <View style={styles.footer}>
          <Text style={styles.footerLabel}>{`${summary.harvestsCount} cosechas`}</Text>
          <Text
            style={[
              styles.footerProfit,
              {
                color:
                  summary.netProfit >= 0
                    ? theme.colors.status.success.base
                    : theme.colors.status.danger.base,
              },
            ]}
          >
            {`${summary.netProfit >= 0 ? '+' : '−'}$${Math.abs(summary.netProfit).toFixed(2)}`}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const makeStyles = (t: Theme) => ({
  card: {
    backgroundColor: t.colors.bg.surface,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border.subtle,
    padding: t.spacing.space3,
    gap: t.spacing.space3,
  },
  pressed: { opacity: 0.94 },
  row: {
    flexDirection: 'row' as const,
    gap: t.spacing.space3,
    alignItems: 'center' as const,
  },
  svgWrap: {
    width: 96,
    height: 96,
    borderRadius: t.radius.md,
    overflow: 'hidden' as const,
    backgroundColor: t.colors.bg.muted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  info: { flex: 1, gap: 2 },
  name: { ...textStyle(t.typography.title3), color: t.colors.text.primary },
  crop: { ...textStyle(t.typography.callout), color: t.colors.text.secondary },
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: t.spacing.space1,
    marginTop: 2,
  },
  metaText: { ...textStyle(t.typography.caption), color: t.colors.text.tertiary },
  metaSep: { ...textStyle(t.typography.caption), color: t.colors.text.tertiary },
  chipRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: t.spacing.space1,
    marginTop: t.spacing.space1,
  },
  footer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingTop: t.spacing.space2,
    borderTopWidth: 1,
    borderTopColor: t.colors.border.subtle,
  },
  footerLabel: { ...textStyle(t.typography.footnote), color: t.colors.text.secondary },
  footerProfit: { ...textStyle(t.typography.bodyEmphasis) },
});
