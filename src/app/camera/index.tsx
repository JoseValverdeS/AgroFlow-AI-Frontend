import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getTheme, textStyle } from '@/theme';
import { useTheme } from '@/theme/useTheme';
import type { ThemeMode } from '@/types/theme';
import { CameraPlayer } from '@/features/camera/components/CameraPlayer';
import { CameraFallbackCard } from '@/features/camera/components/CameraFallbackCard';
import type { CameraStream } from '@/features/camera/types';
import mockJson from '@/features/camera/mock-camera-stream.json';

/**
 * Pantalla CameraLive.
 *
 * Modos:
 *   - 'live'     → CameraPlayer con overlay de estado (connecting/live/buffering/degraded/offline)
 *   - 'fallback' → CameraFallbackCard con poster y CTA "Reintentar transmisión"
 *
 * El usuario entra en fallback explícitamente desde el overlay offline ("Ver
 * última imagen") o automáticamente tras 30s sin señal — la transición
 * automática queda fuera de este sprint (ver TODO al final).
 */

export interface CameraLiveScreenProps {
  /** Inyectable para tests; default = mock JSON. */
  stream?: CameraStream;
  /** Inyectable para tests; default = useColorScheme(). */
  modeOverride?: ThemeMode;
  /** Modo inicial inyectable. */
  initialMode?: 'live' | 'fallback';
}

type ViewMode = 'live' | 'fallback';

export default function CameraLiveScreen({
  stream: streamProp,
  modeOverride,
  initialMode = 'live',
}: CameraLiveScreenProps = {}) {
  const router = useRouter();
  const params = useLocalSearchParams<{ cameraId?: string }>();
  const { mode: themeMode } = useTheme();
  const mode: ThemeMode = modeOverride ?? themeMode;
  const theme = getTheme(mode);

  // Mock-only por ahora. La pantalla ignora `cameraId` salvo para mostrar
  // "no encontrado" cuando el id viene explícito y no coincide con el fixture.
  const stream = streamProp ?? (mockJson as CameraStream);
  const cameraId = params.cameraId ?? null;
  const idMismatch = cameraId !== null && cameraId !== stream.cameraId;

  const [view, setView] = useState<ViewMode>(initialMode);
  const [retryCount, setRetryCount] = useState(0);

  const onRetry = useCallback(() => {
    setRetryCount((n) => n + 1);
    setView('live');
    // Próximo sprint: refetch del store + re-handshake del adapter HLS.
  }, []);

  const onShowFallback = useCallback(() => setView('fallback'), []);

  if (idMismatch) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
        testID="camera-screen-not-found"
      >
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.center, { padding: theme.spacing.space5 }]}>
          <Text
            style={[
              textStyle(theme.typography.title2),
              { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
            ]}
          >
            Cámara no encontrada
          </Text>
          <Text
            style={[
              textStyle(theme.typography.body),
              {
                color: theme.colors.text.secondary,
                fontFamily: theme.fontFamily,
                marginTop: theme.spacing.space2,
              },
            ]}
          >
            ID: {cameraId}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const headerTitle = stream.label ? `Cámara · ${stream.label}` : 'Cámara';

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
      testID="camera-screen"
    >
      <Stack.Screen options={{ title: headerTitle }} />

      {/* AppBar */}
      <View
        style={[
          styles.appBar,
          {
            paddingHorizontal: theme.spacing.space4,
            paddingVertical: theme.spacing.space3,
            borderBottomColor: theme.colors.border.subtle,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={12}
          testID="camera-back"
        >
          <Text
            style={[
              textStyle(theme.typography.title3),
              { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
            ]}
          >
            ←
          </Text>
        </Pressable>
        <Text
          style={[
            textStyle(theme.typography.title3),
            {
              color: theme.colors.text.primary,
              fontFamily: theme.fontFamily,
              flex: 1,
              marginLeft: theme.spacing.space3,
            },
          ]}
          numberOfLines={1}
          testID="camera-title"
        >
          {headerTitle}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Más opciones"
          hitSlop={12}
          testID="camera-overflow"
          onPress={() => {
            // Calidad de stream, historial de capturas, ajustes — fase posterior.
          }}
        >
          <Text
            style={[
              textStyle(theme.typography.title3),
              { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
            ]}
          >
            ⋮
          </Text>
        </Pressable>
      </View>

      {/* Superficie principal */}
      <View style={styles.body} testID={`camera-body-${view}`}>
        {view === 'live' ? (
          <CameraPlayer
            stream={stream}
            allowFullscreen
            onRetry={onRetry}
            // Hook para que el overlay offline pueda mostrar el fallback.
            onRequestFullscreen={() => {
              // Fase posterior / development build: orientación + StatusBar.
            }}
          />
        ) : (
          <CameraFallbackCard
            capturedAtIso={stream.lastFrameAt ?? new Date().toISOString()}
            posterUrl={stream.posterUrl}
            onRetryLive={onRetry}
            reason="no-signal"
          />
        )}

        {/* Bypass UX: si estamos en live y la cámara está offline con caché, dejamos
            visible el botón "Ver última imagen" para entrar al modo fallback. */}
        {view === 'live' && stream.status === 'offline' && stream.posterUrl && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver última imagen capturada"
            testID="camera-switch-to-fallback"
            onPress={onShowFallback}
            style={({ pressed }) => [
              styles.fallbackJump,
              {
                backgroundColor: theme.colors.bg.surface,
                borderColor: theme.colors.border.subtle,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[
                textStyle(theme.typography.body),
                { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
              ]}
            >
              Ver última imagen
            </Text>
          </Pressable>
        )}
      </View>

      {/* Action bar inferior — Nivel 4 del wireframe */}
      <View
        style={[
          styles.actionBar,
          {
            backgroundColor: theme.colors.bg.surface,
            borderTopColor: theme.colors.border.subtle,
            paddingHorizontal: theme.spacing.space4,
            paddingVertical: theme.spacing.space3,
          },
        ]}
        testID="camera-actions"
      >
        <ActionButton
          label="Capturar"
          glyph="📷"
          disabled={view !== 'live' || stream.status === 'offline' || stream.status === 'connecting'}
          testID="camera-action-capture"
        />
        <ActionButton
          label="Cambiar"
          glyph="🔄"
          disabled={false}
          testID="camera-action-switch"
        />
        <ActionButton
          label="Pantalla completa"
          glyph="⛶"
          disabled={view !== 'live'}
          testID="camera-action-fullscreen"
        />
      </View>

      <Text testID="camera-retry-count" style={styles.hidden}>
        {String(retryCount)}
      </Text>
    </SafeAreaView>
  );
}

interface ActionButtonProps {
  label: string;
  glyph: string;
  disabled: boolean;
  testID: string;
}

function ActionButton({ label, glyph, disabled, testID }: ActionButtonProps) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      testID={testID}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          backgroundColor: theme.colors.bg.muted,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <Text style={styles.actionGlyph}>{glyph}</Text>
      <Text
        style={[
          textStyle(theme.typography.caption),
          { color: theme.colors.text.primary, fontFamily: theme.fontFamily },
        ]}
        allowFontScaling={theme.typography.caption.allowFontScaling}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1, justifyContent: 'center' },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    minWidth: 96,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    gap: 2,
  },
  actionGlyph: { fontSize: 18 },
  fallbackJump: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  hidden: { width: 0, height: 0, opacity: 0 },
});

export const __test__ = { ActionButton };
