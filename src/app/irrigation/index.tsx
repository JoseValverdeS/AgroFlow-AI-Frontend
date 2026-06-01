import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getTheme, textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { ThemeMode } from '@/types/theme';
import { Header } from '@/components/layout/Header';
import { IrrigationSummaryCard } from '@/features/irrigation/components/IrrigationSummaryCard';
import { IrrigationForm } from '@/features/irrigation/components/IrrigationForm';
import type {
  IrrigationActiveMode,
  IrrigationConstraints,
  IrrigationConversions,
  IrrigationFormProps,
  IrrigationPlan,
  IrrigationScreenData,
  IrrigationWarning,
} from '@/features/irrigation/types';
import mockJson from '@/features/irrigation/mock-irrigation.json';

const ACTIVITY_STATUS_GLYPH: Record<string, string> = {
  pending: '⏳',
  running: '⏳',
  success: '✅',
  error: '🔴',
  idle: '·',
};

const DEFAULT_CONSTRAINTS: IrrigationConstraints = {
  maxValveDurationMin: 60,
  minValveDurationMin: 1,
  tankLitersAvailable: 4200,
  userCanIrrigateZone: true,
};

const DEFAULT_WARNINGS: IrrigationWarning[] = [
  {
    id: 'conflict',
    kind: 'conflict',
    message: 'El plan automático regará esta zona en 22 min.',
    requiresAck: true,
  },
  {
    id: 'rain',
    kind: 'rain',
    message: 'Lluvia pronosticada: 8 mm en 4 h.',
    requiresAck: true,
  },
];

function emptyManualPlan(zoneId: string): IrrigationPlan {
  return {
    zoneId,
    mode: 'manual',
    durationMinutes: 12,
    dosingMode: 'duration',
    startMode: 'now',
    status: 'idle',
  };
}

function deriveConversions(plan: IrrigationPlan): IrrigationConversions {
  // Aproximación de presentación; tasa nominal = 40 L/min, lámina ≈ 0.175 mm/L (placeholder).
  const RATE_LPM = 40;
  const MM_PER_LITER = 0.00438; // ≈ 2.1 mm para 480 L (no-especificado real)
  if (plan.dosingMode === 'volume' && plan.volumeLiters) {
    return {
      durationFromVolume: Math.round(plan.volumeLiters / RATE_LPM),
      mmFromVolume: Math.round(plan.volumeLiters * MM_PER_LITER * 10) / 10,
    };
  }
  if (plan.durationMinutes) {
    const liters = plan.durationMinutes * RATE_LPM;
    return {
      litersFromDuration: liters,
      mmFromDuration: Math.round(liters * MM_PER_LITER * 10) / 10,
    };
  }
  return {};
}

export interface IrrigationScreenProps {
  data?: IrrigationScreenData;
  modeOverride?: ThemeMode;
}

