import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { usePreferencesStore } from '@/store/preferencesStore';
import type { SettingsRowItem } from '@/features/settings/types';

/**
 * Pantalla de privacidad y datos. Toggles para telemetría/crash reports +
 * acciones puntuales (exportar mis datos, restablecer preferencias).
 *
 * La exportación real producirá un JSON con farms/parcels/sensors/alerts del
 * usuario. Por ahora solo confirma al usuario que la solicitud quedó.
 */
export default function PrivacyScreen() {
  const { theme } = useTheme();
  const privacy = usePreferencesStore((s) => s.privacy);
  const setFlag = usePreferencesStore((s) => s.setPrivacyFlag);
  const reset = usePreferencesStore((s) => s.reset);

  const items: SettingsRowItem[] = useMemo(
    () => [
      {
        id: 'analytics',
        label: 'Telemetría de uso',
        type: 'toggle',
        value: privacy.analytics,
        description: 'Datos anónimos para mejorar la experiencia',
      },
      {
        id: 'crashReports',
        label: 'Reportes de error',
        type: 'toggle',
        value: privacy.crashReports,
        description: 'Enviar trazas cuando la app falle',
      },
      {
        id: 'shareLocation',
        label: 'Compartir ubicación de fincas',
        type: 'toggle',
        value: privacy.shareLocation,
        description: 'Para servicios meteorológicos y partners',
      },
      {
        id: 'weatherSharing',
        label: 'Datos meteorológicos externos',
        type: 'toggle',
        value: privacy.weatherSharing,
        description: 'Sincroniza pronósticos de proveedores externos',
      },
    ],
    [privacy],
  );

  const handleExport = () => {
    Alert.alert(
      'Exportar mis datos',
      'Vas a generar un archivo con tus fincas, parcelas, sensores y alertas. Te lo enviaremos por correo cuando esté listo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Solicitar',
          onPress: () =>
            Alert.alert('Solicitud recibida', 'Te avisamos por correo cuando tu archivo esté listo.'),
        },
      ],
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Restablecer preferencias',
      'Vas a volver a los valores por defecto de notificaciones, unidades, sincronización, IA y privacidad. Esto no afecta tu cuenta ni tus datos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restablecer',
          style: 'destructive',
          onPress: () => {
            reset();
            Alert.alert('Listo', 'Tus preferencias volvieron a los valores por defecto.');
          },
        },
      ],
    );
  };

  return (
    <Screen
      header={<Header title="Datos y privacidad" subtitle="Cómo se usan tus datos" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="privacy-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <SettingsSection
          title="USO DE DATOS"
          items={items}
          onToggle={(item, next) => setFlag(item.id as keyof typeof privacy, next as never)}
        />

        <View style={{ gap: theme.spacing.space2 }}>
          <Button
            label="Exportar mis datos"
            onPress={handleExport}
            variant="secondary"
            fullWidth
            testID="privacy-export-button"
          />
          <Button
            label="Restablecer preferencias"
            onPress={handleReset}
            variant="ghost"
            fullWidth
            testID="privacy-reset-button"
          />
        </View>

        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color: theme.colors.text.tertiary,
              textAlign: 'center',
              marginTop: theme.spacing.space5,
            },
          ]}
        >
          Cumplimos con la legislación de protección de datos de tu país. Podés revocar consentimientos en cualquier momento.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
});
