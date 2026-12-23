import { BOOKING_HORIZON_DAYS } from '@bora-marca/contracts';

/** Contas de calendário sobre datas civis ISO, sem depender do fuso do aparelho. */
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
export const WEEKDAY_INITIALS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const WEEKDAYS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const noon = (date: string) => new Date(`${date}T12:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

export const addDays = (date: string, days: number) =>
  iso(new Date(noon(date).getTime() + days * 86_400_000));

/** `AAAA-MM` do mês vizinho. */
export function addMonths(month: string, count: number): string {
  const day = noon(`${month}-01`);
  day.setUTCMonth(day.getUTCMonth() + count);
  return iso(day).slice(0, 7);
}

export function monthLabel(month: string): string {
  return `${MONTHS[Number(month.slice(5, 7)) - 1] ?? ''} de ${month.slice(0, 4)}`;
}

/** "quinta-feira, 24 de dezembro". */
export function dayLabel(date: string): string {
  const day = noon(date);
  return `${WEEKDAYS[day.getUTCDay()] ?? ''}, ${String(day.getUTCDate())} de ${MONTHS[day.getUTCMonth()] ?? ''}`;
}

/** Semanas do mês, começando no domingo; `null` preenche as bordas. */
export function monthWeeks(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const cells: (string | null)[] = Array.from({ length: noon(first).getUTCDay() }, () => null);
  for (let date = first; date.startsWith(month); date = addDays(date, 1)) cells.push(date);
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** O trecho do mês que ainda pode ser agendado. */
export function bookableRange(month: string, today: string) {
  const horizon = addDays(today, BOOKING_HORIZON_DAYS);
  const first = `${month}-01`;
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  return { from: first > today ? first : today, to: last < horizon ? last : horizon };
}

export const lastBookableMonth = (today: string) =>
  addDays(today, BOOKING_HORIZON_DAYS).slice(0, 7);
