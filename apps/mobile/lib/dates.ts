const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Próximos dias civis no fuso da cidade: valor ISO e rótulo curto ("ter 22"). */
export function nextDays(count: number, timezone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  const today = Date.parse(`${part('year')}-${part('month')}-${part('day')}T12:00:00Z`);
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(today + index * 86_400_000);
    return {
      value: day.toISOString().slice(0, 10),
      label: `${WEEKDAYS[day.getUTCDay()] ?? ''} ${String(day.getUTCDate())}`,
    };
  });
}

/** Horário civil (`AAAA-MM-DDTHH:mm`) de um instante no fuso do negócio. */
export function toLocalDateTime(iso: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}
