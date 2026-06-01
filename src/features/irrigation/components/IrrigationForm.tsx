import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type {
  IrrigationBlockingError,
  IrrigationConstraints,
  IrrigationDosingMode,
  IrrigationFormProps,
  IrrigationStartMode,
} from '@/features/irrigation/types';

interface Props extends IrrigationFormProps {
  mode_theme: ThemeMode;
}

const DURATION_STEP = 1;
const VOLUME_STEP = 50;

const DEFAULT_CONSTRAINTS: IrrigationConstraints = {
  maxValveDurationMin: 60,
  minValveDurationMin: 1,
  tankLitersAvailable: null,
  userCanIrrigateZone: true,
};

/**
 * Reglas bloqueantes (spec §3 — orden de severidad).
 * Devuelve lista; UI muestra todas para que el usuario corrija de una vez.
 */
export function validateBlocking(
  value: IrrigationFormProps['value'],
  constraints: IrrigationConstraints,
): IrrigationBlockingError[] {
  const errs: IrrigationBlockingError[] = [];

  if (!constraints.userCanIrrigateZone) {
    errs.push({
      id: 'permission',
      field: 'permission',
      message: 'Tu rol no permite riego manual en esta zona.',
    });
  }

  const dosing: IrrigationDosingMode = value.dosingMode ?? 'duration';
  if (dosing === 'duration') {
    const d = value.durationMinutes ?? 0;
    if (d <= 0) {
      errs.push({ id: 'duration-min', field: 'duration', message: 'Duración debe ser mayor a 0.' });
    } else if (d < constraints.minValveDurationMin) {
      errs.push({
        id: 'duration-below-min',
        field: 'duration',
        message: `Mínimo ${constraints.minValveDurationMin} min para esta válvula.`,
      });
    } else if (d > constraints.maxValveDurationMin) {
      errs.push({
        id: 'duration-over-max',
        field: 'duration',
        message: `Máximo ${constraints.maxValveDurationMin} min para esta válvula.`,
      });
    }
  } else {
    const v = value.volumeLiters ?? 0;
    if (v <= 0) {
      errs.push({ id: 'volume-min', field: 'volume', message: 'Volumen debe ser mayor a 0 L.' });
    }
    if (constraints.tankLitersAvailable !== null && v > constraints.tankLitersAvailable) {
      errs.push({
        id: 'tank',
        field: 'tank',
        message: `Solo hay ${constraints.tankLitersAvailable} L disponibles. Ajusta o recarga.`,
      });
    }
  }

  return errs;
}

