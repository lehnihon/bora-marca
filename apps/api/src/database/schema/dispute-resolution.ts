import { text, timestamp } from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/**
 * Decisão de suporte sobre uma contestação de conclusão (agendamento, pedido de orçamento ou pedido de produto).
 * `dismissed` reabre a elegibilidade (a contestação é apagada do estado, o histórico fica na auditoria);
 * `execution_invalidated` mantém a contestação e registra a reversão da conclusão, que segue sem valer para
 * avaliações e pontos.
 */
export const disputeResolutionColumns = () => ({
  disputeResolution: text('dispute_resolution'),
  disputeResolutionNotes: text('dispute_resolution_notes'),
  disputeResolvedByUserId: text('dispute_resolved_by_user_id').references(() => user.id, {
    onDelete: 'restrict',
  }),
  disputeResolvedAt: timestamptz('dispute_resolved_at'),
  completionReversedAt: timestamptz('completion_reversed_at'),
});
