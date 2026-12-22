'use client';

import {
  type AdminDispute,
  affectedIdSchema,
  type DisputeSource,
  resolveDisputeSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, RadioGroupField, TextareaField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatDate } from '../review/review-forms';
import { type ResolveFormValues, resolveFormSchema } from './dispute-forms';

const SOURCE: Record<DisputeSource, string> = {
  appointment: 'Horário marcado',
  service_request: 'Pedido de orçamento',
  order: 'Pedido de produto',
};

export function DisputesScreen({ initial }: { readonly initial: AdminDispute[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const keyOf = (row: AdminDispute) => `${row.sourceType}:${row.sourceId}`;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Conclusões contestadas"
        lead="Rejeitar a contestação devolve a conclusão à avaliação e aos pontos. Reverter a conclusão a tira de ambos. Nenhuma das duas altera pagamento, nota ou histórico."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {rows.length === 0 ? (
        <p className="text-ink-secondary">Nenhuma contestação em aberto.</p>
      ) : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={keyOf(row)} className="flex flex-col gap-3 py-4">
            <h2 className="text-lg font-semibold break-words text-ink">
              {SOURCE[row.sourceType]} · {row.businessName}
            </h2>
            <p className="break-words">{row.reason || 'Sem motivo informado.'}</p>
            <p className="text-sm text-ink-secondary">
              Aberta {formatDate(row.openedAt, 'America/Sao_Paulo')} por{' '}
              {row.openedBy === 'customer' ? 'o cliente' : 'o negócio'}
              {row.completedAt
                ? ` · concluída ${formatDate(row.completedAt, 'America/Sao_Paulo')}`
                : ''}
            </p>
            <button
              type="button"
              aria-expanded={selected === keyOf(row)}
              aria-label={`Decidir contestação de ${row.businessName}`}
              className="min-h-11 w-fit text-brand-primary underline"
              onClick={() => {
                setSelected(selected === keyOf(row) ? null : keyOf(row));
              }}
            >
              Decidir
            </button>
            {selected === keyOf(row) ? (
              <ResolveForm
                row={row}
                onDone={() => {
                  setRows((current) => current.filter((item) => keyOf(item) !== keyOf(row)));
                  setSelected(null);
                  setStatus('Decisão registrada.');
                }}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResolveForm({ row, onDone }: { readonly row: AdminDispute; readonly onDone: () => void }) {
  const [store] = useState(() =>
    createBitStore<ResolveFormValues>({
      initialValues: { decision: '', reason: '' },
      validation: { resolver: zodResolver(resolveFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Decisão"
      submitLabel="Registrar decisão"
      pendingLabel="Registrando…"
      onSubmit={async (values) => {
        try {
          await api.request(
            `/admin/disputes/${row.sourceType}/${row.sourceId}/resolution`,
            affectedIdSchema,
            { method: 'POST', body: resolveDisputeSchema.parse(values) },
          );
          onDone();
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['decision', 'reason'] });
        }
      }}
    >
      <RadioGroupField
        name="decision"
        label="Decisão"
        options={[
          { value: 'dismiss', label: 'Rejeitar a contestação' },
          { value: 'invalidate', label: 'Reverter a conclusão' },
        ]}
      />
      <TextareaField
        name="reason"
        label="Motivo"
        rows={3}
        maxLength={600}
        description="Fica na auditoria. Não inclua telefone nem endereço."
      />
    </Form>
  );
}
