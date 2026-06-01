import { useMemo } from 'react';
import { Alert, Dimensions, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useParcelsStore } from '@/store/parcelsStore';
import type { ParcelStatus } from '@/types';
import { ParcelMapSVG } from '@/features/parcels/ParcelMapSVG';
import { KPISummary } from '@/features/parcels/KPISummary';
import { HarvestRow } from '@/features/parcels/HarvestRow';
import { paletteFor } from '@/features/parcels/cropPalette';
import {
  areaHectares,
  daysSincePlanting,
  inferredDimensions,
  plantDensity,
} from '@/features/parcels/parcelMath';
import {
  filterCyclesByParcel,
  filterHarvestsByParcel,
  findActiveCycle,
  summarizeHarvests,
} from '@/features/parcels/parcelSelectors';

/**
 * Detalle completo de una parcela. Estructura visual:
 *   1. Hero: SVG vectorial a tamaño grande con dimensiones reales
 *   2. Chips: cultivo, variedad, estado
 *   3. KPIs (3x2): área, plantas, densidad, días de cultivo, producción, ganancia
 *   4. Ciclo activo (card con barra de progreso temporal y CTA cerrar ciclo)
 *   5. Perfil de sensores aplicado (con CTA cambiar)
 *   6. Historial de cosechas (lista densa con totales acumulados)
 *   7. Notas
 */