function sanitizeNumeric(input: string): number | undefined {
  if (input === '') return undefined;
  const n = Number(input.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

export const IrrigationForm = memo(function IrrigationForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  constraints = DEFAULT_CONSTRAINTS,
  warnings = [],
  acks = {},
  onAckChange,
  conversions,
  mode_theme,
}: Props) {
  const theme = getTheme(mode_theme);
  const dosing: IrrigationDosingMode = value.dosingMode ?? 'duration';
  const startMode: IrrigationStartMode = value.startMode ?? 'now';

  const blocking = useMemo(() => validateBlocking(value, constraints), [value, constraints]);
  const allAcksMet = useMemo(
    () => warnings.filter((w) => w.requiresAck).every((w) => acks[w.id] === true),
    [warnings, acks],
  );

  const submitDisabled = blocking.length > 0 || !allAcksMet;

  const handleChange = (patch: Partial<IrrigationFormProps['value']>) => {
    onChange({ ...value, ...patch });
  };

  const stepDuration = (delta: number) => {
    const current = value.durationMinutes ?? 0;
    handleChange({ durationMinutes: Math.max(0, current + delta) });
  };
  const stepVolume = (delta: number) => {
    const current = value.volumeLiters ?? 0;
    handleChange({ volumeLiters: Math.max(0, current + delta) });
  };

  return (
    <View
      testID="irrigation-form"
      accessibilityLabel="Formulario de riego"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          padding: theme.spacing.space4,
          gap: theme.spacing.space3,
        },
      ]}
    >
      {/* Modo de dosificación */}
      <View style={styles.row}>
        {(['duration', 'volume'] as IrrigationDosingMode[]).map((opt) => {
          const selected = dosing === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => handleChange({ dosingMode: opt })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={opt === 'duration' ? 'Por duración' : 'Por volumen'}
              testID={`irrigation-dosing-${opt}`}
              style={({ pressed }) => [
                styles.radioPill,
                {
                  backgroundColor: selected ? theme.colors.brand.primary : theme.colors.bg.muted,
                  borderRadius: theme.radius.pill,
                  paddingHorizontal: theme.spacing.space3,
                  paddingVertical: theme.spacing.space1,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  {
                    color: selected ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                    fontFamily: theme.fontFamily,
                  },
                ]}
              >
                {opt === 'duration' ? 'Por duración' : 'Por volumen'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Stepper duración o volumen */}
      {dosing === 'duration' ? (
        <View style={styles.stepperRow}>
          <Pressable
            onPress={() => stepDuration(-DURATION_STEP)}
            accessibilityRole="button"
            accessibilityLabel="Disminuir duración"
            testID="irrigation-duration-dec"
            style={[styles.stepperBtn, { borderRadius: theme.radius.sm, borderColor: theme.colors.border.strong }]}
          >
            <Text style={[textStyle(theme.typography.title3), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>−</Text>
          </Pressable>
          <TextInput
            value={value.durationMinutes !== undefined ? String(value.durationMinutes) : ''}
            onChangeText={(t) => handleChange({ durationMinutes: sanitizeNumeric(t) })}
            keyboardType="number-pad"
            accessibilityLabel="Duración en minutos"
            testID="irrigation-duration-input"
            style={[
              styles.input,
              textStyle(theme.typography.title2),
              {
                color: theme.colors.text.primary,
                borderColor: theme.colors.border.subtle,
                borderRadius: theme.radius.sm,
              },
            ]}
          />
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
            ]}
          >
            min
          </Text>
          <Pressable
            onPress={() => stepDuration(+DURATION_STEP)}
            accessibilityRole="button"
            accessibilityLabel="Aumentar duración"
            testID="irrigation-duration-inc"
            style={[styles.stepperBtn, { borderRadius: theme.radius.sm, borderColor: theme.colors.border.strong }]}
          >
            <Text style={[textStyle(theme.typography.title3), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>+</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.stepperRow}>
          <Pressable
            onPress={() => stepVolume(-VOLUME_STEP)}
            accessibilityRole="button"
            accessibilityLabel="Disminuir volumen"
            testID="irrigation-volume-dec"
            style={[styles.stepperBtn, { borderRadius: theme.radius.sm, borderColor: theme.colors.border.strong }]}
          >
            <Text style={[textStyle(theme.typography.title3), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>−</Text>
          </Pressable>
          <TextInput
            value={value.volumeLiters !== undefined ? String(value.volumeLiters) : ''}
            onChangeText={(t) => handleChange({ volumeLiters: sanitizeNumeric(t) })}
            keyboardType="number-pad"
            accessibilityLabel="Volumen en litros"
            testID="irrigation-volume-input"
            style={[
              styles.input,
              textStyle(theme.typography.title2),
              {
                color: theme.colors.text.primary,
                borderColor: theme.colors.border.subtle,
                borderRadius: theme.radius.sm,
              },
            ]}
          />
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
            ]}
          >
            L
          </Text>
          <Pressable
            onPress={() => stepVolume(+VOLUME_STEP)}
            accessibilityRole="button"
            accessibilityLabel="Aumentar volumen"
            testID="irrigation-volume-inc"
            style={[styles.stepperBtn, { borderRadius: theme.radius.sm, borderColor: theme.colors.border.strong }]}
          >
            <Text style={[textStyle(theme.typography.title3), { color: theme.colors.text.primary, fontFamily: theme.fontFamily }]}>+</Text>
          </Pressable>
        </View>
      )}

      {/* Conversión cruzada en vivo */}
      {conversions && (
        <Text
          testID="irrigation-conversions"
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
          ]}
        >
          {dosing === 'duration'
            ? `Equivale a: ≈ ${conversions.litersFromDuration ?? '—'} L · ≈ ${conversions.mmFromDuration ?? '—'} mm de lámina`
            : `Equivale a: ≈ ${conversions.durationFromVolume ?? '—'} min · ≈ ${conversions.mmFromVolume ?? '—'} mm de lámina`}
        </Text>
      )}

      {/* Inicio: ahora / programar */}
      <View style={styles.row}>
        {(['now', 'scheduled'] as IrrigationStartMode[]).map((opt) => {
          const selected = startMode === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => handleChange({ startMode: opt })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={opt === 'now' ? 'Iniciar ahora' : 'Programar inicio'}
              testID={`irrigation-start-${opt}`}
              style={({ pressed }) => [
                styles.radioPill,
                {
                  backgroundColor: selected ? theme.colors.brand.primary : theme.colors.bg.muted,
                  borderRadius: theme.radius.pill,
                  paddingHorizontal: theme.spacing.space3,
                  paddingVertical: theme.spacing.space1,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  {
                    color: selected ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                    fontFamily: theme.fontFamily,
                  },
                ]}
              >
                {opt === 'now' ? 'Ahora' : 'Programar'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Bloqueantes */}
      {blocking.length > 0 && (
        <View testID="irrigation-blocking" style={{ gap: 4 }}>
          {blocking.map((e) => (
            <Text
              key={e.id}
              testID={`irrigation-blocking-${e.id}`}
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.status.danger.base, fontFamily: theme.fontFamily },
              ]}
            >
              {e.message}
            </Text>
          ))}
        </View>
      )}

      {/* Warnings con ack */}
      {warnings.length > 0 && (
        <View style={{ gap: 8 }}>
          {warnings.map((w) => {
            const ack = acks[w.id] === true;
            return (
              <View key={w.id} style={styles.warnRow} testID={`irrigation-warning-${w.id}`}>
                <Text
                  style={[
                    textStyle(theme.typography.footnote),
                    { color: theme.colors.status.warning.base, fontFamily: theme.fontFamily, flex: 1 },
                  ]}
                >
                  ⚠ {w.message}
                </Text>
                {w.requiresAck && (
                  <Pressable
                    onPress={() => onAckChange?.(w.id, !ack)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: ack }}
                    accessibilityLabel="Entiendo y deseo continuar"
                    testID={`irrigation-warning-ack-${w.id}`}
                    style={[
                      styles.checkbox,
                      {
                        borderColor: theme.colors.border.strong,
                        backgroundColor: ack ? theme.colors.brand.primary : 'transparent',
                        borderRadius: theme.radius.sm,
                      },
                    ]}
                  >
                    {ack && (
                      <Text style={{ color: theme.colors.brand.onPrimary, fontWeight: '700' }}>✓</Text>
                    )}
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Acciones */}
      <View style={styles.actions}>
        {onCancel && (
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
            testID="irrigation-cancel"
            style={({ pressed }) => [
              styles.btnSecondary,
              {
                borderColor: theme.colors.border.strong,
                borderRadius: theme.radius.md,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.bodyEmphasis),
                { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
              ]}
            >
              Cancelar
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={onSubmit}
          disabled={submitDisabled}
          accessibilityRole="button"
          accessibilityState={{ disabled: submitDisabled }}
          accessibilityLabel="Revisar y confirmar"
          testID="irrigation-submit"
          style={({ pressed }) => [
            styles.btnPrimary,
            {
              backgroundColor: theme.colors.brand.primary,
              borderRadius: theme.radius.md,
              opacity: submitDisabled ? 0.4 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.brand.onPrimary, fontFamily: theme.fontFamily },
            ]}
          >
            Revisar y confirmar ▸
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { width: '100%' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  radioPill: { minHeight: 32, justifyContent: 'center' },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepperBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    minWidth: 64,
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    textAlign: 'center',
  },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  btnPrimary: {
    paddingHorizontal: 20,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondary: {
    paddingHorizontal: 20,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});

export const __test__ = { validateBlocking, sanitizeNumeric };
