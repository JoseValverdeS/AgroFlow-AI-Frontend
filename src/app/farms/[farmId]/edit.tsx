import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useTheme } from '@/theme/useTheme';
import { useFarmsStore } from '@/store/farmsStore';

/**
 * Editar finca existente. Misma forma que crear, pero precarga datos y
 * llama a updateFarm en lugar de createFarm.
 */
export default function EditFarmScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { farmId } = useLocalSearchParams<{ farmId: string }>();
  const farm = useFarmsStore((s) => (farmId ? s.farmById(farmId) : undefined));
  const updateFarm = useFarmsStore((s) => s.updateFarm);

  const [name, setName] = useState(farm?.name ?? '');
  const [areaHectares, setAreaHectares] = useState(farm ? String(farm.areaHectares) : '');
  const [latitude, setLatitude] = useState(farm ? String(farm.location.latitude) : '');
  const [longitude, setLongitude] = useState(farm ? String(farm.location.longitude) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!farm) {
    return (
      <Screen header={<Header title="Editar finca" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Finca no encontrada"
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const submit = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Pon un nombre.';
    const ha = parseFloat(areaHectares);
    if (!Number.isFinite(ha) || ha <= 0) errs.areaHectares = 'Área > 0.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    updateFarm(farm.id, {
      name: name.trim(),
      areaHectares: ha,
      location: {
        latitude: parseFloat(latitude) || 0,
        longitude: parseFloat(longitude) || 0,
      },
    });
    router.back();
  };

  return (
    <Screen
      header={<Header title="Editar finca" subtitle={farm.name} showBack />}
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
          label="Nombre de la finca"
          value={name}
          onChangeText={setName}
          error={errors.name}
          autoCapitalize="words"
        />
        <FormField
          label="Área total"
          unit="ha"
          keyboardType="decimal-pad"
          value={areaHectares}
          onChangeText={(t) => setAreaHectares(t.replace(',', '.'))}
          error={errors.areaHectares}
        />
        <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Latitud"
              keyboardType="decimal-pad"
              value={latitude}
              onChangeText={(t) => setLatitude(t.replace(',', '.'))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Longitud"
              keyboardType="decimal-pad"
              value={longitude}
              onChangeText={(t) => setLongitude(t.replace(',', '.'))}
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
          <View style={{ flex: 1 }}>
            <Button label="Cancelar" variant="secondary" onPress={() => router.back()} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Guardar cambios" variant="primary" onPress={submit} fullWidth />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
