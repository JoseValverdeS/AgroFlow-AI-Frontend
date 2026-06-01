import { FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { paletteFor } from '@/features/parcels/cropPalette';

/**
 * Lista canónica de fincas. Se monta también desde el tab Fincas vía
 * `(tabs)/farms.tsx → export { default } from '../farms'`.
 *
 * Cada item resume la finca (nombre, ubicación, hectáreas) y muestra un
 * pequeño desglose de parcelas/cultivos para que el usuario sepa qué hay
 * dentro sin entrar.
 */
export default function FarmsListScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const farms = useFarmsStore((s) => s.farms);
  const allParcels = useParcelsStore((s) => s.parcels);

  const goToFarm = (farmId: string) => router.push(`/farms/${farmId}`);
  const goToCreate = () => router.push('/farms/new');

  return (
    <Screen
      header={
        <Header
          title="Fincas"
          subtitle={`${farms.length} ${farms.length === 1 ? 'finca registrada' : 'fincas registradas'}`}
          rightAction={
            <Pressable
              onPress={goToCreate}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Crear nueva finca"
              style={{
                backgroundColor: theme.colors.brand.primary,
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="plus" size={20} color={theme.colors.brand.onPrimary} />
            </Pressable>
          }
        />
      }
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      {farms.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState
            title="Aún no tienes fincas"
            description="Crea tu primera finca para empezar a registrar parcelas, cosechas y sensores."
            cta={{ label: 'Crear finca', onPress: goToCreate }}
          />
        </View>
      ) : (
        <FlatList
          data={farms}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: theme.spacing.space4,
            gap: theme.spacing.space3,
          }}
          ItemSeparatorComponent={() => <View style={{ height: theme.spacing.space3 }} />}
          renderItem={({ item: farm }) => {
            const parcels = allParcels.filter((p) => p.farmId === farm.id);
            const cropChips = Array.from(new Set(parcels.map((p) => p.crop))).slice(0, 4);
            const totalPlants = parcels.reduce((acc, p) => acc + p.plantCount, 0);

            return (
              <Card onPress={() => goToFarm(farm.id)} elevation="elevated">
                <View style={{ gap: theme.spacing.space2 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: theme.spacing.space2,
                    }}
                  >
                    <Text
                      style={{
                        ...textStyle(theme.typography.title3),
                        color: theme.colors.text.primary,
                        flex: 1,
                      }}
                      numberOfLines={1}
                    >
                      {farm.name}
                    </Text>
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={theme.colors.text.tertiary}
                    />
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: theme.spacing.space2,
                      alignItems: 'center',
                    }}
                  >
                    <Feather name="map-pin" size={13} color={theme.colors.text.tertiary} />
                    <Text
                      style={{
                        ...textStyle(theme.typography.footnote),
                        color: theme.colors.text.secondary,
                      }}
                      numberOfLines={1}
                    >
                      {farm.location.latitude.toFixed(3)}°, {farm.location.longitude.toFixed(3)}°
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: theme.spacing.space4,
                      marginTop: theme.spacing.space1,
                    }}
                  >
                    <Stat label="Área" value={`${farm.areaHectares} ha`} />
                    <Stat label="Parcelas" value={`${parcels.length}`} />
                    <Stat label="Plantas" value={`${totalPlants.toLocaleString('es-CR')}`} />
                  </View>
                  {cropChips.length > 0 ? (
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: theme.spacing.space1,
                        marginTop: theme.spacing.space1,
                      }}
                    >
                      {cropChips.map((c) => {
                        const p = paletteFor(c);
                        return (
                          <Chip
                            key={c}
                            label={p.label}
                            glyph={p.glyph}
                            surfaceColor={p.surface}
                            textColor={p.accent}
                          />
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              </Card>
            );
          }}
        />
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 2 }}>
      <Text
        style={{
          ...textStyle(theme.typography.caption),
          color: theme.colors.text.tertiary,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          ...textStyle(theme.typography.bodyEmphasis),
          color: theme.colors.text.primary,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
