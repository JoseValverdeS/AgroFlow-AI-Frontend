import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { CameraStateOverlayProps, CameraStreamStatus } from '@/features/camera/types';

/**
 * Overlay y chip de estado, sin lógica de stream.
 *
 * Cumple las reglas de accesibilidad del design doc:
 *  - Color + icono + texto (no solo color)
 *  - Anuncio por accessibilityLiveRegion al cambiar estado
 *  - hit-target mínimo 48dp en CTAs
 */

interface ChipDescriptor {
  label: string;
  glyph: string; // unicode estable; la app aún no carga icon-fonts
  tone: 'success' | 'warning' | 'danger' | 'info' | 'offline';
}

function chipFor(status: CameraStreamStatus): ChipDescriptor {
  switch (status) {
    case 'live':
      return { label: 'EN VIVO', glyph: '●', tone: 'success' };
    case 'connecting':
      return { label: 'CONECTANDO', glyph: '◐', tone: 'info' };
    case 'buffering':
      return { label: 'BUFFERING', glyph: '◌', tone: 'warning' };
    case 'degraded':
      return { label: 'EN VIVO · CALIDAD REDUCIDA', glyph: '●', tone: 'warning' };
    case 'offline':
      return { label: 'SIN SEÑAL', glyph: '⚠', tone: 'danger' };
  }
}

export function CameraStateOverlay({
  status,
  timestampLabel,
  onRetry,
  onShowLastImage,
  hasCachedFrame,
}: CameraStateOverlayProps) {
  const { theme } = useTheme();
  const chip = chipFor(status);
  const tone = theme.colors.status[chip.tone];

  return (
    <View style={styles.layer} pointerEvents="box-none" testID="camera-state-overlay">
      {/* Chip top-left — Nivel 2 del wireframe */}
      <View style={styles.topRow} pointerEvents="box-none">
        <View
          accessibilityRole="text"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Estado de la cámara: ${chip.label}`}
          testID={`camera-chip-${status}`}
          style={[styles.chip, { backgroundColor: tone.surface }]}
        >
          <Text style={[styles.chipGlyph, { color: tone.base }]}>{chip.glyph}</Text>
          <Text
            style={[
              textStyle(theme.typography.caption),
              styles.chipText,
              { color: tone.on, fontFamily: theme.fontFamily },
            ]}
            allowFontScaling={theme.typography.caption.allowFontScaling}
          >
            {chip.label}
          </Text>
        </View>

        <View style={[styles.timestamp, { backgroundColor: theme.colors.bg.surface }]}>
          <Text
            style={[
              textStyle(theme.typography.caption),
              {
                color: status === 'offline' ? theme.colors.text.tertiary : theme.colors.text.primary,
                fontFamily: theme.fontFamily,
              },
            ]}
            allowFontScaling={theme.typography.caption.allowFontScaling}
            testID="camera-timestamp"
          >
            {timestampLabel}
          </Text>
        </View>
      </View>

      {/* Estado central según wireframe */}
      {status === 'connecting' && (
        <View style={styles.center} testID="camera-overlay-connecting">
          <ActivityIndicator color={theme.colors.text.inverse} />
          <Text
            style={[
              textStyle(theme.typography.callout),
              { color: theme.colors.text.inverse, fontFamily: theme.fontFamily, marginTop: theme.spacing.space2 },
            ]}
          >
            Conectando con la cámara
          </Text>
        </View>
      )}

      {status === 'buffering' && (
        <View style={styles.centerSmall} testID="camera-overlay-buffering">
          <ActivityIndicator color={theme.colors.text.inverse} />
          <Text
            style={[
              textStyle(theme.typography.caption),
              { color: theme.colors.text.inverse, fontFamily: theme.fontFamily, marginTop: 4 },
            ]}
            allowFontScaling={theme.typography.caption.allowFontScaling}
          >
            Recuperando señal…
          </Text>
        </View>
      )}

      {status === 'offline' && (
        <View style={styles.centerSolid} testID="camera-overlay-offline">
          <Text style={[styles.offlineGlyph, { color: tone.base }]}>⚠</Text>
          <Text
            style={[
              textStyle(theme.typography.bodyEmphasis),
              { color: theme.colors.text.inverse, fontFamily: theme.fontFamily, textAlign: 'center' },
            ]}
          >
            No se recibe video desde la cámara
          </Text>
          <View style={[styles.actions, { marginTop: theme.spacing.space4 }]}>
            {onRetry && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reintentar conexión"
                testID="camera-retry-cta"
                onPress={onRetry}
                style={({ pressed }) => [
                  styles.cta,
                  {
                    backgroundColor: theme.colors.brand.primary,
                    borderRadius: theme.radius.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    textStyle(theme.typography.bodyEmphasis),
                    { color: theme.colors.brand.onPrimary, fontFamily: theme.fontFamily },
                  ]}
                >
                  Reintentar
                </Text>
              </Pressable>
            )}
            {hasCachedFrame && onShowLastImage && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver última imagen capturada"
                testID="camera-show-last-image"
                onPress={onShowLastImage}
                style={({ pressed }) => [
                  styles.ctaSecondary,
                  {
                    borderColor: theme.colors.border.strong,
                    borderRadius: theme.radius.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    textStyle(theme.typography.body),
                    { color: theme.colors.text.inverse, fontFamily: theme.fontFamily },
                  ]}
                >
                  Ver última imagen
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject },
  topRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipGlyph: { fontSize: 12, fontWeight: '700' },
  chipText: { letterSpacing: 0.5 },
  timestamp: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,15,14,0.55)',
  },
  centerSmall: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSolid: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,15,14,0.78)',
    paddingHorizontal: 24,
  },
  offlineGlyph: { fontSize: 40, marginBottom: 8 },
  actions: { gap: 8, alignItems: 'center' },
  cta: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    minWidth: 180,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaSecondary: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    minWidth: 180,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
