import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type {
  ActuatorKind,
  BoardModel,
  CameraModel,
  Connectivity,
  DeviceRole,
  DeviceTemplate,
  PowerSource,
  SensorMetric,
  TemplateActuator,
  TemplateCamera,
  TemplateSensorChannel,
} from '@/types';

const BOARDS: { value: BoardModel; label: string }[] = [
  { value: 'rpi4-2gb', label: 'RPi 4 2GB' },
  { value: 'rpi4-4gb', label: 'RPi 4 4GB' },
  { value: 'rpi4-8gb', label: 'RPi 4 8GB' },
  { value: 'rpi5', label: 'RPi 5' },
  { value: 'esp32', label: 'ESP32' },
  { value: 'custom', label: 'Custom' },
];

const POWERS: { value: PowerSource; label: string }[] = [
  { value: 'mains', label: 'Red electrica' },
  { value: 'battery', label: 'Bateria' },
  { value: 'solar', label: 'Solar' },
  { value: 'mains+ups', label: 'Red + UPS' },
];

const CONNECTIVITIES: Connectivity[] = ['wifi', 'ethernet', '4g', 'lora', 'zigbee'];

const ROLES: DeviceRole[] = ['multipurpose', 'sensors', 'camera', 'irrigation', 'automation', 'backup'];

const SENSOR_METRICS: { value: SensorMetric; label: string }[] = [
  { value: 'soil_moisture', label: 'Humedad suelo' },
  { value: 'soil_temperature', label: 'Temp. suelo' },
  { value: 'air_temperature', label: 'Temp. aire' },
  { value: 'humidity', label: 'Humedad rel.' },
  { value: 'ph', label: 'pH' },
  { value: 'ec', label: 'Conductividad' },
  { value: 'light_intensity', label: 'Luz' },
];

const CAMERA_MODELS: { value: CameraModel; label: string }[] = [
  { value: 'imx500', label: 'IMX500' },
  { value: 'imx708', label: 'IMX708' },
  { value: 'usb', label: 'USB' },
  { value: 'rtsp-external', label: 'RTSP externa' },
];

const ACTUATOR_KINDS: { value: ActuatorKind; label: string }[] = [
  { value: 'pump', label: 'Bomba' },
  { value: 'sprinkler', label: 'Aspersor' },
  { value: 'light', label: 'Luz' },
  { value: 'valve', label: 'Valvula' },
  { value: 'fan', label: 'Ventilador' },
  { value: 'heater', label: 'Calefactor' },
];

export interface TemplateFormValue {
  name: string;
  description: string;
  hardware: { boardModel: BoardModel; powerSource: PowerSource; connectivity: Connectivity[] };
  peripherals: {
    cameras: TemplateCamera[];
    sensors: TemplateSensorChannel[];
    actuators: TemplateActuator[];
  };
  suggestedRoles: DeviceRole[];
}

interface TemplateFormProps {
  initial?: DeviceTemplate;
  submitLabel: string;
  onSubmit: (value: TemplateFormValue) => void;
  onCancel: () => void;
}

/**
 * Formulario reutilizable para crear/editar DeviceTemplate. La diferencia
 * entre new y edit vive en el caller (que decide submitLabel y handler).
 */
