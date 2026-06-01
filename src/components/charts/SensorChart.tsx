import { Text, View } from 'react-native';
import type { SensorReading } from '@/types';

interface SensorChartProps {
  readings: SensorReading[];
}

export function SensorChart({ readings }: SensorChartProps) {
  // Implementacion del chart: no especificado (se elegira libreria mas adelante).
  return (
    <View>
      <Text>SensorChart placeholder ({readings.length} readings)</Text>
    </View>
  );
}
