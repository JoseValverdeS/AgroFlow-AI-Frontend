import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { usePreferencesStore } from '@/store/preferencesStore';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import type { SettingsRowItem } from '@/features/settings/types';

/**
 * Pantalla de conectividad y sincronización. Hace dos cosas:
 *  1. Toggles para autoSync, wifiOnly, syncOnLaunch, uploadSensorBatches.
 *  2. Botón "Sincronizar ahora" que escribe `lastSyncIso` en el store y
 *     muestra el resultado.
 *
 * Cuando exista un servicio real de sync, reemplazar el `setTimeout` del
 * handleSyncNow por la llamada real y conciliar errores/éxitos.
 */
export default function SyncScreen() {
  const { theme } = useTheme();
  const sync = usePreferencesStore((s) => s.sync);
  const setFlag = usePreferencesStore((s) => s.setSyncFlag);
  const markSyncedNow = usePreferencesStore((s) => s.markSyncedNow);
  const isOnline = useOnlineStatus();
  const [syncing, setSyncing] = useState(false);

  const items: SettingsRowItem[] = useMemo(
    () => [
      {
        id: 'autoSync',
        label: 'Sincronización automática',
        type: 'toggle',
        value: sync.autoSync,
        description: 'Sube datos en segundo plano',
      },
      {
        id: 'wifiOnly',
        label: 'Solo con Wi-Fi',
        type: 'toggle',
        value: sync.wifiOnly,
        description: 'Evita usar tus datos móviles',
      },
      {
        id: 'syncOnLaunch',
        label: 'Sincronizar al abrir',
        type: 'toggle',
        value: sync.syncOnLaunch,
        description: 'Refresca datos cada vez que abrís la app',
      },
      {
        id: 'uploadSensorBatches',
        label: 'Subir lecturas pendientes',
        type: 'toggle',
        value: sync.uploadSensorBatches,
        description: 'Vacía la cola local cuando hay conexión',
      },
    ],
    [sync],
  );

  const handleSyncNow = () => {
    if (!isOnline) {
      Alert.alert('Sin conexión', 'Conectate a una red para sincronizar.');
      return;
    }
    setSyncing(true);
    // TODO(sync): conectar con el servicio real de sincronización.
    setTimeout(() => {
      markSyncedNow();
      setSyncing(false);
    }, 800);
  };

  const lastSync = sync.lastSyncIso
    ? formatIso(sync.lastSyncIso)
    : 'Nunca sincronizado';

  return (
    <Screen
      header={<Header title="Conectividad" subtitle="Sincronización con la nube" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="sync-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View
          style={{
            backgroundColor: isOnline
              ? theme.colors.status.success.surface
              : theme.colors.status.warning.surface,
            borderRadius: theme.radius.md,
            padding: theme.spacing.space3,
            marginBottom: theme.spacing.space4,
          }}
        >
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              {
                color: isOnline
                  ? theme.colors.status.success.on
                  : theme.colors.status.warning.on,
              },
            ]}
          >
            {isOnline ? 'Conectado' : 'Sin conexión'}
          </Text>
          <Text
            style={[
              textStyle(theme.typography.footnote),
              {
                color: isOnline
                  ? theme.colors.status.success.on
                  : theme.colors.status.warning.on,
                opacity: 0.85,
              },
            ]}
          >
            Última sincronización: {lastSync}
          </Text>
        </View>

        <SettingsSection
          title="OPCIONES"
          items={items}
          onToggle={(item, next) => setFlag(item.id as keyof typeof sync, next as never)}
        />

        <Button
          label={syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
          onPress={handleSyncNow}
          loading={syncing}
          disabled={syncing}
          fullWidth
          testID="sync-now-button"
        />
      </ScrollView>
    </Screen>
  );
}

function formatIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
});
