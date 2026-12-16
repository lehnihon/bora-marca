import type { AppointmentAction, AppointmentStatus } from '@bora-marca/contracts';

export type Role = 'customer' | 'provider';
export type TransitionAction =
  'confirm' | 'reject' | 'cancel' | 'on_the_way' | 'start' | 'complete' | 'no_show';

interface Rule {
  readonly from: readonly AppointmentStatus[];
  readonly to: AppointmentStatus;
  readonly by: readonly Role[];
  /** Só depois do horário marcado. */
  readonly afterStart?: boolean;
}

export const TRANSITIONS: Readonly<Record<TransitionAction, Rule>> = {
  confirm: { from: ['pending_provider'], to: 'confirmed', by: ['provider'] },
  reject: { from: ['pending_provider'], to: 'rejected', by: ['provider'] },
  cancel: {
    from: ['pending_provider', 'confirmed', 'on_the_way'],
    to: 'cancelled',
    by: ['customer', 'provider'],
  },
  on_the_way: { from: ['confirmed'], to: 'on_the_way', by: ['provider'] },
  start: { from: ['confirmed', 'on_the_way'], to: 'in_progress', by: ['provider'] },
  complete: { from: ['in_progress'], to: 'completed', by: ['provider'] },
  no_show: {
    from: ['confirmed', 'on_the_way'],
    to: 'no_show',
    by: ['customer', 'provider'],
    afterStart: true,
  },
};

/** Estados que ocupam a agenda. */
export const BUSY: readonly AppointmentStatus[] = [
  'pending_provider',
  'confirmed',
  'on_the_way',
  'in_progress',
];

const PAYABLE: readonly AppointmentStatus[] = [
  'confirmed',
  'on_the_way',
  'in_progress',
  'completed',
];

export function allowedActions(state: {
  readonly status: AppointmentStatus;
  readonly role: Role;
  readonly startsAt: Date;
  readonly now: Date;
  readonly proposalByOther: boolean;
  readonly hasStaff: boolean;
  readonly disputed: boolean;
  readonly paymentPending: boolean;
}): AppointmentAction[] {
  const { status, role, now } = state;
  const actions: AppointmentAction[] = (Object.entries(TRANSITIONS) as [TransitionAction, Rule][])
    .filter(
      ([, rule]) =>
        rule.from.includes(status) &&
        rule.by.includes(role) &&
        (!rule.afterStart || now >= state.startsAt),
    )
    .map(([action]) => action);
  if (status === 'pending_provider' || status === 'confirmed') {
    actions.push('reschedule');
    if (state.proposalByOther) actions.push('decide_reschedule');
    if (role === 'provider' && state.hasStaff) actions.push('reassign');
  }
  if (status === 'completed' && role === 'customer' && !state.disputed) actions.push('dispute');
  // Só há o que declarar depois de o horário ser aceito.
  if (state.paymentPending && PAYABLE.includes(status)) {
    actions.push('report_paid');
  }
  return actions;
}
