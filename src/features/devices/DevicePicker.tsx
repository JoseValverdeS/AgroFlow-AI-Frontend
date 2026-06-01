import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { Device } from '@/types';
import { useDevicesStore, selectDevicesByFarmId } from '@/store/devicesStore';
import { DeviceCard } from './DeviceCard';

interface DevicePickerProps {
  farmId: string;
  /** ID de la parcela actual (para filtrar devices ya asignados a otras). */
  currentParcelId?: string;
  selectedIds: string[];
  onChange: (deviceIds: string[]) => void;
}

/**
 * Selector multi-select de Devices para asignar a una parcela. Lista los
 * dispositivos de la finca filtrando los ya asignados a OTRA parcela. Los
 * ya asignados a la parcela actual aparecen seleccionados por defecto.
 *
 * Tap sobre una card alterna seleccion. Boton "Registrar nuevo" navega
 * al wizard con farmId precargado (parcelId se asigna luego desde aqui).
 */
export function DevicePicker({
  farmId,
  currentParcelId,
  selectedIds,
  onChange,
}: DevicePickerProps) {
  const router = useRouter();
  const { styles, theme } = useThemedStyles(makeStyles);
  const devices = useDevicesStore((s) => s.devices);

  const available = useMemo(() => {
    const farmDevices = selectDevicesByFarmId(devices, farmId);
    // Disponibles: sin asignar O asignados a la parcela actual
    return farmDevices.filter(
      (d) => !d.parcelId || d.parcelId === currentParcelId,
    );
  }, [devices, farmId, currentParcelId]);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <View style={{ gap: theme.spacing.space2 }}>
      {available.length === 0 ? (
        <Text style={styles.empty}>
          No hay dispositivos disponibles en esta finca. Registra uno nuevo.
        </Text>
      ) : (
        available.map((dev: Device) => {
          const selected = selectedIds.includes(dev.id);
          return (
            <Pressable
              key={dev.id}
              onPress={() => toggle(dev.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              style={[
                styles.wrap,
                selected ? styles.wrapSelected : null,
              ]}
            >
              <DeviceCard device={dev} />
              <View style={[styles.check, selected ? styles.checkActive : null]}>
                {selected ? (
                  <Feather name="check" size={14} color={theme.colors.brand.onPrimary} />
                ) : null}
              </View>
            </Pressable>
          );
        })
      )}
      <Pressable
        onPress={() =>
          router.push(`/devices/new?farmId=${farmId}${currentParcelId ? `&parcelId=${currentParcelId}` : ''}` as never)
        }
        style={({ pressed }) => [
          styles.addBtn,
          pressed ? { opacity: 0.85 } : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Registrar nuevo dispositivo"
      >
        <Feather name="plus" size={16} color={theme.colors.brand.primary} />
        <Text style={styles.addBtnText}>Registrar nuevo dispositivo</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  wrap: {
    borderRadius: t.radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative' as const,
  },
  wrapSelected: { borderColor: t.colors.brand.primary },
  check: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: t.colors.border.subtle,
    backgroundColor: t.colors.bg.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkActive: {
    backgroundColor: t.colors.brand.primary,
    borderColor: t.colors.brand.primary,
  },
  empty: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
    fontStyle: 'italic' as const,
    textAlign: 'center' as const,
    padding: t.spacing.space2,
  },
  addBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingVertical: t.spacing.space2,
    borderRadius: t.radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed' as const,
    borderColor: t.colors.brand.primary,
  },
  addBtnText: {
    ...textStyle(t.typography.footnote),
    color: t.colors.brand.primary,
    fontWeight: '600' as const,
  },
});
