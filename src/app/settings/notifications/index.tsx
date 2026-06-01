import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { usePreferencesStore } from '@/store/preferencesStore';
import type { SettingsRowItem } from '@/features/settings/types';

/**
 * Pantalla de notificaciones — controla qué eventos disparan push.
 *
 * Las alertas críticas se mantienen siempre activas (`locked`) por defaults
 * de seguridad: el operador no puede silenciarlas para evitar perder un
 * evento que ponga en riesgo el cultivo. El resto son opt-in.
 */
export default function NotificationsScreen() {
  const { theme } = useTheme();
  const notif = usePreferencesStore((s) => s.notifications);
  const setFlag = usePreferencesStore((s) => s.setNotificationFlag);

  const channels: SettingsRowItem[] = useMemo(
    () => [
      {
        id: 'pushEnabled',
        label: 'Notificaciones push',
        type: 'toggle',
        value: notif.pushEnabled,
        description: 'Recibir avisos en este dispositivo',
        icon: 'bell',
      },
      {
        id: 'criticalAlerts',
        label: 'Alertas críticas',
        type: 'toggle',
        value: true,
        description: 'Siempre activas — no se pueden silenciar',
        locked: true,
      },
      {
        id: 'irrigationReminders',
        label: 'Recordatorios de riego',
        type: 'toggle',
        value: notif.irrigationReminders,
        description: 'Avisos para revisar planes y ejecuciones',
      },
      {
        id: 'weeklyReports',
        label: 'Reporte semanal',
        type: 'toggle',
        value: notif.weeklyReports,
        description: 'Resumen de la finca cada lunes',
      },
      {
        id: 'productUpdates',
        label: 'Novedades del producto',
        type: 'toggle',
        value: notif.productUpdates,
        description: 'Nuevas funciones y avisos del equipo',
      },
    ],
    [notif],
  );

  const quietHours: SettingsRowItem[] = useMemo(
    () => [
      {
        id: 'quietHoursEnabled',
        label: 'Modo no molestar',
        type: 'toggle',
        value: notif.quietHoursEnabled,
        description: `Silenciar entre ${notif.quietHoursStart} y ${notif.quietHoursEnd}`,
      },
    ],
    [notif],
  );

  return (
    <Screen
      header={<Header title="Notificaciones" subtitle="Cómo y cuándo te avisamos" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="notifications-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <SettingsSection
          title="CANALES"
          items={channels}
          onToggle={(item, next) => {
            if (item.locked) return;
            setFlag(item.id as keyof typeof notif, next);
          }}
        />
        <SettingsSection
          title="HORARIO"
          hint="Mientras esté activo, las notificaciones no críticas no sonarán."
          items={quietHours}
          onToggle={(item, next) => setFlag(item.id as keyof typeof notif, next)}
        />
        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color: theme.colors.text.tertiary,
              textAlign: 'center',
              marginTop: theme.spacing.space2,
            },
          ]}
        >
          Las alertas críticas siempre llegan aunque el modo no molestar esté activo.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
});
