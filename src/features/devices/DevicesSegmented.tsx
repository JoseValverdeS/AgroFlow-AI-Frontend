import { Pressable, View, Text } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';

export type DevicesTabKey = 'devices' | 'templates';

interface DevicesSegmentedProps {
  value: DevicesTabKey;
  onChange: (key: DevicesTabKey) => void;
}

const TABS: { key: DevicesTabKey; label: string }[] = [
  { key: 'devices', label: 'Dispositivos' },
  { key: 'templates', label: 'Plantillas' },
];

/**
 * Segmented control simple para alternar entre las dos pestañas internas
 * de la pantalla "Dispositivos". Sin animaciones por ahora — prioridad
 * estructural; pulir cuando llegue el mockup.
 */
export function DevicesSegmented({ value, onChange }: DevicesSegmentedProps) {
  const { styles, theme } = useThemedStyles(makeStyles);
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const active = tab.key === value;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            style={({ pressed }) => [
              styles.tab,
              active ? styles.tabActive : null,
              pressed ? { opacity: 0.85 } : null,
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: active
                    ? theme.colors.brand.onPrimary
                    : theme.colors.text.secondary,
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  bar: {
    flexDirection: 'row' as const,
    backgroundColor: t.colors.bg.muted,
    borderRadius: t.radius.pill,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: t.radius.pill,
  },
  tabActive: { backgroundColor: t.colors.brand.primary },
  label: {
    ...textStyle(t.typography.footnote),
    fontWeight: '600' as const,
  },
});
