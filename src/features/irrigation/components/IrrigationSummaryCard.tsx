import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import { IrrigationModeToggle } from './IrrigationModeToggle';
import type {
  IrrigationSummaryCardProps,
  IrrigationZoneStatus,
} from '@/features/irrigation/types';

interface Props extends IrrigationSummaryCardProps {
  mode_theme: ThemeMode;
}

function statusBarColor(theme: ReturnType<typeof getTheme>, status: IrrigationZoneStatus) {
  switch (status) {
    case 'running':   return theme.colors.status.warning.base;
    case 'pending':   return theme.colors.status.info.base;
    case 'success':   return theme.colors.status.success.base;
    case 'error':     return theme.colors.status.danger.base;
    case 'forbidden': return theme.colors.status.offline.base;
    case 'idle':      return 'transparent';
  }
}

function fmtMmSs(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function fmtNextRun(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const IrrigationSummaryCard = memo(function IrrigationSummaryCard({
  zone,
  onRequestModeChange,
  onPressManual,
  onPressViewPlan,
  onPressHistory,
  onPressStop,
  onPressRetry,
  onPressDiagnostic,
  onPressRequestApproval,
  mode_theme,
}: Props) {
  const theme = getTheme(mode_theme);
  const sideBar = statusBarColor(theme, zone.status);

  const a11yLabel =
    `${zone.zoneName}, ${zone.cropPhase}, modo ${zone.mode}, estado ${zone.status}`;

  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={a11yLabel}
      testID={`irrigation-zone-${zone.zoneId}`}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          borderColor: theme.colors.border.subtle,
          padding: theme.spacing.space4,
          gap: theme.spacing.space2,
        },
      ]}
    >
      {sideBar !== 'transparent' && (
        <View
          testID={`irrigation-zone-${zone.zoneId}-bar`}
          style={[styles.sideBar, { backgroundColor: sideBar }]}
        />
      )}

      <Text
        style={[
          textStyle(theme.typography.title3),
          { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
        ]}
      >
        {zone.zoneName} · {zone.cropPhase}
      </Text>

      <IrrigationModeToggle
        mode={zone.mode}
        onRequestChange={(next) => onRequestModeChange(zone.zoneId, next)}
        disabled={zone.status === 'forbidden'}
        conflict={zone.hasConflict}
        mode_theme={mode_theme}
      />

      {/* Estado dinámico según status */}
      {zone.status === 'running' && (
        <View testID={`irrigation-zone-${zone.zoneId}-running`} style={{ gap: 2 }}>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.status.warning.base, fontFamily: theme.fontFamily },
            ]}
          >
            ⏱ Riego manual EN EJECUCIÓN
            {zone.runningRemainingSec !== undefined && zone.runningTotalSec !== undefined
              ? ` · ${fmtMmSs(zone.runningTotalSec - zone.runningRemainingSec)} / ${fmtMmSs(zone.runningTotalSec)} restantes`
              : ''}
          </Text>
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
            ]}
          >
            {zone.flowLpm !== undefined && zone.flowLpm !== null ? `Caudal: ${zone.flowLpm} L/min · ` : ''}
            {zone.deliveredLiters !== undefined && zone.estimatedLiters !== undefined
              ? `Entregado: ${zone.deliveredLiters} L de ${zone.estimatedLiters} L estimados`
              : ''}
          </Text>
        </View>
      )}

      {zone.status === 'error' && (
        <View testID={`irrigation-zone-${zone.zoneId}-error`}>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.status.danger.base, fontFamily: theme.fontFamily },
            ]}
          >
            ⚠ Último comando FALLIDO — “{zone.failureReason ?? 'no especificado'}”
          </Text>
          {zone.failureMinutesAgo !== undefined && (
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
              ]}
            >
              Hace {zone.failureMinutesAgo} min
            </Text>
          )}
        </View>
      )}

      {zone.status === 'forbidden' && (
        <View testID={`irrigation-zone-${zone.zoneId}-forbidden`}>
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
            ]}
          >
            🔒 Sin permiso para riego manual con tu rol.
          </Text>
        </View>
      )}

      {zone.status === 'idle' && zone.mode === 'automatic' && (
        <View testID={`irrigation-zone-${zone.zoneId}-auto-info`} style={{ gap: 2 }}>
          {zone.planLabel && (
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
              ]}
            >
              Plan vigente: “{zone.planLabel}” · Próxima: {fmtNextRun(zone.nextRunIso)}
            </Text>
          )}
          {zone.soilMoisturePct !== undefined && zone.soilMoisturePct !== null && (
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
              ]}
            >
              Humedad suelo: {zone.soilMoisturePct}%
              {zone.soilMoistureTargetMin !== undefined &&
              zone.soilMoistureTargetMin !== null &&
              zone.soilMoistureTargetMax !== undefined &&
              zone.soilMoistureTargetMax !== null
                ? ` (objetivo ${zone.soilMoistureTargetMin}–${zone.soilMoistureTargetMax}%)`
                : ''}
            </Text>
          )}
        </View>
      )}

      {/* CTAs por estado */}
      <View style={styles.ctaRow}>
        {zone.status === 'forbidden' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Solicitar aprobación a supervisor"
            onPress={() => onPressRequestApproval(zone.zoneId)}
            testID={`irrigation-zone-${zone.zoneId}-cta-approval`}
            style={[
              styles.ctaPrimary,
              { backgroundColor: theme.colors.brand.primary, borderRadius: theme.radius.md },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.brand.onPrimary, fontFamily: theme.fontFamily },
              ]}
            >
              Solicitar aprobación
            </Text>
          </Pressable>
        ) : zone.status === 'running' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Detener ahora"
            onPress={() => onPressStop(zone.zoneId)}
            testID={`irrigation-zone-${zone.zoneId}-cta-stop`}
            style={[
              styles.ctaPrimary,
              { backgroundColor: theme.colors.status.danger.base, borderRadius: theme.radius.md },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.status.danger.on, fontFamily: theme.fontFamily },
              ]}
            >
              Detener ahora
            </Text>
          </Pressable>
        ) : zone.status === 'error' ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver diagnóstico"
              onPress={() => onPressDiagnostic(zone.zoneId)}
              testID={`irrigation-zone-${zone.zoneId}-cta-diagnostic`}
              style={[styles.ctaSecondary, { borderColor: theme.colors.border.strong, borderRadius: theme.radius.md }]}
            >
              <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>
                Ver diagnóstico
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reintentar"
              onPress={() => onPressRetry(zone.zoneId)}
              testID={`irrigation-zone-${zone.zoneId}-cta-retry`}
              style={[styles.ctaPrimary, { backgroundColor: theme.colors.brand.primary, borderRadius: theme.radius.md }]}
            >
              <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.brand.onPrimary, fontFamily: theme.fontFamily }]}>
                Reintentar
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Iniciar riego manual"
              onPress={() => onPressManual(zone.zoneId)}
              testID={`irrigation-zone-${zone.zoneId}-cta-manual`}
              style={[styles.ctaPrimary, { backgroundColor: theme.colors.brand.primary, borderRadius: theme.radius.md }]}
            >
              <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.brand.onPrimary, fontFamily: theme.fontFamily }]}>
                Iniciar riego manual
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver o ajustar plan"
              onPress={() => onPressViewPlan(zone.zoneId)}
              testID={`irrigation-zone-${zone.zoneId}-cta-plan`}
              style={[styles.ctaSecondary, { borderColor: theme.colors.border.strong, borderRadius: theme.radius.md }]}
            >
              <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>
                Ver/ajustar plan
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Historial"
              onPress={() => onPressHistory(zone.zoneId)}
              testID={`irrigation-zone-${zone.zoneId}-cta-history`}
              style={[styles.ctaSecondary, { borderColor: theme.colors.border.strong, borderRadius: theme.radius.md }]}
            >
              <Text style={[textStyle(theme.typography.footnote), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>
                Historial
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sideBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  ctaPrimary: {
    paddingHorizontal: 14,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaSecondary: {
    paddingHorizontal: 14,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});

export const __test__ = { statusBarColor, fmtMmSs, fmtNextRun };
