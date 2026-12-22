import type { Agenda, Order } from '@bora-marca/contracts';

export { STATUS_LABEL } from '../appointments/labels';

const ACTIVE = new Set(['pending_provider', 'confirmed', 'on_the_way', 'in_progress']);
const VALID = new Set([...ACTIVE, 'completed', 'no_show']);

/** O que a tela Hoje mostra, a partir da agenda do dia e da caixa de encomendas. */
export function todaySummary(agenda: Agenda, orders: readonly Order[], now: Date) {
  const day = agenda.appointments
    .filter((item) => VALID.has(item.status))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const open = day.filter((item) => ACTIVE.has(item.status) && new Date(item.endsAt) > now);
  return {
    total: day.length,
    next: open[0],
    later: open.slice(1),
    toConfirm: orders.filter((order) => order.status === 'pending_provider').length,
  };
}
