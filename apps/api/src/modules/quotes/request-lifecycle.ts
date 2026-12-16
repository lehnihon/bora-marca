import type { RequestAction, ServiceRequestStatus } from '@bora-marca/contracts';

export const NEGOTIATING: readonly ServiceRequestStatus[] = ['submitted', 'viewed', 'quoted'];

export interface LifecycleFacts {
  readonly status: ServiceRequestStatus;
  readonly context: 'general' | 'home_service' | 'ride_like';
  readonly onTheWay: boolean;
  readonly arrived: boolean;
  readonly hasOpenQuote: boolean;
  readonly paymentPending: boolean;
  readonly disputed: boolean;
}

/** Máquina de estados do pedido direto (DATABASE_SCHEMA §5.3): o que cada parte pode fazer agora. */
export function actionsFor(role: 'customer' | 'provider', facts: LifecycleFacts): RequestAction[] {
  const actions: RequestAction[] = [];
  const { status } = facts;
  const negotiating = NEGOTIATING.includes(status);
  const hired = status === 'accepted' || status === 'in_progress';
  if (role === 'customer') {
    if (negotiating && facts.hasOpenQuote) actions.push('accept');
    if ((hired || status === 'completed') && facts.paymentPending) actions.push('report_paid');
  } else {
    if (negotiating) actions.push('quote', 'decline');
    if (negotiating && facts.hasOpenQuote) actions.push('withdraw');
    const travels = facts.context !== 'general';
    if (hired && travels && !facts.onTheWay) actions.push('on_the_way');
    if (hired && facts.onTheWay && !facts.arrived) actions.push('arrive');
    if (status === 'accepted') actions.push('start');
    if (status === 'in_progress') actions.push('complete');
  }
  if (hired || (role === 'customer' && negotiating)) actions.push('cancel');
  if (status === 'completed' && !facts.disputed) actions.push('dispute');
  return actions;
}
