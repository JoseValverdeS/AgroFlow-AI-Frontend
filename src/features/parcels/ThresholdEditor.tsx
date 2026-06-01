import { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import {
  METRIC_METADATA,
  defaultThresholdsFor,
} from '@/features/crops/cropProfiles';
import type { CropType, MetricThreshold, SensorMetric, ThresholdMap } from '@/types';

interface ThresholdEditorProps {
  /** Cultivo de la parcela. Define los defaults sugeridos. */
  crop: CropType;
  /** Mapa actual de umbrales (puede estar incompleto). */
  thresholds: ThresholdMap;
  /** Callback al modificar. Devuelve el map nuevo completo. */
  onChange: (next: ThresholdMap) => void;
  /** Permite expandir/colapsar la sección. */
  expanded: boolean;
  onToggleExpanded: () => void;
}

/**
 * Editor de umbrales por métrica para una parcela. Cada métrica del perfil
 * del cultivo aparece como una fila con 4 inputs (críticoBajo, idealBajo,
 * idealAlto, críticoAlto) y un toggle para apagarla.
 *
 * UX:
 *  - Iniciar plegado: en muchos casos los defaults ya alcanzan.
 *  - Mostrar valor sugerido como placeholder gris cuando el campo está
 *    vacío, para que el usuario sepa cuál era el default.
 *  - Botón "Restaurar defaults" arriba a la derecha.
 *  - Si una métrica no aparece en `thresholds` y el cultivo no la define
 *    por default, no se muestra (sería ruido).
 */
export function ThresholdEditor({
  crop,
  thresholds,
  onChange,
  expanded,
  onToggleExpanded,
}: ThresholdEditorProps) {
  const { theme } = useTheme();

  const defaults = useMemo(() => defaultThresholdsFor(crop), [crop]);

  // Métricas a mostrar = unión de las del default y las custom guardadas.
  const metricsToShow = useMemo(() => {
    const set = new Set<SensorMetric>([
      ...(Object.keys(defaults) as SensorMetric[]),
      ...(Object.keys(thresholds) as SensorMetric[]),
    ]);
    return Array.from(set);
  }, [defaults, thresholds]);

  const enabledCount = useMemo(() => {
    let c = 0;
    for (const t of Object.values(thresholds)) {
      if (t?.enabled) c++;
    }
    return c;
  }, [thresholds]);

  const handleField = (
    metric: SensorMetric,
    field: 'criticalMin' | 'idealMin' | 'idealMax' | 'criticalMax',
    text: string,
  ) => {
    const current: MetricThreshold = thresholds[metric] ?? {
      metric,
      unit: METRIC_METADATA[metric].unit,
      enabled: true,
    };
    const cleaned = text.replace(',', '.');
    const num = cleaned === '' || cleaned === '-' ? undefined : parseFloat(cleaned);
    const v = Number.isFinite(num) ? num : undefined;
    const nextThreshold: MetricThreshold = { ...current, [field]: v };
    onChange({ ...thresholds, [metric]: nextThreshold });
  };

  const handleEnabled = (metric: SensorMetric, enabled: boolean) => {
    const current: MetricThreshold =
      thresholds[metric] ??
      defaults[metric] ?? {
        metric,
        unit: METRIC_METADATA[metric].unit,
        enabled: true,
      };
    onChange({ ...thresholds, [metric]: { ...current, enabled } });
  };

  const restoreDefaults = () => {
    onChange(defaultThresholdsFor(crop));
  };

  return (
    <View style={{ gap: theme.spacing.space2 }}>
      {/* Header colapsable */}
      <Pressable
        onPress={onToggleExpanded}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={[
          styles.headerRow,
          {
            backgroundColor: theme.colors.bg.surface,
            borderColor: theme.colors.border.subtle,
            borderRadius: theme.radius.md,
            padding: theme.spacing.space3,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.text.primary },
            ]}
          >
            Umbrales del cultivo
          </Text>
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: theme.colors.text.secondary, marginTop: 2 },
            ]}
          >
            {enabledCount} métricas activas · valores sugeridos para {crop}
          </Text>
        </View>
        <Feather
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.text.secondary}
        />
      </Pressable>

      {expanded ? (
        <View style={{ gap: theme.spacing.space3 }}>
          <Pressable
            onPress={restoreDefaults}
            accessibilityRole="button"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              alignSelf: 'flex-start',
            }}
          >
            <Feather name="refresh-ccw" size={13} color={theme.colors.brand.primary} />
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.brand.primary, fontWeight: '600' },
              ]}
            >
              Restaurar defaults del cultivo
            </Text>
          </Pressable>

          {metricsToShow.map((metric) => {
            const t = thresholds[metric];
            const def = defaults[metric];
            const enabled = t?.enabled ?? def?.enabled ?? true;
            return (
              <MetricRow
                key={metric}
                metric={metric}
                threshold={t}
                defaultThreshold={def}
                enabled={enabled}
                onEnabledChange={(v) => handleEnabled(metric, v)}
                onFieldChange={(field, text) => handleField(metric, field, text)}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/* ─────────────────── fila por métrica ─────────────────── */

interface MetricRowProps {
  metric: SensorMetric;
  threshold?: MetricThreshold;
  defaultThreshold?: MetricThreshold;
  enabled: boolean;
  onEnabledChange: (v: boolean) => void;
  onFieldChange: (
    field: 'criticalMin' | 'idealMin' | 'idealMax' | 'criticalMax',
    text: string,
  ) => void;
}

function MetricRow({
  metric,
  threshold,
  defaultThreshold,
  enabled,
  onEnabledChange,
  onFieldChange,
}: MetricRowProps) {
  const { theme } = useTheme();
  const meta = METRIC_METADATA[metric];

  const valueOf = (
    field: 'criticalMin' | 'idealMin' | 'idealMax' | 'criticalMax',
  ): string => {
    const v = threshold?.[field];
    return v === undefined ? '' : String(v);
  };

  const placeholderOf = (
    field: 'criticalMin' | 'idealMin' | 'idealMax' | 'criticalMax',
  ): string => {
    const v = defaultThreshold?.[field];
    return v === undefined ? '—' : String(v);
  };

  return (
    <View
      style={{
        backgroundColor: theme.colors.bg.surface,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border.subtle,
        padding: theme.spacing.space3,
        gap: theme.spacing.space2,
        opacity: enabled ? 1 : 0.55,
      }}
    >
      <View style={[styles.metricHeader, { gap: theme.spacing.space2 }]}>
        <Feather name={meta.icon as never} size={16} color={theme.colors.text.secondary} />
        <View style={{ flex: 1 }}>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.text.primary },
            ]}
          >
            {meta.label}
          </Text>
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.tertiary },
            ]}
            numberOfLines={2}
          >
            {meta.description}
          </Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={onEnabledChange}
          trackColor={{ false: theme.colors.border.strong, true: theme.colors.brand.primary }}
        />
      </View>

      {enabled ? (
        <View style={{ gap: 6 }}>
          <View style={[styles.fieldRow, { gap: 8 }]}>
            <ThresholdField
              label="Crítico bajo"
              unit={meta.unit}
              value={valueOf('criticalMin')}
              placeholder={placeholderOf('criticalMin')}
              onChangeText={(t) => onFieldChange('criticalMin', t)}
            />
            <ThresholdField
              label="Ideal bajo"
              unit={meta.unit}
              value={valueOf('idealMin')}
              placeholder={placeholderOf('idealMin')}
              onChangeText={(t) => onFieldChange('idealMin', t)}
            />
          </View>
          <View style={[styles.fieldRow, { gap: 8 }]}>
            <ThresholdField
              label="Ideal alto"
              unit={meta.unit}
              value={valueOf('idealMax')}
              placeholder={placeholderOf('idealMax')}
              onChangeText={(t) => onFieldChange('idealMax', t)}
            />
            <ThresholdField
              label="Crítico alto"
              unit={meta.unit}
              value={valueOf('criticalMax')}
              placeholder={placeholderOf('criticalMax')}
              onChangeText={(t) => onFieldChange('criticalMax', t)}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function ThresholdField({
  label,
  unit,
  value,
  placeholder,
  onChangeText,
}: {
  label: string;
  unit: string;
  value: string;
  placeholder: string;
  onChangeText: (t: string) => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary },
          ]}
        >
          {unit}
        </Text>
      </View>
      <TextInput
        value={value}
        onChangeText={(t) => onChangeText(t.replace(',', '.'))}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.text.tertiary}
        keyboardType="decimal-pad"
        style={{
          ...textStyle(theme.typography.body),
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.bg.muted,
          borderRadius: theme.radius.sm,
          paddingHorizontal: 10,
          paddingVertical: 8,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldRow: {
    flexDirection: 'row',
  },
});
