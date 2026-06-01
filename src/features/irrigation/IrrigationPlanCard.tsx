import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { IrrigationPlan } from '@/types';

interface IrrigationPlanCardProps {
  plan: IrrigationPlan;
}

export function IrrigationPlanCard({ plan }: IrrigationPlanCardProps) {
  return (
    <Card>
      <Text style={styles.status}>{plan.status}</Text>
      <Text>{plan.windows.length} ventana(s)</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  status: { fontWeight: '600', marginBottom: 4, textTransform: 'capitalize' },
});
