import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import { MetricCard } from '@/features/dashboard/components/MetricCard';
import { StatusBanner } from '@/features/dashboard/components/StatusBanner';
import { FarmParcelPicker } from '@/features/dashboard/components/FarmParcelPicker';
import { GaugeRing } from '@/features/dashboard/components/charts/GaugeRing';
import { AreaLineChart } from '@/features/dashboard/components/charts/AreaLineChart';
import { ParcelHeatmap } from '@/features/dashboard/components/charts/ParcelHeatmap';
import { useDashboardData } from '@/features/dashboard/useDashboardData';
import { useDashboardSelectionStore } from '@/store/dashboardSelectionStore';
import type {
  BannerState,
  DashboardViewModel,
  GlobalCropStatus,
  TimeSeriesMetricKey,
} from '@/features/dashboard/types';

const HERO_LABELS: Record<GlobalCropStatus, { label: string; caption: string }> = {
  optimo:   { label: 'ÓPTIMO',   caption: 'Sin alertas' },
  atencion: { label: 'ATENCIÓN', caption: 'Revisar pronto' },
  critico:  { label: 'CRÍTICO',  caption: 'Acción urgente' },
};

const SERIES_TABS: { key: TimeSeriesMetricKey; label: string }[] = [
  { key: 'soil_moisture', label: 'Humedad' },
  { key: 'air_temperature', label: 'Temperatura' },
  { key: 'humidity', label: 'HR Aire' },
  { key: 'rainfall_24h', label: 'Lluvia' },
];

function bannerFor(vm: DashboardViewModel): BannerState | null {
  if (vm.connection === 'offline') {
    return {
      kind: 'offline',
      message: 'Sin conexión · Mostrando datos cacheados',
      lastSyncIso: vm.hero.updatedAtIso,
      cta: { label: 'Reintentar' },
    };
  }
  if (vm.connection === 'stale') {
    return {
      kind: 'stale',
      message: 'Datos no actualizados',
      lastSyncIso: vm.hero.updatedAtIso,
      cta: { label: 'Reintentar' },
    };
  }
  const hasCritical = vm.alerts.some((a) => a.severity === 'critical');
  if (hasCritical) {
    return { kind: 'critical', message: 'Alerta crítica activa', cta: { label: 'Atender ahora' } };
  }
  return null;
}

export interface DashboardScreenProps {
  /** Inyectable para tests; default = useDashboardData(). */
  data?: DashboardViewModel;
  /** Inyectable para tests; default = useColorScheme(). */
  modeOverride?: ThemeMode;
}