export function TemplateForm({ initial, submitLabel, onSubmit, onCancel }: TemplateFormProps) {
  const { styles, theme } = useThemedStyles(makeStyles);

  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [boardModel, setBoardModel] = useState<BoardModel>(initial?.hardware.boardModel ?? 'rpi4-4gb');
  const [powerSource, setPowerSource] = useState<PowerSource>(initial?.hardware.powerSource ?? 'mains');
  const [connectivity, setConnectivity] = useState<Connectivity[]>(initial?.hardware.connectivity ?? ['wifi']);
  const [suggestedRoles, setSuggestedRoles] = useState<DeviceRole[]>(initial?.suggestedRoles ?? ['multipurpose']);
  const [cameras, setCameras] = useState<TemplateCamera[]>(initial?.peripherals.cameras ?? []);
  const [sensors, setSensors] = useState<TemplateSensorChannel[]>(initial?.peripherals.sensors ?? []);
  const [actuators, setActuators] = useState<TemplateActuator[]>(initial?.peripherals.actuators ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggle = <T,>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const addCamera = () =>
    setCameras((cs) => [...cs, { model: 'imx500', count: 1, aiOnDevice: true }]);
  const updateCamera = (idx: number, patch: Partial<TemplateCamera>) =>
    setCameras((cs) => cs.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  const removeCamera = (idx: number) =>
    setCameras((cs) => cs.filter((_, i) => i !== idx));

  const addSensor = () =>
    setSensors((ss) => [...ss, { metric: 'soil_moisture', count: 1, sampleEveryMinutes: 30 }]);
  const updateSensor = (idx: number, patch: Partial<TemplateSensorChannel>) =>
    setSensors((ss) => ss.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const removeSensor = (idx: number) =>
    setSensors((ss) => ss.filter((_, i) => i !== idx));

  const addActuator = () =>
    setActuators((as) => [...as, { kind: 'pump', count: 1 }]);
  const updateActuator = (idx: number, patch: Partial<TemplateActuator>) =>
    setActuators((as) => as.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  const removeActuator = (idx: number) =>
    setActuators((as) => as.filter((_, i) => i !== idx));

  const handleSubmit = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Pon un nombre.';
    if (!description.trim()) errs.description = 'Pon una descripcion.';
    if (connectivity.length === 0) errs.connectivity = 'Elige al menos una.';
    if (suggestedRoles.length === 0) errs.roles = 'Elige al menos un rol.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSubmit({
      name: name.trim(),
      description: description.trim(),
      hardware: { boardModel, powerSource, connectivity },
      peripherals: { cameras, sensors, actuators },
      suggestedRoles,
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
        label="Nombre"
        placeholder="Ej. RPi-Mi-Hortaliza"
        value={name}
        onChangeText={setName}
        error={errors.name}
      />
      <FormField
        label="Descripcion"
        placeholder="Para que sirve esta plantilla"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        multiline
        numberOfLines={2}
      />

      <PillGroup label="Board" options={BOARDS} value={boardModel} onChange={setBoardModel} />
      <PillGroup label="Alimentacion" options={POWERS} value={powerSource} onChange={setPowerSource} />

      <MultiPillGroup
        label="Conectividad"
        options={CONNECTIVITIES.map((c) => ({ value: c, label: c.toUpperCase() }))}
        values={connectivity}
        onToggle={(v) => setConnectivity((arr) => toggle(arr, v))}
        error={errors.connectivity}
      />

      <MultiPillGroup
        label="Roles sugeridos"
        options={ROLES.map((r) => ({ value: r, label: r }))}
        values={suggestedRoles}
        onToggle={(v) => setSuggestedRoles((arr) => toggle(arr, v))}
        error={errors.roles}
      />

      {/* Camaras */}
      <View style={styles.section}>
        <SectionHead title="Camaras" onAdd={addCamera} />
        {cameras.length === 0 ? (
          <Text style={styles.muted}>Sin camaras.</Text>
        ) : (
          cameras.map((cam, idx) => (
            <View key={idx} style={styles.itemBlock}>
              <PillGroup
                label="Modelo"
                options={CAMERA_MODELS}
                value={cam.model}
                onChange={(v) => updateCamera(idx, { model: v })}
              />
              <View style={styles.row}>
                <FormField
                  label="Cantidad"
                  value={String(cam.count)}
                  onChangeText={(t) => updateCamera(idx, { count: Math.max(1, parseInt(t, 10) || 1) })}
                  keyboardType="number-pad"
                />
                <Pressable
                  onPress={() => removeCamera(idx)}
                  accessibilityLabel="Eliminar camara"
                  style={styles.deleteBtn}
                >
                  <Feather name="trash-2" size={16} color={theme.colors.status.danger.base} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Sensores */}
      <View style={styles.section}>
        <SectionHead title="Sensores" onAdd={addSensor} />
        {sensors.length === 0 ? (
          <Text style={styles.muted}>Sin sensores.</Text>
        ) : (
          sensors.map((s, idx) => (
            <View key={idx} style={styles.itemBlock}>
              <PillGroup
                label="Metrica"
                options={SENSOR_METRICS}
                value={s.metric}
                onChange={(v) => updateSensor(idx, { metric: v })}
              />
              <View style={styles.row}>
                <FormField
                  label="Cantidad"
                  value={String(s.count)}
                  onChangeText={(t) => updateSensor(idx, { count: Math.max(1, parseInt(t, 10) || 1) })}
                  keyboardType="number-pad"
                />
                <FormField
                  label="Cada (min)"
                  value={String(s.sampleEveryMinutes)}
                  onChangeText={(t) =>
                    updateSensor(idx, { sampleEveryMinutes: Math.max(1, parseInt(t, 10) || 1) })
                  }
                  keyboardType="number-pad"
                />
                <Pressable
                  onPress={() => removeSensor(idx)}
                  accessibilityLabel="Eliminar sensor"
                  style={styles.deleteBtn}
                >
                  <Feather name="trash-2" size={16} color={theme.colors.status.danger.base} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Actuadores */}
      <View style={styles.section}>
        <SectionHead title="Actuadores" onAdd={addActuator} />
        {actuators.length === 0 ? (
          <Text style={styles.muted}>Sin actuadores.</Text>
        ) : (
          actuators.map((a, idx) => (
            <View key={idx} style={styles.itemBlock}>
              <PillGroup
                label="Tipo"
                options={ACTUATOR_KINDS}
                value={a.kind}
                onChange={(v) => updateActuator(idx, { kind: v })}
              />
              <View style={styles.row}>
                <FormField
                  label="Cantidad"
                  value={String(a.count)}
                  onChangeText={(t) => updateActuator(idx, { count: Math.max(1, parseInt(t, 10) || 1) })}
                  keyboardType="number-pad"
                />
                <Pressable
                  onPress={() => removeActuator(idx)}
                  accessibilityLabel="Eliminar actuador"
                  style={styles.deleteBtn}
                >
                  <Feather name="trash-2" size={16} color={theme.colors.status.danger.base} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
        <View style={{ flex: 1 }}>
          <Button label="Cancelar" variant="secondary" onPress={onCancel} fullWidth />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={submitLabel} variant="primary" onPress={handleSubmit} fullWidth />
        </View>
      </View>
    </ScrollView>
  );
}

interface SectionHeadProps {
  title: string;
  onAdd: () => void;
}

function SectionHead({ title, onAdd }: SectionHeadProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable onPress={onAdd} style={styles.addBtn}>
        <Feather name="plus" size={14} color={theme.colors.brand.onPrimary} />
        <Text style={styles.addBtnText}>Agregar</Text>
      </Pressable>
    </View>
  );
}

interface PillGroupProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

function PillGroup<T extends string>({ label, options, value, onChange }: PillGroupProps<T>) {
  const { styles, theme } = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: theme.spacing.space2 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipsRow}>
        {options.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={({ pressed }) => [
              styles.chip,
              value === opt.value ? { backgroundColor: theme.colors.brand.primary } : null,
              pressed ? { opacity: 0.85 } : null,
            ]}
          >
            <Text
              style={{
                ...textStyle(theme.typography.footnote),
                fontWeight: '600',
                color: value === opt.value ? theme.colors.brand.onPrimary : theme.colors.text.primary,
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

interface MultiPillGroupProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  values: T[];
  onToggle: (v: T) => void;
  error?: string;
}

function MultiPillGroup<T extends string>({
  label,
  options,
  values,
  onToggle,
  error,
}: MultiPillGroupProps<T>) {
  const { styles, theme } = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: theme.spacing.space2 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipsRow}>
        {options.map((opt) => {
          const active = values.includes(opt.value);
          return (
            <Pressable
              key={opt.value}
              onPress={() => onToggle(opt.value)}
              style={({ pressed }) => [
                styles.chip,
                active ? { backgroundColor: theme.colors.brand.primary } : null,
                pressed ? { opacity: 0.85 } : null,
              ]}
            >
              <Text
                style={{
                  ...textStyle(theme.typography.footnote),
                  fontWeight: '600',
                  color: active ? theme.colors.brand.onPrimary : theme.colors.text.primary,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  label: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
    fontWeight: '600' as const,
  },
  chipsRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  chip: {
    paddingHorizontal: t.spacing.space3,
    paddingVertical: t.spacing.space1 + 2,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.bg.muted,
  },
  section: {
    backgroundColor: t.colors.bg.surface,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border.subtle,
    padding: t.spacing.space3,
    gap: t.spacing.space2,
  },
  sectionHead: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  sectionTitle: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  addBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: t.spacing.space2,
    paddingVertical: 4,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.brand.primary,
  },
  addBtnText: {
    ...textStyle(t.typography.caption),
    color: t.colors.brand.onPrimary,
    fontWeight: '600' as const,
  },
  itemBlock: {
    gap: t.spacing.space2,
    paddingVertical: t.spacing.space2,
    borderTopWidth: 1,
    borderTopColor: t.colors.border.subtle,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    gap: t.spacing.space2,
  },
  deleteBtn: {
    paddingHorizontal: t.spacing.space2,
    paddingVertical: t.spacing.space2,
    alignSelf: 'flex-end' as const,
  },
  muted: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
    fontStyle: 'italic' as const,
  },
  error: {
    ...textStyle(t.typography.footnote),
    color: t.colors.status.danger.base,
  },
});
