import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { FormField } from '@/components/ui/FormField';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import {
  dateFormatLabel,
  languageLabel,
  temperatureUnitLabel,
  unitSystemLabel,
  usePreferencesStore,
  type DateFormat,
  type LanguageCode,
  type TemperatureUnit,
  type UnitSystem,
} from '@/store/preferencesStore';

/**
 * Pantalla de unidades y región — agrupa todos los formatos visibles en la
 * app: sistema métrico vs imperial, escala de temperatura, formato de fecha,
 * idioma, etiqueta libre de región.
 */
export default function UnitsScreen() {
  const { theme } = useTheme();
  const units = usePreferencesStore((s) => s.units);
  const setFlag = usePreferencesStore((s) => s.setUnitsFlag);

  const [region, setRegion] = useState(units.region);

  return (
    <Screen
      header={<Header title="Unidades y región" subtitle="Formato de medidas e idioma" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="units-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <SegmentedField
          title="SISTEMA"
          options={[
            { id: 'metric', label: 'Métrico (m, kg, ha)' },
            { id: 'imperial', label: 'Imperial (ft, lb, ac)' },
          ]}
          value={units.system}
          onChange={(v) => setFlag('system', v as UnitSystem)}
          captionFor={(v) => unitSystemLabel(v as UnitSystem)}
        />

        <SegmentedField
          title="TEMPERATURA"
          options={[
            { id: 'celsius', label: 'Celsius (°C)' },
            { id: 'fahrenheit', label: 'Fahrenheit (°F)' },
          ]}
          value={units.temperature}
          onChange={(v) => setFlag('temperature', v as TemperatureUnit)}
          captionFor={(v) => temperatureUnitLabel(v as TemperatureUnit)}
        />

        <SegmentedField
          title="FORMATO DE FECHA"
          options={[
            { id: 'dmy', label: 'DD/MM/AAAA' },
            { id: 'mdy', label: 'MM/DD/AAAA' },
            { id: 'ymd', label: 'AAAA-MM-DD' },
          ]}
          value={units.dateFormat}
          onChange={(v) => setFlag('dateFormat', v as DateFormat)}
          captionFor={(v) => dateFormatLabel(v as DateFormat)}
        />

        <SegmentedField
          title="IDIOMA"
          options={[
            { id: 'es', label: 'Español' },
            { id: 'en', label: 'English' },
            { id: 'pt', label: 'Português' },
          ]}
          value={units.language}
          onChange={(v) => setFlag('language', v as LanguageCode)}
          captionFor={(v) => languageLabel(v as LanguageCode)}
        />

        <Text
          style={[
            textStyle(theme.typography.caption),
            styles.heading,
            { color: theme.colors.text.tertiary, marginTop: theme.spacing.space5 },
          ]}
        >
          REGIÓN
        </Text>
        <FormField
          label="País / Región"
          value={region}
          onChangeText={(t) => setRegion(t)}
          onBlur={() => setFlag('region', region.trim() || 'Costa Rica')}
          placeholder="Costa Rica"
          testID="units-region-field"
          helper="Se usa para personalizar pronósticos y referencias agronómicas."
        />
      </ScrollView>
    </Screen>
  );
}

interface SegOption {
  id: string;
  label: string;
}

interface SegmentedFieldProps {
  title: string;
  options: SegOption[];
  value: string;
  onChange: (next: string) => void;
  captionFor?: (value: string) => string;
}

function SegmentedField({ title, options, value, onChange, captionFor }: SegmentedFieldProps) {
  const { theme } = useTheme();
  return (
    <View style={{ marginBottom: 24 }}>
      <Text
        style={[
          textStyle(theme.typography.caption),
          styles.heading,
          { color: theme.colors.text.tertiary },
        ]}
      >
        {title}
      </Text>
      <View
        style={{
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border.subtle,
          overflow: 'hidden',
        }}
      >
        {options.map((opt, idx) => {
          const selected = opt.id === value;
          return (
            <Pressable
              key={opt.id}
              onPress={() => onChange(opt.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              testID={`segmented-${title.toLowerCase()}-${opt.id}`}
              style={({ pressed }) => [
                styles.segRow,
                idx < options.length - 1 && {
                  borderBottomColor: theme.colors.border.subtle,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
                pressed && { backgroundColor: theme.colors.bg.muted },
              ]}
            >
              <Text
                style={[
                  textStyle(theme.typography.body),
                  {
                    color: theme.colors.text.primary,
                    fontWeight: selected ? '600' : '400',
                    flex: 1,
                  },
                ]}
              >
                {opt.label}
              </Text>
              {selected ? (
                <Text
                  style={[
                    textStyle(theme.typography.body),
                    { color: theme.colors.brand.primary, fontWeight: '700' },
                  ]}
                >
                  ✓
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {captionFor ? (
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary, marginTop: 6, paddingHorizontal: 4 },
          ]}
        >
          Activo: {captionFor(value)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  heading: { marginBottom: 8, paddingHorizontal: 4, letterSpacing: 0.6 },
  segRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 48,
  },
});
