import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { StatusChip } from '@/components/ui/StatusChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { Device, DeviceRole, DeviceStatus } from '@/types';
import type { StatusVariant } from '@/types/components';
import { useDevicesStore } from '@/store/devicesStore';
import { useDeviceTemplatesStore } from '@/store/deviceTemplatesStore';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';

const ROLE_LABEL: Record<DeviceRole, string> = {
  camera: 'Camaras',
  sensors: 'Sensores',
  irrigation: 'Riego',
  automation: 'Automatizacion',
  backup: 'Respaldo',
  multipurpose: 'Multipurpose',
};

const STATUS_LABEL: Record<DeviceStatus, string> = {
  online: 'En linea',
  offline: 'Sin conexion',
  provisioning: 'Provisionando',
  error: 'Error',
};

const STATUS_VARIANT: Record<DeviceStatus, StatusVariant> = {
  online: 'success',
  offline: 'offline',
  provisioning: 'warning',
  error: 'danger',
};

/**
 * Detalle de un Device. Muestra identidad, estado, plantilla aplicada,
 * parcela asignada (con accion para cambiar) y resumen de perifericos.
 * Incluye accion de eliminar con confirmacion.
 */
export default function DeviceDetailScreen() {
  const router = useRouter();
  const { deviceId } = useLocalSearchParams<{ deviceId: string }>();
  const { styles, theme } = useThemedStyles(makeStyles);

  const devices = useDevicesStore((s) => s.devices);
  const deleteDevice = useDevicesStore((s) => s.deleteDevice);
  const assignToParcel = useDevicesStore((s) => s.assignToParcel);
  const templates = useDeviceTemplatesStore((s) => s.templates);
  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);
  const updateParcel = useParcelsStore((s) => s.updateParcel);

  const device = useMemo(
    () => devices.find((d) => d.id === deviceId),
    [devices, deviceId],
  );

  const template = useMemo(
    () => (device ? templates.find((t) => t.id === device.templateId) : undefined),
    [templates, device],
  );

  const farm = useMemo(
    () => (device ? farms.find((f) => f.id === device.farmId) : undefined),
    [farms, device],
  );

  const parcel = useMemo(
    () => (device?.parcelId ? parcels.find((p) => p.id === device.parcelId) : undefined),
    [parcels, device],
  );

  if (!device) {
    return (
      <Screen header={<Header title="Dispositivo" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Dispositivo no encontrado"
          description="Puede que haya sido eliminado."
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const handleDelete = () => {
    Alert.alert(
      'Eliminar dispositivo',
      `Vas a eliminar ${device.name}. Esta accion no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            // Quitar de la parcela si estaba asignado
            if (parcel) {
              updateParcel(parcel.id, {
                deviceIds: parcel.deviceIds.filter((id) => id !== device.id),
              });
            }
            deleteDevice(device.id);
            router.back();
          },
        },
      ],
    );
  };

  const handleUnassign = () => {
    if (!parcel) return;
    updateParcel(parcel.id, {
      deviceIds: parcel.deviceIds.filter((id) => id !== device.id),
    });
    assignToParcel(device.id, undefined);
  };

  return (
    <Screen
      header={<Header title={device.name} subtitle={ROLE_LABEL[device.role]} showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
      >
        {/* Estado y status chip */}
        <Section title="Estado">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <StatusChip
              label={STATUS_LABEL[device.status]}
              variant={STATUS_VARIANT[device.status]}
              size="md"
            />
            <Chip label={ROLE_LABEL[device.role]} size="md" />
            {device.firmwareVersion ? (
              <Chip label={`fw ${device.firmwareVersion}`} size="md" />
            ) : null}
          </View>
          {device.lastSeenAt ? (
            <Text style={styles.metaText}>
              Ultima sincronizacion: {new Date(device.lastSeenAt).toLocaleString()}
            </Text>
          ) : null}
        </Section>

        {/* Identidad */}
        <Section title="Identidad">
          <Row label="ID" value={device.id} />
          {device.serialNumber ? <Row label="Serial" value={device.serialNumber} /> : null}
          {device.macAddress ? <Row label="MAC" value={device.macAddress} /> : null}
          {device.mqttClientId ? (
            <Row label="MQTT client" value={device.mqttClientId} />
          ) : null}
        </Section>

        {/* Asignacion */}
        <Section title="Asignacion">
          <Row label="Finca" value={farm?.name ?? '—'} />
          <Row label="Parcela" value={parcel?.name ?? 'Sin asignar'} />
          {parcel ? (
            <Pressable onPress={handleUnassign} style={styles.linkBtn}>
              <Feather name="x-circle" size={14} color={theme.colors.brand.primary} />
              <Text style={styles.linkText}>Desvincular de parcela</Text>
            </Pressable>
          ) : null}
        </Section>

        {/* Plantilla */}
        <Section title="Plantilla aplicada">
          {template ? (
            <Pressable
              onPress={() => router.push(`/devices/templates/${template.id}` as never)}
              style={styles.linkBtn}
            >
              <Feather name="layers" size={14} color={theme.colors.brand.primary} />
              <Text style={styles.linkText}>{template.name}</Text>
            </Pressable>
          ) : (
            <Text style={styles.metaText}>Plantilla no disponible.</Text>
          )}
        </Section>

        {/* Perifericos cableados */}
        <Section title="Perifericos">
          <Row label="Sensores" value={`${device.sensorIds.length} cableado${device.sensorIds.length === 1 ? '' : 's'}`} />
          <Row label="Camaras" value={`${device.cameraStreamIds.length} stream${device.cameraStreamIds.length === 1 ? '' : 's'}`} />
          <Row label="Actuadores" value={`${device.actuatorIds.length} controlado${device.actuatorIds.length === 1 ? '' : 's'}`} />
        </Section>

        {device.notes ? (
          <Section title="Notas">
            <Text style={styles.metaText}>{device.notes}</Text>
          </Section>
        ) : null}

        <Button
          label="Eliminar dispositivo"
          variant="destructive"
          onPress={handleDelete}
          fullWidth
        />
      </ScrollView>
    </Screen>
  );
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

function Section({ title, children }: SectionProps) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label.toUpperCase()}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  section: {
    backgroundColor: t.colors.bg.surface,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border.subtle,
    padding: t.spacing.space3,
    gap: t.spacing.space2,
  },
  sectionTitle: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  row: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingVertical: 4,
  },
  rowLabel: {
    ...textStyle(t.typography.caption),
    color: t.colors.text.tertiary,
    fontWeight: '600' as const,
  },
  rowValue: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.primary,
    fontWeight: '500' as const,
  },
  metaText: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
  },
  linkBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    alignSelf: 'flex-start' as const,
  },
  linkText: {
    ...textStyle(t.typography.footnote),
    color: t.colors.brand.primary,
    fontWeight: '600' as const,
  },
});
