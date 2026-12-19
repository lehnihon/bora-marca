import type {
  AvailabilityException,
  AvailabilityExceptionInput,
  WeeklyInterval,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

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

const isTime = (value: unknown) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));
const text = (value: unknown) => (typeof value === 'string' ? value : '');

export const weekFormSchema = z.looseObject({}).superRefine((values, ctx) => {
  const issue = (path: string, message: string) => {
    ctx.addIssue({ code: 'custom', path: [path], message });
  };
  for (const { day } of WEEKDAYS) {
    const f = weekFields(day);
    if (values[f.open] !== true) continue;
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

export function toWeekFormValues(intervals: readonly WeeklyInterval[]): WeekFormValues {
  return Object.fromEntries(
    WEEKDAYS.flatMap(({ day }): [string, string | boolean][] => {
      const f = weekFields(day);
      const [first, second] = intervals.filter((item) => item.weekday === day);
      return [
        [f.open, Boolean(first)],
        [f.start, first?.start ?? ''],
        [f.end, first?.end ?? ''],
        [f.start2, second?.start ?? ''],
        [f.end2, second?.end ?? ''],
      ];
    }),
  );
}

export function toIntervals(values: WeekFormValues): WeeklyInterval[] {
  return WEEKDAYS.flatMap(({ day }) => {
    const f = weekFields(day);
    if (values[f.open] !== true) return [];
    const first = { weekday: day, start: text(values[f.start]), end: text(values[f.end]) };
    const start2 = text(values[f.start2]);
    return start2 ? [first, { weekday: day, start: start2, end: text(values[f.end2]) }] : [first];
  });
}

export const blockFormSchema = z
  .object({
    staffId: z.string(),
    date: z
      .string()
      .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida.')
      .refine((value) => !isPastDate(value), 'Escolha uma data de hoje em diante.'),
    start: z.string().refine(isTime, 'Informe o início.'),
    endDate: z
      .string()
      .refine((value) => value === '' || toIsoDate(value) !== null, 'Informe uma data válida.'),
    end: z.string().refine(isTime, 'Informe o fim.'),
    reason: z.string().trim().max(200, 'Use no máximo 200 caracteres.'),
  })
  .superRefine((value, ctx) => {
    const input = toBlockInput(value);
    if (input.endsAt <= input.startsAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['end'],
        message: 'O fim precisa ser depois do início.',
      });
    }
  });
export type BlockFormValues = z.infer<typeof blockFormSchema>;

/** Valor de “negócio inteiro” no seletor, que não aceita texto vazio. */
export const EVERYONE = 'business';

export function toBlockInput(values: BlockFormValues): AvailabilityExceptionInput {
  const date = toIsoDate(values.date) ?? '';
  return {
    staffId: values.staffId === EVERYONE ? null : values.staffId,
    kind: 'closed',
    startsAt: `${date}T${values.start}`,
    endsAt: `${toIsoDate(values.endDate) ?? date}T${values.end}`,
    reason: values.reason.trim() || null,
  };
}

export function formatBlock(block: AvailabilityException): string {
  const format = new Intl.DateTimeFormat('pt-BR', {
    timeZone: block.timezone,
    dateStyle: 'short',
    timeStyle: 'short',
  });
  return `${format.format(new Date(block.startsAt))} até ${format.format(new Date(block.endsAt))}`;
}
