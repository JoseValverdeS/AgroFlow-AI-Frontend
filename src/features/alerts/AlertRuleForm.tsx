import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { METRIC_METADATA } from '@/features/crops/cropProfiles';
import type {
  AlertCategory,
  AlertChannel,
  AlertRule,
  AlertRuleComparator,
  AlertRuleScope,
  AlertSeverity,
  Farm,
  SensorMetric,
  Zone,
} from '@/types';

/**
 * Form unificado para crear y editar `AlertRule` manuales.
 *
 * Filosofía:
 *  - Solo expone reglas `source: 'user'`. Las reglas system se editan
 *    indirectamente cambiando los umbrales de la parcela.
 *  - El comparador determina qué inputs de umbral mostrar:
 *      - below/above/equals → un solo `threshold`
 *      - out_of_range       → `thresholdMin` y `thresholdMax`
 *  - Validación mínima inline; lo crítico es que el motor reciba números.
 */

interface Props {
  initial?: AlertRule;
  farms: Farm[];
  parcels: Zone[];
  onSubmit: (rule: Omit<AlertRule, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel: () => void;
}

const METRICS: SensorMetric[] = [
  'soil_moisture',
  'soil_temperature',
  'air_temperature',
  'humidity',
  'light_intensity',
  'vpd',
  'rainfall_24h',
  'wind_speed',
  'ph',
  'ec',
  'gdd_accumulated',
];

const SEVERITIES: AlertSeverity[] = ['info', 'warning', 'critical'];
const SEV_LABELS: Record<AlertSeverity, string> = {
  info: 'Info',
  warning: 'Advertencia',
  critical: 'Crítica',
};
const COMPARATORS: AlertRuleComparator[] = ['below', 'above', 'out_of_range', 'equals'];
const COMP_LABELS: Record<AlertRuleComparator, string> = {
  below: 'Por debajo',
  above: 'Por encima',
  out_of_range: 'Fuera de rango',
  equals: 'Igual a',
};
const CATEGORIES: AlertCategory[] = ['sensor', 'irrigation', 'camera', 'system'];
const CAT_LABELS: Record<AlertCategory, string> = {
  sensor: 'Sensor',
  irrigation: 'Riego',
  camera: 'Cámara',
  system: 'Sistema',
};
const CHANNELS: AlertChannel[] = ['in_app', 'push', 'email', 'sms'];
const CH_LABELS: Record<AlertChannel, string> = {
  in_app: 'En la app',
  push: 'Push',
  email: 'Email',
  sms: 'SMS',
};

interface FormState {
  name: string;
  description: string;
  enabled: boolean;
  metric: SensorMetric;
  category: AlertCategory;
  severity: AlertSeverity;
  comparator: AlertRuleComparator;
  threshold: string;
  thresholdMin: string;
  thresholdMax: string;
  durationMinutes: string;
  cooldownMinutes: string;
  channels: Set<AlertChannel>;
  scopeKind: 'global' | 'farm' | 'parcel';
  scopeFarmId: string;
  scopeParcelId: string;
}

function initialState(initial: AlertRule | undefined, farms: Farm[]): FormState {
  return {
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    enabled: initial?.enabled ?? true,
    metric: initial?.metric ?? 'soil_moisture',
    category: initial?.category ?? 'sensor',
    severity: initial?.severity ?? 'warning',
    comparator: initial?.comparator ?? 'below',
    threshold: initial?.threshold !== undefined ? String(initial.threshold) : '',
    thresholdMin: initial?.thresholdMin !== undefined ? String(initial.thresholdMin) : '',
    thresholdMax: initial?.thresholdMax !== undefined ? String(initial.thresholdMax) : '',
    durationMinutes: String(initial?.durationMinutes ?? 0),
    cooldownMinutes: String(initial?.cooldownMinutes ?? 30),
    channels: new Set(initial?.channels ?? ['in_app']),
    scopeKind: initial?.scope.kind ?? (farms[0] ? 'farm' : 'global'),
    scopeFarmId:
      initial?.scope.kind === 'farm' || initial?.scope.kind === 'parcel'
        ? initial.scope.farmId
        : (farms[0]?.id ?? ''),
    scopeParcelId: initial?.scope.kind === 'parcel' ? initial.scope.parcelId : '',
  };
}

export function AlertRuleForm({ initial, farms, parcels, onSubmit, onCancel }: Props) {
  const { theme } = useTheme();
  const [form, setForm] = useState<FormState>(() => initialState(initial, farms));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((s) => ({ ...s, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const parcelsForScope = parcels.filter((p) => p.farmId === form.scopeFarmId);

  const handleSubmit = () => {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Pon un nombre.';

    let scope: AlertRuleScope;
    if (form.scopeKind === 'global') {
      scope = { kind: 'global' };
    } else if (form.scopeKind === 'farm') {
      if (!form.scopeFarmId) errs.scopeFarmId = 'Elige una finca.';
      scope = { kind: 'farm', farmId: form.scopeFarmId };
    } else {
      if (!form.scopeFarmId) errs.scopeFarmId = 'Elige una finca.';
      if (!form.scopeParcelId) errs.scopeParcelId = 'Elige una parcela.';
      scope = {
        kind: 'parcel',
        farmId: form.scopeFarmId,
        parcelId: form.scopeParcelId,
      };
    }

    let threshold: number | undefined;
    let thresholdMin: number | undefined;
    let thresholdMax: number | undefined;
    if (form.comparator === 'out_of_range') {
      const min = parseFloat(form.thresholdMin);
      const max = parseFloat(form.thresholdMax);
      if (!Number.isFinite(min)) errs.thresholdMin = 'Número válido.';
      if (!Number.isFinite(max)) errs.thresholdMax = 'Número válido.';
      if (Number.isFinite(min) && Number.isFinite(max) && min >= max) {
        errs.thresholdMax = 'Debe ser mayor que el mínimo.';
      }
      thresholdMin = Number.isFinite(min) ? min : undefined;
      thresholdMax = Number.isFinite(max) ? max : undefined;
    } else {
      const v = parseFloat(form.threshold);
      if (!Number.isFinite(v)) errs.threshold = 'Número válido.';
      threshold = Number.isFinite(v) ? v : undefined;
    }

    const dur = parseInt(form.durationMinutes, 10);
    const cool = parseInt(form.cooldownMinutes, 10);
    if (!Number.isFinite(dur) || dur < 0) errs.durationMinutes = '>= 0.';
    if (!Number.isFinite(cool) || cool < 0) errs.cooldownMinutes = '>= 0.';

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onSubmit({
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      source: 'user',
      enabled: form.enabled,
      scope,
      metric: form.metric,
      category: form.category,
      severity: form.severity,
      comparator: form.comparator,
      threshold,
      thresholdMin,
      thresholdMax,
      durationMinutes: dur,
      cooldownMinutes: cool,
      channels: Array.from(form.channels),
    });
  };

  return (
    <ScrollView
      contentContainerStyle={{
        padding: theme.spacing.space4,
        paddingBottom: theme.spacing.space8,
        gap: theme.spacing.space4,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <FormField
        label="Nombre de la regla"
        placeholder="Ej. Humedad baja en invernadero norte"
        value={form.name}
        onChangeText={(t) => update('name', t)}
        error={errors.name}
      />

      <FormField
        label="Descripción (opcional)"
        placeholder="Notas para tu equipo"
        value={form.description}
        onChangeText={(t) => update('description', t)}
        multiline
        numberOfLines={2}
      />

      {/* Métrica */}
      <Section title="Métrica que se evalúa" theme={theme}>
        <ChipsRow
          options={METRICS.map((m) => ({ value: m, label: METRIC_METADATA[m].label }))}
          selected={form.metric}
          onSelect={(v) => update('metric', v)}
        />
      </Section>

      {/* Comparador */}
      <Section title="Condición" theme={theme}>
        <ChipsRow
          options={COMPARATORS.map((c) => ({ value: c, label: COMP_LABELS[c] }))}
          selected={form.comparator}
          onSelect={(v) => update('comparator', v)}
        />
      </Section>

      {/* Umbrales */}
      {form.comparator === 'out_of_range' ? (
        <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Mínimo"
              unit={METRIC_METADATA[form.metric].unit}
              keyboardType="decimal-pad"
              value={form.thresholdMin}
              onChangeText={(t) => update('thresholdMin', t.replace(',', '.'))}
              error={errors.thresholdMin}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Máximo"
              unit={METRIC_METADATA[form.metric].unit}
              keyboardType="decimal-pad"
              value={form.thresholdMax}
              onChangeText={(t) => update('thresholdMax', t.replace(',', '.'))}
              error={errors.thresholdMax}
            />
          </View>
        </View>
      ) : (
        <FormField
          label={`Valor umbral`}
          unit={METRIC_METADATA[form.metric].unit}
          keyboardType="decimal-pad"
          value={form.threshold}
          onChangeText={(t) => update('threshold', t.replace(',', '.'))}
          error={errors.threshold}
        />
      )}

      {/* Severidad */}
      <Section title="Severidad" theme={theme}>
        <ChipsRow
          options={SEVERITIES.map((s) => ({ value: s, label: SEV_LABELS[s] }))}
          selected={form.severity}
          onSelect={(v) => update('severity', v)}
        />
      </Section>

      {/* Categoría */}
      <Section title="Categoría" theme={theme}>
        <ChipsRow
          options={CATEGORIES.map((c) => ({ value: c, label: CAT_LABELS[c] }))}
          selected={form.category}
          onSelect={(v) => update('category', v)}
        />
      </Section>

      {/* Alcance */}
      <Section title="Alcance" theme={theme}>
        <ChipsRow
          options={[
            { value: 'global' as const, label: 'Todas las fincas' },
            { value: 'farm' as const, label: 'Finca' },
            { value: 'parcel' as const, label: 'Parcela' },
          ]}
          selected={form.scopeKind}
          onSelect={(v) => update('scopeKind', v)}
        />
        {(form.scopeKind === 'farm' || form.scopeKind === 'parcel') && farms.length > 0 ? (
          <View style={{ marginTop: 8 }}>
            <ChipsRow
              options={farms.map((f) => ({ value: f.id, label: f.name }))}
              selected={form.scopeFarmId}
              onSelect={(v) => update('scopeFarmId', v)}
            />
          </View>
        ) : null}
        {form.scopeKind === 'parcel' && parcelsForScope.length > 0 ? (
          <View style={{ marginTop: 8 }}>
            <ChipsRow
              options={parcelsForScope.map((p) => ({ value: p.id, label: p.name }))}
              selected={form.scopeParcelId}
              onSelect={(v) => update('scopeParcelId', v)}
            />
          </View>
        ) : null}
      </Section>

      {/* Tiempos */}
      <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
        <View style={{ flex: 1 }}>
          <FormField
            label="Duración mínima"
            unit="min"
            keyboardType="number-pad"
            value={form.durationMinutes}
            onChangeText={(t) => update('durationMinutes', t.replace(/[^0-9]/g, ''))}
            error={errors.durationMinutes}
            helper="0 = dispara con la primera lectura"
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Cooldown"
            unit="min"
            keyboardType="number-pad"
            value={form.cooldownMinutes}
            onChangeText={(t) => update('cooldownMinutes', t.replace(/[^0-9]/g, ''))}
            error={errors.cooldownMinutes}
            helper="Tiempo sin volver a alertar"
          />
        </View>
      </View>

      {/* Canales */}
      <Section title="Notificar por" theme={theme}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {CHANNELS.map((ch) => {
            const selected = form.channels.has(ch);
            return (
              <Pressable
                key={ch}
                onPress={() => {
                  const next = new Set(form.channels);
                  if (next.has(ch)) next.delete(ch);
                  else next.add(ch);
                  update('channels', next);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: theme.radius.pill,
                  backgroundColor: selected ? theme.colors.brand.primary : theme.colors.bg.muted,
                  borderWidth: 1,
                  borderColor: selected ? theme.colors.brand.primary : theme.colors.border.subtle,
                }}
              >
                <Text
                  style={[
                    textStyle(theme.typography.caption),
                    {
                      color: selected ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {CH_LABELS[ch]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      {/* Habilitada */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Text
          style={[
            textStyle(theme.typography.body),
            { color: theme.colors.text.primary },
          ]}
        >
          Regla habilitada
        </Text>
        <Switch
          value={form.enabled}
          onValueChange={(v) => update('enabled', v)}
          trackColor={{ false: theme.colors.border.strong, true: theme.colors.brand.primary }}
        />
      </View>

      {/* Acciones */}
      <View
        style={{
          flexDirection: 'row',
          gap: theme.spacing.space2,
          marginTop: theme.spacing.space3,
        }}
      >
        <View style={{ flex: 1 }}>
          <Button label="Cancelar" variant="secondary" onPress={onCancel} fullWidth />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={initial ? 'Guardar' : 'Crear regla'}
            variant="primary"
            onPress={handleSubmit}
            fullWidth
          />
        </View>
      </View>
    </ScrollView>
  );
}

/* ─────────────────── helpers visuales internos ─────────────────── */

function Section({
  title,
  children,
  theme,
}: {
  title: string;
  children: React.ReactNode;
  theme: ReturnType<typeof useTheme>['theme'];
}) {
  return (
    <View style={{ gap: theme.spacing.space2 }}>
      <Text
        style={[
          textStyle(theme.typography.footnote),
          { color: theme.colors.text.secondary, fontWeight: '600' },
        ]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function ChipsRow<V extends string>({
  options,
  selected,
  onSelect,
}: {
  options: { value: V; label: string }[];
  selected: V;
  onSelect: (v: V) => void;
}) {
  const { theme } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {options.map((opt) => {
          const isOn = opt.value === selected;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onSelect(opt.value)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: theme.radius.pill,
                backgroundColor: isOn ? theme.colors.brand.primary : theme.colors.bg.muted,
                borderWidth: 1,
                borderColor: isOn ? theme.colors.brand.primary : theme.colors.border.subtle,
              }}
            >
              <Text
                style={[
                  textStyle(theme.typography.caption),
                  {
                    color: isOn ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                    fontWeight: '600',
                  },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
