// Tipos de params por ruta del filesystem (expo-router).
// Complementa `experiments.typedRoutes` describiendo la forma esperada de los query params.

export type AppRoutes = {
  // Auth (full-screen, sin tab bar)
  '/(auth)/login':              { redirect?: string } | undefined;
  '/(auth)/register':           undefined;
  '/(auth)/forgot-password':    { email?: string } | undefined;

  // Tabs
  '/(tabs)':                    undefined;          // = Dashboard (index)
  '/(tabs)/dashboard':          undefined;
  '/(tabs)/farms':              undefined;
  '/(tabs)/alerts':             { severity?: 'critical' | 'warning' | 'info' } | undefined;
  '/(tabs)/settings':           undefined;

  // Push destinations (también deep-linkables)
  '/sensors/[sensorId]': {
    sensorId: string;
    range?:   '24h' | '7d' | '30d';
    from?:    string; // ISO 8601
    to?:      string; // ISO 8601
  };

  '/farms/[farmId]': {
    farmId: string;
    tab?:   'overview' | 'zones' | 'sensors';
  };

  '/farms/[farmId]/zones/[zoneId]': {
    farmId: string;
    zoneId: string;
    action?: 'irrigate' | 'edit';
  };

  '/cameras/[streamId]': {
    streamId: string;
    mode?:    'live' | 'expanded';
  };

  '/camera':     { cameraId?: string; mode?: 'live' | 'expanded' };
  '/irrigation': { zoneId?: string; farmId?: string; action?: 'start' | 'stop' };
  '/settings':   { section?: 'account' | 'notifications' | 'devices' | 'language' };
};

export type AppRouteName = keyof AppRoutes;
export type ParamsOf<R extends AppRouteName> = NonNullable<AppRoutes[R]>;