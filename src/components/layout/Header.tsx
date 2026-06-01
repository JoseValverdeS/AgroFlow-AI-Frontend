import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';

export interface HeaderProps {
  title: string;
  subtitle?: string;
  /** Muestra ‹ y al pulsar llama `router.back()`. */
  showBack?: boolean;
  /** Slot derecho para iconos/acciones (p. ej. un overflow ⋮). */
  rightAction?: ReactNode;
  testID?: string;
}

/**
 * Header único de la app. Reemplaza el header nativo de expo-router (Stack)
 * para mantener consistencia visual entre pantallas con tab y pantallas
 * push.
 *
 * Maneja su propio safe-area top: las pantallas que lo monten deben usar
 * SafeAreaView con `edges` SIN incluir 'top' (o omitir SafeAreaView en la
 * cabecera y dejar que el Header pinte el inset). Doble padding-top es
 * el síntoma típico de mal montaje.
 */
export function Header({
  title,
  subtitle,
  showBack,
  rightAction,
  testID,
}: HeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  return (
    <View
      testID={testID ?? 'app-header'}
      style={[
        styles.container,
        {
          paddingTop: insets.top + theme.spacing.space2,
          paddingHorizontal: theme.spacing.space4,
          paddingBottom: theme.spacing.space3,
          backgroundColor: theme.colors.bg.canvas,
          borderBottomColor: theme.colors.border.subtle,
          gap: theme.spacing.space3,
        },
      ]}
    >
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={12}
          onPress={() => router.back()}
          testID={testID ? `${testID}-back` : 'app-header-back'}
          style={styles.backBtn}
        >
          <Feather
            name="chevron-left"
            size={28}
            color={theme.colors.text.primary}
          />
        </Pressable>
      ) : null}

      <View style={styles.titles}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          allowFontScaling={theme.typography.title2.allowFontScaling}
          style={[
            textStyle(theme.typography.title2),
            { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            allowFontScaling={theme.typography.footnote.allowFontScaling}
            style={[
              textStyle(theme.typography.footnote),
              {
                color: theme.colors.text.secondary,
                fontFamily: theme.fontFamily,
              },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightAction ? <View testID="app-header-right">{rightAction}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titles: { flex: 1, justifyContent: 'center' },
  backBtn: { padding: 4 },
});
