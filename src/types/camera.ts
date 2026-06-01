export type CameraProtocol = 'hls' | 'webrtc';
export type CameraStatus = 'online' | 'offline' | 'unknown';

export interface CameraStream {
  id: string;
  zoneId: string;
  name: string;
  protocol: CameraProtocol;
  url: string;
  status: CameraStatus;
  lastSeenAt?: string;
}
