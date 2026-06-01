import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { SensorReading } from '@/types';
import { formatSensorReading } from './formatSensorReading';

interface SensorTileProps {
  reading: SensorReading;
}

export function SensorTile({ reading }: SensorTileProps) {
  return (
    <Card>
      <Text style={styles.metric}>{reading.metric}</Text>
      <Text style={styles.value}>{formatSensorReading(reading)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  metric: { fontSize: 12, color: '#5f6368', textTransform: 'uppercase' },
  value: { fontSize: 20, fontWeight: '700', marginTop: 4 },
});
