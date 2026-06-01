import type { Alert, AlertSeverity } from '@/types';

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

export function compareAlertPriority(a: Alert, b: Alert): number {
  const rankDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
  if (rankDiff !== 0) return rankDiff;
  return b.createdAt.localeCompare(a.createdAt);
}
