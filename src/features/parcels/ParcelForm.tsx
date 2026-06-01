import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Chip } from '@/components/ui/Chip';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useParcelsStore } from '@/store/parcelsStore';
import type { CropType, ParcelStatus, ThresholdMap, Zone } from '@/types';
import { CROP_PALETTE, paletteFor } from './cropPalette';
import { gridPlantCount } from './parcelMath';
import { ParcelMapSVG } from './ParcelMapSVG';
import { DevicePicker } from '@/features/devices/DevicePicker';
import { ThresholdEditor } from './ThresholdEditor';
import { defaultThresholdsFor } from '@/features/crops/cropProfiles';

/**
 * Formulario unificado para crear/editar parcela.
 *
 * Diseño:
 *  - Lado izquierdo: campos básicos (nombre, dimensiones, plantas, estado).
 *  - Botón "Sugerir desde grid" calcula plantCount según spacing y dim.
 *  - Bloque preview con SVG en vivo a medida que se editan dimensiones.
 *  - Selector de cultivo como grid de chips coloreados.
 *  - Selector de estado.
 *  - Selector de perfil de sensor con cards (incluye opción "Sin perfil").
 *
 * Validación mínima: nombre no vacío, dimensiones > 0, plantas >= 0.
 * No usamos librería externa de forms para mantener deps pequeñas.
 */

interface ParcelFormProps {
  farmId: string;
  initial?: Zone;
  onSubmit: (parcel: Zone) => void;
  onCancel: () => void;
}

const STATUS_OPTIONS: { value: ParcelStatus; label: string }[] = [
  { value: 'planning', label: 'Planificación' },
  { value: 'growing', label: 'Crecimiento' },
  { value: 'harvesting', label: 'Cosecha' },
  { value: 'fallow', label: 'Descanso' },
];

interface FormState {
  name: string;
  cropVariety: string;
  crop: CropType;
  width: string;
  length: string;
  spacing: string;
  plantCount: string;
  plantingDate: string;
  status: ParcelStatus;
  sensorProfileId: string | undefined;
  deviceIds: string[];
  notes: string;
  thresholds: ThresholdMap;
  thresholdsExpanded: boolean;
}

