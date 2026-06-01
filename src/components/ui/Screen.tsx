import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import type { Theme } from '@/types/theme';
import type {
  BaseProps,
  SafeAreaEdges,
  ScreenBackground,
  SpacingProp,
} from '@/types/components';

const DEFAULT_EDGES: SafeAreaEdges = ['top', 'left', 'right'];

export interface ScreenProps extends BaseProps {
  children: ReactNode;
  /** Padding del body. `true` = `space4` (default). `false` = sin padding. O un token de spacing. */
  padded?: boolean | SpacingProp;
  /** Envuelve el body en `ScrollView` vertical. Default: `false`. */
  scroll?: boolean;
  /** SafeArea. `true` = `['top','left','right']` (default). `false` = sin safe area. O un array de edges. */
  safeArea?: boolean | SafeAreaEdges;
  /** Token de fondo. Default: `canvas`. */
  background?: ScreenBackground;
  header?: ReactNode;
  footer?: ReactNode;
}

export function Screen({
  children,
  padded = true,
  scroll = false,
  safeArea = true,
  background = 'canvas',
  header,
  footer,
  style,
  testID,
  accessibilityLabel,
}: ScreenProps) {
  const { styles, theme } = useThemedStyles(makeStyles);

  const paddingToken: SpacingProp | null =
    padded === false ? null : padded === true ? 'space4' : padded;
  const bodyPadding = paddingToken
    ? { padding: theme.spacing[paddingToken] }
    : undefined;

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.bodyScroll, bodyPadding, style]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, bodyPadding, style]}>{children}</View>
  );

  const containerStyle = [
    styles.safe,
    { backgroundColor: theme.colors.bg[background] },
  ];

  if (safeArea === false) {
    return (
      <View
        style={containerStyle}
        testID={testID}
        accessibilityLabel={accessibilityLabel}
      >
        {header}
        {body}
        {footer}
      </View>
    );
  }

  const edges: SafeAreaEdges = safeArea === true ? DEFAULT_EDGES : safeArea;

  return (
    <SafeAreaView
      edges={edges}
      style={containerStyle}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
    >
      {header}
      {body}
      {footer}
    </SafeAreaView>
  );
}

const makeStyles = (_: Theme) => ({
  safe: { flex: 1 },
  flex: { flex: 1 },
  bodyScroll: { flexGrow: 1 },
});
