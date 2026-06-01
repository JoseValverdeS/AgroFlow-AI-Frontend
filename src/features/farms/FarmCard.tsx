import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { Farm } from '@/types';

interface FarmCardProps {
  farm: Farm;
}

export function FarmCard({ farm }: FarmCardProps) {
  return (
    <Card>
      <Text style={styles.name}>{farm.name}</Text>
      <Text>{farm.areaHectares} ha</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
});
