import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Chip } from '@/components/ui/Chip';
import { StatusChip } from '@/components/ui/StatusChip';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { Device, DeviceRole, DeviceStatus } from '@/types';
import type { StatusVariant } from '@/types/components';

interface DeviceCardProps {
  device: Device;
  /** Texto auxiliar opcional (ej: nombre de la parcela asignada). */
  assignmentLabel?: string;
  onPress?: () => void;
}

const ROLE_LABEL: Record<DeviceRole, string> = {
  camera: 'Camaras',
  sensors: 'Sensores',
  irrigation: 'Riego',
  automation: 'Automatizacion',
  backup: 'Respaldo',
  multipurpose: 'Multipurpose',
};

const ROLE_GLYPH: Record<DeviceRole, string> = {
  camera: 'C',
  sensors: 'S',
  irrigation: 'I',
  automation: 'A',
  backup: 'B',
  multipurpose: 'M',
};

const STATUS_VARIANT: Record<DeviceStatus, StatusVariant> = {
  online: 'success',
  offline: 'offline',
  provisioning: 'warning',
  error: 'danger',
};

const STATUS_LABEL: Record<DeviceStatus, string> = {
  online: 'En linea',
  offline: 'Sin conexion',
  provisioning: 'Provisionando',
  error: 'Error',
};

/**
 * Tarjeta de un Device. Renderiza Pressable si recibe `onPress`; si no,
 * renderiza un View (importante: si la card va dentro de otro Pressable,
 * el wrapper externo necesita capturar el tap, y un Pressable anidado lo
 * intercepta).
 */
export function DeviceCard({ device, assignmentLabel, onPress }: DeviceCardProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const lastSeen = device.lastSeenAt ? formatRelative(device.lastSeenAt) : null;

  const content = (
    <>
      <View style={styles.header}>
        <Text style={styles.glyph}>{ROLE_GLYPH[device.role]}</Text>
        <View style={styles.titleBlock}>
          <Text style={styles.name} numberOfLines={1}>
            {device.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {assignmentLabel ?? 'Sin asignar a parcela'}
          </Text>
        </View>
        {onPress ? (
          <Feather name="chevron-right" size={16} color={theme.colors.text.tertiary} />
        ) : null}
      </View>
      <View style={styles.chipsRow}>
        <Chip label={ROLE_LABEL[device.role]} size="sm" />
        <StatusChip
          label={STATUS_LABEL[device.status]}
          variant={STATUS_VARIANT[device.status]}
          size="sm"
        />
        {device.firmwareVersion ? (
          <Chip label={`fw ${device.firmwareVersion}`} size="sm" />
        ) : null}
        {lastSeen ? <Chip label={lastSeen} size="sm" /> : null}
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
      accessibilityLabel={`Dispositivo ${device.name}, rol ${ROLE_LABEL[device.role]}, estado ${STATUS_LABEL[device.status]}`}
      style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
    >
      {content}
    </Pressable>
  );
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diffMin = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (diffMin < 1) return 'ahora';
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `hace ${diffH} h`;
  const diffD = Math.round(diffH / 24);
  return `hace ${diffD} d`;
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
    alignItems: 'center' as const,
    gap: t.spacing.space2,
  },
  glyph: { fontSize: 22, width: 28, textAlign: 'center' as const },
  titleBlock: { flex: 1 },
  name: {
    ...textStyle(t.typography.bodyEmphasis),
    color: t.colors.text.primary,
  },
  subtitle: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
  },
  chipsRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
});
