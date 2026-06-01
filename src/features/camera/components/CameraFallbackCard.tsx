import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { CameraFallbackCardProps } from '@/features/camera/types';

/**
 * Estado de fallback: el usuario ve una captura cacheada (no live).
 * Banner persistente arriba para que NO confunda imagen con transmisión,
 * y un único CTA para volver a intentar.
 *
 * También cubre el caso "WebRTC no soportado en Expo Go" — el resolver
 * devuelve `unsupported` y la pantalla pinta este componente con `reason`
 * para explicar el porqué (fase posterior / development build).
 */

function defaultMessageFor(reason: CameraFallbackCardProps['reason']): string {
  switch (reason) {
    case 'webrtc-requires-development-build':
      return 'Esta cámara usa WebRTC, soportado solo en development build. Mostrando última imagen cacheada.';
    case 'permanent-error':
      return 'La cámara está fuera de línea. Mostrando última imagen disponible.';
    case 'no-signal':
    default:
      return 'No es transmisión en vivo. Imagen capturada en el momento indicado.';
  }
}

function formatCapturedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'fecha desconocida';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month} · ${hh}:${mm}`;
}

export function CameraFallbackCard({
  capturedAtIso,
  posterUrl,
  onRetryLive,
  reason = 'no-signal',
  message,
}: CameraFallbackCardProps) {
  const { theme } = useTheme();
  const banner = `Imagen del ${formatCapturedAt(capturedAtIso)} — No es vivo`;

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.bg.muted }]}
      testID="camera-fallback-card"
      accessibilityRole="summary"
    >
      <View
        style={[styles.banner, { backgroundColor: theme.colors.status.warning.surface }]}
        accessibilityRole="alert"
        testID="camera-fallback-banner"
      >
        <Text style={[styles.bannerGlyph, { color: theme.colors.status.warning.base }]}>📌</Text>
        <Text
          style={[
            textStyle(theme.typography.footnote),
            { color: theme.colors.status.warning.on, fontFamily: theme.fontFamily, flex: 1 },
          ]}
        >
          {banner}
        </Text>
      </View>

      <View style={styles.posterWrap}>
        {posterUrl ? (
          <Image
            source={{ uri: posterUrl }}
            style={styles.poster}
            resizeMode="cover"
            accessibilityLabel="Última imagen cacheada de la cámara"
            testID="camera-fallback-poster"
          />
        ) : (
          <View
            style={[styles.posterPlaceholder, { backgroundColor: theme.colors.bg.surface }]}
            testID="camera-fallback-placeholder"
          >
            <Text
              style={[
                textStyle(theme.typography.body),
                { color: theme.colors.text.tertiary, fontFamily: theme.fontFamily },
              ]}
            >
              Sin imagen reciente
            </Text>
          </View>
        )}
      </View>

      <Text
        style={[
          textStyle(theme.typography.callout),
          {
            color: theme.colors.text.secondary,
            fontFamily: theme.fontFamily,
            marginHorizontal: theme.spacing.space4,
            marginBottom: theme.spacing.space3,
          },
        ]}
        testID="camera-fallback-reason"
      >
        {message ?? defaultMessageFor(reason)}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reintentar transmisión en vivo"
        onPress={onRetryLive}
        testID="camera-fallback-retry"
        style={({ pressed }) => [
          styles.cta,
          {
            backgroundColor: theme.colors.brand.primary,
            borderRadius: theme.radius.md,
            marginHorizontal: theme.spacing.space4,
            marginBottom: theme.spacing.space4,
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
          Reintentar transmisión en vivo
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  bannerGlyph: { fontSize: 14 },
  posterWrap: { flex: 1, minHeight: 200 },
  poster: { width: '100%', height: '100%' },
  posterPlaceholder: {
    flex: 1,
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
});
