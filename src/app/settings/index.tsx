import { useCallback, useMemo } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Header } from '@/components/layout/Header';
import { getTheme, textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { ThemeMode } from '@/types/theme';
import { useUiStore } from '@/store/uiStore';
import { useAuth } from '@/features/auth/useAuth';
import {
  unitSystemLabel,
  usePreferencesStore,
} from '@/store/preferencesStore';

import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { ThemeSelector } from '@/features/settings/components/ThemeSelector';
import type {
  AccountSummary,
  SettingsData,
  SettingsRowItem,
  SettingsSection as SettingsSectionData,
  SettingsThemeMode,
} from '@/features/settings/types';
import mockJson from '@/features/settings/mock-settings.json';

const APPEARANCE_LABELS: Record<SettingsThemeMode, string> = {
  light: 'Claro',
  dark: 'Oscuro',
  system: 'Auto',
};

export interface SettingsScreenProps {
  /** Inyectable para tests; default = mock JSON. */
  data?: SettingsData;
  /** Inyectable para tests; default = useColorScheme(). */
  modeOverride?: ThemeMode;
}

export default function SettingsScreen({ data, modeOverride }: SettingsScreenProps = {}) {
  const router = useRouter();
  const { mode: themeMode } = useTheme();
  const mode: ThemeMode = modeOverride ?? themeMode;
  const theme = getTheme(mode);
  const settings = useMemo(() => data ?? (mockJson as SettingsData), [data]);

  const colorScheme = useUiStore((s) => s.colorScheme);
  const setColorScheme = useUiStore((s) => s.setColorScheme);
  const { signOut } = useAuth();
  const unitSystem = usePreferencesStore((s) => s.units.system);
  const resetPrefs = usePreferencesStore((s) => s.reset);

  // Sustituye los valores estáticos del mock por los del estado real para que
  // los rows tipo 'value' reflejen lo que el usuario ya configuró en las
  // sub-pantallas (Apariencia, Unidades, Acerca de).
  const sections = useMemo<SettingsSectionData[]>(() => {
    return settings.sections.map((section) => ({
      ...section,
      items: section.items.map((item): SettingsRowItem => {
        if (item.id === 'appearance') {
          return { ...item, value: APPEARANCE_LABELS[colorScheme] };
        }
        if (item.id === 'units') {
          return { ...item, value: unitSystemLabel(unitSystem) };
        }
        if (item.id === 'about') {
          return { ...item, value: `v${settings.appVersion}` };
        }
        return item;
      }),
    }));
  }, [settings.sections, settings.appVersion, colorScheme, unitSystem]);

  const performSignOut = useCallback(async () => {
    try {
      await signOut();
    } finally {
      router.replace('/(auth)/login');
    }
  }, [router, signOut]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      'Eliminar cuenta',
      'Esto borrará tus fincas, parcelas, sensores y alertas asociadas a esta cuenta. La acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          style: 'destructive',
          onPress: () => {
            // Segundo paso: confirmación final con texto explícito.
            Alert.alert(
              '¿Confirmás el borrado?',
              'Esta es la última oportunidad para cancelar. Vamos a desconectar tu sesión y eliminar tus datos en los próximos minutos.',
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Eliminar cuenta',
                  style: 'destructive',
                  onPress: async () => {
                    // Limpia preferencias locales antes de cerrar sesión.
                    resetPrefs();
                    // TODO(account): RPC `delete_account` en Supabase. Hoy
                    // simulamos cerrando sesión inmediatamente.
                    await performSignOut();
                  },
                },
              ],
            );
          },
        },
      ],
    );
  }, [performSignOut, resetPrefs]);

  const handlePressItem = useCallback(
    (item: SettingsRowItem) => {
      // Acciones especiales por id (las que no son simples links).
      if (item.id === 'sign-out') {
        Alert.alert(
          '¿Cerrar sesión?',
          'Vas a salir de tu cuenta en este dispositivo.',
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Cerrar sesión',
              style: 'destructive',
              onPress: () => {
                void performSignOut();
              },
            },
          ],
        );
        return;
      }
      if (item.id === 'delete-account') {
        handleDeleteAccount();
        return;
      }
      if (!item.href) return;
      if (item.href.startsWith('mailto:') || item.href.startsWith('http')) {
        Linking.openURL(item.href);
        return;
      }
      router.push(item.href as never);
    },
    [router, performSignOut, handleDeleteAccount],
  );

  const handleToggle = useCallback((_item: SettingsRowItem, _next: boolean) => {
    // Las sub-pantallas (notifications, sync, ai, privacy) son las dueñas de
    // los toggles reales contra `preferencesStore`. Esta pantalla solo expone
    // links, así que `handleToggle` queda como no-op por contrato.
  }, []);

  const handleThemeChange = useCallback(
    (next: SettingsThemeMode) => {
      setColorScheme(next);
    },
    [setColorScheme],
  );

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      testID="settings-screen"
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <Header title="Ajustes" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <AccountHeaderCard
          account={settings.account}
          onPress={() => router.push('/settings/account' as never)}
        />

        <View testID="settings-theme-block" style={styles.themeBlock}>
          <Text
            accessibilityRole="header"
            style={[
              textStyle(theme.typography.caption),
              styles.heading,
              { color: theme.colors.text.tertiary },
            ]}
          >
            APARIENCIA
          </Text>
          <ThemeSelector value={colorScheme} onChange={handleThemeChange} />
        </View>

        {sections.map((section) => (
          <SettingsSection
            key={section.id}
            title={section.title}
            hint={section.hint}
            items={section.items}
            onPressItem={handlePressItem}
            onToggle={handleToggle}
          />
        ))}

        <Text
          testID="settings-app-version"
          style={[
            textStyle(theme.typography.footnote),
            styles.version,
            { color: theme.colors.text.tertiary },
          ]}
        >
          AgroFlow AI · v{settings.appVersion}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- Subcomponente local: cabecera de cuenta ------------------------------

