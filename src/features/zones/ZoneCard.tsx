import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { Zone } from '@/types';

interface ZoneCardProps {
  zone: Zone;
}

export function ZoneCard({ zone }: ZoneCardProps) {
  return (
    <Card>
      <Text style={styles.name}>{zone.name}</Text>
      <Text>{zone.crop} - {zone.areaHectares} ha</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
});
