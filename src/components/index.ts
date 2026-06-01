// UI atoms
export { Button } from './ui/Button';
export type { ButtonProps } from './ui/Button';
export { Card } from './ui/Card';
export type { CardProps } from './ui/Card';
export { StatusChip } from './ui/StatusChip';
export type { StatusChipProps } from './ui/StatusChip';
export { Screen } from './ui/Screen';
export type { ScreenProps } from './ui/Screen';
export { SectionHeader } from './ui/SectionHeader';
export type { SectionHeaderProps } from './ui/SectionHeader';
export { EmptyState } from './ui/EmptyState';
export type { EmptyStateProps } from './ui/EmptyState';

// Domain composites
export { MetricCard } from './domain/MetricCard';
export type { MetricCardProps, MetricTrend } from './domain/MetricCard';
export { LoadingState } from './domain/LoadingState';
export type { LoadingStateProps } from './domain/LoadingState';

// Shared variant types
export type {
  BaseProps,
  ButtonVariant,
  ComponentSize,
  EmptyVariant,
  LoadingVariant,
  ScreenBackground,
  ScreenScroll,
  SlotProps,
  StatusVariant,
  SurfaceElevation,
  TrendDirection,
} from '@/types/components';
