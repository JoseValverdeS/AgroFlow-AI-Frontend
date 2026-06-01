import { Text, View } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import type { BaseProps } from '@/types/components';

export interface ChipProps extends BaseProps {
  label: string;
  /** Color de superficie. Si no se da, usa muted. */
  surfaceColor?: string;
  /** Color del texto. Si no se da, usa text.primary. */
  textColor?: string;
  /** Glyph/emoji opcional al inicio. */
  glyph?: string;
  size?: 'sm' | 'md';
}

export function Chip({
  label,
  surfaceColor,
  textColor,
  glyph,
  size = 'sm',
  style,
  testID,
  accessibilityLabel,
}: ChipProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  const bg = surfaceColor ?? theme.colors.bg.muted;
  const fg = textColor ?? theme.colors.text.primary;

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.base,
        size === 'md' ? styles.md : styles.sm,
        { backgroundColor: bg },
        style,
      ]}
    >
      {glyph ? <Text style={[styles.glyph, { color: fg }]}>{glyph}</Text> : null}
      <Text
        numberOfLines={1}
        allowFontScaling={theme.typography.footnote.allowFontScaling}
        style={[styles.label, { color: fg }]}
      >
        {label}
      </Text>
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  base: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    gap: t.spacing.space1,
    borderRadius: t.radius.pill ?? 999,
  },
  sm: {
    paddingHorizontal: t.spacing.space2,
    paddingVertical: 2,
  },
  md: {
    paddingHorizontal: t.spacing.space3,
    paddingVertical: t.spacing.space1,
  },
  glyph: { fontSize: 12 },
  label: { ...textStyle(t.typography.footnote) },
});