interface AccountHeaderCardProps {
  account: AccountSummary;
  onPress?: () => void;
}

function AccountHeaderCard({ account, onPress }: AccountHeaderCardProps) {
  const { theme } = useTheme();
  const initials = getInitials(account.fullName);

  return (
    <Pressable
      testID="settings-account-card"
      accessibilityRole="button"
      accessibilityLabel={`Cuenta de ${account.fullName}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.accountCard,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          borderColor: theme.colors.border.subtle,
        },
        pressed && { backgroundColor: theme.colors.bg.muted },
      ]}
    >
      <View
        testID="settings-account-avatar"
        style={[
          styles.avatar,
          {
            backgroundColor: theme.colors.brand.primary,
            borderRadius: theme.radius.pill,
          },
        ]}
      >
        <Text
          style={[
            textStyle(theme.typography.title3),
            { color: theme.colors.brand.onPrimary },
          ]}
        >
          {initials}
        </Text>
      </View>
      <View style={styles.accountInfo}>
        <Text
          style={[textStyle(theme.typography.bodyEmphasis), { color: theme.colors.text.primary }]}
          numberOfLines={1}
        >
          {account.fullName}
        </Text>
        <Text
          style={[textStyle(theme.typography.footnote), { color: theme.colors.text.secondary }]}
          numberOfLines={1}
        >
          {account.email}
        </Text>
        <Text
          style={[textStyle(theme.typography.footnote), { color: theme.colors.text.tertiary }]}
          numberOfLines={1}
        >
          {account.role}
          {account.plan ? ` · ${account.plan}` : ''}
        </Text>
      </View>
      <Text style={[textStyle(theme.typography.body), { color: theme.colors.text.tertiary }]}>
        ›
      </Text>
    </Pressable>
  );
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

// Re-export para tests unitarios de helpers.
export const __test__ = { getInitials };

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 48 },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: { flex: 1, gap: 2 },
  themeBlock: { marginBottom: 24 },
  heading: { marginBottom: 8, paddingHorizontal: 4, letterSpacing: 0.6 },
  version: { textAlign: 'center', marginTop: 8 },
});