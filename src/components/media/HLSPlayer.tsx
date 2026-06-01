import { Text, View } from 'react-native';

interface HLSPlayerProps {
  url: string;
}

export function HLSPlayer({ url }: HLSPlayerProps) {
  // Reproductor HLS para Expo Go: implementacion concreta pendiente (expo-av / expo-video).
  return (
    <View>
      <Text>HLSPlayer placeholder: {url}</Text>
    </View>
  );
}
