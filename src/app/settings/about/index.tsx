import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';

const APP_NAME = 'AgroFlow AI';
const REPO_URL = 'https://github.com/NebulaEngineer1/AgroFlow-AI';
const PRIVACY_URL = 'https://github.com/NebulaEngineer1/AgroFlow-AI#privacidad';
const TERMS_URL = 'https://github.com/NebulaEngineer1/AgroFlow-AI#terminos';

/**
 * Pantalla "Acerca de" — datos del build, links legales y créditos.
 *
 * Toma version + buildNumber de `expo-constants` cuando están disponibles;
 * cae al package.json si no lo están. Útil cuando el operador necesita
 * reportar un bug y le piden la versión exacta.
 */
export default function AboutScreen() {
  const { theme } = useTheme();
  const expoConfig = Constants.expoConfig;
  const version: string = expoConfig?.version ?? '1.0.0';
  const sdkVersion: string = expoConfig?.sdkVersion ?? '—';
  const buildNumber =
    Constants.nativeBuildVersion ?? Constants.nativeAppVersion ?? '—';

  return (
    <Screen
      header={<Header title="Acerca de" subtitle="Información de la app" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="about-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroBlock}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              backgroundColor: theme.colors.brand.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: theme.spacing.space2,
            }}
          >
            <Text
              style={[
                textStyle(theme.typography.title1),
                { color: theme.colors.brand.onPrimary },
              ]}
            >
              🌱
            </Text>
          </View>
          <Text
            style={[
              textStyle(theme.typography.title2),
              { color: theme.colors.text.primary },
            ]}
          >
            {APP_NAME}
          </Text>
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: theme.colors.text.secondary },
            ]}
          >
            v{version} · build {buildNumber}
          </Text>
        </View>

        <InfoBlock title="VERSIÓN">
          <InfoRow label="App" value={`v${version}`} />
          <InfoRow label="Build" value={String(buildNumber)} />
          <InfoRow label="Expo SDK" value={String(sdkVersion)} />
          <InfoRow label="Equipo" value="Nebula Engineer" />
        </InfoBlock>

        <InfoBlock title="LEGAL">
          <LinkRow label="Términos de servicio" onPress={() => Linking.openURL(TERMS_URL)} />
          <LinkRow label="Política de privacidad" onPress={() => Linking.openURL(PRIVACY_URL)} />
          <LinkRow label="Repositorio en GitHub" onPress={() => Linking.openURL(REPO_URL)} />
        </InfoBlock>

        <Text
          style={[
            textStyle(theme.typography.caption),
            {
              color: theme.colors.text.tertiary,
              textAlign: 'center',
              marginTop: theme.spacing.space5,
            },
          ]}
        >
          Hecho con 🌿 para el campo. © {new Date().getFullYear()} Nebula Engineer.
        </Text>
      </ScrollView>
    </Screen>
  );
}

function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={{ marginBottom: theme.spacing.space4 }}>
      <Text
        style={[
          textStyle(theme.typography.caption),
          {
            color: theme.colors.text.tertiary,
            marginBottom: 8,
            paddingHorizontal: 4,
            letterSpacing: 0.6,
          },
        ]}
      >
        {title}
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
        {children}
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.infoRow, { borderBottomColor: theme.colors.border.subtle }]}>
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.secondary },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.primary, fontWeight: '500' },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.linkRow,
        { borderBottomColor: theme.colors.border.subtle },
        pressed && { backgroundColor: theme.colors.bg.muted },
      ]}
    >
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.primary, flex: 1 },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.tertiary },
        ]}
      >
        ↗
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  heroBlock: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
