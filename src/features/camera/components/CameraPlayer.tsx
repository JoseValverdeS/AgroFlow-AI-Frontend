import { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { resolveStream } from '@/features/camera/services/streamResolver';
import type { CameraPlayerProps, VideoSurfaceInput } from '@/features/camera/types';
import { CameraStateOverlay } from './CameraStateOverlay';
import { CameraFallbackCard } from './CameraFallbackCard';

/**
 * CameraPlayer
 *
 * Render concreto del stream + overlay de estado. NO conoce el protocolo
 * directamente: delega en `resolveStream` (services/streamResolver) y consume
 * un `renderVideo` inyectable.
 *
 * Adapter HLS por defecto:
 *   - Conceptualmente `expo-video` (`<VideoView player={useVideoPlayer(url)} />`).
 *   - Hoy renderizamos un placeholder con `accessibilityLabel` y el poster
 *     como fondo, equivalente al comportamiento del `HLSPlayer.tsx` actual.
 *   - El swap a `expo-video` real es un cambio de una sola función
 *     (`renderVideo`), sin tocar la pantalla ni los overlays.
 *
 * WebRTC: NO soportado en Expo Go. El resolver devuelve `unsupported` y
 * pintamos `CameraFallbackCard` con la razón. Marcado como fase posterior /
 * development build.
 */

function defaultRenderVideo(input: VideoSurfaceInput) {
  // Placeholder Expo Go-friendly. Swap a `expo-video` cuando se promueva el
  // proyecto a development build:
  //   const player = useVideoPlayer(input.url, (p) => { p.loop = false; p.play(); });
  //   return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" />;
  return (
    <View style={styles.surface} testID="camera-video-surface">
      {input.posterUrl ? (
        <Image
          source={{ uri: input.posterUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          accessibilityLabel="Vista previa del cultivo"
        />
      ) : null}
      <View style={styles.label} pointerEvents="none">
        <Text style={styles.labelText}>HLS · {input.url}</Text>
      </View>
    </View>
  );
}

function buildTimestampLabel(stream: CameraPlayerProps['stream']): string {
  if (stream.status === 'live' || stream.status === 'degraded') {
    if (!stream.lastFrameAt) return 'Ahora';
    const d = new Date(stream.lastFrameAt);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `Ahora · ${hh}:${mm}`;
  }
  if (stream.status === 'offline' && !stream.lastFrameAt) return '—:—';
  if (stream.lastFrameAt) {
    const ageMin = Math.max(
      0,
      Math.round((Date.now() - new Date(stream.lastFrameAt).getTime()) / 60000),
    );
    return `Última señal · hace ${ageMin} min`;
  }
  return '—:—';
}

export function CameraPlayer({
  stream,
  allowFullscreen: _allowFullscreen = true,
  onRetry,
  renderVideo = defaultRenderVideo,
  onRequestFullscreen: _onRequestFullscreen,
}: CameraPlayerProps) {
  const resolved = useMemo(() => resolveStream(stream), [stream]);

  // WebRTC u otro protocolo no soportable en Expo Go → fallback con razón.
  if (resolved.kind === 'unsupported') {
    return (
      <CameraFallbackCard
        capturedAtIso={stream.lastFrameAt ?? new Date().toISOString()}
        posterUrl={stream.posterUrl}
        onRetryLive={onRetry ?? (() => {})}
        reason={
          resolved.reason === 'webrtc-requires-development-build'
            ? 'webrtc-requires-development-build'
            : 'permanent-error'
        }
      />
    );
  }

  const showVideo = stream.status !== 'offline';
  const timestampLabel = buildTimestampLabel(stream);

  return (
    <View
      style={styles.container}
      testID="camera-player"
      accessibilityRole="image"
      accessibilityLabel={`Cámara ${stream.label ?? stream.cameraId} — estado ${stream.status}`}
    >
      {showVideo
        ? renderVideo({
            url: resolved.url,
            protocol: 'hls',
            posterUrl: resolved.posterUrl,
            autoPlay: stream.status !== 'connecting',
          })
        : null}

      <CameraStateOverlay
        status={stream.status}
        timestampLabel={timestampLabel}
        onRetry={onRetry}
        onShowLastImage={
          stream.posterUrl
            ? () => {
                // Ver última imagen es responsabilidad de la pantalla
                // (cambia el modo a fallback). El overlay solo emite intent.
              }
            : undefined
        }
        hasCachedFrame={!!stream.posterUrl}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    overflow: 'hidden',
    position: 'relative',
  },
  surface: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0B0F0E' },
  label: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 4,
  },
  labelText: { color: '#fff', fontSize: 10, opacity: 0.75 },
});
