import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type {
  IrrigationActiveMode,
  IrrigationModeToggleProps,
} from '@/features/irrigation/types';

interface Props extends IrrigationModeToggleProps {
  mode_theme: ThemeMode;
}

const SEGMENTS: IrrigationActiveMode[] = ['automatic', 'manual', 'paused'];
const LABEL: Record<IrrigationActiveMode, string> = {
  automatic: 'AUTO',
  manual: 'MANUAL',
  paused: 'PAUSADO',
};

export const IrrigationModeToggle = memo(function IrrigationModeToggle({
  mode,
  onRequestChange,
  disabled,
  conflict,
  mode_theme,
}: Props) {
  const theme = getTheme(mode_theme);

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Modo de riego de la zona"
      testID="irrigation-mode-toggle"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bg.muted,
          borderRadius: theme.radius.pill,
          padding: 2,
        },
      ]}
    >
      {SEGMENTS.map((seg) => {
        const selected = seg === mode;
        const segColor =
          seg === 'manual'
            ? theme.colors.status.warning.base
            : theme.colors.brand.primary;
        return (
          <Pressable
            key={seg}
            onPress={() => onRequestChange(seg)}
            disabled={disabled || selected}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled: !!disabled }}
            accessibilityLabel={LABEL[seg]}
            testID={`irrigation-mode-${seg}`}
            hitSlop={6}
            style={({ pressed }) => [
              styles.segment,
              {
                backgroundColor: selected ? segColor : 'transparent',
                borderRadius: theme.radius.pill,
                paddingHorizontal: theme.spacing.space3,
                paddingVertical: theme.spacing.space1,
                opacity: pressed && !selected ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.caption),
                {
                  color: selected
                    ? theme.colors.brand.onPrimary
                    : theme.colors.text.secondary,
                  fontFamily: theme.fontFamily,
                  fontWeight: '600',
                },
              ]}
              allowFontScaling={theme.typography.caption.allowFontScaling}
            >
              {LABEL[seg]}
            </Text>
          </Pressable>
        );
      })}
      {conflict && (
        <Text
          accessibilityLabel="Conflicto detectado"
          testID="irrigation-mode-conflict"
          style={[
            textStyle(theme.typography.caption),
            {
              color: theme.colors.status.warning.base,
              fontFamily: theme.fontFamily,
              marginLeft: theme.spacing.space2,
              alignSelf: 'center',
            },
          ]}
          allowFontScaling={theme.typography.caption.allowFontScaling}
        >
          ⚠ conflicto
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  segment: { minHeight: 32, justifyContent: 'center' },
});
