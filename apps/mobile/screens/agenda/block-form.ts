import type { AvailabilityException, AvailabilityExceptionInput } from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** Valor de “negócio inteiro” no seletor, que não aceita texto vazio. */
export const EVERYONE = 'business';

const date = z
  .string()
  .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida.')
  .refine((value) => !isPastDate(value), 'Escolha uma data de hoje em diante.');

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
