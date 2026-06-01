import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, type Href } from 'expo-router';
import { Header } from '@/components/layout/Header';
import { Screen } from '@/components/ui/Screen';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { auth } from '@/features/auth/auth';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import mockAuth from '@/features/auth/mock-auth.json';
import type {
  AuthFieldConfig,
  AuthMockData,
  ForgotPasswordFormValues,
} from '@/features/auth/types';
import { validateForgot } from '@/features/auth/validators';

const data = mockAuth as AuthMockData;

const FIELDS: AuthFieldConfig<ForgotPasswordFormValues>[] = [
  {
    name: 'email',
    label: 'Email',
    placeholder: 'tu@email.com',
    keyboardType: 'email-address',
    autoComplete: 'email',
    textContentType: 'emailAddress',
    required: true,
  },
];

const INITIAL: ForgotPasswordFormValues = { email: '' };

export default function ForgotPasswordScreen() {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (values: ForgotPasswordFormValues) => {
    setLoading(true);
    try {
      await auth.requestPasswordReset(values.email);
    } catch {
      // Mensaje siempre neutro (UX §3): nunca revelamos si el email existe.
      // El error queda silenciado a propósito.
    } finally {
      setSent(true);
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<Header title={data.copy.forgot.title} showBack />}
      safeArea={['left', 'right', 'bottom']}
      scroll
    >
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.secondary, marginBottom: theme.spacing.space3 },
        ]}
      >
        {data.copy.forgot.subtitle}
      </Text>

      {sent ? (
        <View
          testID="forgot-confirmation"
          style={[
            styles.confirmation,
            {
              backgroundColor: theme.colors.status.success.surface,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text
            style={[
              textStyle(theme.typography.body),
              { color: theme.colors.status.success.on },
            ]}
          >
            {data.copy.forgot.confirmation}
          </Text>
        </View>
      ) : (
        <AuthForm<ForgotPasswordFormValues>
          testID="forgot-form"
          initialValues={INITIAL}
          onSubmit={handleSubmit}
          validate={validateForgot}
          fields={FIELDS}
          submitLabel={data.copy.forgot.submit}
          loading={loading}
        />
      )}

      <View style={styles.footer}>
        <Link
          href={(data.copy.forgot.switchHref ?? '/(auth)/login') as Href}
          asChild
        >
          <Pressable testID="forgot-switch-login" hitSlop={8}>
            <Text
              style={[
                textStyle(theme.typography.footnote),
                { color: theme.colors.brand.primary, fontWeight: '500' },
              ]}
            >
              {data.copy.forgot.switchLabel}
            </Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  confirmation: {
    padding: 16,
  },
  footer: { marginTop: 24, alignItems: 'center' },
});
