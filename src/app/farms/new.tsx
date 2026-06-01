import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useTheme } from '@/theme/useTheme';
import { useFarmsStore } from '@/store/farmsStore';

/**
 * Pantalla para crear una finca. Form simple porque la finca solo es el
 * "contenedor" — la riqueza de datos vive a nivel de parcela.
 */
export default function NewFarmScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const createFarm = useFarmsStore((s) => s.createFarm);

  const [name, setName] = useState('');
  const [areaHectares, setAreaHectares] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Pon un nombre.';
    const ha = parseFloat(areaHectares);
    if (!Number.isFinite(ha) || ha <= 0) errs.areaHectares = 'Área > 0.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const lat = parseFloat(latitude) || 0;
    const lng = parseFloat(longitude) || 0;

    const farm = createFarm({
      ownerId: 'u_001',
      name: name.trim(),
      areaHectares: ha,
      location: { latitude: lat, longitude: lng },
    });
    router.replace(`/farms/${farm.id}`);
  };

  return (
    <Screen
      header={<Header title="Nueva finca" showBack />}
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
          placeholder="Ej. Finca El Mirador"
          value={name}
          onChangeText={setName}
          error={errors.name}
          autoCapitalize="words"
        />
        <FormField
          label="Área total"
          unit="ha"
          placeholder="0"
          keyboardType="decimal-pad"
          value={areaHectares}
          onChangeText={(t) => setAreaHectares(t.replace(',', '.'))}
          error={errors.areaHectares}
        />
        <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Latitud"
              placeholder="9.9281"
              keyboardType="decimal-pad"
              value={latitude}
              onChangeText={(t) => setLatitude(t.replace(',', '.'))}
              helper="Opcional"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Longitud"
              placeholder="-84.0907"
              keyboardType="decimal-pad"
              value={longitude}
              onChangeText={(t) => setLongitude(t.replace(',', '.'))}
              helper="Opcional"
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
          <View style={{ flex: 1 }}>
            <Button label="Cancelar" variant="secondary" onPress={() => router.back()} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Crear finca" variant="primary" onPress={submit} fullWidth />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
