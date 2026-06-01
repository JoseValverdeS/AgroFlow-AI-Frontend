import { useMemo } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { TemplateForm } from '@/features/devices/TemplateForm';
import { useDeviceTemplatesStore } from '@/store/deviceTemplatesStore';

/**
 * Editar una DeviceTemplate custom. Carga la plantilla por id y delega
 * en TemplateForm. Si la plantilla es preset (`isPreset: true`) muestra
 * un mensaje y un boton para duplicarla — los presets son read-only.
 */
export default function EditTemplateScreen() {
  const router = useRouter();
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const templates = useDeviceTemplatesStore((s) => s.templates);
  const updateTemplate = useDeviceTemplatesStore((s) => s.updateTemplate);
  const createCustomTemplate = useDeviceTemplatesStore((s) => s.createCustomTemplate);

  const template = useMemo(
    () => templates.find((t) => t.id === templateId),
    [templates, templateId],
  );

  if (!template) {
    return (
      <Screen header={<Header title="Editar plantilla" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Plantilla no encontrada"
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  if (template.isPreset) {
    return (
      <Screen header={<Header title="Editar plantilla" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Plantilla del sistema"
          description="Los presets no se pueden editar. Duplicala para crear una version personalizada."
          cta={{
            label: 'Duplicar',
            onPress: () => {
              const dup = createCustomTemplate({
                name: `${template.name} (copia)`,
                description: template.description,
                hardware: template.hardware,
                peripherals: template.peripherals,
                suggestedRoles: template.suggestedRoles,
              });
              router.replace(`/devices/templates/edit/${dup.id}`);
            },
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header title="Editar plantilla" subtitle={template.name} showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <TemplateForm
        initial={template}
        submitLabel="Guardar cambios"
        onCancel={() => router.back()}
        onSubmit={(value) => {
          updateTemplate(template.id, value);
          router.replace(`/devices/templates/${template.id}`);
        }}
      />
    </Screen>
  );
}
