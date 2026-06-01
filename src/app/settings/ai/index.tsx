import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import {
  aiAutoApplyLabel,
  usePreferencesStore,
  type AiAutoApply,
} from '@/store/preferencesStore';
import type { SettingsRowItem } from '@/features/settings/types';

const AUTO_APPLY_OPTIONS: { id: AiAutoApply; label: string; description: string }[] = [
  {
    id: 'never',
    label: 'Solo sugerir',
    description: 'La app propone, vos decidís siempre.',
  },
  {
    id: 'lowRisk',
    label: 'Solo bajo riesgo',
    description: 'Aplica acciones reversibles (riego corto, alertas) automáticamente.',
  },
  {
    id: 'always',
    label: 'Siempre aplicar',
    description: 'Aplica todo lo que la IA recomiende. Recomendado solo en demos.',
  },
];

const CONFIDENCE_STEPS = [50, 60, 70, 80, 90];

/**
 * Pantalla de IA y automatizaciones. Reúne:
 *  - Toggle global de recomendaciones.
 *  - Política de auto-aplicación (segmented).
 *  - Umbral mínimo de confianza para mostrar recomendaciones.
 *  - Toggle de compartir datos para entrenamiento del modelo.
 *
 * Backend: el control real de auto-aplicación ocurrirá en el orquestador de
 * acciones cuando exista. Hoy esta pantalla solo persiste preferencias.
 */
export default function AiSettingsScreen() {
  const { theme } = useTheme();
  const ai = usePreferencesStore((s) => s.ai);
  const setFlag = usePreferencesStore((s) => s.setAiFlag);

  const masterItems: SettingsRowItem[] = useMemo(
    () => [
      {
        id: 'recommendationsEnabled',
        label: 'Recomendaciones de IA',
        type: 'toggle',
        value: ai.recommendationsEnabled,
        description: 'Mostrar sugerencias automáticas en el dashboard',
      },
      {
        id: 'shareTrainingData',
        label: 'Compartir datos para entrenamiento',
        type: 'toggle',
        value: ai.shareTrainingData,
        description: 'Datos anonimizados para mejorar el modelo. Opt-in.',
      },
    ],
    [ai],
  );

  return (
    <Screen
      header={<Header title="IA y automatizaciones" subtitle="Decisiones asistidas" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="ai-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <SettingsSection
          title="GENERAL"
          items={masterItems}
          onToggle={(item, next) => setFlag(item.id as keyof typeof ai, next as never)}
        />

        <Text
          style={[
            textStyle(theme.typography.caption),
            styles.heading,
            { color: theme.colors.text.tertiary },
          ]}
        >
          AUTO-APLICACIÓN
        </Text>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            overflow: 'hidden',
            marginBottom: theme.spacing.space2,
          }}
        >
          {AUTO_APPLY_OPTIONS.map((opt, idx) => {
            const selected = opt.id === ai.autoApply;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setFlag('autoApply', opt.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                testID={`ai-autoapply-${opt.id}`}
                style={({ pressed }) => [
                  styles.optRow,
                  idx < AUTO_APPLY_OPTIONS.length - 1 && {
                    borderBottomColor: theme.colors.border.subtle,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                  },
                  pressed && { backgroundColor: theme.colors.bg.muted },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      textStyle(theme.typography.body),
                      {
                        color: theme.colors.text.primary,
                        fontWeight: selected ? '600' : '400',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      textStyle(theme.typography.footnote),
                      { color: theme.colors.text.tertiary },
                    ]}
                  >
                    {opt.description}
                  </Text>
                </View>
                {selected ? (
                  <Text
                    style={[
                      textStyle(theme.typography.body),
                      { color: theme.colors.brand.primary, fontWeight: '700' },
                    ]}
                  >
                    ✓
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <Text
          style={[
            textStyle(theme.typography.caption),
            {
              color: theme.colors.text.tertiary,
              marginBottom: theme.spacing.space5,
              paddingHorizontal: 4,
            },
          ]}
        >
          Política activa: {aiAutoApplyLabel(ai.autoApply)}
        </Text>

        <Text
          style={[
            textStyle(theme.typography.caption),
            styles.heading,
            { color: theme.colors.text.tertiary },
          ]}
        >
          UMBRAL DE CONFIANZA
        </Text>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            padding: theme.spacing.space3,
          }}
        >
          <Text
            style={[
              textStyle(theme.typography.title2),
              { color: theme.colors.brand.primary, textAlign: 'center' },
            ]}
          >
            {ai.confidenceThreshold}%
          </Text>
          <Text
            style={[
              textStyle(theme.typography.footnote),
              {
                color: theme.colors.text.secondary,
                textAlign: 'center',
                marginBottom: theme.spacing.space3,
              },
            ]}
          >
            Mostrar sugerencias con confianza ≥ este valor.
          </Text>
          <View style={styles.stepsRow}>
            {CONFIDENCE_STEPS.map((step) => {
              const selected = step === ai.confidenceThreshold;
              return (
                <Pressable
                  key={step}
                  onPress={() => setFlag('confidenceThreshold', step)}
                  testID={`ai-confidence-${step}`}
                  style={({ pressed }) => [
                    styles.stepBtn,
                    {
                      borderRadius: theme.radius.pill,
                      backgroundColor: selected
                        ? theme.colors.brand.primary
                        : theme.colors.bg.muted,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      textStyle(theme.typography.footnote),
                      {
                        color: selected
                          ? theme.colors.brand.onPrimary
                          : theme.colors.text.secondary,
                        fontWeight: '600',
                      },
                    ]}
                  >
                    {step}%
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  heading: { marginBottom: 8, paddingHorizontal: 4, letterSpacing: 0.6 },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  stepBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
});
