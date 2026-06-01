import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { ThemeSelector } from '@/features/settings/components/ThemeSelector';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useUiStore } from '@/store/uiStore';

/**
 * Pantalla de apariencia. Hoy expone solo el `ThemeSelector` (Claro/Oscuro/Auto)
 * y un preview en vivo. Si en futuras iteraciones se agregan más controles
 * (tamaño de tipografía, contraste alto, etc.) viven en este mismo módulo.
 */
export default function AppearanceScreen() {
  const { theme } = useTheme();
  const colorScheme = useUiStore((s) => s.colorScheme);
  const setColorScheme = useUiStore((s) => s.setColorScheme);

  return (
    <Screen
      header={<Header title="Apariencia" subtitle="Tema y visualización" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="appearance-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text
          style={[
            textStyle(theme.typography.caption),
            styles.heading,
            { color: theme.colors.text.tertiary },
          ]}
        >
          TEMA
        </Text>
        <ThemeSelector value={colorScheme} onChange={setColorScheme} />
        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color: theme.colors.text.tertiary,
              marginTop: theme.spacing.space2,
            },
          ]}
        >
          Auto cambia el tema con la preferencia del sistema operativo.
        </Text>

        <Text
          style={[
            textStyle(theme.typography.caption),
            styles.heading,
            {
              color: theme.colors.text.tertiary,
              marginTop: theme.spacing.space5,
            },
          ]}
        >
          VISTA PREVIA
        </Text>

        <View
          testID="appearance-preview"
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space4,
            gap: theme.spacing.space2,
          }}
        >
          <Text
            style={[
              textStyle(theme.typography.title3),
              { color: theme.colors.text.primary },
            ]}
          >
            Hola, así se ve la app
          </Text>
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.text.secondary },
            ]}
          >
            Texto del cuerpo en el tema activo. Las superficies, bordes y colores de marca se actualizan en vivo cuando cambiás la preferencia de arriba.
          </Text>
          <View style={styles.swatchRow}>
            <Swatch label="Marca" color={theme.colors.brand.primary} />
            <Swatch label="OK" color={theme.colors.status.success.base} />
            <Swatch label="Aviso" color={theme.colors.status.warning.base} />
            <Swatch label="Crítico" color={theme.colors.status.danger.base} />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function Swatch({ label, color }: { label: string; color: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.swatch}>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: color,
          marginBottom: 4,
        }}
      />
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: theme.colors.text.tertiary },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  heading: { marginBottom: 8, paddingHorizontal: 4, letterSpacing: 0.6 },
  swatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  swatch: { alignItems: 'center' },
});
