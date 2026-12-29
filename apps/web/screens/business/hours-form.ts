import type {
  AvailabilityException,
  AvailabilityExceptionInput,
  WeeklyInterval,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { toIsoDate } from '../../lib/forms/canonical';

/** Segunda primeiro; o valor é o `weekday` do contrato (0 = domingo). */
export const WEEKDAYS = [
  { day: 1, label: 'Segunda' },
  { day: 2, label: 'Terça' },
  { day: 3, label: 'Quarta' },
  { day: 4, label: 'Quinta' },
  { day: 5, label: 'Sexta' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
] as const;

export type WeekFormValues = Record<string, unknown>;

export const weekFields = (day: number) => ({
  open: `d${String(day)}Open`,
  start: `d${String(day)}Start`,
  end: `d${String(day)}End`,
  start2: `d${String(day)}Start2`,
  end2: `d${String(day)}End2`,
});

/** Todos os campos de horário, para aplicar a máscara. */
export const TIME_FIELDS = [
  'start',
  'end',
  'lunchStart',
  'lunchEnd',
  ...WEEKDAYS.flatMap(({ day }) => {
    const f = weekFields(day);
    return [f.start, f.end, f.start2, f.end2];
  }),
];

/** Sugestão para quem ainda não cadastrou: só vale depois de salvar. */
const DEFAULT = { start: '08:00', end: '18:00', lunchStart: '12:00', lunchEnd: '13:00' };
const WORKWEEK: readonly number[] = [1, 2, 3, 4, 5];

const isTime = (value: unknown) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));
const text = (value: unknown) => (typeof value === 'string' ? value : '');

export const weekFormSchema = z.looseObject({}).superRefine((values, ctx) => {
  const issue = (path: string, message: string) => {
    ctx.addIssue({ code: 'custom', path: [path], message });
  };
  // `mode` só existe no horário de um profissional.
  if (values.mode === 'business') return;
  const open = WEEKDAYS.filter(({ day }) => values[weekFields(day).open] === true);
  if (values.mode === 'own' && open.length === 0) {
    issue('mode', 'Marque pelo menos um dia ou use o horário do negócio.');
    return;
  }
  if (values.perDay !== true) {
    if (open.length === 0) return;
    const [start, end, lunchStart, lunchEnd] = [
      values.start,
      values.end,
      values.lunchStart,
      values.lunchEnd,
    ].map(text) as [string, string, string, string];
    if (!isTime(start)) issue('start', 'Informe o início.');
    if (!isTime(end)) issue('end', 'Informe o fim.');
    else if (isTime(start) && end <= start) issue('end', 'O fim precisa ser depois do início.');
    if (values.lunch !== true) return;
    if (!isTime(lunchStart) || lunchStart <= start)
      issue('lunchStart', 'O almoço começa depois do início.');
    if (!isTime(lunchEnd) || lunchEnd <= lunchStart || lunchEnd >= end)
      issue('lunchEnd', 'A volta é depois da saída e antes do fim.');
    return;
  }
  for (const { day } of open) {
    const f = weekFields(day);
    const [start, end, start2, end2] = [f.start, f.end, f.start2, f.end2].map((name) =>
      text(values[name]),
    ) as [string, string, string, string];
    if (!isTime(start)) issue(f.start, 'Informe o início.');
    if (!isTime(end)) issue(f.end, 'Informe o fim.');
    else if (isTime(start) && end <= start) issue(f.end, 'O fim precisa ser depois do início.');
    if (!start2 && !end2) continue;
    if (!isTime(start2) || start2 < end) issue(f.start2, 'A volta é depois do primeiro fim.');
    if (!isTime(end2) || end2 <= start2) issue(f.end2, 'O fim precisa ser depois da volta.');
  }
});

/** `staff` acrescenta a escolha entre o horário do negócio e o próprio. */
export function toWeekFormValues(
  intervals: readonly WeeklyInterval[],
  staff = false,
): WeekFormValues {
  const days = WEEKDAYS.map(({ day }) => ({
    day,
    periods: intervals.filter((item) => item.weekday === day),
  }));
  const empty = intervals.length === 0;
  const worked = days.filter((item) => item.periods.length > 0);
  const shapes = new Set(
    worked.map((item) => item.periods.map((p) => `${p.start}-${p.end}`).join()),
  );
  const [first, second] = worked[0]?.periods ?? [];
  const common = first
    ? {
        start: first.start,
        end: second?.end ?? first.end,
        lunch: Boolean(second),
        lunchStart: second ? first.end : DEFAULT.lunchStart,
        lunchEnd: second?.start ?? DEFAULT.lunchEnd,
      }
    : { ...DEFAULT, lunch: true };
  return {
    ...(staff ? { mode: empty ? 'business' : 'own' } : {}),
    perDay: shapes.size > 1,
    ...common,
    ...Object.fromEntries(
      days.flatMap(({ day, periods }): [string, string | boolean][] => {
        const f = weekFields(day);
        return [
          [f.open, empty ? WORKWEEK.includes(day) : periods.length > 0],
          [f.start, periods[0]?.start ?? ''],
          [f.end, periods[0]?.end ?? ''],
          [f.start2, periods[1]?.start ?? ''],
          [f.end2, periods[1]?.end ?? ''],
        ];
      }),
    ),
  };
}