export default function IrrigationScreen({
  data,
  modeOverride,
}: IrrigationScreenProps = {}) {
  const router = useRouter();
  const { mode: themeMode } = useTheme();
  const mode: ThemeMode = modeOverride ?? themeMode;
  const theme = getTheme(mode);
  const screen = data ?? (mockJson as IrrigationScreenData);

  // Panel lateral (en este sprint: inline) cuando se pulsa "Iniciar riego manual".
  const [activeManualZoneId, setActiveManualZoneId] = useState<string | null>(null);
  const [plan, setPlan] = useState<IrrigationPlan | null>(null);
  const [acks, setAcks] = useState<Record<string, boolean>>({});

  const onRequestModeChange = useCallback((zoneId: string, next: IrrigationActiveMode) => {
    // El cambio de modo es una acción confirmada (spec §2). En este sprint
    // queda como callback registrado; el modal de consecuencia se hará en
    // siguiente sprint con el store del feature.
    if (__DEV__) console.log('mode change request', zoneId, next);
  }, []);

  const onPressManual = useCallback((zoneId: string) => {
    setActiveManualZoneId(zoneId);
    setPlan(emptyManualPlan(zoneId));
    setAcks({});
  }, []);

  const onCancelManual = useCallback(() => {
    setActiveManualZoneId(null);
    setPlan(null);
    setAcks({});
  }, []);

  const onSubmitManual = useCallback(() => {
    // En siguiente sprint: abrir modal de confirmación, press-and-hold 1 s,
    // segundo factor si zona crítica, ventana de gracia 5 s, idempotency-key.
    if (__DEV__) console.log('submit manual', plan);
  }, [plan]);

  const onAckChange = useCallback((id: string, value: boolean) => {
    setAcks((prev) => ({ ...prev, [id]: value }));
  }, []);

  const formProps: IrrigationFormProps | null = useMemo(() => {
    if (!plan) return null;
    return {
      value: plan,
      onChange: setPlan,
      onSubmit: onSubmitManual,
      onCancel: onCancelManual,
      constraints: {
        ...DEFAULT_CONSTRAINTS,
        tankLitersAvailable: screen.global.tankLitersAvailable,
      },
      warnings: DEFAULT_WARNINGS,
      acks,
      onAckChange,
      conversions: deriveConversions(plan),
    };
  }, [plan, screen.global.tankLitersAvailable, acks, onAckChange, onCancelManual, onSubmitManual]);

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
      testID="irrigation-screen"
    >
      <Header title="Riego" showBack />
      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.space4, gap: theme.spacing.space4 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabecera contextual */}
        <View testID="irrigation-context">
          <Text
            style={[
              textStyle(theme.typography.title2),
              { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
            ]}
          >
            {screen.global.fincaName} · Sector {screen.global.sectorName}
          </Text>
        </View>

        {/* Estado global */}
        <View
          testID="irrigation-global"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            padding: theme.spacing.space4,
            gap: theme.spacing.space1,
          }}
        >
          <Text style={[textStyle(theme.typography.bodyEmphasis), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>
            🟢 {screen.global.zonesAuto} en Auto · 🟡 {screen.global.zonesManualRunning} manual en curso · 🔴 {screen.global.zonesError} fallo
          </Text>
          <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.text.secondary, fontFamily: theme.fontFamily }]}>
            Tanque: {screen.global.tankLitersAvailable} / {screen.global.tankLitersCapacity} L
            {screen.global.linePressureBar !== null
              ? ` · Presión línea: ${screen.global.linePressureBar} bar`
              : ''}
          </Text>
        </View>

        {/* Zonas */}
        <View testID="irrigation-zones-list" style={{ gap: theme.spacing.space3 }}>
          {screen.zones.map((zone) => (
            <IrrigationSummaryCard
              key={zone.zoneId}
              zone={zone}
              mode_theme={mode}
              onRequestModeChange={onRequestModeChange}
              onPressManual={onPressManual}
              onPressViewPlan={() => router.push(`/farms/${zone.zoneId}`)}
              onPressHistory={() => router.push(`/farms/${zone.zoneId}`)}
              onPressStop={() => { /* spec §4: requiere confirmación; siguiente sprint */ }}
              onPressRetry={() => { /* spec §5: nunca silencioso, requiere consentimiento */ }}
              onPressDiagnostic={() => { /* siguiente sprint */ }}
              onPressRequestApproval={() => { /* genera ticket interno */ }}
            />
          ))}
        </View>

        {/* Panel lateral (inline en mobile) — se muestra cuando hay plan abierto */}
        {plan && formProps && (
          <View testID="irrigation-manual-panel" style={{ gap: theme.spacing.space2 }}>
            <Text
              style={[
                textStyle(theme.typography.title3),
                { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
              ]}
            >
              Riego manual · {activeManualZoneId}
            </Text>
            <IrrigationForm {...formProps} mode_theme={mode} />
          </View>
        )}

        {/* Actividad reciente */}
        <View
          testID="irrigation-activity"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            padding: theme.spacing.space4,
            gap: theme.spacing.space2,
          }}
        >
          <Text style={[textStyle(theme.typography.title3), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>
            Actividad reciente (últimas 24 h)
          </Text>
          {screen.activity.map((entry) => (
            <Text
              key={entry.id}
              testID={`irrigation-activity-${entry.id}`}
              style={[textStyle(theme.typography.footnote), { color: theme.colors.text.secondary, fontFamily: theme.fontFamily }]}
            >
              {ACTIVITY_STATUS_GLYPH[entry.status] ?? '·'} {entry.zoneName} · {entry.message}
            </Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});

export const __test__ = { emptyManualPlan, deriveConversions, DEFAULT_WARNINGS };
