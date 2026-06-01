import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import type { Theme } from '@/types/theme';
import type {
  BaseProps,
  RadiusProp,
  SpacingProp,
  SurfaceElevation,
} from '@/types/components';

export interface CardProps extends BaseProps {
  children: ReactNode;
  elevation?: SurfaceElevation;
  padding?: SpacingProp;
  radius?: RadiusProp;
  onPress?: () => void;
}

export function Card({
  children,
  elevation = 'flat',
  padding = 'space4',
  radius = 'md',
  onPress,
  style,
  testID,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
}: CardProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const composed = [
    styles.base,
    {
      padding: theme.spacing[padding],
      borderRadius: theme.radius[radius],
    },
    elevation === 'elevated' && styles.elevated,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        testID={testID}
        onPress={onPress}
        style={({ pressed }) => [composed, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      testID={testID}
      style={composed}
    >
      {children}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  base: {
    backgroundColor: t.colors.bg.surface,
    borderWidth: 1,
    borderColor: t.colors.border.subtle,
  },
  elevated: {
    backgroundColor: t.colors.bg.surfaceRaised,
    shadowColor: '#000',
    shadowOpacity: t.mode === 'dark' ? 0.4 : 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pressed: { opacity: 0.9 },
});
