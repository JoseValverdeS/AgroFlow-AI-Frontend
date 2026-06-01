import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { ParcelForm } from '@/features/parcels/ParcelForm';
import { useParcelsStore } from '@/store/parcelsStore';
import { EmptyState } from '@/components/ui/EmptyState';

/**
 * Crear parcela. Usa ParcelForm con `initial` undefined.
 * Tras guardar, navega al detalle de la parcela recién creada.
 */
export default function NewParcelScreen() {
  const router = useRouter();
  const { farmId } = useLocalSearchParams<{ farmId: string }>();
  const createParcel = useParcelsStore((s) => s.createParcel);

  if (!farmId) {
    return (
      <Screen header={<Header title="Nueva parcela" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState title="Finca no especificada" />
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header title="Nueva parcela" subtitle="Define dimensiones y cultivo" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <ParcelForm
        farmId={farmId}
        onCancel={() => router.back()}
        onSubmit={(parcel) => {
          // Quitamos id/createdAt vacíos: el store los genera.
          const { id: _id, createdAt: _ca, ...rest } = parcel;
          const created = createParcel(rest);
          router.replace(`/farms/${farmId}/zones/${created.id}`);
        }}
      />
    </Screen>
  );
}
