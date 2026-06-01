import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { SensorProfile } from '@/types';

interface SensorProfileOptionProps {
  profile: SensorProfile;
  selected: boolean;
  onSelect: () => void;
}

const TIER_LABEL: Record<SensorProfile['tier'], string> = {
  basic: 'Básico',
  standard: 'Estándar',
  advanced: 'Avanzado',
  custom: 'Personalizado',
};

const METRIC_LABEL: Record<string, string> = {
  soil_moisture: 'Humedad suelo',
  soil_temperature: 'Temp. suelo',
  air_temperature: 'Temp. aire',
  humidity: 'Humedad rel.',
  ph: 'pH',
  ec: 'Conductividad',
};

/**
 * Tarjeta seleccionable para un perfil de sensores. Borde verde + checkmark
 * cuando está activa. Lista las métricas como mini-chips para que se vea de
 * un vistazo qué incluye cada nivel.
 */
export function SensorProfileOption({ profile, selected, onSelect }: SensorProfileOptionProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`Perfil ${profile.name}, ${profile.description}`}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.cardSelected : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{profile.name}</Text>
          <Text style={styles.tier}>{TIER_LABEL[profile.tier]}</Text>
        </View>
        <View
          style={[
            styles.check,
            selected
              ? { backgroundColor: theme.colors.brand.primary, borderColor: theme.colors.brand.primary }
              : null,
          ]}
        >
          {selected ? (
            <Feather name="check" size={14} color={theme.colors.brand.onPrimary} />
          ) : null}
        </View>
      </View>
      <Text style={styles.description} numberOfLines={2}>
        {profile.description}
      </Text>
      <View style={styles.metrics}>
        {profile.channels.map((c) => (
          <View key={c.metric} style={styles.metric}>
            <Text style={styles.metricText}>
              {METRIC_LABEL[c.metric] ?? c.metric}
            </Text>
          </View>
        ))}
        {profile.includesCamera ? (
          <View style={[styles.metric, styles.cameraChip]}>
            <Feather name="video" size={11} color={theme.colors.status.info.on} />
            <Text style={[styles.metricText, { color: theme.colors.status.info.on }]}>Cámara</Text>
          </View>
        ) : null}
      </View>
      {profile.recommendedDevice ? (
        <Text style={styles.device}>📡 {profile.recommendedDevice}</Text>
      ) : null}
    </Pressable>
  );
}

const makeStyles = (t: Theme) => ({
  card: {
    backgroundColor: t.colors.bg.surface,
    borderColor: t.colors.border.subtle,
    borderWidth: 1.5,
    borderRadius: t.radius.lg,
    padding: t.spacing.space4,
    gap: t.spacing.space2,
  },
  cardSelected: {
    borderColor: t.colors.brand.primary,
    backgroundColor: t.colors.status.success.surface,
  },
  pressed: { opacity: 0.92 },
  header: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'flex-start' as const,
  },
  titleBlock: { flex: 1 },
  title: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  tier: {
    ...textStyle(t.typography.caption),
    color: t.colors.brand.primary,
    fontWeight: '600' as const,
    marginTop: 2,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: t.colors.border.strong,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  description: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
  },
  metrics: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: t.spacing.space1,
    marginTop: t.spacing.space1,
  },
  metric: {
    backgroundColor: t.colors.bg.muted,
    borderRadius: t.radius.pill,
    paddingHorizontal: t.spacing.space2,
    paddingVertical: 2,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  cameraChip: {
    backgroundColor: t.colors.status.info.surface,
  },
  metricText: {
    ...textStyle(t.typography.caption),
    color: t.colors.text.secondary,
  },
  device: {
    ...textStyle(t.typography.caption),
    color: t.colors.text.tertiary,
    marginTop: t.spacing.space1,
  },
});
