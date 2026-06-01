import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useTheme } from '@/theme/useTheme';
import { useParcelsStore } from '@/store/parcelsStore';

/**
 * Iniciar un nuevo ciclo de cosecha. Se exige etiqueta + fecha de inicio.
 * El backend (cuando exista) podrá auto-calcular fecha estimada según
 * cultivo; mientras tanto se acepta opcional.
 */
export default function NewCycleScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { zoneId } = useLocalSearchParams<{ farmId: string; zoneId: string }>();
  const parcel = useParcelsStore((s) => (zoneId ? s.parcelById(zoneId) : undefined));
  const startCycle = useParcelsStore((s) => s.startCycle);

  const today = new Date().toISOString().slice(0, 10);
  const [label, setLabel] = useState('');
  const [startedAt, setStartedAt] = useState(today);
  const [expectedEndAt, setExpectedEndAt] = useState('');
  const [budgetedCost, setBudgetedCost] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!parcel || !zoneId) {
    return (
      <Screen header={<Header title="Nuevo ciclo" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Parcela no encontrada"
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const submit = () => {
    const errs: Record<string, string> = {};
    if (!label.trim()) errs.label = 'Pon una etiqueta para el ciclo.';
    if (!startedAt.trim()) errs.startedAt = 'Fecha requerida.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    startCycle({
      parcelId: parcel.id,
      label: label.trim(),
      startedAt,
      expectedEndAt: expectedEndAt.trim() || undefined,
      budgetedCost: parseFloat(budgetedCost) || undefined,
      notes: notes.trim() || undefined,
    });
    router.back();
  };

  return (
    <Screen
      header={<Header title="Nuevo ciclo de cosecha" subtitle={parcel.name} showBack />}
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
        <FormField
          label="Etiqueta del ciclo"
          placeholder="Ej. Ciclo 2026 V1"
          value={label}
          onChangeText={setLabel}
          error={errors.label}
        />
        <View style={{ flexDirection: 'row', gap: theme.spacing.space3 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Fecha de inicio"
              placeholder="YYYY-MM-DD"
              value={startedAt}
              onChangeText={setStartedAt}
              error={errors.startedAt}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Cierre estimado"
              placeholder="YYYY-MM-DD"
              value={expectedEndAt}
              onChangeText={setExpectedEndAt}
              helper="Opcional"
            />
          </View>
        </View>
        <FormField
          label="Costo presupuestado"
          unit="$"
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={budgetedCost}
          onChangeText={(t) => setBudgetedCost(t.replace(',', '.'))}
          helper="Insumos, mano de obra, etc."
        />
        <FormField
          label="Notas"
          placeholder="Plan del ciclo, riesgos, objetivos..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
        />

        <View style={{ flexDirection: 'row', gap: theme.spacing.space2 }}>
          <View style={{ flex: 1 }}>
            <Button label="Cancelar" variant="secondary" onPress={() => router.back()} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Iniciar ciclo" variant="primary" onPress={submit} fullWidth />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
