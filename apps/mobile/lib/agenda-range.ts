export type AgendaView = 'day' | 'week' | 'month';

export const AGENDA_VIEWS: Record<AgendaView, string> = {
  day: 'Dia',
  week: 'Semana',
  month: 'Mês',
};

const DAY = 86_400_000;
const at = (date: string) => new Date(`${date}T12:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const plus = (date: string, days: number) => iso(new Date(at(date).getTime() + days * DAY));

/** Data civil de hoje no fuso do negócio; o servidor aplica o mesmo fuso ao intervalo. */
export const todayIn = (timeZone: string, now: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);

/** Intervalo em datas civis. A semana começa na segunda, como no web. */
export function agendaRange(view: AgendaView, date: string) {
  if (view === 'day') {
    return { from: date, days: 1, previous: plus(date, -1), next: plus(date, 1) };
  }
  if (view === 'week') {
    const from = plus(date, -((at(date).getUTCDay() + 6) % 7));
    return { from, days: 7, previous: plus(from, -7), next: plus(from, 7) };
  }
  const from = `${date.slice(0, 8)}01`;
  const next = iso(
    new Date(Date.UTC(at(from).getUTCFullYear(), at(from).getUTCMonth() + 1, 1, 12)),
  );
  const days = Math.round((at(next).getTime() - at(from).getTime()) / DAY);
  return { from, days, previous: `${plus(from, -1).slice(0, 8)}01`, next };
}
