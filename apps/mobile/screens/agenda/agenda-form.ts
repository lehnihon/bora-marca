import { appointmentStatusSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import type { FieldOption } from '../../components/form';
import { STATUS_LABEL } from '../../lib/appointments';

export const ALL = 'all';

export const agendaFilterSchema = z.object({
  staffId: z.string(),
  serviceId: z.string(),
  locationId: z.string(),
  status: z.string(),
  mine: z.boolean(),
});
export type AgendaFilterValues = z.infer<typeof agendaFilterSchema>;

export const initialAgendaFilters: AgendaFilterValues = {
  staffId: ALL,
  serviceId: ALL,
  locationId: ALL,
  status: ALL,
  mine: false,
};

/** Só o que foi escolhido vai na consulta; valor desconhecido é descartado. */
export function agendaQuery(
  range: { readonly from: string; readonly days: number },
  filters: AgendaFilterValues,
): string {
  const params: [string, string | undefined][] = [
    ['from', range.from],
    ['days', String(range.days)],
    ['staffId', filters.staffId === ALL ? undefined : filters.staffId],
    ['serviceId', filters.serviceId === ALL ? undefined : filters.serviceId],
    ['locationId', filters.locationId === ALL ? undefined : filters.locationId],
    ['status', appointmentStatusSchema.safeParse(filters.status).data],
    ['mine', filters.mine ? 'true' : undefined],
  ];
  return params
    .flatMap(([key, value]) => (value ? [`${key}=${encodeURIComponent(value)}`] : []))
    .join('&');
}

export const STATUS_OPTIONS: FieldOption[] = [
  { value: ALL, label: 'Qualquer situação' },
  ...appointmentStatusSchema.options.map((value) => ({ value, label: STATUS_LABEL[value] })),
];

export const withAll = (
  label: string,
  items: readonly { readonly id: string; readonly name: string }[],
): FieldOption[] => [
  { value: ALL, label },
  ...items.map((item) => ({ value: item.id, label: item.name })),
];
