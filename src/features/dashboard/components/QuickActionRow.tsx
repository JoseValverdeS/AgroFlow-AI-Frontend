import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTheme, textStyle } from '@/theme';
import { MIN_TOUCH_TARGET } from '@/theme/spacing';
import type { ThemeMode } from '@/types/theme';
import type { ConnectionStatus, QuickAction, QuickActionId } from '@/features/dashboard/types';

export interface QuickActionRowProps {
  actions: QuickAction[];
  mode: ThemeMode;
  connection: ConnectionStatus;
  onPressAction: (id: QuickActionId) => void;
}

// Glifo textual de stand-in. Cuando se incorpore expo-symbols / lucide-react-native,
// reemplazar este map por un componente <Icon name={action.icon} />.
const GLYPH: Record<QuickActionId, string> = {
  irrigation: '💧',
  observe: '📷',
  report: '⚠️',
  scan: '🔳',
};

export const QuickActionRow = memo(function QuickActionRow({
  actions,
  mode,
  connection,
  onPressAction,
}: QuickActionRowProps) {
  const theme = getTheme(mode);

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          padding: theme.spacing.space2,
        },
      ]}
      accessibilityRole="toolbar"
    >
      {actions.slice(0, 4).map((action) => {
        const blocked = action.requiresOnline === true && connection !== 'online';
        return (
          <Pressable
            key={action.id}
            onPress={() => onPressAction(action.id)}
            disabled={blocked}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: blocked }}
            accessibilityHint={blocked ? 'Requiere conexión' : undefined}
            testID={`quick-action-${action.id}`}
            style={({ pressed }) => [
              styles.cell,
              {
                minHeight: MIN_TOUCH_TARGET,
                opacity: blocked ? 0.4 : pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.title2),
                { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
              ]}
              accessible={false}
            >
              {GLYPH[action.id]}
            </Text>
            <Text
              style={[
                textStyle(theme.typography.caption),
                {
                  color: action.destructive
                    ? theme.colors.status.danger.base
                    : theme.colors.text.secondary,
                  fontFamily: theme.fontFamily,
                  marginTop: theme.spacing.space1,
                },
              ]}
              allowFontScaling={theme.typography.caption.allowFontScaling}
              numberOfLines={1}
            >
              {action.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
});
