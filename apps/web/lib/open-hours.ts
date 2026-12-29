import type { BusinessProfile } from '@bora-marca/contracts';

const DAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const;

/** “Atende hoje até 18:00” ou quando volta a atender, no fuso do negócio. */
export function openingLabel(
  hours: BusinessProfile['hours'],
  timeZone: string,
  now = new Date(),
): string | null {
  if (hours.length === 0) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(part('weekday'));
  const time = `${part('hour')}:${part('minute')}`;
  const on = (day: number) =>
    hours.filter((item) => item.weekday === day).sort((a, b) => a.start.localeCompare(b.start));
  const current = on(weekday).find((item) => item.end > time);
  if (current) {
    return current.start <= time
      ? `Atende hoje até ${current.end}`
      : `Atende hoje a partir de ${current.start}`;
  }
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const day = (weekday + ahead) % 7;
    const [first] = on(day);
    if (first) {
      return `Volta a atender ${ahead === 1 ? 'amanhã' : (DAYS[day] ?? '')} às ${first.start}`;
    }
  }
  return null;
}
