import { useState } from 'react';
import { ScrollView } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { useTheme } from '@/theme/useTheme';
import { FarmParcelPicker } from '@/features/dashboard/components/FarmParcelPicker';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useDashboardSelectionStore } from '@/store/dashboardSelectionStore';
import { DevicesSegmented, type DevicesTabKey } from '@/features/devices/DevicesSegmented';
import { DevicesTab } from '@/features/devices/DevicesTab';
import { TemplatesTab } from '@/features/devices/TemplatesTab';

/**
 * DevicesScreen
 * --------------
 * Seccion "Dispositivos" con dos pestanias internas:
 *
 *   - Dispositivos: lista de Raspberry Pi registrados, filtrada por la
 *     finca/parcela seleccionada en el FarmParcelPicker. Comparte la
 *     misma seleccion que Dashboard y Controles via dashboardSelectionStore.
 *   - Plantillas: presets del sistema y plantillas custom (global, sin
 *     filtro por finca).
 */
export default function DevicesScreen() {
  const { theme } = useTheme();
  const [tab, setTab] = useState<DevicesTabKey>('devices');

  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);
  const selectedFarmId = useDashboardSelectionStore((s) => s.selectedFarmId);
  const selectedParcelId = useDashboardSelectionStore((s) => s.selectedParcelId);
  const setFarm = useDashboardSelectionStore((s) => s.setFarm);
  const setParcel = useDashboardSelectionStore((s) => s.setParcel);

  return (
    <Screen
      header={<Header title="Dispositivos" subtitle="Configuracion fisica" />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="devices-screen"
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
        showsVerticalScrollIndicator={false}
        accessibilityLabel="Configuracion de dispositivos"
      >
        {tab === 'devices' ? (
          <FarmParcelPicker
            farms={farms}
            parcels={parcels}
            selectedFarmId={selectedFarmId}
            selectedParcelId={selectedParcelId}
            onSelectFarm={setFarm}
            onSelectParcel={setParcel}
          />
        ) : null}

        <DevicesSegmented value={tab} onChange={setTab} />

        {tab === 'devices' ? (
          <DevicesTab
            selectedFarmId={selectedFarmId}
            selectedParcelId={selectedParcelId}
          />
        ) : (
          <TemplatesTab />
        )}
      </ScrollView>
    </Screen>
  );
}
