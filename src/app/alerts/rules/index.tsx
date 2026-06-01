import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import { useAlertRulesStore } from '@/store/alertRulesStore';
import { useParcelsStore } from '@/store/parcelsStore';
import { METRIC_METADATA } from '@/features/crops/cropProfiles';
import type { AlertRule } from '@/types';

export default function AlertRulesScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const rules = useAlertRulesStore((s) => s.rules);
  const toggleRule = useAlertRulesStore((s) => s.toggleRule);
  const deleteRule = useAlertRulesStore((s) => s.deleteRule);
  const parcels = useParcelsStore((s) => s.parcels);

  const { systemRules, userRules } = useMemo(() => {
    const sys = rules.filter((r) => r.source === 'system');
    const usr = rules.filter((r) => r.source === 'user');
    return { systemRules: sys, userRules: usr };
  }, [rules]);

  const parcelById = useMemo(() => new Map(parcels.map((p) => [p.id, p])), [parcels]);

  return (
    <Screen
      header={
        <Header
          title="Reglas de alerta"
          subtitle={`${rules.filter((r) => r.enabled).length}/${rules.length} activas`}
          showBack
          rightAction={
            <Pressable
              onPress={() => router.push('/alerts/rules/new')}
              accessibilityRole="button"
              accessibilityLabel="Nueva regla"
              hitSlop={12}
            >
              <Feather name="plus" size={22} color={theme.colors.text.primary} />
            </Pressable>
          }
        />
      }
      safeArea={['left', 'right', 'bottom']}
      padded={false}
    >
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.space3,
          paddingBottom: theme.spacing.space8,
          gap: theme.spacing.space4,
        }}
      >
        {/* Sección reglas usuario */}
        <View style={{ gap: theme.spacing.space2 }}>
          <View style={[styles.sectionHeader, { gap: theme.spacing.space2 }]}>
            <Text
              style={[
                textStyle(theme.typography.bodyEmphasis),
                { color: theme.colors.text.primary },
              ]}
            >
              Mis reglas
            </Text>
            <Text
              style={[
                textStyle(theme.typography.caption),
                { color: theme.colors.text.tertiary },
              ]}
            >
              {userRules.length}
            </Text>
          </View>

          {userRules.length === 0 ? (
            <Card>
              <Text
                style={[
                  textStyle(theme.typography.body),
                  { color: theme.colors.text.secondary, marginBottom: theme.spacing.space3 },
                ]}
              >
                Todavía no creaste reglas manuales. Las reglas manuales sirven para casos
                específicos: mantenimiento, condiciones combinadas, alertas de un sensor puntual.
              </Text>
              <Button
                label="Crear primera regla"
                variant="primary"
                onPress={() => router.push('/alerts/rules/new')}
              />
            </Card>
          ) : (
            userRules.map((rule) => (
              <RuleCard
                key={rule.id}
                rule={rule}
                onToggle={() => toggleRule(rule.id)}
                onEdit={() => router.push(`/alerts/rules/${rule.id}`)}
                onDelete={() => deleteRule(rule.id)}
              />
            ))
          )}
        </View>

        {/* Sección reglas system (read-only) */}
        <View style={{ gap: theme.spacing.space2 }}>
          <View style={[styles.sectionHeader, { gap: theme.spacing.space2 }]}>
            <Text
              style={[
                textStyle(theme.typography.bodyEmphasis),
                { color: theme.colors.text.primary },
              ]}
            >
              Reglas automáticas del cultivo
            </Text>
            <Text
              style={[
                textStyle(theme.typography.caption),
                { color: theme.colors.text.tertiary },
              ]}
            >
              {systemRules.length}
            </Text>
          </View>
          <Text
            style={[
              textStyle(theme.typography.footnote),
              { color: theme.colors.text.secondary, marginBottom: 4 },
            ]}
          >
            Generadas a partir de los umbrales que configuraste por parcela. Para cambiar valores,
            edita la parcela.
          </Text>

          {systemRules.length === 0 ? (
            <EmptyState
              title="Sin reglas automáticas todavía"
              description="Configura los umbrales de cada parcela y generaremos reglas automáticas para las métricas que tu sensor pueda medir."
            />
          ) : (
            systemRules.map((rule) => {
              const parcel = rule.sourceParcelId ? parcelById.get(rule.sourceParcelId) : undefined;
              return (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  parcelName={parcel?.name}
                  onToggle={() => toggleRule(rule.id)}
                  readOnly
                />
              );
            })
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

interface RuleCardProps {
  rule: AlertRule;
  parcelName?: string;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  readOnly?: boolean;
}

function RuleCard({ rule, parcelName, onToggle, onEdit, onDelete, readOnly }: RuleCardProps) {
  const { theme } = useTheme();
  const meta = METRIC_METADATA[rule.metric];
  const severityColor =
    rule.severity === 'critical'
      ? theme.colors.status.danger.base
      : rule.severity === 'warning'
        ? theme.colors.status.warning.base
        : theme.colors.status.info.base;

  return (
    <Card>
      <View style={[styles.ruleHeader, { gap: theme.spacing.space2 }]}>
        <View
          style={[
            styles.severityDot,
            { backgroundColor: severityColor },
          ]}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.text.primary },
            ]}
            numberOfLines={2}
          >
            {rule.name}
          </Text>
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.tertiary },
            ]}
          >
            {meta.label} {comparatorLabel(rule)} · {parcelName ?? scopeLabel(rule)}
          </Text>
        </View>
        <Switch
          value={rule.enabled}
          onValueChange={onToggle}
          trackColor={{ false: theme.colors.border.strong, true: theme.colors.brand.primary }}
        />
      </View>

      {rule.description ? (
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.secondary, marginTop: theme.spacing.space2 },
          ]}
          numberOfLines={2}
        >
          {rule.description}
        </Text>
      ) : null}

      {!readOnly && (onEdit || onDelete) ? (
        <View style={[styles.ruleActions, { gap: theme.spacing.space2, marginTop: theme.spacing.space3 }]}>
          {onEdit ? (
            <Pressable
              onPress={onEdit}
              accessibilityRole="button"
              style={[styles.smallBtn, { borderColor: theme.colors.border.subtle }]}
            >
              <Feather name="edit-2" size={14} color={theme.colors.text.secondary} />
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  { color: theme.colors.text.secondary, fontWeight: '600' },
                ]}
              >
                Editar
              </Text>
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable
              onPress={onDelete}
              accessibilityRole="button"
              style={[
                styles.smallBtn,
                {
                  borderColor: theme.colors.status.danger.surface,
                  backgroundColor: theme.colors.status.danger.surface,
                },
              ]}
            >
              <Feather name="trash-2" size={14} color={theme.colors.status.danger.on} />
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  { color: theme.colors.status.danger.on, fontWeight: '600' },
                ]}
              >
                Borrar
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function comparatorLabel(rule: AlertRule): string {
  switch (rule.comparator) {
    case 'below':
      return `< ${rule.threshold}`;
    case 'above':
      return `> ${rule.threshold}`;
    case 'equals':
      return `= ${rule.threshold}`;
    case 'out_of_range':
      return `fuera de ${rule.thresholdMin}–${rule.thresholdMax}`;
  }
}

function scopeLabel(rule: AlertRule): string {
  switch (rule.scope.kind) {
    case 'global':
      return 'Todas las fincas';
    case 'farm':
      return 'Finca completa';
    case 'parcel':
      return 'Parcela';
  }
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  severityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  ruleActions: {
    flexDirection: 'row',
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
});
