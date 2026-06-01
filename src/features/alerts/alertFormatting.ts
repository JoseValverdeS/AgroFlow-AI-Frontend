/**
 * Formato de tiempos relativos para alertas (ES). Mantenemos sin dependencia
 * externa (date-fns/dayjs) para no inflar bundle. Granularidad: minutos →
 * horas → días.
 */

export function formatAlertAge(iso: string, now: Date = new Date()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diffMs = now.getTime() - t;
  if (diffMs < 0) return 'recién';

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `hace ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `hace ${days} d`;

  const months = Math.floor(days / 30);
  if (months < 12) return `hace ${months} mes`;

  const years = Math.floor(days / 365);
  return `hace ${years} a`;
}