export default function ParcelDetailScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { farmId, zoneId } = useLocalSearchParams<{ farmId: string; zoneId: string }>();

  // Suscripción a datos crudos (referencialmente estables) y derivación con
  // useMemo. Si pusiéramos `s.cyclesByParcel(zoneId)` o `s.summaryForParcel`
  // como selectores, useSyncExternalStore vería un objeto/array nuevo en
  // cada render → "getSnapshot should be cached / Maximum update depth".
  const parcel = useParcelsStore((s) => (zoneId ? s.parcelById(zoneId) : undefined));
  const profile = useParcelsStore((s) => s.profileById(parcel?.sensorProfileId));
  const allCycles = useParcelsStore((s) => s.cycles);
  const allHarvests = useParcelsStore((s) => s.harvests);
  const deleteParcel = useParcelsStore((s) => s.deleteParcel);
  const closeCycle = useParcelsStore((s) => s.closeCycle);

  const cycles = useMemo(
    () => (zoneId ? filterCyclesByParcel(allCycles, zoneId) : []),
    [allCycles, zoneId],
  );
  const activeCycle = useMemo(
    () => (zoneId ? findActiveCycle(allCycles, zoneId) : undefined),
    [allCycles, zoneId],
  );
  const harvests = useMemo(
    () => (zoneId ? filterHarvestsByParcel(allHarvests, zoneId) : []),
    [allHarvests, zoneId],
  );
  const summary = useMemo(() => summarizeHarvests(harvests), [harvests]);

  const screenWidth = Dimensions.get('window').width;
  const svgSize = Math.min(screenWidth - 32, 360);

  const dims = useMemo(
    () => parcel?.dimensions ?? (parcel ? inferredDimensions(parcel) : null),
    [parcel],
  );

  if (!parcel || !dims) {
    return (
      <Screen
        header={<Header title="Parcela" showBack />}
        safeArea={['left', 'right', 'bottom']}
      >
        <EmptyState
          title="Parcela no encontrada"
          description="No se pudo cargar esta parcela."
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const palette = paletteFor(parcel.crop);
  const ha = areaHectares(parcel);
  const density = plantDensity(parcel);
  const days = daysSincePlanting(parcel);

  const onDelete = () => {
    Alert.alert(
      'Eliminar parcela',
      `¿Eliminar "${parcel.name}"? Se borrarán también sus ciclos y cosechas. Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            deleteParcel(parcel.id);
            router.back();
          },
        },
      ],
    );
  };

  const onCloseCycle = () => {
    if (!activeCycle) return;
    Alert.alert(
      'Cerrar ciclo',
      `¿Cerrar el ciclo "${activeCycle.label}"? Quedará archivado y podrás iniciar uno nuevo.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar ciclo', onPress: () => closeCycle(activeCycle.id) },
      ],
    );
  };

  return (
    <Screen
      header={
        <Header
          title={parcel.name}
          subtitle={parcel.cropVariety ?? palette.label}
          showBack
          rightAction={
            <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
              <Pressable
                onPress={() => router.push(`/farms/${farmId}/zones/${parcel.id}/edit`)}
                hitSlop={12}
                accessibilityLabel="Editar parcela"
                style={{ padding: 4 }}
              >
                <Feather name="edit-2" size={18} color={theme.colors.text.secondary} />
              </Pressable>
              <Pressable
                onPress={onDelete}
                hitSlop={12}
                accessibilityLabel="Eliminar parcela"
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
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
      >
        {/* 1. HERO SVG */}
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.lg,
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
            alignItems: 'center',
            gap: theme.spacing.space2,
          }}
        >
          <ParcelMapSVG
            dimensions={dims}
            crop={parcel.crop}
            plantCount={parcel.plantCount}
            size={svgSize}
          />
          <Text
            style={{
              ...textStyle(theme.typography.caption),
              color: theme.colors.text.tertiary,
              textAlign: 'center',
            }}
          >
            Vista a escala · {dims.widthMeters} × {dims.lengthMeters} m
          </Text>
        </View>

        {/* 2. CHIPS */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>
          <Chip
            label={parcel.cropVariety ?? palette.label}
            glyph={palette.glyph}
            surfaceColor={palette.surface}
            textColor={palette.accent}
            size="md"
          />
          <Chip
            label={STATUS_LABEL[parcel.status]}
            surfaceColor={theme.colors.status[STATUS_TONE[parcel.status]].surface}
            textColor={theme.colors.status[STATUS_TONE[parcel.status]].on}
            size="md"
          />
          {days != null ? (
            <Chip
              label={`${days} días desde siembra`}
              size="md"
            />
          ) : null}
        </View>

        {/* 3. KPIs */}
        <Section title="Indicadores">
          <KPISummary
            columns={2}
            items={[
              { label: 'Área', value: `${ha} ha`, hint: `${dims.widthMeters * dims.lengthMeters} m²` },
              { label: 'Plantas', value: parcel.plantCount.toLocaleString('es-CR'), hint: `${density} plt/m²` },
              {
                label: 'Producción',
                value: `${summary.totalQuantity}`,
                hint: `${summary.unit} · ${summary.harvestsCount} cosechas`,
              },
              {
                label: 'Ganancia',
                value: `${summary.netProfit >= 0 ? '+' : '−'}$${Math.abs(summary.netProfit).toFixed(2)}`,
                accent:
                  summary.netProfit >= 0
                    ? theme.colors.status.success.base
                    : theme.colors.status.danger.base,
                hint: `Ingresos $${summary.grossRevenue.toFixed(2)}`,
              },
              {
                label: 'Costo total',
                value: `$${summary.totalCost.toFixed(2)}`,
                hint: 'Suma de costos de cosechas',
              },
              {
                label: 'Calidad media',
                value:
                  summary.averageQuality != null ? summary.averageQuality.toFixed(1) : '—',
                hint: summary.averageQuality != null ? 'Escala 1 a 5' : 'Sin datos',
              },
            ]}
          />
        </Section>

        {/* 4. CICLO */}
        <Section title="Ciclo de cosecha">
          {activeCycle ? (
            <View
              style={{
                backgroundColor: theme.colors.bg.surface,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.brand.primary,
                padding: theme.spacing.space4,
                gap: theme.spacing.space2,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ ...textStyle(theme.typography.title3), color: theme.colors.text.primary }}>
                  {activeCycle.label}
                </Text>
                <Chip
                  label="Activo"
                  surfaceColor={theme.colors.status.success.surface}
                  textColor={theme.colors.status.success.on}
                />
              </View>
              <CycleProgress
                startedAt={activeCycle.startedAt}
                expectedEndAt={activeCycle.expectedEndAt}
              />
              <View style={{ flexDirection: 'row', gap: theme.spacing.space2, marginTop: theme.spacing.space2 }}>
                <Button
                  label="Registrar cosecha"
                  variant="primary"
                  size="sm"
                  onPress={() =>
                    router.push(`/farms/${farmId}/zones/${parcel.id}/harvests/new`)
                  }
                />
                <Button
                  label="Cerrar ciclo"
                  variant="secondary"
                  size="sm"
                  onPress={onCloseCycle}
                />
              </View>
            </View>
          ) : (
            <View
              style={{
                backgroundColor: theme.colors.bg.surface,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                padding: theme.spacing.space4,
                gap: theme.spacing.space2,
              }}
            >
              <Text style={{ ...textStyle(theme.typography.body), color: theme.colors.text.secondary }}>
                No hay ciclo activo. {cycles.length > 0 ? `Último: ${cycles[0]?.label}.` : ''}
              </Text>
              <Button
                label="Iniciar nuevo ciclo"
                variant="primary"
                size="sm"
                onPress={() =>
                  router.push(`/farms/${farmId}/zones/${parcel.id}/cycles/new`)
                }
              />
            </View>
          )}
          {cycles.length > 1 ? (
            <View style={{ gap: theme.spacing.space1, marginTop: theme.spacing.space2 }}>
              <Text
                style={{
                  ...textStyle(theme.typography.footnote),
                  color: theme.colors.text.secondary,
                }}
              >
                Historial de ciclos ({cycles.length})
              </Text>
              {cycles.slice(activeCycle ? 1 : 0).slice(0, 3).map((c) => (
                <View
                  key={c.id}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingVertical: theme.spacing.space1,
                  }}
                >
                  <Text style={{ ...textStyle(theme.typography.footnote), color: theme.colors.text.primary }}>
                    {c.label}
                  </Text>
                  <Text style={{ ...textStyle(theme.typography.caption), color: theme.colors.text.tertiary }}>
                    {c.status === 'closed' ? 'Cerrado' : c.status === 'aborted' ? 'Abortado' : 'Activo'}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Section>

        {/* 5. PERFIL DE SENSORES */}
        <Section title="Configuración de sensores">
          {profile ? (
            <View
              style={{
                backgroundColor: theme.colors.bg.surface,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                padding: theme.spacing.space4,
                gap: theme.spacing.space2,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ ...textStyle(theme.typography.title3), color: theme.colors.text.primary }}>
                  {profile.name}
                </Text>
                <Pressable
                  onPress={() => router.push(`/farms/${farmId}/zones/${parcel.id}/edit`)}
                  hitSlop={8}
                >
                  <Text
                    style={{
                      ...textStyle(theme.typography.footnote),
                      color: theme.colors.brand.primary,
                      fontWeight: '600',
                    }}
                  >
                    Cambiar
                  </Text>
                </Pressable>
              </View>
              <Text style={{ ...textStyle(theme.typography.footnote), color: theme.colors.text.secondary }}>
                {profile.description}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                {profile.channels.map((c) => (
                  <Chip key={c.metric} label={metricShortLabel(c.metric)} />
                ))}
                {profile.includesCamera ? (
                  <Chip
                    label="Cámara"
                    surfaceColor={theme.colors.status.info.surface}
                    textColor={theme.colors.status.info.on}
                  />
                ) : null}
              </View>
              {profile.recommendedDevice ? (
                <Text
                  style={{ ...textStyle(theme.typography.caption), color: theme.colors.text.tertiary }}
                >
                  📡 {profile.recommendedDevice}
                </Text>
              ) : null}
            </View>
          ) : (
            <View
              style={{
                backgroundColor: theme.colors.bg.surface,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                padding: theme.spacing.space4,
                gap: theme.spacing.space2,
              }}
            >
              <Text style={{ ...textStyle(theme.typography.body), color: theme.colors.text.secondary }}>
                Sin perfil de sensor asignado.
              </Text>
              <Button
                label="Asignar perfil"
                variant="primary"
                size="sm"
                onPress={() => router.push(`/farms/${farmId}/zones/${parcel.id}/edit`)}
              />
            </View>
          )}
        </Section>

        {/* 6. HISTORIAL DE COSECHAS */}
        <Section
          title="Historial de cosechas"
          right={
            activeCycle ? (
              <Pressable
                onPress={() => router.push(`/farms/${farmId}/zones/${parcel.id}/harvests/new`)}
              >
                <Text
                  style={{
                    ...textStyle(theme.typography.footnote),
                    color: theme.colors.brand.primary,
                    fontWeight: '600',
                  }}
                >
                  + Registrar
                </Text>
              </Pressable>
            ) : null
          }
        >
          {harvests.length === 0 ? (
            <Text
              style={{
                ...textStyle(theme.typography.body),
                color: theme.colors.text.secondary,
                paddingVertical: theme.spacing.space3,
              }}
            >
              Aún no se han registrado cosechas en esta parcela.
            </Text>
          ) : (
            <View
              style={{
                backgroundColor: theme.colors.bg.surface,
                borderRadius: theme.radius.lg,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                overflow: 'hidden',
              }}
            >
              {harvests.map((h) => (
                <HarvestRow key={h.id} harvest={h} />
              ))}
            </View>
          )}
        </Section>

        {/* 7. NOTAS */}
        {parcel.notes ? (
          <Section title="Notas">
            <Text
              style={{
                ...textStyle(theme.typography.body),
                color: theme.colors.text.secondary,
                lineHeight: 22,
              }}
            >
              {parcel.notes}
            </Text>
          </Section>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Section({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: theme.spacing.space2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text
          style={{
            ...textStyle(theme.typography.bodyEmphasis),
            color: theme.colors.text.primary,
          }}
        >
          {title}
        </Text>
        {right}
      </View>
      {children}
    </View>
  );
}

function CycleProgress({
  startedAt,
  expectedEndAt,
}: {
  startedAt: string;
  expectedEndAt?: string;
}) {
  const { theme } = useTheme();
  const start = +new Date(startedAt);
  const end = expectedEndAt ? +new Date(expectedEndAt) : start + 90 * 86_400_000;
  const now = Date.now();
  const total = Math.max(1, end - start);
  const elapsed = Math.max(0, Math.min(total, now - start));
  const ratio = elapsed / total;

  const startStr = new Date(startedAt).toLocaleDateString('es-CR', { day: '2-digit', month: 'short' });
  const endStr = expectedEndAt
    ? new Date(expectedEndAt).toLocaleDateString('es-CR', { day: '2-digit', month: 'short' })
    : '—';

  return (
    <View>
      <View
        style={{
          height: 8,
          backgroundColor: theme.colors.bg.muted,
          borderRadius: 4,
          overflow: 'hidden',
          marginTop: 4,
        }}
      >
        <View
          style={{
            width: `${ratio * 100}%`,
            backgroundColor: theme.colors.brand.primary,
            height: '100%',
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={{ ...textStyle(theme.typography.caption), color: theme.colors.text.tertiary }}>
          {`Inicio ${startStr}`}
        </Text>
        <Text style={{ ...textStyle(theme.typography.caption), color: theme.colors.text.tertiary }}>
          {`Estimado ${endStr}`}
        </Text>
      </View>
    </View>
  );
}

const STATUS_LABEL: Record<ParcelStatus, string> = {
  planning: 'Planificación',
  growing: 'En crecimiento',
  harvesting: 'En cosecha',
  fallow: 'En descanso',
};

const STATUS_TONE: Record<ParcelStatus, 'success' | 'warning' | 'info' | 'offline'> = {
  planning: 'info',
  growing: 'success',
  harvesting: 'warning',
  fallow: 'offline',
};

function metricShortLabel(metric: string): string {
  switch (metric) {
    case 'soil_moisture': return 'Humedad suelo';
    case 'soil_temperature': return 'Temp. suelo';
    case 'air_temperature': return 'Temp. aire';
    case 'humidity': return 'Humedad rel.';
    case 'ph': return 'pH';
    case 'ec': return 'EC';
    default: return metric;
  }
}
