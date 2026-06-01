import { compareAlertPriority } from '@/features/alerts/alertPriority';
import type { Alert, AlertSeverity } from '@/types';

const make = (severity: AlertSeverity, createdAt: string): Alert => ({
  id: severity + createdAt,
  farmId: 'f_001',
  category: 'sensor',
  severity,
  status: 'active',
  title: 't',
  message: 'm',
  createdAt,
});

describe('compareAlertPriority', () => {
  it('ordena critical antes que warning antes que info', () => {
    const list = [
      make('info', '2026-05-04T08:00:00Z'),
      make('critical', '2026-05-04T08:00:00Z'),
      make('warning', '2026-05-04T08:00:00Z'),
    ].sort(compareAlertPriority);
    expect(list.map((a) => a.severity)).toEqual(['critical', 'warning', 'info']);
  });

  it('a igual severidad, ordena por createdAt descendente', () => {
    const list = [
      make('warning', '2026-05-04T07:00:00Z'),
      make('warning', '2026-05-04T09:00:00Z'),
    ].sort(compareAlertPriority);
    expect(list[0].createdAt).toBe('2026-05-04T09:00:00Z');
  });
});
