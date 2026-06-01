import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { ParcelForm } from '@/features/parcels/ParcelForm';
import { useParcelsStore } from '@/store/parcelsStore';

/**
 * Editar parcela existente. Usa el mismo ParcelForm con `initial` precargado.
 * Solo actualiza campos editables; mantiene id/createdAt/sensorIds previos.
 */
export default function EditParcelScreen() {
  const router = useRouter();
  const { farmId, zoneId } = useLocalSearchParams<{ farmId: string; zoneId: string }>();
  const parcel = useParcelsStore((s) => (zoneId ? s.parcelById(zoneId) : undefined));
  const updateParcel = useParcelsStore((s) => s.updateParcel);

  if (!parcel || !farmId) {
    return (
      <Screen header={<Header title="Editar parcela" showBack />} safeArea={['left', 'right', 'bottom']}>
        <EmptyState
          title="Parcela no encontrada"
          cta={{ label: 'Volver', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header title="Editar parcela" subtitle={parcel.name} showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <ParcelForm
        farmId={farmId}
        initial={parcel}
        onCancel={() => router.back()}
        onSubmit={(next) => {
          const { id: _id, farmId: _f, createdAt: _ca, sensorIds: _s, cameraStreamIds: _c, ...patch } = next;
          updateParcel(parcel.id, patch);
          router.back();
        }}
      />
    </Screen>
  );
}
