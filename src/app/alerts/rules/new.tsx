import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { AlertRuleForm } from '@/features/alerts/AlertRuleForm';
import { useAlertRulesStore } from '@/store/alertRulesStore';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';

export default function NewAlertRuleScreen() {
  const router = useRouter();
  const createRule = useAlertRulesStore((s) => s.createRule);
  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);

  return (
    <Screen
      header={<Header title="Nueva regla" subtitle="Define qué condición disparará una alerta" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <AlertRuleForm
        farms={farms}
        parcels={parcels}
        onCancel={() => router.back()}
        onSubmit={(rule) => {
          createRule(rule);
          router.back();
        }}
      />
    </Screen>
  );
}
