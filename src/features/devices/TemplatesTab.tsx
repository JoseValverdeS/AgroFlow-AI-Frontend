import { useMemo } from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';
import {
  useDeviceTemplatesStore,
  selectPresets,
  selectCustomTemplates,
} from '@/store/deviceTemplatesStore';
import { DeviceTemplateCard } from './DeviceTemplateCard';

/**
 * Pestaña "Plantillas": presets del sistema (read-only) + plantillas
 * custom del usuario. Tap en una abre su detalle/edición. Botón al pie
 * para crear una plantilla nueva.
 */
export function TemplatesTab() {
  const router = useRouter();
  const { styles, theme } = useThemedStyles(makeStyles);
  const templates = useDeviceTemplatesStore((s) => s.templates);

  const presets = useMemo(() => selectPresets(templates), [templates]);
  const customs = useMemo(() => selectCustomTemplates(templates), [templates]);

  if (templates.length === 0) {
    return (
      <EmptyState
        title="Sin plantillas"
        description="Creá tu primera plantilla para reutilizar configuraciones de dispositivos."
        cta={{
          label: 'Nueva plantilla',
          onPress: () => router.push('/devices/templates/new' as never),
        }}
      />
    );
  }

  return (
    <View style={{ gap: theme.spacing.space4 }}>
      <View style={{ gap: theme.spacing.space2 }}>
        <Text style={styles.sectionTitle}>Presets del sistema</Text>
        <Text style={styles.sectionHint}>
          Configuraciones pre-armadas para casos típicos. Solo lectura.
        </Text>
        {presets.map((tpl) => (
          <DeviceTemplateCard
            key={tpl.id}
            template={tpl}
            onPress={() => router.push(`/devices/templates/${tpl.id}` as never)}
          />
        ))}
      </View>

      <View style={{ gap: theme.spacing.space2 }}>
        <Text style={styles.sectionTitle}>Mis plantillas</Text>
        {customs.length === 0 ? (
          <Text style={styles.emptyHint}>
            Aún no creaste ninguna plantilla personalizada.
          </Text>
        ) : (
          customs.map((tpl) => (
            <DeviceTemplateCard
              key={tpl.id}
              template={tpl}
              onPress={() => router.push(`/devices/templates/${tpl.id}` as never)}
            />
          ))
        )}
      </View>

      <Button
        label="+ Nueva plantilla"
        variant="secondary"
        onPress={() => router.push('/devices/templates/new' as never)}
      />
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  sectionTitle: {
    ...textStyle(t.typography.title3),
    color: t.colors.text.primary,
  },
  sectionHint: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
  },
  emptyHint: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
    fontStyle: 'italic' as const,
  },
});
