import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { getTheme, textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { ThemeMode } from '@/types/theme';
import { Header } from '@/components/layout/Header';
import { SensorHero } from '@/features/sensors/components/SensorHero';
import { SensorTrendCard } from '@/features/sensors/components/SensorTrendCard';
import { SensorStatusChip } from '@/features/sensors/components/SensorStatusChip';
import type { SensorDetailData, TimeRange } from '@/features/sensors/types';
import mockJson from '@/features/sensors/mock-sensor-detail.json';

function formatOutOfRange(minutes: number): string {
  if (minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h}h ${m}min`;
}

function primaryCtaFor(data: SensorDetailData): string {
  if (data.reading.status === 'offline') return 'Diagnosticar conexión';
  if (data.reading.status === 'critical' || data.reading.status === 'warning') {
    return data.reading.metric === 'soil_moisture' ? 'Activar riego' : 'Acción correctiva';
  }
  return 'Ver historial completo';
}

export interface SensorDetailScreenProps {
  /** Inyectable para tests; default = mock JSON. */
  data?: SensorDetailData;
  /** Inyectable para tests; default = useColorScheme(). */
  modeOverride?: ThemeMode;
  /** Override del id resuelto por router (opcional, sólo tests). */
  sensorIdOverride?: string;
}

export default function SensorDetailScreen({
  data,
  modeOverride,
  sensorIdOverride,
}: SensorDetailScreenProps = {}) {
  const params = useLocalSearchParams<{ sensorId?: string }>();
  const sensorId = sensorIdOverride ?? params.sensorId ?? null;
  const { mode: themeMode } = useTheme();
  const mode: ThemeMode = modeOverride ?? themeMode;
  const theme = getTheme(mode);

  // Mock-only: ignoramos `sensorId` salvo para mostrar "no encontrado"
  // cuando explícitamente venga distinto al del fixture.
  const detail = data ?? (mockJson as SensorDetailData);
  const idMismatch = sensorId !== null && sensorId !== detail.identity.sensorId;

  const [range, setRange] = useState<TimeRange>(detail.trend.range);

  const onChangeRange = useCallback((next: TimeRange) => {
    // Persistir por sensor en Zustand cuando se conecte el store del feature.
    setRange(next);
  }, []);

  const ctaPrimary = useMemo(() => primaryCtaFor(detail), [detail]);
  const stats = detail.trend.stats;

  if (idMismatch) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
        testID="sensor-detail-not-found"
      >
        <View style={[styles.center, { padding: theme.spacing.space5 }]}>
          <Text
            style={[
              textStyle(theme.typography.title2),
              { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
            ]}
          >
            Sensor no encontrado
          </Text>
          <Text
            style={[
              textStyle(theme.typography.body),
              {
                color: theme.colors.text.secondary,
                fontFamily: theme.fontFamily,
                marginTop: theme.spacing.space2,
              },
            ]}
          >
            ID: {sensorId}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
      testID="sensor-detail-screen"
    >
      <Header
        testID="sensor-identity"
        title={detail.identity.name}
        subtitle={`${detail.identity.metricLabel} · ${detail.identity.parcelName} · ${detail.identity.locationSummary}`}
        showBack
        rightAction={<SensorStatusChip status={detail.reading.status} mode={mode} />}
      />
      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.space4, gap: theme.spacing.space4 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Bloque B — Lectura actual */}
        <SensorHero
          reading={detail.reading}
          optimal={detail.optimal}
          delta={detail.delta}
          mode={mode}
          onRefresh={() => { /* hook al store en siguiente sprint */ }}
        />

        {/* Bloque C — Tendencia */}
        <SensorTrendCard
          range={range}
          direction={detail.trend.direction}
          points={detail.trend.points}
          optimal={detail.optimal}
          events={detail.trend.events}
          coverage={detail.trend.coverage}
          onChangeRange={onChangeRange}
          mode={mode}
        />

        {/* Bloque D — Estadísticas */}
        <View
          testID="sensor-period-stats"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            padding: theme.spacing.space4,
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: theme.spacing.space3,
          }}
        >
          {[
            { label: 'Mín', value: String(stats.min) },
            { label: 'Máx', value: String(stats.max) },
            { label: 'Prom', value: String(stats.avg) },
            {
              label: 'Fuera',
              value: formatOutOfRange(stats.outOfRangeMinutes),
              hint: `vs ${formatOutOfRange(stats.outOfRangeMinutesPrev)}`,
            },
          ].map((s) => (
            <View key={s.label} style={styles.statCol}>
              <Text
                style={[
                  textStyle(theme.typography.caption),
                  { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
                ]}
                allowFontScaling={theme.typography.caption.allowFontScaling}
              >
                {s.label}
              </Text>
              <Text
                style={[
                  textStyle(theme.typography.bodyEmphasis),
                  { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
                ]}
              >
                {s.value}
              </Text>
              {s.hint && (
                <Text
                  style={[
                    textStyle(theme.typography.caption),
                    { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
                  ]}
                  allowFontScaling={theme.typography.caption.allowFontScaling}
                >
                  {s.hint}
                </Text>
              )}
            </View>
          ))}
        </View>

        {/* Bloque E — Acciones */}
        <View testID="sensor-actions" style={{ gap: theme.spacing.space2 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ctaPrimary}
            testID="sensor-cta-primary"
            style={({ pressed }) => [
              styles.ctaPrimary,
              {
                backgroundColor: theme.colors.brand.primary,
                borderRadius: theme.radius.md,
                paddingVertical: theme.spacing.space3,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.bodyEmphasis),
                { color: theme.colors.brand.onPrimary, fontFamily: theme.fontFamily },
              ]}
            >
              {ctaPrimary}
            </Text>
          </Pressable>

          <View style={styles.secondaryRow}>
            {['Configurar alertas', 'Comparar', 'Exportar'].map((label) => (
              <Text
                key={label}
                style={[
                  textStyle(theme.typography.footnote),
                  { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
                ]}
              >
                {label}
              </Text>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  identityRow: { flexDirection: 'row', alignItems: 'center' },
  statCol: { flex: 1, alignItems: 'flex-start', gap: 2 },
  ctaPrimary: { alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  secondaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
});

export const __test__ = { primaryCtaFor, formatOutOfRange };
