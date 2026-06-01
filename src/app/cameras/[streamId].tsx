import { useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { HLSPlayer } from '@/components/media/HLSPlayer';

export default function CameraStreamScreen() {
  const { streamId } = useLocalSearchParams<{ streamId: string }>();
  return (
    <Screen
      header={<Header title="Cámara" showBack />}
      safeArea={['left', 'right', 'bottom']}
    >
      <HLSPlayer url={`stream://${streamId}`} />
    </Screen>
  );
}
