import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { CameraStream } from '@/types';

interface CameraTileProps {
  stream: CameraStream;
}

export function CameraTile({ stream }: CameraTileProps) {
  return (
    <Card>
      <Text style={styles.name}>{stream.name}</Text>
      <Text>{stream.protocol.toUpperCase()} - {stream.status}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
});
