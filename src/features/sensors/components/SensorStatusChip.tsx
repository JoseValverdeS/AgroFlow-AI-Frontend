import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type { SensorStatus, SensorStatusChipProps } from '@/features/sensors/types';

interface Props extends SensorStatusChipProps {
  mode: ThemeMode;
}

const DEFAULT_LABEL: Record<SensorStatus, string> = {
  ok: 'Óptimo',
  warning: 'Precaución',
  critical: 'Crítico',
  offline: 'Desconectado',
};

function paletteFor(theme: ReturnType<typeof getTheme>, status: SensorStatus) {
  switch (status) {
    case 'ok':       return theme.colors.status.success;
    case 'warning':  return theme.colors.status.warning;
    case 'critical': return theme.colors.status.danger;
    case 'offline':  return theme.colors.status.offline;
  }
}

export const SensorStatusChip = memo(function SensorStatusChip({ status, label, mode }: Props) {
  const theme = getTheme(mode);
  const palette = paletteFor(theme, status);
  const text = label ?? DEFAULT_LABEL[status];

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Estado: ${text}`}
      testID={`sensor-status-chip-${status}`}
      style={[
        styles.chip,
        {
          backgroundColor: palette.surface,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.space3,
          paddingVertical: theme.spacing.space1,
        },
      ]}
    >
      <View
        style={[
          styles.dot,
          { backgroundColor: palette.base, borderRadius: theme.radius.pill },
        ]}
      />
      <Text
        style={[
          textStyle(theme.typography.footnote),
          { color: palette.on, fontFamily: theme.fontFamily, marginLeft: 6 },
        ]}
      >
        {text}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  dot: { width: 8, height: 8 },
});