export function ParcelForm({ farmId, initial, onSubmit, onCancel }: ParcelFormProps) {
  const { theme } = useTheme();
  const profiles = useParcelsStore((s) => s.sensorProfiles);

  const [form, setForm] = useState<FormState>(() => ({
    name: initial?.name ?? '',
    cropVariety: initial?.cropVariety ?? '',
    crop: initial?.crop ?? 'tomato',
    width: initial?.dimensions?.widthMeters ? String(initial.dimensions.widthMeters) : '',
    length: initial?.dimensions?.lengthMeters ? String(initial.dimensions.lengthMeters) : '',
    spacing: initial?.dimensions?.plantSpacingMeters
      ? String(initial.dimensions.plantSpacingMeters)
      : '1',
    plantCount: initial ? String(initial.plantCount) : '',
    plantingDate: initial?.plantingDate ?? '',
    status: initial?.status ?? 'planning',
    sensorProfileId: initial?.sensorProfileId,
    deviceIds: initial?.deviceIds ?? [],
    notes: initial?.notes ?? '',
    thresholds: initial?.thresholds ?? defaultThresholdsFor(initial?.crop ?? 'tomato'),
    thresholdsExpanded: false,
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const widthN = parseFloat(form.width);
  const lengthN = parseFloat(form.length);
  const spacingN = parseFloat(form.spacing);
  const plantsN = parseInt(form.plantCount, 10);

  const previewDims = useMemo(() => {
    if (Number.isFinite(widthN) && Number.isFinite(lengthN) && widthN > 0 && lengthN > 0) {
      return {
        widthMeters: widthN,
        lengthMeters: lengthN,
        plantSpacingMeters: Number.isFinite(spacingN) && spacingN > 0 ? spacingN : 1,
      };
    }
    return null;
  }, [widthN, lengthN, spacingN]);

  const suggestedPlants = useMemo(() => {
    if (!previewDims) return null;
    return gridPlantCount(previewDims);
  }, [previewDims]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((s) => {
      // Cuando cambia el cultivo, re-aplicar los defaults de umbrales SOLO
      // si el usuario aún no había tocado los actuales (heurística: el map
      // actual es exactamente igual a los defaults del crop anterior).
      if (key === 'crop' && value !== s.crop) {
        const prevDefaults = defaultThresholdsFor(s.crop);
        const sameAsPrev = JSON.stringify(prevDefaults) === JSON.stringify(s.thresholds);
        if (sameAsPrev) {
          return {
            ...s,
            [key]: value,
            thresholds: defaultThresholdsFor(value as CropType),
          };
        }
      }
      return { ...s, [key]: value };
    });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): boolean => {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Pon un nombre.';
    if (!Number.isFinite(widthN) || widthN <= 0) errs.width = 'Ancho > 0.';
    if (!Number.isFinite(lengthN) || lengthN <= 0) errs.length = 'Largo > 0.';
    if (!Number.isFinite(plantsN) || plantsN < 0) errs.plantCount = 'Cantidad inválida.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !previewDims) return;
    const m2 = previewDims.widthMeters * previewDims.lengthMeters;
    const submitted: Zone = {
      id: initial?.id ?? '',
      farmId,
      name: form.name.trim(),
      crop: form.crop,
      cropVariety: form.cropVariety.trim() || undefined,
      areaHectares: Math.round((m2 / 10_000) * 10_000) / 10_000,
      dimensions: previewDims,
      plantCount: plantsN,
      plantingDate: form.plantingDate.trim() || undefined,
      status: form.status,
      sensorProfileId: form.sensorProfileId,
      deviceIds: form.deviceIds,
      sensorIds: initial?.sensorIds ?? [],
      cameraStreamIds: initial?.cameraStreamIds ?? [],
      notes: form.notes.trim() || undefined,
      thresholds: form.thresholds,
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    };
    onSubmit(submitted);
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
      {/* Identidad */}
      <FormField
        label="Nombre de la parcela"
        placeholder="Ej. Invernadero Norte"
        value={form.name}
        onChangeText={(t) => update('name', t)}
        error={errors.name}
        autoCapitalize="words"
      />

      {/* Cultivo */}
      <View style={{ gap: theme.spacing.space2 }}>
        <Text
          style={{
            ...textStyle(theme.typography.footnote),
            color: theme.colors.text.secondary,
            fontWeight: '600',
          }}
        >
          Cultivo
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space1 }}>
          {(Object.keys(CROP_PALETTE) as CropType[]).map((c) => {
            const palette = paletteFor(c);
            const selected = form.crop === c;
            return (
              <Pressable
                key={c}
                onPress={() => update('crop', c)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={{
                  paddingHorizontal: theme.spacing.space3,
                  paddingVertical: theme.spacing.space2,
                  backgroundColor: selected ? palette.surface : theme.colors.bg.muted,
                  borderRadius: theme.radius.pill,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? palette.accent : theme.colors.border.subtle,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Text style={{ fontSize: 14 }}>{palette.glyph}</Text>
                <Text
                  style={{
                    ...textStyle(theme.typography.footnote),
                    color: selected ? palette.accent : theme.colors.text.secondary,
                    fontWeight: selected ? '600' : '400',
                  }}
                >
                  {palette.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FormField
        label="Variedad (opcional)"
        placeholder="Ej. Tomate Cherry"
        value={form.cropVariety}
        onChangeText={(t) => update('cropVariety', t)}
      />

      {/* Dimensiones */}
      <Text
        style={{
          ...textStyle(theme.typography.bodyEmphasis),
          color: theme.colors.text.primary,
          marginTop: theme.spacing.space2,
        }}
      >
        Dimensiones
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
        <View style={{ flex: 1 }}>
          <FormField
            label="Ancho"
            unit="m"
            placeholder="30"
            keyboardType="decimal-pad"
            value={form.width}
            onChangeText={(t) => update('width', t.replace(',', '.'))}
            error={errors.width}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Largo"
            unit="m"
            placeholder="40"
            keyboardType="decimal-pad"
            value={form.length}
            onChangeText={(t) => update('length', t.replace(',', '.'))}
            error={errors.length}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Espaciado"
            unit="m"
            placeholder="1.0"
            keyboardType="decimal-pad"
            value={form.spacing}
            onChangeText={(t) => update('spacing', t.replace(',', '.'))}
          />
        </View>
      </View>

      {/* Preview SVG en vivo */}
      {previewDims ? (
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
            alignItems: 'center',
            gap: theme.spacing.space2,
          }}
        >
          <ParcelMapSVG
            dimensions={previewDims}
            crop={form.crop}
            plantCount={plantsN > 0 ? plantsN : (suggestedPlants ?? 1)}
            size={220}
          />
          <Text
            style={{
              ...textStyle(theme.typography.caption),
              color: theme.colors.text.tertiary,
            }}
          >
            Vista previa · {Math.round(previewDims.widthMeters * previewDims.lengthMeters)} m²
          </Text>
        </View>
      ) : null}

      {/* Plantas */}
      <View style={{ gap: theme.spacing.space2 }}>
        <FormField
          label="Cantidad de plantas"
          placeholder="0"
          keyboardType="number-pad"
          value={form.plantCount}
          onChangeText={(t) => update('plantCount', t.replace(/[^0-9]/g, ''))}
          error={errors.plantCount}
        />
        {suggestedPlants != null ? (
          <Pressable
            onPress={() => update('plantCount', String(suggestedPlants))}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              alignSelf: 'flex-start',
            }}
          >
            <Feather name="zap" size={13} color={theme.colors.brand.primary} />
            <Text
              style={{
                ...textStyle(theme.typography.footnote),
                color: theme.colors.brand.primary,
                fontWeight: '600',
              }}
            >
              Sugerir {suggestedPlants} según espaciado
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Fecha siembra */}
      <FormField
        label="Fecha de siembra (opcional)"
        placeholder="YYYY-MM-DD"
        value={form.plantingDate}
        onChangeText={(t) => update('plantingDate', t)}
        helper="Formato libre. Ej. 2026-04-15"
      />

      {/* Estado */}
      <View style={{ gap: theme.spacing.space2 }}>
        <Text
          style={{
            ...textStyle(theme.typography.footnote),
            color: theme.colors.text.secondary,
            fontWeight: '600',
          }}
        >
          Estado
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space1 }}>
          {STATUS_OPTIONS.map((opt) => {
            const selected = form.status === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => update('status', opt.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={{
                  paddingHorizontal: theme.spacing.space3,
                  paddingVertical: theme.spacing.space2,
                  backgroundColor: selected
                    ? theme.colors.brand.primary
                    : theme.colors.bg.muted,
                  borderRadius: theme.radius.pill,
                }}
              >
                <Text
                  style={{
                    ...textStyle(theme.typography.footnote),
                    color: selected ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                    fontWeight: '600',
                  }}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Dispositivos vinculados */}
      <View style={{ gap: theme.spacing.space2 }}>
        <Text
          style={{
            ...textStyle(theme.typography.bodyEmphasis),
            color: theme.colors.text.primary,
            marginTop: theme.spacing.space2,
          }}
        >
          Dispositivos vinculados
        </Text>
        <Text
          style={{
            ...textStyle(theme.typography.footnote),
            color: theme.colors.text.secondary,
          }}
        >
          Selecciona los Raspberry Pi de la finca que controlan esta parcela. Puedes vincular varios con roles distintos (camara, sensores, riego).
        </Text>
        <DevicePicker
          farmId={farmId}
          currentParcelId={initial?.id}
          selectedIds={form.deviceIds}
          onChange={(ids) => update('deviceIds', ids)}
        />
      </View>

      {/* Umbrales del cultivo */}
      <View style={{ gap: theme.spacing.space2 }}>
        <Text
          style={{
            ...textStyle(theme.typography.bodyEmphasis),
            color: theme.colors.text.primary,
            marginTop: theme.spacing.space2,
          }}
        >
          Umbrales y alertas
        </Text>
        <Text
          style={{
            ...textStyle(theme.typography.footnote),
            color: theme.colors.text.secondary,
          }}
        >
          Cuando una lectura salga del rango ideal, el sistema generará una alerta automática.
          Comenzamos con valores sugeridos para {paletteFor(form.crop).label.toLowerCase()};
          ajusta a tu microclima.
        </Text>
        <ThresholdEditor
          crop={form.crop}
          thresholds={form.thresholds}
          onChange={(next) => update('thresholds', next)}
          expanded={form.thresholdsExpanded}
          onToggleExpanded={() => update('thresholdsExpanded', !form.thresholdsExpanded)}
        />
      </View>

      {/* Notas */}
      <FormField
        label="Notas (opcional)"
        placeholder="Detalles, observaciones, plan de rotación..."
        value={form.notes}
        onChangeText={(t) => update('notes', t)}
        multiline
        numberOfLines={3}
      />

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
            label={initial ? 'Guardar cambios' : 'Crear parcela'}
            variant="primary"
            onPress={handleSubmit}
            fullWidth
          />
        </View>
      </View>
    </ScrollView>
  );
}
