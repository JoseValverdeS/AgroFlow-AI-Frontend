import { render, fireEvent } from '@testing-library/react-native';

const mockBack = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useLocalSearchParams: () => ({}),
    useRouter: () => ({ back: mockBack, push: jest.fn(), replace: jest.fn() }),
    Stack: { Screen: (_: { options?: unknown }) => React.createElement(React.Fragment) },
  };
});

import CameraLiveScreen from '@/app/camera/index';
import type { CameraStream } from '@/features/camera/types';
import mockJson from '@/features/camera/mock-camera-stream.json';

const baseStream = mockJson as CameraStream;

describe('CameraLiveScreen', () => {
  beforeEach(() => mockBack.mockClear());

  it('renderiza AppBar, body live y action bar', () => {
    const { getByTestId } = render(<CameraLiveScreen modeOverride="light" />);
    expect(getByTestId('camera-screen')).toBeTruthy();
    expect(getByTestId('camera-title').props.children).toMatch(/Invernadero Sector 2/);
    expect(getByTestId('camera-body-live')).toBeTruthy();
    expect(getByTestId('camera-actions')).toBeTruthy();
  });

  it('botón back llama router.back()', () => {
    const { getByTestId } = render(<CameraLiveScreen modeOverride="light" />);
    fireEvent.press(getByTestId('camera-back'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('action bar deshabilita "Capturar" en estado offline', () => {
    const stream: CameraStream = { ...baseStream, status: 'offline' };
    const { getByTestId } = render(<CameraLiveScreen modeOverride="light" stream={stream} />);
    expect(getByTestId('camera-action-capture').props.accessibilityState.disabled).toBe(true);
    expect(getByTestId('camera-action-switch').props.accessibilityState.disabled).toBe(false);
  });

  it('en live + status offline expone CTA "Ver última imagen" para entrar a fallback', () => {
    const stream: CameraStream = { ...baseStream, status: 'offline' };
    const { getByTestId } = render(<CameraLiveScreen modeOverride="light" stream={stream} />);
    fireEvent.press(getByTestId('camera-switch-to-fallback'));
    expect(getByTestId('camera-body-fallback')).toBeTruthy();
    expect(getByTestId('camera-fallback-card')).toBeTruthy();
  });

  it('reintentar desde overlay offline incrementa retry y vuelve a live', () => {
    const stream: CameraStream = { ...baseStream, status: 'offline' };
    const { getByTestId } = render(
      <CameraLiveScreen modeOverride="light" stream={stream} initialMode="fallback" />,
    );
    expect(getByTestId('camera-body-fallback')).toBeTruthy();
    expect(Number(getByTestId('camera-retry-count').props.children)).toBe(0);
    fireEvent.press(getByTestId('camera-fallback-retry'));
    expect(getByTestId('camera-body-live')).toBeTruthy();
    expect(Number(getByTestId('camera-retry-count').props.children)).toBe(1);
  });

  it('renderiza dark mode sin crashear', () => {
    const { getByTestId } = render(<CameraLiveScreen modeOverride="dark" />);
    expect(getByTestId('camera-screen')).toBeTruthy();
  });
});
