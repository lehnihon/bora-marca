import type { AvailabilityException, AvailabilityExceptionInput } from '@bora-marca/contracts';
import { z } from 'zod';

import { isPastDate, toIsoDate } from '../../lib/forms/canonical';

/** Valor de “negócio inteiro” no seletor, que não aceita texto vazio. */
export const EVERYONE = 'business';

const date = z
  .string()
  .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida.')
  .refine((value) => !isPastDate(value), 'Escolha uma data de hoje em diante.');
const time = (message: string) => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, message);

export const blockFormSchema = z
  .object({
    staffId: z.string(),
    date,
    start: time('Informe o início.'),
    endDate: z.union([z.literal(''), date]),
    end: time('Informe o fim.'),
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

export function toBlockInput(values: BlockFormValues): AvailabilityExceptionInput {
  const start = toIsoDate(values.date) ?? '';
  return {
    staffId: values.staffId === EVERYONE ? null : values.staffId,
    kind: 'closed',
    startsAt: `${start}T${values.start}`,
    endsAt: `${toIsoDate(values.endDate) ?? start}T${values.end}`,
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
