import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { EmptyState } from '@/components/ui/EmptyState';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { DeviceRole, Farm, Zone } from '@/types';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useDeviceTemplatesStore } from '@/store/deviceTemplatesStore';
import { useDevicesStore } from '@/store/devicesStore';
import { DeviceTemplateCard } from '@/features/devices/DeviceTemplateCard';

const ROLES: { value: DeviceRole; label: string }[] = [
  { value: 'multipurpose', label: 'Multipurpose' },
  { value: 'sensors', label: 'Sensores' },
  { value: 'camera', label: 'Camara' },
  { value: 'irrigation', label: 'Riego' },
  { value: 'automation', label: 'Automatizacion' },
  { value: 'backup', label: 'Respaldo' },
];

/**
 * Registrar un nuevo Device. Pantalla unificada (no wizard) con todas las
 * decisiones en una sola scroll: identidad, finca, plantilla, rol y
 * parcela opcional. Soporta query params `?farmId=...&parcelId=...` para
 * pre-seleccionar contexto cuando se llega desde el ParcelForm.
 */
export default function NewDeviceScreen() {
  const router = useRouter();
  const { farmId: presetFarmId, parcelId: presetParcelId } = useLocalSearchParams<{
    farmId?: string;
    parcelId?: string;
  }>();
  const { styles, theme } = useThemedStyles(makeStyles);

  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);
  const updateParcel = useParcelsStore((s) => s.updateParcel);
  const templates = useDeviceTemplatesStore((s) => s.templates);
  const createDevice = useDevicesStore((s) => s.createDevice);

  const [name, setName] = useState('');
  const [serial, setSerial] = useState('');
  const [farmId, setFarmId] = useState<string>(presetFarmId ?? farms[0]?.id ?? '');
  const [templateId, setTemplateId] = useState<string>(templates[0]?.id ?? '');
  const [role, setRole] = useState<DeviceRole>('multipurpose');
  const [parcelId, setParcelId] = useState<string | undefined>(presetParcelId);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Parcelas de la finca seleccionada (estable via useMemo)
  const farmParcels = useMemo(
    () => parcels.filter((p) => p.farmId === farmId),
    [parcels, farmId],
  );

  if (farms.length === 0) {
    return (
      <Screen header={<Header title="Nuevo dispositivo" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="No hay fincas"
          description="Crea una finca antes de registrar dispositivos."
          cta={{ label: 'Crear finca', onPress: () => router.replace('/farms/new') }}
        />
      </Screen>
    );
  }

  const submit = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Pon un nombre.';
    if (!farmId) errs.farmId = 'Elige una finca.';
    if (!templateId) errs.templateId = 'Elige una plantilla.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const device = createDevice({
      farmId,
      parcelId: parcelId ?? undefined,
      templateId,
      role,
      name: name.trim(),
      serialNumber: serial.trim() || undefined,
      sensorIds: [],
      cameraStreamIds: [],
      actuatorIds: [],
      status: 'provisioning',
    });

    // Si se asigno a parcela, actualizar deviceIds de la parcela
    if (parcelId) {
      const parcel = parcels.find((p) => p.id === parcelId);
      if (parcel && !parcel.deviceIds.includes(device.id)) {
        updateParcel(parcelId, { deviceIds: [...parcel.deviceIds, device.id] });
      }
    }

    router.replace(`/devices/${device.id}`);
  };

  return (
    <Screen
      header={<Header title="Nuevo dispositivo" subtitle="Registrar Raspberry Pi" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <FormField
          label="Nombre del dispositivo"
          placeholder="Ej. RPi-Lote-Norte-01"
          value={name}
          onChangeText={setName}
          error={errors.name}
          autoCapitalize="none"
        />

        <FormField
          label="Serial / MAC (opcional)"
          placeholder="Ej. 10000000abcd1234"
          value={serial}
          onChangeText={setSerial}
          autoCapitalize="none"
        />

        <View style={{ gap: theme.spacing.space2 }}>
          <Text style={styles.label}>Finca</Text>
          <View style={styles.chipsRow}>
            {farms.map((f: Farm) => (
              <ChipBtn
                key={f.id}
                label={f.name}
                active={farmId === f.id}
                onPress={() => {
                  setFarmId(f.id);
                  setParcelId(undefined);
                }}
              />
            ))}
          </View>
          {errors.farmId ? <Text style={styles.error}>{errors.farmId}</Text> : null}
        </View>

        <View style={{ gap: theme.spacing.space2 }}>
          <Text style={styles.label}>Rol</Text>
          <View style={styles.chipsRow}>
            {ROLES.map((r) => (
              <ChipBtn
                key={r.value}
                label={r.label}
                active={role === r.value}
                onPress={() => setRole(r.value)}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: theme.spacing.space2 }}>
          <Text style={styles.label}>Plantilla</Text>
          {templates.map((tpl) => (
            <Pressable
              key={tpl.id}
              onPress={() => setTemplateId(tpl.id)}
              style={({ pressed }) => [
                styles.templateWrap,
                templateId === tpl.id ? styles.templateActive : null,
                pressed ? { opacity: 0.85 } : null,
              ]}
            >
              <DeviceTemplateCard template={tpl} />
            </Pressable>
          ))}
          {errors.templateId ? <Text style={styles.error}>{errors.templateId}</Text> : null}
        </View>

        <View style={{ gap: theme.spacing.space2 }}>
          <Text style={styles.label}>Asignar a parcela (opcional)</Text>
          <View style={styles.chipsRow}>
            <ChipBtn
              label="Sin asignar"
              active={!parcelId}
              onPress={() => setParcelId(undefined)}
            />
            {farmParcels.map((p: Zone) => (
              <ChipBtn
                key={p.id}
                label={p.name}
                active={parcelId === p.id}
                onPress={() => setParcelId(p.id)}
              />
            ))}
          </View>
          {farmParcels.length === 0 ? (
            <Text style={styles.hint}>La finca seleccionada no tiene parcelas todavia.</Text>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: theme.spacing.space2, marginTop: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <Button label="Cancelar" variant="secondary" onPress={() => router.back()} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Registrar" variant="primary" onPress={submit} fullWidth />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

interface ChipBtnProps {
  label: string;
  active: boolean;
  onPress: () => void;
}

function ChipBtn({ label, active, onPress }: ChipBtnProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chipBtn,
        active ? { backgroundColor: theme.colors.brand.primary } : null,
        pressed ? { opacity: 0.85 } : null,
      ]}
    >
      <Text
        style={{
          ...textStyle(theme.typography.footnote),
          color: active ? theme.colors.brand.onPrimary : theme.colors.text.primary,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const makeStyles = (t: Theme) => ({
  label: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
    fontWeight: '600' as const,
  },
  chipsRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: t.spacing.space3,
    paddingVertical: t.spacing.space1 + 2,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.bg.muted,
  },
  templateWrap: {
    borderRadius: t.radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  templateActive: { borderColor: t.colors.brand.primary },
  error: {
    ...textStyle(t.typography.footnote),
    color: t.colors.status.danger.base,
  },
  hint: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
    fontStyle: 'italic' as const,
  },
});
