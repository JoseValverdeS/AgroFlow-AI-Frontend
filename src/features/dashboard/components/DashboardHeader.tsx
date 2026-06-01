import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import type { ThemeMode } from '@/types/theme';
import type { DashboardHero, GlobalCropStatus } from '@/features/dashboard/types';

export interface DashboardHeaderProps {
  hero: DashboardHero;
  mode: ThemeMode;
  onPressLoteSelector?: () => void;
  onPressHero?: () => void;
}

const STATUS_LABEL: Record<GlobalCropStatus, string> = {
  optimo: 'ÓPTIMO',
  atencion: 'ATENCIÓN',
  critico: 'CRÍTICO',
};

function statusColor(theme: ReturnType<typeof getTheme>, status: GlobalCropStatus) {
  switch (status) {
    case 'optimo':   return theme.colors.status.success.base;
    case 'atencion': return theme.colors.status.warning.base;
    case 'critico':  return theme.colors.status.danger.base;
  }
}

function relativeMinutes(iso: string, now: number = Date.now()): string {
  const diffMin = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'hace instantes';
  if (diffMin < 60) return `hace ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  return `hace ${h} h`;
}

export const DashboardHeader = memo(function DashboardHeader({
  hero,
  mode,
  onPressLoteSelector,
  onPressHero,
}: DashboardHeaderProps) {
  const theme = getTheme(mode);
  const dot = statusColor(theme, hero.status);

  return (
    <View
      accessibilityRole="header"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          padding: theme.spacing.space4,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          onPress={onPressLoteSelector}
          accessibilityRole="button"
          accessibilityLabel={`Cambiar lote, actual ${hero.loteName}`}
          hitSlop={12}
          testID="dashboard-header-lote-pill"
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: theme.colors.bg.muted,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.space3,
              paddingVertical: theme.spacing.space1,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: theme.colors.text.secondary, fontFamily: theme.fontFamily },
            ]}
          >
            Lote: {hero.loteName} ▾
          </Text>
        </Pressable>
      </View>

      <Pressable
        onPress={onPressHero}
        accessibilityRole="summary"
        accessibilityLabel={`Estado ${STATUS_LABEL[hero.status]}, salud ${hero.healthIndex} de 100, actualizado ${relativeMinutes(hero.updatedAtIso)}`}
        testID="dashboard-header-hero"
        style={{ marginTop: theme.spacing.space3 }}
      >
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: dot, borderRadius: theme.radius.pill },
            ]}
          />
          <Text
            style={[
              textStyle(theme.typography.title2),
              { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
            ]}
          >
            ESTADO: {STATUS_LABEL[hero.status]}
          </Text>
        </View>

        <Text
          style={[
            textStyle(theme.typography.metric),
            {
              color: theme.colors.text.primary,
              fontFamily: theme.fontFamily,
              marginTop: theme.spacing.space2,
            },
          ]}
          allowFontScaling={theme.typography.metric.allowFontScaling}
        >
          {hero.healthIndex} <Text style={textStyle(theme.typography.body)}>/ 100</Text>
        </Text>

        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color: theme.colors.text.tertiary,
              fontFamily: theme.fontFamily,
              marginTop: theme.spacing.space1,
            },
          ]}
        >
          Actualizado {relativeMinutes(hero.updatedAtIso)}
        </Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { width: '100%' },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  pill: { alignSelf: 'flex-end' },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 12, height: 12, marginRight: 8 },
});

export const __test__ = { relativeMinutes };
