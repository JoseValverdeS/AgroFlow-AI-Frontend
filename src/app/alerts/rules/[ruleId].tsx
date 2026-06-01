import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { AlertRuleForm } from '@/features/alerts/AlertRuleForm';
import { useAlertRulesStore } from '@/store/alertRulesStore';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';

export default function EditAlertRuleScreen() {
  const router = useRouter();
  const { ruleId } = useLocalSearchParams<{ ruleId: string }>();
  const rule = useAlertRulesStore((s) => (ruleId ? s.ruleById(ruleId) : undefined));
  const updateRule = useAlertRulesStore((s) => s.updateRule);
  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);

  if (!rule) {
    return (
      <Screen header={<Header title="Editar regla" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState title="Regla no encontrada" cta={{ label: 'Volver', onPress: () => router.back() }} />
      </Screen>
    );
  }

  if (rule.source === 'system') {
    return (
      <Screen header={<Header title="Regla del sistema" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Esta regla la genera el sistema"
          description="Está vinculada a los umbrales del cultivo. Para cambiar valores, edita la parcela correspondiente. Aquí solo puedes deshabilitarla."
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header title="Editar regla" subtitle={rule.name} showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <AlertRuleForm
        initial={rule}
        farms={farms}
        parcels={parcels}
        onCancel={() => router.back()}
        onSubmit={(patch) => {
          updateRule(rule.id, patch);
          router.back();
        }}
      />
    </Screen>
  );
}
