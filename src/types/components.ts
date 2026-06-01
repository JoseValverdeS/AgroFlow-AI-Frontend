import type { ReactNode } from 'react';
import type { AccessibilityProps, StyleProp, ViewStyle } from 'react-native';
import type { Edge } from 'react-native-safe-area-context';
import type { RadiusToken, SpacingToken } from '@/types/theme';

export type ComponentSize = 'sm' | 'md' | 'lg';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

export type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'offline';

export type SurfaceElevation = 'flat' | 'elevated';

export type ScreenScroll = 'none' | 'vertical';

export type ScreenBackground = 'canvas' | 'surface';

export type LoadingVariant = 'spinner' | 'skeleton';

export type EmptyVariant = 'first-use' | 'filtered' | 'offline' | 'error';

export type TrendDirection = 'up' | 'down' | 'flat';

export interface BaseProps extends AccessibilityProps {
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export interface SlotProps {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export type SafeAreaEdges = ReadonlyArray<Edge>;

export type RadiusProp = RadiusToken;
export type SpacingProp = SpacingToken;
