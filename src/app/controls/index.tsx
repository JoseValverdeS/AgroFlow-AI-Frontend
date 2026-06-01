import { useCallback, useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { FarmParcelPicker } from '@/features/dashboard/components/FarmParcelPicker';
import { useFarmsStore } from '@/store/farmsStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { useDashboardSelectionStore } from '@/store/dashboardSelectionStore';
import { useControlsStore, type ControlId } from '@/store/controlsStore';
import { mockData } from '@/mocks';
import type { CameraStream } from '@/types';

/**
 * ControlsScreen
 * --------------
 * Acciones sobre los actuadores físicos asociados a la parcela: aspersores,
 * luces, ventilación, válvula principal, cámara y calefacción. Cada acción
 * se refleja en `controlsStore` y, cuando exista el backend de actuadores,
 * será el punto donde se despachen los comandos a los gateways.
 *
 * Comparte selección de finca/parcela con el dashboard (mismo store) para
 * que el operador no tenga que reseleccionar al saltar de tab.
 */

interface ControlSpec {
  id: ControlId;
  label: string;
  description: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  glyph: string;
  /** Acción crítica → confirma antes de encender. */
  destructiveOn?: boolean;
  /** Botón secundario (acción puntual, no estado on/off). */
  pulseLabel?: string;
}

const CONTROLS: ControlSpec[] = [
  {
    id: 'sprinklers',
    label: 'Aspersores',
    description: 'Activa el riego de la parcela',
    icon: 'droplet',
    glyph: '💧',
    destructiveOn: true,
  },
  {
    id: 'mainValve',
    label: 'Válvula principal',
    description: 'Llave maestra de agua de la parcela',
    icon: 'sliders',
    glyph: '🚰',
    destructiveOn: true,
  },
  {
    id: 'lights',
    label: 'Luces',
    description: 'Iluminación del invernadero / parcela',
    icon: 'sun',
    glyph: '💡',
  },
  {
    id: 'fan',
    label: 'Ventilación',
    description: 'Extractores y circulación de aire',
    icon: 'wind',
    glyph: '🌬️',
  },
  {
    id: 'heater',
    label: 'Calefacción',
    description: 'Calefactor para noches frías',
    icon: 'thermometer',
    glyph: '🔥',
  },
  {
    id: 'cameraLive',
    label: 'Cámara en vivo',
    description: 'Activa el stream de la cámara IP',
    icon: 'video',
    glyph: '📷',
    pulseLabel: 'Ver cámara',
  },
];

export default function ControlsScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const farms = useFarmsStore((s) => s.farms);
  const parcels = useParcelsStore((s) => s.parcels);

  const selectedFarmId = useDashboardSelectionStore((s) => s.selectedFarmId);
  const selectedParcelId = useDashboardSelectionStore((s) => s.selectedParcelId);
  const setFarm = useDashboardSelectionStore((s) => s.setFarm);
  const setParcel = useDashboardSelectionStore((s) => s.setParcel);

  const states = useControlsStore((s) => s.states);
  const setOn = useControlsStore((s) => s.setOn);
  const toggle = useControlsStore((s) => s.toggle);

  const parcel = useMemo(
    () => parcels.find((p) => p.id === selectedParcelId) ?? null,
    [parcels, selectedParcelId],
  );

  const cameras = useMemo<CameraStream[]>(() => {
    if (!parcel) return [];
    const ids = new Set(parcel.cameraStreamIds ?? []);
    return mockData.cameraStreams.filter(
      (c) => ids.has(c.id) || c.zoneId === parcel.id,
    );
  }, [parcel]);

  const activeCount = useMemo(() => {
    if (!parcel) return 0;
    return CONTROLS.reduce((acc, c) => {
      const st = states[`${parcel.id}::${c.id}`];
      return acc + (st?.on ? 1 : 0);
    }, 0);
  }, [parcel, states]);

  const handleToggle = useCallback(
    (control: ControlSpec, nextOn: boolean) => {
      if (!parcel) return;
      // Confirmación obligatoria al ENCENDER acciones destructivas.
      if (nextOn && control.destructiveOn) {
        Alert.alert(
          `¿${control.label} ON?`,
          `Vas a activar ${control.label.toLowerCase()} en la parcela ${parcel.name}.`,
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Activar',
              style: 'destructive',
              onPress: () => setOn(parcel.id, control.id, true),
            },
          ],
        );
        return;
      }
      // Cualquier otro caso: toggle directo.
      toggle(parcel.id, control.id);
    },
    [parcel, setOn, toggle],
  );

  const handleAllOff = useCallback(() => {
    if (!parcel) return;
    Alert.alert(
      'Apagar todo',
      `Se apagarán todas las salidas activas de ${parcel.name}.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar todo',
          style: 'destructive',
          onPress: () => {
            CONTROLS.forEach((c) => setOn(parcel.id, c.id, false));
          },
        },
      ],
    );
  }, [parcel, setOn]);

  const handleViewCamera = useCallback(() => {
    if (!parcel) return;
    if (cameras.length === 0) {
      Alert.alert('Sin cámaras', 'Esta parcela no tiene cámaras vinculadas.');
      return;
    }
    router.push(`/cameras/${cameras[0].id}` as never);
  }, [router, parcel, cameras]);

  if (farms.length === 0) {
    return (
      <Screen
        header={<Header title="Controles" />}
        safeArea={['left', 'right', 'bottom']}
        testID="controls-screen"
      >
        <EmptyState
          title="No hay fincas registradas"
          description="Creá tu primera finca para controlar dispositivos."
          cta={{ label: 'Crear finca', onPress: () => router.push('/farms/new') }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      header={
        <Header
          title="Controles"
          subtitle={parcel ? `${parcel.name} · ${activeCount} activo${activeCount === 1 ? '' : 's'}` : 'Acciones físicas'}
        />
      }
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="controls-screen"
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
        showsVerticalScrollIndicator={false}
        accessibilityLabel="Controles físicos"
      >
        <FarmParcelPicker
          farms={farms}
          parcels={parcels}
          selectedFarmId={selectedFarmId}
          selectedParcelId={selectedParcelId}
          onSelectFarm={setFarm}
          onSelectParcel={setParcel}
        />

        {!parcel ? (
          <EmptyState
            title="Selecciona una parcela"
            description="Elegí una finca y una parcela para ver los controles disponibles."
          />
        ) : (
          <>
            {/* Banner de estado */}
            <View
              style={{
                backgroundColor:
                  activeCount > 0
                    ? theme.colors.status.success.surface
                    : theme.colors.bg.surface,
                borderRadius: theme.radius.md,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: theme.colors.border.subtle,
                padding: theme.spacing.space3,
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.space3,
              }}
            >
              <Feather
                name={activeCount > 0 ? 'zap' : 'power'}
                size={20}
                color={
                  activeCount > 0
                    ? theme.colors.status.success.on
                    : theme.colors.text.tertiary
                }
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    textStyle(theme.typography.bodyEmphasis),
                    {
                      color:
                        activeCount > 0
                          ? theme.colors.status.success.on
                          : theme.colors.text.primary,
                    },
                  ]}
                >
                  {activeCount > 0
                    ? `${activeCount} salida${activeCount === 1 ? '' : 's'} activa${activeCount === 1 ? '' : 's'}`
                    : 'Todas las salidas apagadas'}
                </Text>
                <Text
                  style={[
                    textStyle(theme.typography.caption),
                    { color: theme.colors.text.tertiary },
                  ]}
                >
                  Parcela {parcel.name}
                </Text>
              </View>
              {activeCount > 0 ? (
                <Pressable
                  onPress={handleAllOff}
                  accessibilityRole="button"
                  accessibilityLabel="Apagar todo"
                  style={({ pressed }) => [
                    {
                      paddingHorizontal: theme.spacing.space3,
                      paddingVertical: theme.spacing.space1,
                      borderRadius: theme.radius.pill,
                      backgroundColor: theme.colors.status.danger.base,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      textStyle(theme.typography.footnote),
                      { color: '#FFF', fontWeight: '600' },
                    ]}
                  >
                    Apagar todo
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Tarjetas de controles */}
            <View style={{ gap: theme.spacing.space3 }}>
              {CONTROLS.map((control) => {
                const st = states[`${parcel.id}::${control.id}`] ?? { on: false, changedAt: 0 };
                return (
                  <ControlCard
                    key={control.id}
                    control={control}
                    on={st.on}
                    changedAt={st.changedAt}
                    onToggle={(next) => handleToggle(control, next)}
                    onPulse={control.id === 'cameraLive' ? handleViewCamera : undefined}
                  />
                );
              })}
            </View>

            {/* Pie informativo */}
            <Text
              style={[
                textStyle(theme.typography.caption),
                {
                  color: theme.colors.text.tertiary,
                  textAlign: 'center',
                  marginTop: theme.spacing.space2,
                },
              ]}
            >
              Las acciones se aplican al hardware vinculado a esta parcela.
              {'\n'}
              Algunas requieren conexión activa con el gateway.
            </Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

// ---------- Tarjeta de control individual -----------------------------------

interface ControlCardProps {
  control: ControlSpec;
  on: boolean;
  changedAt: number;
  onToggle: (next: boolean) => void;
  onPulse?: () => void;
}

function ControlCard({ control, on, changedAt, onToggle, onPulse }: ControlCardProps) {
  const { theme } = useTheme();
  return (
    <View
      testID={`control-${control.id}`}
      style={{
        backgroundColor: theme.colors.bg.surface,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: on ? theme.colors.brand.primary : theme.colors.border.subtle,
        padding: theme.spacing.space3,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.space3,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: on
            ? theme.colors.status.success.surface
            : theme.colors.bg.muted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={textStyle(theme.typography.title2)}>{control.glyph}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={[
            textStyle(theme.typography.bodyEmphasis),
            { color: theme.colors.text.primary },
          ]}
          numberOfLines={1}
        >
          {control.label}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.secondary },
          ]}
          numberOfLines={2}
        >
          {control.description}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary, marginTop: 2 },
          ]}
        >
          {on
            ? `Activo${changedAt ? ` · ${relativeTime(changedAt)}` : ''}`
            : 'Apagado'}
        </Text>
        {onPulse ? (
          <Pressable
            onPress={onPulse}
            accessibilityRole="button"
            accessibilityLabel={control.pulseLabel ?? 'Acción'}
            style={({ pressed }) => [
              {
                alignSelf: 'flex-start',
                marginTop: 6,
                paddingHorizontal: theme.spacing.space3,
                paddingVertical: 4,
                borderRadius: theme.radius.pill,
                backgroundColor: theme.colors.brand.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            testID={`control-${control.id}-pulse`}
          >
            <Text
              style={[
                textStyle(theme.typography.caption),
                { color: theme.colors.brand.onPrimary, fontWeight: '600' },
              ]}
            >
              {control.pulseLabel ?? 'Ejecutar'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Switch
        value={on}
        onValueChange={onToggle}
        accessibilityLabel={`Activar ${control.label}`}
        testID={`control-${control.id}-switch`}
        trackColor={{
          false: theme.colors.border.strong,
          true: theme.colors.brand.primary,
        }}
        thumbColor={on ? theme.colors.brand.onPrimary : '#FFF'}
      />
    </View>
  );
}

function relativeTime(epochMs: number, now: number = Date.now()): string {
  const diff = Math.max(0, Math.round((now - epochMs) / 1000));
  if (diff < 60) return `hace ${diff}s`;
  const m = Math.floor(diff / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  return `hace ${h} h`;
}

export const __test__ = { CONTROLS, relativeTime };