export default function DashboardScreen({ data, modeOverride }: DashboardScreenProps = {}) {
  const router = useRouter();
  const { mode: themeMode, theme } = useTheme();
  const mode: ThemeMode = modeOverride ?? themeMode;

  const { vm: liveVm, farms, parcels, hasFarms, hasParcels } = useDashboardData();
  const setFarm = useDashboardSelectionStore((s) => s.setFarm);
  const setParcel = useDashboardSelectionStore((s) => s.setParcel);

  const vm = data ?? liveVm;

  const [activeSeries, setActiveSeries] = useState<TimeSeriesMetricKey>('soil_moisture');

  const banner = useMemo(() => (vm ? bannerFor(vm) : null), [vm]);

  const metricRows = useMemo(() => {
    if (!vm) return [];
    const rows: typeof vm.metrics[] = [];
    for (let i = 0; i < vm.metrics.length; i += 2) rows.push(vm.metrics.slice(i, i + 2));
    return rows;
  }, [vm]);

  const seriesByMetric = useMemo(() => {
    const map = new Map<TimeSeriesMetricKey, DashboardViewModel['series'][number]>();
    if (!vm) return map;
    for (const s of vm.series) map.set(s.metric, s);
    return map;
  }, [vm]);

  // ---------- Empty states ----------
  if (!hasFarms) {
    return (
      <Screen
        header={<Header title="Dashboard" />}
        safeArea={['left', 'right', 'bottom']}
        testID="dashboard-screen"
      >
        <EmptyState
          title="No hay fincas registradas"
          description="Creá tu primera finca para empezar a monitorear cultivos."
          cta={{ label: 'Crear finca', onPress: () => router.push('/farms/new') }}
        />
      </Screen>
    );
  }

  if (!hasParcels || !vm) {
    return (
      <Screen
        header={<Header title="Dashboard" />}
        safeArea={['left', 'right', 'bottom']}
        testID="dashboard-screen"
      >
        <View style={{ padding: theme.spacing.space4 }}>
          <FarmParcelPicker
            farms={farms}
            parcels={parcels}
            selectedFarmId={null}
            selectedParcelId={null}
            onSelectFarm={setFarm}
            onSelectParcel={setParcel}
          />
        </View>
        <EmptyState
          title="Selecciona una finca con parcelas"
          description="Aún no hay parcelas registradas en esta finca. Agregá una parcela para ver sus datos."
          cta={{ label: 'Agregar parcela', onPress: () => router.push('/farms') }}
        />
      </Screen>
    );
  }

  const heroMeta = HERO_LABELS[vm.hero.status];
  const cropDaysLabel =
    vm.crop.daysSincePlanting === null
      ? '—'
      : vm.crop.daysSincePlanting < 0
        ? `Siembra en ${Math.abs(vm.crop.daysSincePlanting)} d`
        : `${vm.crop.daysSincePlanting} d desde siembra`;

  return (
    <Screen
      header={<Header title="Dashboard" subtitle={vm.farmName} />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="dashboard-screen"
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
        showsVerticalScrollIndicator={false}
        accessibilityLabel="Dashboard agronómico"
      >
        {/* Selector finca → parcela */}
        <FarmParcelPicker
          farms={farms}
          parcels={parcels}
          selectedFarmId={vm.farmId}
          selectedParcelId={vm.parcelId}
          onSelectFarm={setFarm}
          onSelectParcel={setParcel}
        />

        {banner && <StatusBanner state={banner} mode={mode} />}

        {/* Hero: gauge de salud + identidad del cultivo */}
        <View
          testID="dashboard-hero-card"
          style={{
            flexDirection: 'row',
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space4,
            gap: theme.spacing.space4,
          }}
        >
          <GaugeRing
            value={vm.hero.healthIndex}
            max={100}
            size={132}
            strokeWidth={12}
            label="Índice de salud"
            suffix=" /100"
            caption={heroMeta.label}
            status={
              vm.hero.status === 'critico'
                ? 'critical'
                : vm.hero.status === 'atencion'
                  ? 'warning'
                  : 'ok'
            }
          />

          <View style={{ flex: 1, justifyContent: 'space-between' }}>
            <View>
              <View style={styles.cropChip}>
                <Text
                  style={[
                    textStyle(theme.typography.title2),
                    { marginRight: 6 },
                  ]}
                >
                  {vm.crop.glyph}
                </Text>
                <Text
                  style={[
                    textStyle(theme.typography.title3),
                    { color: theme.colors.text.primary },
                  ]}
                  numberOfLines={1}
                >
                  {vm.crop.label}
                </Text>
              </View>
              {vm.crop.variety ? (
                <Text
                  style={[
                    textStyle(theme.typography.footnote),
                    { color: theme.colors.text.secondary, marginTop: 2 },
                  ]}
                  numberOfLines={1}
                >
                  {vm.crop.variety}
                </Text>
              ) : null}
            </View>

            <View style={{ marginTop: theme.spacing.space2 }}>
              <MetaRow label="Parcela" value={vm.parcelName} />
              <MetaRow label="Plantas" value={`${vm.crop.plantCount.toLocaleString('es')}`} />
              <MetaRow label="Área" value={`${vm.crop.areaHectares} ha`} />
              <MetaRow label="Ciclo" value={cropDaysLabel} />
            </View>

            <Text
              style={[
                textStyle(theme.typography.caption),
                {
                  color: theme.colors.text.tertiary,
                  marginTop: theme.spacing.space2,
                },
              ]}
            >
              {heroMeta.caption} · actualizado {relativeMinutes(vm.hero.updatedAtIso)}
            </Text>
          </View>
        </View>

        {/* Métricas KPI con sparklines */}
        <View testID="dashboard-kpi-grid" style={{ gap: theme.spacing.space3 }}>
          {metricRows.map((row, i) => (
            <View key={i} style={[styles.gridRow, { gap: theme.spacing.space3 }]}>
              {row.map((metric) => (
                <MetricCard key={metric.id} metric={metric} mode={mode} />
              ))}
              {row.length === 1 && <View style={styles.gridFiller} />}
            </View>
          ))}
        </View>

        {/* Series temporales */}
        <View
          testID="dashboard-series-card"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
            gap: theme.spacing.space2,
          }}
        >
          <View style={styles.seriesHeader}>
            <Text
              style={[
                textStyle(theme.typography.title3),
                { color: theme.colors.text.primary },
              ]}
            >
              Últimas 24 h
            </Text>
            <Text
              style={[
                textStyle(theme.typography.caption),
                { color: theme.colors.text.tertiary },
              ]}
            >
              Banda verde = ideal · línea roja = crítico
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: theme.spacing.space1 }}>
              {SERIES_TABS.map((t) => {
                const active = activeSeries === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setActiveSeries(t.key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.seriesTab,
                      {
                        borderRadius: theme.radius.pill,
                        backgroundColor: active
                          ? theme.colors.brand.primary
                          : theme.colors.bg.muted,
                        paddingHorizontal: theme.spacing.space3,
                        paddingVertical: theme.spacing.space1,
                      },
                    ]}
                    testID={`series-tab-${t.key}`}
                  >
                    <Text
                      style={[
                        textStyle(theme.typography.caption),
                        {
                          color: active
                            ? theme.colors.brand.onPrimary
                            : theme.colors.text.secondary,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {seriesByMetric.get(activeSeries) ? (
            <AreaLineChart
              series={seriesByMetric.get(activeSeries)!}
              height={180}
              testID={`area-chart-${activeSeries}`}
            />
          ) : null}
        </View>

        {/* Heatmap de la parcela */}
        <View
          testID="dashboard-heatmap-card"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
          }}
        >
          <ParcelHeatmap data={vm.heatmap} height={180} />
        </View>

        {/* Alertas de la parcela */}
        {vm.alerts.length > 0 ? (
          <View
            testID="dashboard-alerts-stack"
            style={{
              backgroundColor: theme.colors.bg.surface,
              borderRadius: theme.radius.md,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: theme.colors.border.subtle,
              padding: theme.spacing.space3,
              gap: theme.spacing.space2,
            }}
          >
            <View style={styles.alertsHeader}>
              <Text
                style={[
                  textStyle(theme.typography.title3),
                  { color: theme.colors.text.primary },
                ]}
              >
                Alertas en {vm.parcelName}
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/alerts')}
                accessibilityRole="link"
                accessibilityLabel="Ver todas las alertas"
                hitSlop={8}
              >
                <Text
                  style={[
                    textStyle(theme.typography.footnote),
                    { color: theme.colors.brand.primary, fontWeight: '600' },
                  ]}
                >
                  Ver todas →
                </Text>
              </Pressable>
            </View>
            {vm.alerts.slice(0, 3).map((a) => (
              <Pressable
                key={a.id}
                onPress={() => router.push('/(tabs)/alerts')}
                style={[
                  styles.alertRow,
                  {
                    backgroundColor:
                      a.severity === 'critical'
                        ? theme.colors.status.danger.surface
                        : theme.colors.status.warning.surface,
                    borderRadius: theme.radius.sm,
                    paddingHorizontal: theme.spacing.space3,
                    paddingVertical: theme.spacing.space2,
                  },
                ]}
                testID={`dashboard-alert-${a.id}`}
              >
                <Feather
                  name={a.severity === 'critical' ? 'alert-octagon' : 'alert-triangle'}
                  size={16}
                  color={
                    a.severity === 'critical'
                      ? theme.colors.status.danger.on
                      : theme.colors.status.warning.on
                  }
                />
                <Text
                  style={[
                    textStyle(theme.typography.body),
                    {
                      color:
                        a.severity === 'critical'
                          ? theme.colors.status.danger.on
                          : theme.colors.status.warning.on,
                      flex: 1,
                      marginLeft: 8,
                    },
                  ]}
                  numberOfLines={2}
                >
                  {a.title}
                </Text>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={
                    a.severity === 'critical'
                      ? theme.colors.status.danger.on
                      : theme.colors.status.warning.on
                  }
                />
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Recomendación */}
        {vm.recommendation && (
          <View
            testID="dashboard-recommendation"
            style={{
              backgroundColor: theme.colors.status.info.surface,
              borderRadius: theme.radius.md,
              padding: theme.spacing.space4,
              gap: theme.spacing.space2,
            }}
          >
            <Text
              style={[
                textStyle(theme.typography.title3),
                { color: theme.colors.status.info.on },
              ]}
            >
              🤖 Recomendación
            </Text>
            <Text
              style={[
                textStyle(theme.typography.body),
                { color: theme.colors.status.info.on },
              ]}
            >
              {vm.recommendation.text}
            </Text>
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.status.info.on, opacity: 0.85 },
              ]}
            >
              Confianza: {vm.recommendation.confidence} · {vm.recommendation.reason}
            </Text>
          </View>
        )}

        {/* Tareas */}
        <View
          testID="dashboard-tasks"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
          }}
        >
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.text.primary },
            ]}
          >
            📋 {vm.tasks.todayCount} tareas hoy · {vm.tasks.pendingApprovalCount} por aprobar
          </Text>
        </View>

      </ScrollView>
    </Screen>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.metaRow}>
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: theme.colors.text.tertiary, fontWeight: '600' },
        ]}
      >
        {label.toUpperCase()}
      </Text>
      <Text
        style={[
          textStyle(theme.typography.footnote),
          { color: theme.colors.text.primary, fontWeight: '500' },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function relativeMinutes(iso: string, now: number = Date.now()): string {
  const diffMin = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'hace instantes';
  if (diffMin < 60) return `hace ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  return `hace ${h} h`;
}

const styles = StyleSheet.create({
  gridRow: { flexDirection: 'row' },
  gridFiller: { flex: 1 },
  cropChip: { flexDirection: 'row', alignItems: 'center' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  seriesHeader: { flexDirection: 'column' },
  seriesTab: {},
  alertsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export const __test__ = { bannerFor, relativeMinutes };
