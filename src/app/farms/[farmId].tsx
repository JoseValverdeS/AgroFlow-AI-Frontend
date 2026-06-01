import { useMemo } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { ParcelCard } from '@/features/parcels/ParcelCard';
import { KPISummary } from '@/features/parcels/KPISummary';
import {
  filterParcelsByFarm,
  summarizeHarvests,
} from '@/features/parcels/parcelSelectors';

/**
 * Detalle de finca: cabecera con KPIs agregados (área, parcelas, plantas,
 * ganancia acumulada del último ciclo) + lista de parcelas + FAB para
 * crear una nueva.
 *
 * Suscripción a Zustand:
 *  - Solo nos suscribimos a los arrays crudos (`parcels`, `harvests`).
 *  - Las derivaciones (filtrar por finca, sumarizar cosechas por parcela)
 *    se calculan con `useMemo`. Esto es crítico: si hiciéramos
 *    `useStore(s => s.parcelsByFarm(farmId))`, cada render generaría un
 *    array nuevo y `useSyncExternalStore` entraría en un bucle infinito
 *    ("getSnapshot should be cached / Maximum update depth").
 */
export default function FarmDetailScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { farmId } = useLocalSearchParams<{ farmId: string }>();

  const farm = useFarmsStore((s) => (farmId ? s.farmById(farmId) : undefined));
  const deleteFarm = useFarmsStore((s) => s.deleteFarm);

  // Suscripción referencial-estable a los arrays crudos.
  const allParcels = useParcelsStore((s) => s.parcels);
  const allHarvests = useParcelsStore((s) => s.harvests);

  const parcels = useMemo(
    () => (farmId ? filterParcelsByFarm(allParcels, farmId) : []),
    [allParcels, farmId],
  );

  // Mapa parcelId → resumen, calculado una sola vez por cambio en harvests/parcels.
  const summariesByParcel = useMemo(() => {
    const map = new Map<string, ReturnType<typeof summarizeHarvests>>();
    for (const p of parcels) {
      const parcelHarvests = allHarvests.filter((h) => h.parcelId === p.id);
      map.set(p.id, summarizeHarvests(parcelHarvests));
    }
    return map;
  }, [parcels, allHarvests]);

  const aggregate = useMemo(() => {
    let plants = 0;
    let netProfit = 0;
    let harvestsCount = 0;
    let area = 0;
    for (const p of parcels) {
      plants += p.plantCount;
      area += p.areaHectares;
      const sum = summariesByParcel.get(p.id);
      if (sum) {
        netProfit += sum.netProfit;
        harvestsCount += sum.harvestsCount;
      }
    }
    return { plants, netProfit, harvestsCount, area: Math.round(area * 100) / 100 };
  }, [parcels, summariesByParcel]);

  if (!farm) {
    return (
      <Screen
        header={<Header title="Finca" showBack />}
        safeArea={['left', 'right', 'bottom']}
      >
        <EmptyState
          title="Finca no encontrada"
          description="La finca solicitada no existe o fue eliminada."
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const onDeleteFarm = () => {
    Alert.alert(
      'Eliminar finca',
      `¿Eliminar "${farm.name}"? Se borrarán también sus parcelas y cosechas registradas. Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            deleteFarm(farm.id);
            router.back();
          },
        },
      ],
    );
  };

  const goCreateParcel = () => router.push(`/farms/${farm.id}/zones/new`);
  const goEditFarm = () => router.push(`/farms/${farm.id}/edit`);

  return (
    <Screen
      header={
        <Header
          title={farm.name}
          subtitle={`${parcels.length} ${parcels.length === 1 ? 'parcela' : 'parcelas'}`}
          showBack
          rightAction={
            <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
              <Pressable
                onPress={goEditFarm}
                hitSlop={12}
                accessibilityLabel="Editar finca"
                style={{ padding: 4 }}
              >
                <Feather name="edit-2" size={18} color={theme.colors.text.secondary} />
              </Pressable>
              <Pressable
                onPress={onDeleteFarm}
                hitSlop={12}
                accessibilityLabel="Eliminar finca"
                style={{ padding: 4 }}
              >
                <Feather name="trash-2" size={18} color={theme.colors.status.danger.base} />
              </Pressable>
            </View>
          }
        />
      }
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <FlatList
        data={parcels}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space3,
        }}
        ListHeaderComponent={
          <View style={{ gap: theme.spacing.space3, marginBottom: theme.spacing.space3 }}>
            <KPISummary
              columns={2}
              items={[
                { label: 'Área total', value: `${aggregate.area} ha`, hint: 'Suma de parcelas' },
                { label: 'Plantas', value: aggregate.plants.toLocaleString('es-CR') },
                {
                  label: 'Cosechas registradas',
                  value: `${aggregate.harvestsCount}`,
                  hint: 'Histórico total',
                },
                {
                  label: 'Ganancia neta',
                  value: `${aggregate.netProfit >= 0 ? '+' : '−'}$${Math.abs(aggregate.netProfit).toFixed(2)}`,
                  accent:
                    aggregate.netProfit >= 0
                      ? theme.colors.status.success.base
                      : theme.colors.status.danger.base,
                  hint: 'Acumulado',
                },
              ]}
            />
            {farm.location ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.space2,
                }}
              >
                <Feather name="map-pin" size={14} color={theme.colors.text.tertiary} />
                <Text
                  style={{
                    ...textStyle(theme.typography.footnote),
                    color: theme.colors.text.secondary,
                  }}
                >
                  {`${farm.location.latitude.toFixed(4)}°, ${farm.location.longitude.toFixed(4)}°`}
                </Text>
              </View>
            ) : null}
            <Text
              style={{
                ...textStyle(theme.typography.bodyEmphasis),
                color: theme.colors.text.primary,
                marginTop: theme.spacing.space2,
              }}
            >
              Parcelas
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const s = summariesByParcel.get(item.id);
          return (
            <ParcelCard
              parcel={item}
              summary={
                s
                  ? { netProfit: s.netProfit, harvestsCount: s.harvestsCount }
                  : undefined
              }
              onPress={() => router.push(`/farms/${farm.id}/zones/${item.id}`)}
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="Sin parcelas todavía"
            description="Agrega tu primera parcela para empezar a registrar plantas, ciclos y cosechas."
            cta={{ label: 'Crear parcela', onPress: goCreateParcel }}
          />
        }
      />

      {parcels.length > 0 ? (
        <Pressable
          onPress={goCreateParcel}
          accessibilityRole="button"
          accessibilityLabel="Crear parcela"
          style={{
            position: 'absolute',
            right: theme.spacing.space4,
            bottom: theme.spacing.space5,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: theme.colors.brand.primary,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 3 },
            elevation: 5,
          }}
        >
          <Feather name="plus" size={26} color={theme.colors.brand.onPrimary} />
        </Pressable>
      ) : null}
    </Screen>
  );
}