/** Leva o horário único para cada dia, ao abrir o ajuste dia a dia. */
export function spreadCommon(values: WeekFormValues): WeekFormValues {
  const lunch = values.lunch === true;
  return Object.fromEntries(
    WEEKDAYS.flatMap(({ day }): [string, unknown][] => {
      const f = weekFields(day);
      return [
        [f.start, values.start],
        [f.end, lunch ? values.lunchStart : values.end],
        [f.start2, lunch ? values.lunchEnd : ''],
        [f.end2, lunch ? values.end : ''],
      ];
    }),
  );
}

export function toIntervals(values: WeekFormValues): WeeklyInterval[] {
  if (values.mode === 'business') return [];
  const source = values.perDay === true ? values : { ...values, ...spreadCommon(values) };
  return WEEKDAYS.flatMap(({ day }) => {
    const f = weekFields(day);
    if (source[f.open] !== true) return [];
    const first = { weekday: day, start: text(source[f.start]), end: text(source[f.end]) };
    const start2 = text(source[f.start2]);
    return start2 ? [first, { weekday: day, start: start2, end: text(source[f.end2]) }] : [first];
  });
}

/** Valor de “negócio inteiro” no seletor, que não aceita texto vazio. */
export const EVERYONE = 'business';

const date = z.string().refine((value) => toIsoDate(value) !== null, 'Informe uma data válida.');

export const blockFormSchema = z
  .object({
    kind: z.enum(['closed', 'custom_open']),
    allDay: z.boolean(),
    staffId: z.string(),
    date,
    start: z.string(),
    endDate: z.union([z.literal(''), date]),
    end: z.string(),
    reason: z.string().trim().max(200, 'Use no máximo 200 caracteres.'),
  })
  .superRefine((value, ctx) => {
    const issue = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message });
    };
    if (!value.allDay) {
      if (!isTime(value.start)) issue('start', 'Informe o início.');
      if (!isTime(value.end)) issue('end', 'Informe o fim.');
      if (!isTime(value.start) || !isTime(value.end)) return;
    }
    const input = toBlockInput(value);
    if (input.endsAt <= input.startsAt) {
      issue(value.allDay ? 'endDate' : 'end', 'O fim precisa ser depois do início.');
    }
  });
export type BlockFormValues = z.infer<typeof blockFormSchema>;

export const emptyBlock: BlockFormValues = {
  kind: 'closed',
  allDay: false,
  staffId: EVERYONE,
  date: '',
  start: '',
  endDate: '',
  end: '',
  reason: '',
};

const nextDay = (value: string) =>
  new Date(Date.parse(`${value}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

export function toBlockInput(values: BlockFormValues): AvailabilityExceptionInput {
  const first = toIsoDate(values.date) ?? '';
  const last = toIsoDate(values.endDate) ?? first;
  return {
    staffId: values.staffId === EVERYONE ? null : values.staffId,
    kind: values.kind,
    startsAt: `${first}T${values.allDay ? '00:00' : values.start}`,
    // Dia inteiro vai até a meia-noite seguinte.
    endsAt: values.allDay && last ? `${nextDay(last)}T00:00` : `${last}T${values.end}`,
    reason: values.reason.trim() || null,
  };
}

export function formatBlock(block: AvailabilityException): string {
  const { timezone: timeZone } = block;
  const day = new Intl.DateTimeFormat('pt-BR', { timeZone, dateStyle: 'short' });
  const clock = new Intl.DateTimeFormat('pt-BR', { timeZone, timeStyle: 'short' });
  const start = new Date(block.startsAt);
  const end = new Date(block.endsAt);
  const extra = block.kind === 'custom_open' ? 'Atendimento extra: ' : '';
  if (clock.format(start) === '00:00' && clock.format(end) === '00:00') {
    const last = day.format(new Date(end.getTime() - 1));
    const first = day.format(start);
    return `${extra}${first === last ? first : `${first} a ${last}`}, dia inteiro`;
  }
  return `${extra}${day.format(start)}, ${clock.format(start)} até ${day.format(end)}, ${clock.format(end)}`;
}

/** O que dizer sobre quem já tinha marcado. */
export const keptNotice = (count: number) =>
  count === 1
    ? '1 horário já marcado fica fora e continua valendo.'
    : `${String(count)} horários já marcados ficam fora e continuam valendo.`;
