import { render, fireEvent } from '@testing-library/react-native';
import { CameraPlayer } from '@/features/camera/components/CameraPlayer';
import {
  resolveStream,
  deriveStatusFromFreshness,
} from '@/features/camera/services/streamResolver';
import type { CameraStream } from '@/features/camera/types';
import mockJson from '@/features/camera/mock-camera-stream.json';

const baseStream = mockJson as CameraStream;

const withStatus = (status: CameraStream['status']): CameraStream => ({
  ...baseStream,
  status,
});

describe('streamResolver', () => {
  it('resuelve HLS pasando url y poster', () => {
    const r = resolveStream(baseStream);
    expect(r.kind).toBe('hls');
    if (r.kind !== 'hls') return;
    expect(r.url).toBe(baseStream.url);
    expect(r.posterUrl).toBe(baseStream.posterUrl);
  });

  it('marca WebRTC como unsupported (fase posterior)', () => {
    const r = resolveStream({ ...baseStream, protocol: 'webrtc' });
    expect(r.kind).toBe('unsupported');
    if (r.kind !== 'unsupported') return;
    expect(r.reason).toBe('webrtc-requires-development-build');
    expect(r.fallback.cameraId).toBe(baseStream.cameraId);
  });

  it('deriveStatusFromFreshness: <5s no degrada', () => {
    const now = '2026-05-04T09:42:05.000Z';
    expect(deriveStatusFromFreshness('live', '2026-05-04T09:42:02.000Z', now)).toBe('live');
  });

  it('deriveStatusFromFreshness: 5–15s → buffering', () => {
    const now = '2026-05-04T09:42:10.000Z';
    expect(deriveStatusFromFreshness('live', '2026-05-04T09:42:00.000Z', now)).toBe('buffering');
  });

  it('deriveStatusFromFreshness: >15s → offline', () => {
    const now = '2026-05-04T09:42:20.000Z';
    expect(deriveStatusFromFreshness('live', '2026-05-04T09:42:00.000Z', now)).toBe('offline');
  });

  it('deriveStatusFromFreshness: respeta connecting/offline reportados', () => {
    const now = '2026-05-04T09:42:00.000Z';
    expect(deriveStatusFromFreshness('connecting', undefined, now)).toBe('connecting');
    expect(deriveStatusFromFreshness('offline', '2026-05-04T09:41:59.000Z', now)).toBe('offline');
  });
});

describe('CameraPlayer', () => {
  it('renderiza la superficie de video y el chip LIVE en estado live', () => {
    const { getByTestId } = render(<CameraPlayer stream={withStatus('live')} />);
    expect(getByTestId('camera-player')).toBeTruthy();
    expect(getByTestId('camera-video-surface')).toBeTruthy();
    expect(getByTestId('camera-chip-live')).toBeTruthy();
    expect(getByTestId('camera-timestamp').props.children).toMatch(/Ahora/);
  });

  it('en connecting muestra overlay de spinner y NO permite ver "última imagen"', () => {
    const { getByTestId, queryByTestId } = render(
      <CameraPlayer stream={withStatus('connecting')} />,
    );
    expect(getByTestId('camera-overlay-connecting')).toBeTruthy();
    expect(queryByTestId('camera-show-last-image')).toBeNull();
  });

  it('en buffering pinta overlay pequeño sin desmontar el video', () => {
    const { getByTestId } = render(<CameraPlayer stream={withStatus('buffering')} />);
    expect(getByTestId('camera-overlay-buffering')).toBeTruthy();
    expect(getByTestId('camera-video-surface')).toBeTruthy();
  });

  it('en offline desmonta el video y muestra retry + ver última imagen (hay caché)', () => {
    const onRetry = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <CameraPlayer stream={withStatus('offline')} onRetry={onRetry} />,
    );
    expect(queryByTestId('camera-video-surface')).toBeNull();
    expect(getByTestId('camera-overlay-offline')).toBeTruthy();
    fireEvent.press(getByTestId('camera-retry-cta'));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(getByTestId('camera-show-last-image')).toBeTruthy();
  });

  it('en offline sin posterUrl no expone "Ver última imagen"', () => {
    const stream: CameraStream = { ...withStatus('offline'), posterUrl: undefined };
    const { queryByTestId } = render(<CameraPlayer stream={stream} />);
    expect(queryByTestId('camera-show-last-image')).toBeNull();
  });

  it('protocolo WebRTC pinta CameraFallbackCard con razón development-build', () => {
    const { getByTestId } = render(
      <CameraPlayer stream={{ ...baseStream, protocol: 'webrtc', status: 'live' }} />,
    );
    expect(getByTestId('camera-fallback-card')).toBeTruthy();
    expect(getByTestId('camera-fallback-reason').props.children).toMatch(/WebRTC/);
  });

  it('renderVideo inyectable se invoca con la url HLS resuelta', () => {
    const renderVideo = jest.fn().mockReturnValue(null);
    render(<CameraPlayer stream={withStatus('live')} renderVideo={renderVideo} />);
    expect(renderVideo).toHaveBeenCalledTimes(1);
    expect(renderVideo).toHaveBeenCalledWith(
      expect.objectContaining({
        url: baseStream.url,
        protocol: 'hls',
        autoPlay: true,
      }),
    );
  });
});
