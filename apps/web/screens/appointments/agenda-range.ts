export type AgendaView = 'day' | 'week' | 'month';

const DAY = 86_400_000;
const at = (date: string) => new Date(`${date}T12:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const plus = (date: string, days: number) => iso(new Date(at(date).getTime() + days * DAY));

/** Intervalo em datas civis; o servidor aplica o fuso do negócio. Semana começa na segunda. */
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
