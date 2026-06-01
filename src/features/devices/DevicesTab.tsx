import { useMemo } from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import { useDevicesStore } from '@/store/devicesStore';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { DeviceCard } from './DeviceCard';

interface DevicesTabProps {
  /** Si esta seteada, filtra los devices a esta finca. */
  selectedFarmId?: string | null;
  /** Si esta seteada, ademas filtra a esta parcela (todos los demas se ocultan). */
  selectedParcelId?: string | null;
}

/**
 * Pestaña "Dispositivos". Filtra por la finca/parcela seleccionada en el
 * FarmParcelPicker (compartido con Dashboard y Controles). Si la parcela
 * esta seleccionada, lista solo los devices de esa parcela. Si no hay
 * seleccion, muestra todo agrupado por finca.
 */
export function DevicesTab({ selectedFarmId, selectedParcelId }: DevicesTabProps) {
  const router = useRouter();
  const { styles, theme } = useThemedStyles(makeStyles);

  const devices = useDevicesStore((s) => s.devices);
  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);

  const parcelLabel = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of parcels) map.set(p.id, p.name);
    return (parcelId?: string) => (parcelId ? map.get(parcelId) : undefined);
  }, [parcels]);

  // Modo "filtrado por parcela": lista plana solo con esa parcela
  const parcelFiltered = useMemo(() => {
    if (!selectedParcelId) return null;
    return devices.filter((d) => d.parcelId === selectedParcelId);
  }, [devices, selectedParcelId]);

  // Modo "filtrado por finca": agrupa por finca pero solo la seleccionada
  const grouped = useMemo(() => {
    const visible = selectedFarmId ? farms.filter((f) => f.id === selectedFarmId) : farms;
    return visible.map((farm) => ({
      farm,
      devices: devices.filter((d) => d.farmId === farm.id),
    }));
  }, [devices, farms, selectedFarmId]);

  if (devices.length === 0) {
    return (
      <EmptyState
        title="Aun no hay dispositivos registrados"
        description="Registra tu primer Raspberry Pi para empezar a monitorear sensores y controlar actuadores."
        cta={{
          label: 'Registrar dispositivo',
          onPress: () => router.push('/devices/new' as never),
        }}
      />
    );
  }

  // Vista por parcela (filtro mas estricto)
  if (parcelFiltered) {
    const parcel = parcels.find((p) => p.id === selectedParcelId);
    return (
      <View style={{ gap: theme.spacing.space2 }}>
        <Text style={styles.sectionTitle}>{parcel?.name ?? 'Parcela'}</Text>
        {parcelFiltered.length === 0 ? (
          <Text style={styles.emptyHint}>
            Esta parcela no tiene dispositivos vinculados todavia.
          </Text>
        ) : (
          parcelFiltered.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              assignmentLabel={parcel ? `Parcela: ${parcel.name}` : undefined}
              onPress={() => router.push(`/devices/${device.id}` as never)}
            />
          ))
        )}
        <Button
          label="+ Registrar dispositivo"
          variant="secondary"
          onPress={() =>
            router.push(
              `/devices/new?farmId=${parcel?.farmId ?? ''}&parcelId=${selectedParcelId}` as never,
            )
          }
        />
      </View>
    );
  }

  // Vista por finca (puede ser una sola finca o todas)
  return (
    <View style={{ gap: theme.spacing.space4 }}>
      {grouped.map(({ farm, devices: farmDevices }) => (
        <View key={farm.id} style={{ gap: theme.spacing.space2 }}>
          <Text style={styles.sectionTitle}>{farm.name}</Text>
          {farmDevices.length === 0 ? (
            <Text style={styles.emptyHint}>Sin dispositivos en esta finca.</Text>
          ) : (
            farmDevices.map((device) => {
              const parcelName = parcelLabel(device.parcelId);
              return (
                <DeviceCard
                  key={device.id}
                  device={device}
                  assignmentLabel={parcelName ? `Parcela: ${parcelName}` : undefined}
                  onPress={() => router.push(`/devices/${device.id}` as never)}
                />
              );
            })
          )}
        </View>
      ))}

      <Button
        label="+ Registrar dispositivo"
        variant="secondary"
        onPress={() =>
          router.push(
            selectedFarmId ? `/devices/new?farmId=${selectedFarmId}` : '/devices/new' as never,
          )
        }
      />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  sectionTitle: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  emptyHint: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
    fontStyle: 'italic' as const,
  },
});
