import { Text } from 'react-native';
import { Stack, Tabs } from 'expo-router';
import {
  renderRouter,
  testRouter,
  screen,
} from 'expo-router/testing-library';
import { useLocalSearchParams } from 'expo-router';

// Helpers compactos para reducir ruido en los casos.
const ScreenText = (label: string) => () => <Text testID={label}>{label}</Text>;
const RootStack = () => <Stack screenOptions={{ headerShown: false }} />;
const TabsLayout = () => <Tabs screenOptions={{ headerShown: false }} />;

describe('Navigation architecture', () => {
  it('Dashboard → SensorDetail empuja con sensorId tipado', async () => {
    renderRouter(
      {
        _layout: RootStack,
        '(tabs)/_layout': TabsLayout,
        '(tabs)/dashboard': ScreenText('dashboard'),
        'sensors/[sensorId]': () => {
          const { sensorId, range } =
            useLocalSearchParams<{ sensorId: string; range?: string }>();
          return <Text testID="detail">{`${sensorId}:${range ?? ''}`}</Text>;
        },
      },
      { initialUrl: '/(tabs)/dashboard' }
    );

    expect(await screen.findByTestId('dashboard')).toBeTruthy();

    testRouter.push('/sensors/sensor-42?range=7d');

    expect(await screen.findByText('sensor-42:7d')).toBeTruthy();
    expect(screen).toHavePathname('/sensors/sensor-42');
    // toHaveSearchParams incluye path params + query params resueltos.
    expect(screen).toHaveSearchParams({ sensorId: 'sensor-42', range: '7d' });
  });

  it('Farms → FarmDetail → ZoneDetail respeta jerarquía profunda (3 niveles)', async () => {
    renderRouter(
      {
        _layout: RootStack,
        '(tabs)/_layout': TabsLayout,
        '(tabs)/farms': ScreenText('farms'),
        'farms/[farmId]': () => {
          const { farmId } = useLocalSearchParams<{ farmId: string }>();
          return <Text testID="farm">{`farm:${farmId}`}</Text>;
        },
        'farms/[farmId]/zones/[zoneId]': () => {
          const { farmId, zoneId } =
            useLocalSearchParams<{ farmId: string; zoneId: string }>();
          return <Text testID="zone">{`${farmId}/${zoneId}`}</Text>;
        },
      },
      { initialUrl: '/(tabs)/farms' }
    );

    testRouter.push('/farms/f-1');
    expect(await screen.findByText('farm:f-1')).toBeTruthy();

    testRouter.push('/farms/f-1/zones/z-3');
    expect(await screen.findByText('f-1/z-3')).toBeTruthy();
    expect(screen).toHavePathname('/farms/f-1/zones/z-3');
  });

  it('Logout: replace a /(auth)/login deja back-stack vacío', async () => {
    renderRouter(
      {
        _layout: RootStack,
        '(tabs)/_layout': TabsLayout,
        '(tabs)/dashboard': ScreenText('dashboard'),
        '(auth)/_layout': RootStack,
        '(auth)/login': ScreenText('login'),
      },
      { initialUrl: '/(tabs)/dashboard' }
    );

    // Los grupos `(auth)` se eliden del pathname resuelto: /(auth)/login → /login.
    testRouter.replace('/login');

    expect(await screen.findByTestId('login')).toBeTruthy();
    expect(testRouter.canGoBack()).toBe(false);
  });

  it('Deep link sin sesión preserva `redirect` para rehidratar tras login', async () => {
    renderRouter(
      {
        _layout: RootStack,
        '(auth)/_layout': RootStack,
        '(auth)/login': () => {
          const { redirect } =
            useLocalSearchParams<{ redirect?: string }>();
          return <Text testID="redirect-param">{redirect ?? '(none)'}</Text>;
        },
      },
      // El auth-gate real estaría en `app/index.tsx`; aquí simulamos el
      // resultado: la app llegó a /(auth)/login con el destino preservado.
      { initialUrl: '/(auth)/login?redirect=/sensors/abc' }
    );

    expect(await screen.findByText('/sensors/abc')).toBeTruthy();
    expect(screen).toHaveSearchParams({ redirect: '/sensors/abc' });
  });
});