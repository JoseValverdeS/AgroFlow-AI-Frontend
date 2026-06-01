import { memo, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import type { Farm, Zone } from '@/types';
import { cropDisplayLabel, cropTypeGlyph } from '@/features/dashboard/cropLabels';

export interface FarmParcelPickerProps {
  farms: Farm[];
  parcels: Zone[];
  selectedFarmId: string | null;
  selectedParcelId: string | null;
  onSelectFarm: (farmId: string) => void;
  onSelectParcel: (parcelId: string) => void;
  testID?: string;
}

type SheetMode = 'farm' | 'parcel' | null;

export const FarmParcelPicker = memo(function FarmParcelPicker({
  farms,
  parcels,
  selectedFarmId,
  selectedParcelId,
  onSelectFarm,
  onSelectParcel,
  testID,
}: FarmParcelPickerProps) {
  const { theme } = useTheme();
  const [sheet, setSheet] = useState<SheetMode>(null);

  const selectedFarm = useMemo(
    () => farms.find((f) => f.id === selectedFarmId) ?? null,
    [farms, selectedFarmId],
  );
  const selectedParcel = useMemo(
    () => parcels.find((p) => p.id === selectedParcelId) ?? null,
    [parcels, selectedParcelId],
  );

  const parcelsOfFarm = useMemo(
    () => parcels.filter((p) => p.farmId === selectedFarmId),
    [parcels, selectedFarmId],
  );

  const closeSheet = () => setSheet(null);

  const handleFarm = (farmId: string) => {
    onSelectFarm(farmId);
    closeSheet();
  };
  const handleParcel = (parcelId: string) => {
    onSelectParcel(parcelId);
    closeSheet();
  };

  return (
    <View
      testID={testID ?? 'farm-parcel-picker'}
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.bg.surface,
          borderRadius: theme.radius.md,
          padding: theme.spacing.space2,
          borderColor: theme.colors.border.subtle,
        },
      ]}
    >
      <PickerChip
        glyph="🚜"
        label={selectedFarm ? selectedFarm.name : 'Seleccionar finca'}
        sublabel="Finca"
        onPress={() => setSheet('farm')}
        flex={1.1}
        testID="farm-parcel-picker-farm"
      />
      <View style={[styles.divider, { backgroundColor: theme.colors.border.subtle }]} />
      <PickerChip
        glyph={selectedParcel ? cropTypeGlyph(selectedParcel.crop) : '📍'}
        label={
          selectedParcel
            ? `${selectedParcel.name} · ${cropDisplayLabel(selectedParcel.crop, selectedParcel.cropVariety)}`
            : 'Seleccionar parcela'
        }
        sublabel="Parcela / Cultivo"
        onPress={() => (selectedFarmId ? setSheet('parcel') : setSheet('farm'))}
        disabled={!selectedFarmId}
        flex={1.4}
        testID="farm-parcel-picker-parcel"
      />

      <Modal
        visible={sheet !== null}
        transparent
        animationType="fade"
        onRequestClose={closeSheet}
      >
        <Pressable style={styles.modalBackdrop} onPress={closeSheet}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors.bg.surfaceRaised,
                borderTopLeftRadius: theme.radius.lg ?? 16,
                borderTopRightRadius: theme.radius.lg ?? 16,
                paddingTop: theme.spacing.space3,
                paddingBottom: theme.spacing.space5,
                paddingHorizontal: theme.spacing.space4,
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: theme.colors.border.strong }]} />

            <View style={styles.sheetHeader}>
              <Text
                style={[
                  textStyle(theme.typography.title3),
                  { color: theme.colors.text.primary },
                ]}
              >
                {sheet === 'farm' ? 'Elegir finca' : 'Elegir parcela y cultivo'}
              </Text>
              <Pressable onPress={closeSheet} hitSlop={12}>
                <Feather name="x" size={20} color={theme.colors.text.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {sheet === 'farm'
                ? farms.map((f) => {
                    const selected = f.id === selectedFarmId;
                    const farmParcels = parcels.filter((p) => p.farmId === f.id);
                    return (
                      <SheetRow
                        key={f.id}
                        glyph="🚜"
                        title={f.name}
                        subtitle={`${farmParcels.length} parcelas · ${f.areaHectares} ha`}
                        selected={selected}
                        onPress={() => handleFarm(f.id)}
                        testID={`farm-option-${f.id}`}
                      />
                    );
                  })
                : parcelsOfFarm.length === 0
                  ? (
                    <Text
                      style={[
                        textStyle(theme.typography.body),
                        {
                          color: theme.colors.text.secondary,
                          padding: theme.spacing.space4,
                          textAlign: 'center',
                        },
                      ]}
                    >
                      Esta finca aún no tiene parcelas registradas.
                    </Text>
                  )
                  : parcelsOfFarm.map((p) => {
                      const selected = p.id === selectedParcelId;
                      return (
                        <SheetRow
                          key={p.id}
                          glyph={cropTypeGlyph(p.crop)}
                          title={p.name}
                          subtitle={`${cropDisplayLabel(p.crop, p.cropVariety)} · ${p.plantCount} plantas · ${p.areaHectares} ha`}
                          selected={selected}
                          onPress={() => handleParcel(p.id)}
                          testID={`parcel-option-${p.id}`}
                        />
                      );
                    })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
});

