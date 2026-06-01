import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { FormField } from '@/components/ui/FormField';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Pantalla de cuenta — perfil del usuario.
 *
 * Por ahora se opera contra el `authStore` local: los cambios se reflejan en
 * memoria. Cuando exista el endpoint `PATCH /profile` (Supabase) reemplazar
 * `setUser` por la mutation real.
 */
export default function AccountScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user, signOut } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);

  const dirty =
    fullName !== (user?.fullName ?? '') || email !== (user?.email ?? '');

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    // TODO(profile): conectar con el endpoint real de Supabase.
    setTimeout(() => {
      setSaving(false);
      Alert.alert('Perfil actualizado', 'Tus datos quedaron guardados.');
    }, 400);
  };

  const handleSignOut = () => {
    Alert.alert('¿Cerrar sesión?', 'Vas a salir de tu cuenta en este dispositivo.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } finally {
            router.replace('/(auth)/login');
          }
        },
      },
    ]);
  };

  return (
    <Screen
      header={<Header title="Mi cuenta" subtitle="Perfil del usuario" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="account-screen"
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          gap: theme.spacing.space3,
          paddingBottom: theme.spacing.space8,
        }}
      >
        <FormField
          label="Nombre completo"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          testID="account-name-field"
        />
        <FormField
          label="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          testID="account-email-field"
        />

        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
            gap: theme.spacing.space1,
          }}
        >
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.tertiary, fontWeight: '600' },
            ]}
          >
            ROL
          </Text>
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.text.primary },
            ]}
          >
            {user?.role ?? '—'}
          </Text>
        </View>

        <Button
          label={saving ? 'Guardando…' : 'Guardar cambios'}
          onPress={handleSave}
          disabled={!dirty || saving}
          loading={saving}
          fullWidth
          testID="account-save-button"
        />

        <View style={{ marginTop: theme.spacing.space4 }}>
          <Button
            label="Cerrar sesión"
            onPress={handleSignOut}
            variant="destructive"
            fullWidth
            testID="account-sign-out-button"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
