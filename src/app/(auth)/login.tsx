import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, type Href, useRouter } from 'expo-router';
import { Header } from '@/components/layout/Header';
import { Screen } from '@/components/ui/Screen';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { useAuth } from '@/features/auth/useAuth';
import { isMockMode } from '@/features/auth/auth';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import mockAuth from '@/features/auth/mock-auth.json';
import type {
  AuthFieldConfig,
  AuthMockData,
  LoginFormValues,
} from '@/features/auth/types';
import { validateLogin } from '@/features/auth/validators';

const data = mockAuth as AuthMockData;

// TODO(dev-prefill): eliminar antes de release
const DEV_PREFILL: LoginFormValues =
  __DEV__ && isMockMode
    ? { email: 'emanuel@gmail.com', password: '123456789' }
    : { email: '', password: '' };

const FIELDS: AuthFieldConfig<LoginFormValues>[] = [
  {
    name: 'email',
    label: 'Email',
    placeholder: 'tu@email.com',
    keyboardType: 'email-address',
    autoComplete: 'email',
    textContentType: 'emailAddress',
    required: true,
  },
  {
    name: 'password',
    label: 'Contraseña',
    placeholder: '••••••••',
    secureTextEntry: true,
    autoComplete: 'password',
    textContentType: 'password',
    required: true,
  },
];

// TODO(dev-prefill): eliminar antes de release — restaurar `{ email: '', password: '' }`
const INITIAL: LoginFormValues = DEV_PREFILL;

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      await signIn(values.email, values.password);
      router.replace('/(tabs)/dashboard');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No fue posible iniciar sesión.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<Header title={data.copy.login.title} />}
      safeArea={['left', 'right', 'bottom']}
      scroll
    >
      {isMockMode ? (
        <View
          testID="login-demo-banner"
          style={[
            styles.demoBanner,
            {
              backgroundColor: theme.colors.bg.muted,
              borderColor: theme.colors.border.subtle,
              borderRadius: theme.radius.sm,
            },
          ]}
        >
          <Text
            allowFontScaling={theme.typography.caption.allowFontScaling}
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.secondary },
            ]}
          >
            MODO DEMO · Supabase no configurado, usando mock-auth.json
          </Text>
          {/* TODO(dev-prefill): eliminar antes de release */}
          {DEV_PREFILL.email ? (
            <Text
              testID="login-dev-prefill-hint"
              allowFontScaling={theme.typography.footnote.allowFontScaling}
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.text.tertiary, marginTop: 4 },
              ]}
            >
              Credenciales de prueba precargadas
            </Text>
          ) : null}
        </View>
      ) : null}

      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.secondary, marginBottom: theme.spacing.space3 },
        ]}
      >
        {data.copy.login.subtitle}
      </Text>

      <AuthForm<LoginFormValues>
        testID="login-form"
        initialValues={INITIAL}
        onSubmit={handleSubmit}
        validate={validateLogin}
        fields={FIELDS}
        submitLabel={data.copy.login.submit}
        loading={loading}
        errorMessage={errorMessage}
      />

      <View style={styles.row}>
        <Link href="/(auth)/forgot-password" asChild>
          <Pressable testID="login-forgot-link" hitSlop={8}>
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.brand.primary, fontWeight: '500' },
              ]}
            >
              {data.copy.login.forgotLink}
            </Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.footer}>
        <Link
          href={(data.copy.login.switchHref ?? '/(auth)/register') as Href}
          asChild
        >
          <Pressable testID="login-switch-register" hitSlop={8}>
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.brand.primary, fontWeight: '500' },
              ]}
            >
              {data.copy.login.switchLabel}
            </Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  demoBanner: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 16,
  },
  row: { marginTop: 12, alignItems: 'flex-start' },
  footer: { marginTop: 24, alignItems: 'center' },
});

export const __test__ = { FIELDS, INITIAL };
