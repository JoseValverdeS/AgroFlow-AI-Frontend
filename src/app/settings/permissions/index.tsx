import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';

/**
 * Pantalla de permisos del dispositivo — espejo de los permisos del sistema.
 *
 * Los permisos reales del SO se gestionan vía expo-camera, expo-location,
 * expo-notifications. Esta pantalla muestra el estado conocido + un atajo
 * para abrir los ajustes nativos donde el usuario los puede revocar.
 *
 * Cuando se incorpore la integración real, hidratar `STATUS` desde los
 * hooks `usePermissions()` correspondientes.
 */

interface PermissionRow {
  id: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  description: string;
  status: 'granted' | 'denied' | 'unknown';
}

const PERMISSIONS: PermissionRow[] = [
  {
    id: 'notifications',
    icon: 'bell',
    label: 'Notificaciones',
    description: 'Para enviarte alertas críticas y recordatorios',
    status: 'granted',
  },
  {
    id: 'location',
    icon: 'map-pin',
    label: 'Ubicación',
    description: 'Para asociar fincas/parcelas con su geolocalización',
    status: 'granted',
  },
  {
    id: 'camera',
    icon: 'camera',
    label: 'Cámara',
    description: 'Para escanear códigos QR y registrar fotos de la parcela',
    status: 'unknown',
  },
  {
    id: 'storage',
    icon: 'hard-drive',
    label: 'Almacenamiento',
    description: 'Para guardar reportes exportados localmente',
    status: 'granted',
  },
  {
    id: 'background',
    icon: 'refresh-cw',
    label: 'Sincronización en segundo plano',
    description: 'Para subir lecturas mientras la app está cerrada',
    status: 'denied',
  },
];

export default function PermissionsScreen() {
  const { theme } = useTheme();

  const openSettings = () => {
    Linking.openSettings().catch(() => {
      // Silencioso: si no hay forma de abrir, el usuario puede ir manualmente.
    });
  };

  return (
    <Screen
      header={<Header title="Permisos" subtitle="Lo que la app puede usar" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="permissions-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color: theme.colors.text.secondary,
              marginBottom: theme.spacing.space3,
            },
          ]}
        >
          Los permisos los maneja tu sistema operativo. Para cambiarlos, abrí los ajustes del sistema desde el botón al final.
        </Text>

        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            overflow: 'hidden',
          }}
        >
          {PERMISSIONS.map((p, idx) => (
            <View
              key={p.id}
              testID={`permission-row-${p.id}`}
              style={[
                styles.row,
                idx < PERMISSIONS.length - 1 && {
                  borderBottomColor: theme.colors.border.subtle,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.colors.bg.muted,
                  marginRight: 12,
                }}
              >
                <Feather name={p.icon} size={16} color={theme.colors.brand.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    textStyle(theme.typography.body),
                    { color: theme.colors.text.primary },
                  ]}
                >
                  {p.label}
                </Text>
                <Text
                  style={[
                    textStyle(theme.typography.footnote),
                    { color: theme.colors.text.tertiary },
                  ]}
                  numberOfLines={2}
                >
                  {p.description}
                </Text>
              </View>
              <PermissionBadge status={p.status} />
            </View>
          ))}
        </View>

        <View style={{ marginTop: theme.spacing.space5 }}>
          <Button
            label="Abrir ajustes del sistema"
            onPress={openSettings}
            variant="secondary"
            fullWidth
            testID="permissions-open-settings"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

function PermissionBadge({ status }: { status: PermissionRow['status'] }) {
  const { theme } = useTheme();
  const palette =
    status === 'granted'
      ? { bg: theme.colors.status.success.surface, fg: theme.colors.status.success.on, label: 'Permitido' }
      : status === 'denied'
        ? { bg: theme.colors.status.danger.surface, fg: theme.colors.status.danger.on, label: 'Denegado' }
        : { bg: theme.colors.bg.muted, fg: theme.colors.text.secondary, label: 'Sin definir' };
  return (
    <View
      style={{
        backgroundColor: palette.bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: theme.radius.pill,
      }}
    >
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: palette.fg, fontWeight: '600' },
        ]}
      >
        {palette.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});
