import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/useTheme';
import { AuthGate } from '@/features/auth/AuthGate';
import { useSystemRulesBootstrap } from '@/features/alerts/useSystemRulesBootstrap';

function ThemedStatusBar() {
  const { mode } = useTheme();
  return <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  // Genera reglas `system` a partir de los umbrales de cada parcela mock al
  // arrancar la app. Es un no-op tras el primer mount.
  useSystemRulesBootstrap();
  return (
    <SafeAreaProvider>
      <ThemedStatusBar />
      <AuthGate>
        <Stack screenOptions={{ headerShown: false }}>
        {/* Las pantallas con header propio (`<Header title=… showBack/>`)
            heredan headerShown:false del default. Sólo declaramos overrides
            cuando hace falta presentación modal. */}
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="(auth)"
          options={{ presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="camera/index"
          options={{ presentation: 'fullScreenModal' }}
        />
        </Stack>
      </AuthGate>
    </SafeAreaProvider>
  );
}
