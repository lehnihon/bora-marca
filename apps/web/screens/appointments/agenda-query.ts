import { appointmentStatusSchema, uuidSchema } from '@bora-marca/contracts';

import type { AgendaView } from './agenda-range';

export interface AgendaFilterValues {
  readonly staffId: string;
  readonly serviceId: string;
  readonly locationId: string;
  readonly status: string;
  readonly mine: boolean;
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

/** Parâmetro inválido na URL cai no padrão em vez de quebrar a página. */
export function parseAgendaQuery(query: Record<string, string | string[] | undefined>) {
  const rawView = one(query['view']);
  const view: AgendaView = rawView === 'day' || rawView === 'month' ? rawView : 'week';
  const rawDate = one(query['date']) ?? '';
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && !Number.isNaN(Date.parse(rawDate)) ? rawDate : today();
  return {
    view,
    date,
    filters: {
      staffId: uuidSchema.safeParse(one(query['staffId'])).data ?? '',
      serviceId: uuidSchema.safeParse(one(query['serviceId'])).data ?? '',
      locationId: uuidSchema.safeParse(one(query['locationId'])).data ?? '',
      status: appointmentStatusSchema.safeParse(one(query['status'])).data ?? '',
      mine: one(query['mine']) === 'true',
    },
  };
}
