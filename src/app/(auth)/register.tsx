import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, type Href, useRouter } from 'expo-router';
import { Header } from '@/components/layout/Header';
import { Screen } from '@/components/ui/Screen';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { useAuth } from '@/features/auth/useAuth';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import mockAuth from '@/features/auth/mock-auth.json';
import type {
  AuthFieldConfig,
  AuthMockData,
  RegisterFormValues,
} from '@/features/auth/types';
import { validateRegister } from '@/features/auth/validators';

const data = mockAuth as AuthMockData;

const FIELDS: AuthFieldConfig<RegisterFormValues>[] = [
  {
    name: 'fullName',
    label: 'Nombre',
    placeholder: '¿Cómo te llamamos?',
    autoCapitalize: 'words',
    autoComplete: 'name',
    textContentType: 'name',
  },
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
    placeholder: 'mínimo 8 caracteres',
    secureTextEntry: true,
    autoComplete: 'password-new',
    textContentType: 'newPassword',
    required: true,
  },
  {
    name: 'confirmPassword',
    label: 'Confirmar contraseña',
    secureTextEntry: true,
    autoComplete: 'password-new',
    textContentType: 'newPassword',
    required: true,
  },
];

const INITIAL: RegisterFormValues = {
  email: '',
  password: '',
  confirmPassword: '',
  fullName: '',
};

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (values: RegisterFormValues) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      await signUp(values.email, values.password, values.fullName);
      router.replace('/(tabs)/dashboard');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No fue posible crear la cuenta.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<Header title={data.copy.register.title} showBack />}
      safeArea={['left', 'right', 'bottom']}
      scroll
    >
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.secondary, marginBottom: theme.spacing.space3 },
        ]}
      >
        {data.copy.register.subtitle}
      </Text>

      <AuthForm<RegisterFormValues>
        testID="register-form"
        initialValues={INITIAL}
        onSubmit={handleSubmit}
        validate={validateRegister}
        fields={FIELDS}
        submitLabel={data.copy.register.submit}
        loading={loading}
        errorMessage={errorMessage}
      />

      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: theme.colors.text.tertiary, marginTop: theme.spacing.space2 },
        ]}
        allowFontScaling={theme.typography.caption.allowFontScaling}
      >
        {data.copy.register.terms}
      </Text>

      <View style={styles.footer}>
        <Link
          href={(data.copy.register.switchHref ?? '/(auth)/login') as Href}
          asChild
        >
          <Pressable testID="register-switch-login" hitSlop={8}>
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.brand.primary, fontWeight: '500' },
              ]}
            >
              {data.copy.register.switchLabel}
            </Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { marginTop: 24, alignItems: 'center' },
});

export const __test__ = { FIELDS, INITIAL };
