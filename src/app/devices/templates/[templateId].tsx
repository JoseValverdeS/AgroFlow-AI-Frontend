import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { DeviceTemplate } from '@/types';
import { useDeviceTemplatesStore } from '@/store/deviceTemplatesStore';

const BOARD_LABEL: Record<DeviceTemplate['hardware']['boardModel'], string> = {
  'rpi4-2gb': 'Raspberry Pi 4 (2 GB)',
  'rpi4-4gb': 'Raspberry Pi 4 (4 GB)',
  'rpi4-8gb': 'Raspberry Pi 4 (8 GB)',
  rpi5: 'Raspberry Pi 5',
  esp32: 'ESP32',
  custom: 'Custom',
};

const POWER_LABEL: Record<DeviceTemplate['hardware']['powerSource'], string> = {
  mains: 'Red electrica',
  battery: 'Bateria',
  solar: 'Solar',
  'mains+ups': 'Red + UPS',
};

const ACTUATOR_LABEL: Record<string, string> = {
  pump: 'Bomba',
  sprinkler: 'Aspersor',
  light: 'Luz',
  valve: 'Valvula',
  fan: 'Ventilador',
  heater: 'Calefactor',
};

const METRIC_LABEL: Record<string, string> = {
  soil_moisture: 'Humedad suelo',
  soil_temperature: 'Temp. suelo',
  air_temperature: 'Temp. aire',
  humidity: 'Humedad rel.',
  ph: 'pH',
  ec: 'Conductividad',
  light_intensity: 'Luz',
  vpd: 'VPD',
  rainfall_24h: 'Lluvia 24h',
  wind_speed: 'Viento',
  gdd_accumulated: 'GDD',
};

/**
 * Detalle de una DeviceTemplate. Read-only para presets, con accion
 * "Duplicar" para crear una version editable. Para custom, accion
 * "Eliminar" disponible.
 */
export default function TemplateDetailScreen() {
  const router = useRouter();
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const { styles, theme } = useThemedStyles(makeStyles);

  const templates = useDeviceTemplatesStore((s) => s.templates);
  const createCustomTemplate = useDeviceTemplatesStore((s) => s.createCustomTemplate);
  const deleteTemplate = useDeviceTemplatesStore((s) => s.deleteTemplate);

  const template = useMemo(
    () => templates.find((t) => t.id === templateId),
    [templates, templateId],
  );

  if (!template) {
    return (
      <Screen header={<Header title="Plantilla" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Plantilla no encontrada"
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const duplicate = () => {
    const dup = createCustomTemplate({
      name: `${template.name} (copia)`,
      description: template.description,
      hardware: template.hardware,
      peripherals: template.peripherals,
      suggestedRoles: template.suggestedRoles,
    });
    router.replace(`/devices/templates/${dup.id}`);
  };

  return (
    <Screen
      header={
        <Header
          title={template.name}
          subtitle={template.isPreset ? 'Preset del sistema' : 'Plantilla personalizada'}
          showBack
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
        <Section title="Descripcion">
          <Text style={styles.body}>{template.description}</Text>
        </Section>

        <Section title="Hardware">
          <Row label="Board" value={BOARD_LABEL[template.hardware.boardModel]} />
          <Row label="Alimentacion" value={POWER_LABEL[template.hardware.powerSource]} />
          <View style={styles.chipsRow}>
            {template.hardware.connectivity.map((c) => (
              <Chip key={c} label={c.toUpperCase()} size="sm" />
            ))}
          </View>
        </Section>

        <Section title="Camaras">
          {template.peripherals.cameras.length === 0 ? (
            <Text style={styles.muted}>Sin camaras.</Text>
          ) : (
            template.peripherals.cameras.map((cam, idx) => (
              <Row
                key={idx}
                label={`${cam.model.toUpperCase()} x${cam.count}`}
                value={cam.aiOnDevice ? 'AI on-device' : 'Stream simple'}
              />
            ))
          )}
        </Section>

        <Section title="Sensores">
          {template.peripherals.sensors.length === 0 ? (
            <Text style={styles.muted}>Sin sensores.</Text>
          ) : (
            template.peripherals.sensors.map((s) => (
              <Row
                key={s.metric}
                label={`${METRIC_LABEL[s.metric] ?? s.metric} x${s.count}`}
                value={`cada ${s.sampleEveryMinutes} min`}
              />
            ))
          )}
        </Section>

        <Section title="Actuadores">
          {template.peripherals.actuators.length === 0 ? (
            <Text style={styles.muted}>Sin actuadores.</Text>
          ) : (
            template.peripherals.actuators.map((a) => (
              <Row
                key={a.kind}
                label={ACTUATOR_LABEL[a.kind] ?? a.kind}
                value={`x${a.count}`}
              />
            ))
          )}
        </Section>

        <Section title="Roles sugeridos">
          <View style={styles.chipsRow}>
            {template.suggestedRoles.map((r) => (
              <Chip key={r} label={r} size="sm" />
            ))}
          </View>
        </Section>

        {template.isPreset ? (
          <Button label="Duplicar para editar" variant="secondary" onPress={duplicate} fullWidth />
        ) : (
          <View style={{ gap: 12 }}>
            <Button
              label="Editar plantilla"
              variant="primary"
              onPress={() => router.push(`/devices/templates/edit/${template.id}` as never)}
              fullWidth
            />
            <Button
              label="Eliminar plantilla"
              variant="destructive"
              onPress={() => {
                deleteTemplate(template.id);
                router.back();
              }}
              fullWidth
            />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  section: {
    backgroundColor: t.colors.bg.surface,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border.subtle,
    padding: t.spacing.space3,
    gap: t.spacing.space2,
  },
  sectionTitle: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  body: {
    ...textStyle(t.typography.body),
    color: t.colors.text.primary,
  },
  muted: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
    fontStyle: 'italic' as const,
  },
  row: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingVertical: 4,
  },
  rowLabel: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
  },
  rowValue: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.primary,
    fontWeight: '500' as const,
  },
  chipsRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
});
