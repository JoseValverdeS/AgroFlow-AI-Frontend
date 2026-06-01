import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { TemplateForm } from '@/features/devices/TemplateForm';
import { useDeviceTemplatesStore } from '@/store/deviceTemplatesStore';

/**
 * Crear una DeviceTemplate custom. Usa TemplateForm sin `initial`.
 */
export default function NewTemplateScreen() {
  const router = useRouter();
  const createCustomTemplate = useDeviceTemplatesStore((s) => s.createCustomTemplate);

  return (
    <Screen
      header={<Header title="Nueva plantilla" subtitle="Plantilla custom" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <TemplateForm
        submitLabel="Crear plantilla"
        onCancel={() => router.back()}
        onSubmit={(value) => {
          const tpl = createCustomTemplate(value);
          router.replace(`/devices/templates/${tpl.id}`);
        }}
      />
    </Screen>
  );
}
