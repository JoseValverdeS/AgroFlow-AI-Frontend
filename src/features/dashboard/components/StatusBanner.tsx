import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type { BannerKind, BannerState } from '@/features/dashboard/types';

export interface StatusBannerProps {
  state: BannerState;
  mode: ThemeMode;
  onPressCta?: () => void;
}

function paletteFor(theme: ReturnType<typeof getTheme>, kind: BannerKind) {
  switch (kind) {
    case 'offline':  return theme.colors.status.offline;
    case 'stale':    return theme.colors.status.warning;
    case 'critical': return theme.colors.status.danger;
  }
}

function iconFor(kind: BannerKind): string {
  // Solo glifo textual; el icono real (SF Symbol) lo monta el contenedor
  // cuando se incorpore expo-symbols. Mantener pareja con accessibilityLabel.
  switch (kind) {
    case 'offline':  return '⛔';
    case 'stale':    return '⏳';
    case 'critical': return '⚠️';
  }
}

export const StatusBanner = memo(function StatusBanner({ state, mode, onPressCta }: StatusBannerProps) {
  const theme = getTheme(mode);
  const palette = paletteFor(theme, state.kind);

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID={`status-banner-${state.kind}`}
      style={[
        styles.container,
        {
          backgroundColor: palette.surface,
          borderRadius: theme.radius.md,
          paddingVertical: theme.spacing.space2,
          paddingHorizontal: theme.spacing.space3,
        },
      ]}
    >
      <Text
        style={[
          textStyle(theme.typography.body),
          { color: palette.on, fontFamily: theme.fontFamily, marginRight: theme.spacing.space2 },
        ]}
        accessible={false}
      >
        {iconFor(state.kind)}
      </Text>

      <View style={styles.textCol}>
        <Text
          style={[
            textStyle(theme.typography.bodyEmphasis),
            { color: palette.on, fontFamily: theme.fontFamily },
          ]}
          numberOfLines={2}
        >
          {state.message}
        </Text>
        {state.lastSyncIso && (
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: palette.on, fontFamily: theme.fontFamily, opacity: 0.85 },
            ]}
          >
            Última sync: {new Date(state.lastSyncIso).toLocaleString()}
          </Text>
        )}
      </View>

      {state.cta && (
        <Pressable
          onPress={onPressCta}
          accessibilityRole="button"
          accessibilityLabel={state.cta.label}
          hitSlop={12}
          testID={`status-banner-${state.kind}-cta`}
          style={({ pressed }) => [
            styles.cta,
            {
              borderColor: palette.on,
              borderRadius: theme.radius.sm,
              paddingHorizontal: theme.spacing.space3,
              paddingVertical: theme.spacing.space1,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: palette.on, fontFamily: theme.fontFamily },
            ]}
          >
            {state.cta.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', minHeight: 48, width: '100%' },
  textCol: { flex: 1 },
  cta: { borderWidth: StyleSheet.hairlineWidth, marginLeft: 8 },
});
