import type { MyPlan } from '@bora-marca/contracts';

export type Billing = NonNullable<MyPlan['customerPro']> | MyPlan['professional'][number];

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });
export const formatDay = (instant: string) => day.format(new Date(instant));

/** Situação de um plano em texto; a cor só reforça. */
export function planStatus(item: Billing | null) {
  if (!item) return { tone: 'info', label: 'Plano gratuito' } as const;
  if (item.paymentFailed) return { tone: 'error', label: 'Pagamento recusado' } as const;
  if (item.cancelRequested) return { tone: 'warning', label: 'Não renova' } as const;
  return { tone: 'success', label: 'Ativo' } as const;
}

export function validity(item: Billing) {
  const until = `Vale até ${formatDay(item.endsAt)}`;
  if (item.cancelRequested) return `${until}. Não renova.`;
  return item.billed ? `${until} e renova sozinho.` : `${until}.`;
}
