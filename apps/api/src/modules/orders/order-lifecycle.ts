import type { OrderAction, OrderStatus } from '@bora-marca/contracts';

export interface OrderFacts {
  readonly status: OrderStatus;
  readonly paymentPending: boolean;
  readonly disputed: boolean;
  /** O prazo de resposta (`expires_at`) já passou; a varredura ainda pode não ter expirado o pedido. */
  readonly answerExpired?: boolean;
}

const OPEN: readonly OrderStatus[] = ['pending_provider', 'confirmed', 'preparing'];
const READY: readonly OrderStatus[] = [
  'ready_for_pickup',
  'ready_for_delivery',
  'out_for_delivery',
];

/** DATABASE_SCHEMA §5.4: o cliente cancela até o preparo; depois, só quem atende. */
export function orderActions(role: 'customer' | 'provider', facts: OrderFacts): OrderAction[] {
  const { status } = facts;
  const actions: OrderAction[] = [];
  const hired = status === 'confirmed' || status === 'preparing' || READY.includes(status);
  if (role === 'provider') {
    // Passado o prazo mostrado ao cliente, o pedido não pode mais ser confirmado nem recusado, mesmo antes da varredura.
    if (status === 'pending_provider' && !facts.answerExpired) actions.push('confirm', 'reject');
    if (status === 'confirmed') actions.push('prepare');
    if (status === 'preparing') actions.push('ready');
    if (status === 'ready_for_pickup' || status === 'out_for_delivery') actions.push('complete');
    if (hired) actions.push('cancel');
  } else {
    if (OPEN.includes(status)) actions.push('cancel');
    if ((hired || status === 'completed') && facts.paymentPending) actions.push('report_paid');
  }
  if (status === 'completed' && !facts.disputed) actions.push('dispute');
  return actions;
}