interface PickerChipProps {
  glyph: string;
  label: string;
  sublabel: string;
  onPress: () => void;
  disabled?: boolean;
  flex: number;
  testID?: string;
}

function PickerChip({ glyph, label, sublabel, onPress, disabled, flex, testID }: PickerChipProps) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${sublabel}: ${label}`}
      testID={testID}
      style={({ pressed }) => [
        styles.pickerCell,
        {
          flex,
          opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
          paddingHorizontal: theme.spacing.space3,
          paddingVertical: theme.spacing.space2,
        },
      ]}
    >
      <View style={styles.pickerInner}>
        <Text
          style={[
            textStyle(theme.typography.title2),
            { marginRight: theme.spacing.space2 },
          ]}
        >
          {glyph}
        </Text>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.tertiary, fontWeight: '600' },
            ]}
            numberOfLines={1}
          >
            {sublabel.toUpperCase()}
          </Text>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.text.primary },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
        <Feather name="chevron-down" size={18} color={theme.colors.text.tertiary} />
      </View>
    </Pressable>
  );
}

interface SheetRowProps {
  glyph: string;
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

function SheetRow({ glyph, title, subtitle, selected, onPress, testID }: SheetRowProps) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      testID={testID}
      style={({ pressed }) => [
        styles.sheetRow,
        {
          backgroundColor: selected
            ? theme.colors.brand.primary
            : pressed
              ? theme.colors.bg.muted
              : 'transparent',
          paddingVertical: theme.spacing.space3,
          paddingHorizontal: theme.spacing.space3,
          borderRadius: theme.radius.md,
          marginBottom: theme.spacing.space1,
        },
      ]}
    >
      <Text style={[textStyle(theme.typography.title2), styles.sheetRowGlyph]}>{glyph}</Text>
      <View style={{ flex: 1 }}>
        <Text
          style={[
            textStyle(theme.typography.bodyEmphasis),
            {
              color: selected ? theme.colors.brand.onPrimary : theme.colors.text.primary,
            },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text
          style={[
            textStyle(theme.typography.footnote),
            {
              color: selected
                ? theme.colors.brand.onPrimary
                : theme.colors.text.secondary,
              opacity: selected ? 0.85 : 1,
            },
          ]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      </View>
      {selected ? (
        <Feather name="check" size={18} color={theme.colors.brand.onPrimary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginHorizontal: 2,
  },
  pickerCell: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
    opacity: 0.4,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetRowGlyph: {
    width: 28,
    textAlign: 'center',
  },
});
