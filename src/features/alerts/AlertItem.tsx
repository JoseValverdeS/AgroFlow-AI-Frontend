import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { StatusChip } from '@/components/ui/StatusChip';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';
import type { Alert, AlertSeverity } from '@/types';
import type { StatusVariant } from '@/types/components';
import { formatAlertAge } from './alertFormatting';

interface AlertItemProps {
  alert: Alert;
  parcelName?: string;
  farmName?: string;
  /** Etiqueta del cultivo afectado, si aplica (ej: "Tomate Cherry"). */
  cropLabel?: string;
  /** Glifo/emoji del cultivo, opcional, para acompañar la etiqueta. */
  cropGlyph?: string;
  onAcknowledge?: () => void;
  onResolve?: () => void;
  onPress?: () => void;
}

const SEVERITY_VARIANT: Record<AlertSeverity, StatusVariant> = {
  critical: 'danger',
  warning: 'warning',
  info: 'info',
};

const SEVERITY_LABEL: Record<AlertSeverity, string> = {
  critical: 'Crítica',
  warning: 'Advertencia',
  info: 'Info',
};

export function AlertItem({
  alert,
  parcelName,
  farmName,
  cropLabel,
  cropGlyph,
  onAcknowledge,
  onResolve,
  onPress,
}: AlertItemProps) {
  const { theme } = useTheme();
  const variant = SEVERITY_VARIANT[alert.severity];

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${SEVERITY_LABEL[alert.severity]}: ${alert.title}`}
    >
      <View style={styles.headerRow}>
        <StatusChip
          label={SEVERITY_LABEL[alert.severity]}
          variant={variant}
          size="sm"
          pulse={alert.status === 'active' && alert.severity === 'critical'}
        />
        <Text
          style={[
            textStyle(theme.typography.caption),
            { color: theme.colors.text.tertiary },
          ]}
        >
          {formatAlertAge(alert.createdAt)}
        </Text>
      </View>

      <Text
        style={[
          textStyle(theme.typography.bodyEmphasis),
          { color: theme.colors.text.primary, marginTop: theme.spacing.space2 },
        ]}
        numberOfLines={2}
      >
        {alert.title}
      </Text>

      {parcelName || farmName || cropLabel ? (
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.text.secondary, marginTop: 2 },
          ]}
          numberOfLines={1}
        >
          {[
            farmName,
            parcelName,
            cropLabel ? `${cropGlyph ? `${cropGlyph} ` : ''}${cropLabel}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      ) : null}

      <Text
        style={[
          textStyle(theme.typography.body),
          { color: theme.colors.text.secondary, marginTop: theme.spacing.space2 },
        ]}
        numberOfLines={3}
      >
        {alert.message}
      </Text>

      {alert.trigger ? (
        <View
          style={[
            styles.triggerRow,
            { backgroundColor: theme.colors.bg.muted, marginTop: theme.spacing.space2, borderRadius: theme.radius.sm ?? 6 },
          ]}
        >
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.tertiary },
            ]}
          >
            Lectura{' '}
            <Text style={{ color: theme.colors.text.primary, fontWeight: '600' }}>
              {alert.trigger.value}
              {alert.trigger.unit}
            </Text>
            {alert.trigger.thresholdValue !== undefined ? (
              <>
                {' '}· umbral{' '}
                <Text style={{ color: theme.colors.text.primary, fontWeight: '600' }}>
                  {alert.trigger.thresholdValue}
                  {alert.trigger.unit}
                </Text>
              </>
            ) : null}
            {alert.trigger.thresholdMin !== undefined &&
            alert.trigger.thresholdMax !== undefined ? (
              <>
                {' '}· rango{' '}
                <Text style={{ color: theme.colors.text.primary, fontWeight: '600' }}>
                  {alert.trigger.thresholdMin}–{alert.trigger.thresholdMax}
                  {alert.trigger.unit}
                </Text>
              </>
            ) : null}
          </Text>
        </View>
      ) : null}

      {(onAcknowledge || onResolve) && alert.status !== 'resolved' ? (
        <View
          style={[
            styles.actions,
            { gap: theme.spacing.space2, marginTop: theme.spacing.space3 },
          ]}
        >
          {onAcknowledge && alert.status === 'active' ? (
            <Pressable
              onPress={onAcknowledge}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: theme.colors.bg.muted,
                  borderRadius: theme.radius.sm ?? 6,
                  paddingVertical: theme.spacing.space2,
                  paddingHorizontal: theme.spacing.space3,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Reconocer alerta"
            >
              <Feather name="eye" size={14} color={theme.colors.text.secondary} />
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  { color: theme.colors.text.secondary, fontWeight: '600' },
                ]}
              >
                Reconocer
              </Text>
            </Pressable>
          ) : null}
          {onResolve ? (
            <Pressable
              onPress={onResolve}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: theme.colors.brand.primary,
                  borderRadius: theme.radius.sm ?? 6,
                  paddingVertical: theme.spacing.space2,
                  paddingHorizontal: theme.spacing.space3,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Resolver alerta"
            >
              <Feather name="check" size={14} color={theme.colors.brand.onPrimary} />
              <Text
                style={[
                  textStyle(theme.typography.footnote),
                  { color: theme.colors.brand.onPrimary, fontWeight: '600' },
                ]}
              >
                Resolver
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  triggerRow: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  actions: {
    flexDirection: 'row',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
