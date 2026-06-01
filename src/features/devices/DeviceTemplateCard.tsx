import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Chip } from '@/components/ui/Chip';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { DeviceTemplate } from '@/types';

interface DeviceTemplateCardProps {
  template: DeviceTemplate;
  onPress?: () => void;
}

const BOARD_LABEL: Record<DeviceTemplate['hardware']['boardModel'], string> = {
  'rpi4-2gb': 'RPi 4 - 2 GB',
  'rpi4-4gb': 'RPi 4 - 4 GB',
  'rpi4-8gb': 'RPi 4 - 8 GB',
  rpi5: 'RPi 5',
  esp32: 'ESP32',
  custom: 'Custom',
};

/**
 * Tarjeta de plantilla. Si se pasa onPress es Pressable, si no es View
 * (asi puede vivir dentro de otro Pressable sin tragarse el tap).
 */
export function DeviceTemplateCard({ template, onPress }: DeviceTemplateCardProps) {
  const { styles, theme } = useThemedStyles(makeStyles);

  const cameraCount = template.peripherals.cameras.reduce((s, c) => s + c.count, 0);
  const sensorCount = template.peripherals.sensors.reduce((s, c) => s + c.count, 0);
  const actuatorCount = template.peripherals.actuators.reduce((s, c) => s + c.count, 0);

  const content = (
    <>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.name} numberOfLines={1}>
            {template.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {template.description}
          </Text>
        </View>
        {onPress ? (
          <Feather name="chevron-right" size={16} color={theme.colors.text.tertiary} />
        ) : null}
      </View>
      <View style={styles.chipsRow}>
        <Chip label={BOARD_LABEL[template.hardware.boardModel]} size="sm" />
        {cameraCount > 0 ? (
          <Chip label={`${cameraCount} camara${cameraCount === 1 ? '' : 's'}`} size="sm" />
        ) : null}
        {sensorCount > 0 ? (
          <Chip label={`${sensorCount} sensor${sensorCount === 1 ? '' : 'es'}`} size="sm" />
        ) : null}
        {actuatorCount > 0 ? (
          <Chip label={`${actuatorCount} actuador${actuatorCount === 1 ? '' : 'es'}`} size="sm" />
        ) : null}
        {template.isPreset ? (
          <Chip
            label="Preset"
            size="sm"
            surfaceColor={theme.colors.status.info.surface}
            textColor={theme.colors.status.info.on}
          />
        ) : (
          <Chip
            label="Personalizado"
            size="sm"
            surfaceColor={theme.colors.status.success.surface}
            textColor={theme.colors.status.success.on}
          />
        )}
      </View>
    </>
  );

  if (!onPress) {
    return <View style={styles.card}>{content}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Plantilla ${template.name}`}
      style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
    >
      {content}
    </Pressable>
  );
}

const makeStyles = (t: Theme) => ({
  card: {
    backgroundColor: t.colors.bg.surface,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border.subtle,
    padding: t.spacing.space3,
    gap: t.spacing.space2,
  },
  cardPressed: { backgroundColor: t.colors.bg.muted },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: t.spacing.space2,
  },
  titleBlock: { flex: 1 },
  name: {
    ...textStyle(t.typography.bodyEmphasis),
    color: t.colors.text.primary,
  },
  subtitle: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
    marginTop: 2,
  },
  chipsRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
});
