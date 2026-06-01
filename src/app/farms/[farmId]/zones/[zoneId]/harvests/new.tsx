import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useParcelsStore } from '@/store/parcelsStore';
import { findActiveCycle } from '@/features/parcels/parcelSelectors';
import type { Harvest, HarvestUnit } from '@/types';

const UNITS: { value: HarvestUnit; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
  { value: 'tons', label: 'toneladas' },
  { value: 'units', label: 'unidades' },
  { value: 'crates', label: 'cajas' },
];

/**
 * Registrar cosecha. Asocia la cosecha al ciclo activo de la parcela si
 * existe. Calcula y muestra ingreso/ganancia neta en tiempo real para que
 * el usuario vea el impacto antes de guardar.
 */
export default function NewHarvestScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { farmId, zoneId } = useLocalSearchParams<{ farmId: string; zoneId: string }>();
  const parcel = useParcelsStore((s) => (zoneId ? s.parcelById(zoneId) : undefined));
  const allCycles = useParcelsStore((s) => s.cycles);
  const addHarvest = useParcelsStore((s) => s.addHarvest);
  const activeCycle = useMemo(
    () => (zoneId ? findActiveCycle(allCycles, zoneId) : undefined),
    [allCycles, zoneId],
  );

  const today = new Date().toISOString().slice(0, 10);
  const [harvestedAt, setHarvestedAt] = useState(today);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<HarvestUnit>('kg');
  const [unitPrice, setUnitPrice] = useState('');
  const [cost, setCost] = useState('');
  const [quality, setQuality] = useState<1 | 2 | 3 | 4 | 5 | 0>(0);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!parcel || !zoneId) {
    return (
      <Screen header={<Header title="Cosecha" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Parcela no encontrada"
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const qty = parseFloat(quantity);
  const price = parseFloat(unitPrice);
  const costN = parseFloat(cost);
  const revenue = (Number.isFinite(qty) ? qty : 0) * (Number.isFinite(price) ? price : 0);
  const net = revenue - (Number.isFinite(costN) ? costN : 0);

  const submit = () => {
    const errs: Record<string, string> = {};
    if (!Number.isFinite(qty) || qty <= 0) errs.quantity = 'Cantidad > 0.';
    if (!harvestedAt.trim()) errs.harvestedAt = 'Fecha requerida.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const input: Omit<Harvest, 'id'> = {
      parcelId: parcel.id,
      cycleId: activeCycle?.id,
      harvestedAt,
      quantity: qty,
      unit,
      unitPrice: Number.isFinite(price) ? price : undefined,
      cost: Number.isFinite(costN) ? costN : undefined,
      qualityRating: quality > 0 ? (quality as 1 | 2 | 3 | 4 | 5) : undefined,
      notes: notes.trim() || undefined,
    };
    addHarvest(input);
    router.back();
  };

  return (
    <Screen
      header={<Header title="Registrar cosecha" subtitle={parcel.name} showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {activeCycle ? (
          <View
            style={{
              backgroundColor: theme.colors.status.success.surface,
              borderRadius: theme.radius.md,
              padding: theme.spacing.space3,
            }}
          >
            <Text
              style={{
                ...textStyle(theme.typography.footnote),
                color: theme.colors.status.success.on,
              }}
            >
              Se registrará dentro del ciclo activo: {activeCycle.label}
            </Text>
          </View>
        ) : null}

        <FormField
          label="Fecha"
          placeholder="YYYY-MM-DD"
          value={harvestedAt}
          onChangeText={setHarvestedAt}
          error={errors.harvestedAt}
        />

        <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Cantidad"
              placeholder="0"
              keyboardType="decimal-pad"
              value={quantity}
              onChangeText={(t) => setQuantity(t.replace(',', '.'))}
              error={errors.quantity}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                ...textStyle(theme.typography.footnote),
                color: theme.colors.text.secondary,
                fontWeight: '600',
                marginBottom: theme.spacing.space1,
              }}
            >
              Unidad
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              {UNITS.map((u) => {
                const sel = unit === u.value;
                return (
                  <Pressable
                    key={u.value}
                    onPress={() => setUnit(u.value)}
                    style={{
                      paddingHorizontal: theme.spacing.space2,
                      paddingVertical: 6,
                      borderRadius: theme.radius.pill,
                      backgroundColor: sel ? theme.colors.brand.primary : theme.colors.bg.muted,
                    }}
                  >
                    <Text
                      style={{
                        ...textStyle(theme.typography.caption),
                        color: sel ? theme.colors.brand.onPrimary : theme.colors.text.secondary,
                        fontWeight: '600',
                      }}
                    >
                      {u.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Precio unitario"
              unit="$"
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={unitPrice}
              onChangeText={(t) => setUnitPrice(t.replace(',', '.'))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Costo"
              unit="$"
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={cost}
              onChangeText={(t) => setCost(t.replace(',', '.'))}
            />
          </View>
        </View>

        {/* Calidad */}
        <View>
          <Text
            style={{
              ...textStyle(theme.typography.footnote),
              color: theme.colors.text.secondary,
              fontWeight: '600',
              marginBottom: theme.spacing.space1,
            }}
          >
            Calidad
          </Text>
          <View style={{ flexDirection: 'row', gap: theme.spacing.space1 }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable
                key={star}
                onPress={() => setQuality((q) => (q === star ? 0 : (star as 1 | 2 | 3 | 4 | 5)))}
                hitSlop={6}
              >
                <Text style={{ fontSize: 28, color: theme.colors.status.warning.base }}>
                  {star <= quality ? '★' : '☆'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Resumen calculado */}
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
            gap: 4,
          }}
        >
          <Row label="Ingreso bruto" value={`$${revenue.toFixed(2)}`} />
          <Row label="Costo" value={`$${(Number.isFinite(costN) ? costN : 0).toFixed(2)}`} />
          <View
            style={{
              height: 1,
              backgroundColor: theme.colors.border.subtle,
              marginVertical: 6,
            }}
          />
          <Row
            label="Ganancia neta"
            value={`${net >= 0 ? '+' : '−'}$${Math.abs(net).toFixed(2)}`}
            accent={
              net >= 0 ? theme.colors.status.success.base : theme.colors.status.danger.base
            }
            bold
          />
        </View>

        <FormField
          label="Notas (opcional)"
          placeholder="Observaciones de la cosecha"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
        />

        <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
          <View style={{ flex: 1 }}>
            <Button label="Cancelar" variant="secondary" onPress={() => router.back()} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Guardar cosecha" variant="primary" onPress={submit} fullWidth />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function Row({
  label,
  value,
  accent,
  bold,
}: {
  label: string;
  value: string;
  accent?: string;
  bold?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text
        style={{
          ...textStyle(theme.typography.footnote),
          color: theme.colors.text.secondary,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          ...textStyle(bold ? theme.typography.bodyEmphasis : theme.typography.footnote),
          color: accent ?? theme.colors.text.primary,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
