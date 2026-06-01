import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useAlertsStore } from '@/store/alertsStore';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useDashboardSelectionStore } from '@/store/dashboardSelectionStore';
import { FarmParcelPicker } from '@/features/dashboard/components/FarmParcelPicker';
import {
  applyFilters,
  groupAlertsByFarmParcel,
  selectAcknowledged,
  selectActive,
  selectHistory,
  severityCounts,
} from '@/features/alerts/alertSelectors';
import { AlertItem } from '@/features/alerts/AlertItem';
import { useAlertSimulator } from '@/features/alerts/useAlertSimulator';
import { cropDisplayLabel, cropTypeGlyph } from '@/features/dashboard/cropLabels';
import type { AlertSeverity, Zone } from '@/types';

type Tab = 'active' | 'acknowledged' | 'history';
type ViewMode = 'list' | 'grouped';

const TAB_LABELS: Record<Tab, string> = {
  active: 'Activas',
  acknowledged: 'En seguimiento',
  history: 'Historial',
};

const SEVERITIES: AlertSeverity[] = ['critical', 'warning', 'info'];

export default function AlertsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const alerts = useAlertsStore((s) => s.alerts);
  const acknowledge = useAlertsStore((s) => s.acknowledge);
  const resolve = useAlertsStore((s) => s.resolve);
  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);

  const [tab, setTab] = useState<Tab>('active');
  const [severityFilter, setSeverityFilter] = useState<Set<AlertSeverity>>(new Set());
  const farmFilter = useDashboardSelectionStore((s) => s.selectedFarmId);
  const parcelFilter = useDashboardSelectionStore((s) => s.selectedParcelId);
  const setFarm = useDashboardSelectionStore((s) => s.setFarm);
  const setParcel = useDashboardSelectionStore((s) => s.setParcel);
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Simulador encendido por defecto en dev. En producción se cambia a
  // source: 'sensors' y se mueve este toggle a una pantalla de ajustes.
  useAlertSimulator({ enabled: true, source: 'sim', intervalMs: 12_000 });

  const tabs = useMemo(() => {
    const active = selectActive(alerts);
    const acked = selectAcknowledged(alerts);
    const history = selectHistory(alerts);
    return { active, acknowledged: acked, history };
  }, [alerts]);

  const counts = useMemo(() => severityCounts(alerts), [alerts]);

  const filtered = useMemo(() => {
    const base = tabs[tab];
    return applyFilters(base, {
      severity: severityFilter.size > 0 ? Array.from(severityFilter) : undefined,
      farmId: farmFilter ?? undefined,
      zoneId: parcelFilter ?? undefined,
    });
  }, [tabs, tab, severityFilter, farmFilter, parcelFilter]);

  const farmById = useMemo(() => new Map(farms.map((f) => [f.id, f])), [farms]);
  const parcelById = useMemo(() => new Map(parcels.map((p) => [p.id, p])), [parcels]);

  const parcelsOfSelectedFarm = useMemo(
    () => (farmFilter ? parcels.filter((p) => p.farmId === farmFilter) : []),
    [parcels, farmFilter],
  );

  const cropLabelFor = (parcel: Zone) => cropDisplayLabel(parcel.crop, parcel.cropVariety);

  const grouped = useMemo(
    () =>
      groupAlertsByFarmParcel(filtered, {
        farms,
        parcels,
        cropLabel: cropLabelFor,
      }),
    [filtered, farms, parcels],
  );

  const toggleSeverity = (s: AlertSeverity) => {
    setSeverityFilter((curr) => {
      const next = new Set(curr);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  };

  // El cambio de finca/parcela se maneja vía dashboardSelectionStore
  // (mismo patron que Dashboard / Controles / Dispositivos).

  return (
    <Screen
      header={
        <Header
          title="Alertas"
          subtitle={`${tabs.active.length} activas · ${counts.critical} críticas`}
          rightAction={
            <Pressable
              onPress={() => router.push('/alerts/rules')}
              accessibilityRole="button"
              accessibilityLabel="Reglas de alerta"
              hitSlop={12}
            >
              <Feather name="sliders" size={20} color={theme.colors.text.primary} />
            </Pressable>
          }
        />
      }
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      {/* Tabs */}
      <View
        style={[
          styles.tabsRow,
          { borderBottomColor: theme.colors.border.subtle },
        ]}
      >
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => {
          const active = tab === t;
          const count = tabs[t].length;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[
                styles.tabBtn,
                {
                  borderBottomColor: active
                    ? theme.colors.brand.primary
                    : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  {
                    color: active
                      ? theme.colors.brand.primary
                      : theme.colors.text.secondary,
                    fontWeight: '600',
                  },
                ]}
              >
                {TAB_LABELS[t]} {count > 0 ? `· ${count}` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Filtros + toggle vista */}
      <View
        style={[
          styles.filtersWrap,
          { padding: theme.spacing.space3, gap: theme.spacing.space2 },
        ]}
      >
        {/* Línea 1: severidades + toggle vista */}
        <View style={styles.filterLineRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
            <View style={[styles.row, { gap: theme.spacing.space1 }]}>
              {SEVERITIES.map((s) => {
                const selected = severityFilter.has(s);
                const variantColor =
                  s === 'critical'
                    ? theme.colors.status.danger
                    : s === 'warning'
                      ? theme.colors.status.warning
                      : theme.colors.status.info;
                return (
                  <Pressable
                    key={s}
                    onPress={() => toggleSeverity(s)}
                    style={[
                      styles.chip,
                      {
                        borderRadius: theme.radius.pill,
                        backgroundColor: selected
                          ? variantColor.surface
                          : theme.colors.bg.muted,
                        borderColor: selected
                          ? variantColor.base
                          : theme.colors.border.subtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        textStyle(theme.typography.caption),
                        {
                          color: selected ? variantColor.on : theme.colors.text.secondary,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {s === 'critical' ? 'Críticas' : s === 'warning' ? 'Advertencia' : 'Info'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* Toggle vista lista / agrupada */}
          <View
            style={[
              styles.viewToggle,
              {
                borderRadius: theme.radius.pill,
                backgroundColor: theme.colors.bg.muted,
                marginLeft: theme.spacing.space2,
              },
            ]}
          >
            {(['list', 'grouped'] as ViewMode[]).map((m) => {
              const active = viewMode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setViewMode(m)}
                  accessibilityRole="button"
                  accessibilityLabel={m === 'list' ? 'Vista lista' : 'Vista agrupada'}
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.viewToggleBtn,
                    {
                      backgroundColor: active
                        ? theme.colors.brand.primary
                        : 'transparent',
                      borderRadius: theme.radius.pill,
                    },
                  ]}
                >
                  <Feather
                    name={m === 'list' ? 'list' : 'layers'}
                    size={14}
                    color={active ? theme.colors.brand.onPrimary : theme.colors.text.secondary}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

      </View>

      {/* Selector finca/parcela compartido con Dashboard, Controles y Dispositivos */}
      <View style={{ paddingHorizontal: theme.spacing.space3, paddingBottom: theme.spacing.space2 }}>
        <FarmParcelPicker
          farms={farms}
          parcels={parcels}
          selectedFarmId={farmFilter}
          selectedParcelId={parcelFilter}
          onSelectFarm={(id) => {
            setFarm(id);
            setParcel(null);
          }}
          onSelectParcel={setParcel}
        />
      </View>

      {/* Lista o agrupado */}
      {filtered.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            title={
              tab === 'active'
                ? 'Sin alertas activas'
                : tab === 'acknowledged'
                  ? 'Nada en seguimiento'
                  : 'Sin historial'
            }
            description={
              tab === 'active'
                ? 'Cuando una lectura rompa los umbrales, vas a verla acá.'
                : tab === 'acknowledged'
                  ? 'Las alertas reconocidas aparecen aquí hasta que las resuelvas.'
                  : 'Las alertas resueltas se archivan en este tab.'
            }
            cta={
              tab === 'active'
                ? { label: 'Ver reglas de alerta', onPress: () => router.push('/alerts/rules') }
                : undefined
            }
          />
        </View>
      ) : viewMode === 'list' ? (
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.space3,
            paddingBottom: theme.spacing.space8,
            gap: theme.spacing.space3,
          }}
        >
          {filtered.map((alert) => {
            const farm = farmById.get(alert.farmId);
            const parcel = alert.zoneId ? parcelById.get(alert.zoneId) : undefined;
            return (
              <AlertItem
                key={alert.id}
                alert={alert}
                farmName={farm?.name}
                parcelName={parcel?.name}
                cropLabel={parcel ? cropDisplayLabel(parcel.crop, parcel.cropVariety) : undefined}
                cropGlyph={parcel ? cropTypeGlyph(parcel.crop) : undefined}
                onAcknowledge={() => acknowledge(alert.id)}
                onResolve={() => resolve(alert.id)}
              />
            );
          })}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.space3,
            paddingBottom: theme.spacing.space8,
            gap: theme.spacing.space4,
          }}
        >
          {grouped.map((farmGroup) => (
            <View
              key={farmGroup.farmId}
              testID={`alerts-group-farm-${farmGroup.farmId}`}
              style={{ gap: theme.spacing.space2 }}
            >
              {/* Farm header */}
              <View style={styles.farmHeader}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      textStyle(theme.typography.caption),
                      { color: theme.colors.text.tertiary, fontWeight: '600' },
                    ]}
                  >
                    FINCA
                  </Text>
                  <Text
                    style={[
                      textStyle(theme.typography.title3),
                      { color: theme.colors.text.primary },
                    ]}
                    numberOfLines={1}
                  >
                    {farmGroup.farmName}
                  </Text>
                </View>
                <View style={styles.severityCountRow}>
                  {farmGroup.counts.critical > 0 ? (
                    <CountBadge
                      count={farmGroup.counts.critical}
                      color={theme.colors.status.danger.base}
                      surface={theme.colors.status.danger.surface}
                      on={theme.colors.status.danger.on}
                      label="críticas"
                    />
                  ) : null}
                  {farmGroup.counts.warning > 0 ? (
                    <CountBadge
                      count={farmGroup.counts.warning}
                      color={theme.colors.status.warning.base}
                      surface={theme.colors.status.warning.surface}
                      on={theme.colors.status.warning.on}
                      label="aviso"
                    />
                  ) : null}
                  {farmGroup.counts.info > 0 ? (
                    <CountBadge
                      count={farmGroup.counts.info}
                      color={theme.colors.status.info.base}
                      surface={theme.colors.status.info.surface}
                      on={theme.colors.status.info.on}
                      label="info"
                    />
                  ) : null}
                </View>
              </View>

              {farmGroup.parcels.map((parcelGroup) => (
                <View
                  key={parcelGroup.parcelId ?? '__none__'}
                  testID={`alerts-group-parcel-${parcelGroup.parcelId ?? 'none'}`}
                  style={{
                    backgroundColor: theme.colors.bg.surface,
                    borderRadius: theme.radius.md,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: theme.colors.border.subtle,
                    padding: theme.spacing.space3,
                    gap: theme.spacing.space2,
                  }}
                >
                  <View style={styles.parcelHeader}>
                    <Text
                      style={[
                        textStyle(theme.typography.bodyEmphasis),
                        { color: theme.colors.text.primary },
                      ]}
                      numberOfLines={1}
                    >
                      📍 {parcelGroup.parcelName}
                      {parcelGroup.cropLabel ? (
                        <Text
                          style={[
                            textStyle(theme.typography.footnote),
                            { color: theme.colors.text.secondary, fontWeight: '400' },
                          ]}
                        >
                          {' · '}
                          {parcelGroup.cropLabel}
                        </Text>
                      ) : null}
                    </Text>
                  </View>

                  {parcelGroup.alerts.map((alert) => {
                    const farm = farmById.get(alert.farmId);
                    const parcel = alert.zoneId ? parcelById.get(alert.zoneId) : undefined;
                    return (
                      <AlertItem
                        key={alert.id}
                        alert={alert}
                        farmName={farm?.name}
                        parcelName={parcel?.name}
                        cropLabel={
                          parcel ? cropDisplayLabel(parcel.crop, parcel.cropVariety) : undefined
                        }
                        cropGlyph={parcel ? cropTypeGlyph(parcel.crop) : undefined}
                        onAcknowledge={() => acknowledge(alert.id)}
                        onResolve={() => resolve(alert.id)}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

interface CountBadgeProps {
  count: number;
  color: string;
  surface: string;
  on: string;
  label: string;
}

function CountBadge({ count, surface, on, label }: CountBadgeProps) {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.countBadge,
        {
          backgroundColor: surface,
          borderRadius: theme.radius.pill,
        },
      ]}
    >
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: on, fontWeight: '700' },
        ]}
      >
        {count}
      </Text>
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: on, marginLeft: 4 },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
  },
  filtersWrap: {
    flexDirection: 'column',
  },
  filterLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  viewToggle: {
    flexDirection: 'row',
    padding: 2,
  },
  viewToggleBtn: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: { flex: 1, justifyContent: 'center' },
  farmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  severityCountRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  parcelHeader: { paddingBottom: 4 },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
});
