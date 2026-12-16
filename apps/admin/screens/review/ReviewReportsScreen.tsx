'use client';

import { type AdminReviewReport, reviewActionSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { DecisionForm } from './DecisionForm';

const REASONS: Record<AdminReviewReport['reason'], string> = {
  spam: 'Propaganda ou repetição',
  offensive: 'Linguagem ofensiva',
  harassment: 'Assédio',
  discrimination: 'Discriminação',
  personal_data: 'Expõe dados pessoais',
  conflict_of_interest: 'Conflito de interesse',
  not_related_to_engagement: 'Não trata do atendimento',
  fake: 'Falsa',
  other: 'Outro motivo',
};

export function ReviewReportsScreen({ initial }: { readonly initial: AdminReviewReport[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Avaliações denunciadas"
        lead="Nota baixa sozinha não justifica ocultar. A decisão não altera a nota nem o texto."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {rows.length === 0 ? <p className="text-ink-secondary">Nenhuma denúncia em aberto.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4">
            <h2 className="text-lg font-semibold break-words text-ink">
              {row.businessName} · nota {String(row.rating)} de 5
            </h2>
            <p className="break-words">{row.comment ?? 'Sem comentário.'}</p>
            <p className="break-words text-ink-secondary">
              Motivo: {REASONS[row.reason]}
              {row.details ? `. ${row.details}` : ''}
            </p>
            <button
              type="button"
              aria-expanded={selected === row.id}
              aria-label={`Decidir denúncia sobre ${row.businessName}`}
              className="min-h-11 w-fit text-brand-blue underline"
              onClick={() => {
                setSelected(selected === row.id ? null : row.id);
              }}
            >
              Decidir
            </button>
            {selected === row.id ? (
              <DecisionForm
                approveLabel="Ocultar a avaliação"
                rejectLabel="Manter a avaliação"
                onDecide={async (body) => {
                  await api.request(
                    `/admin/review-reports/${row.id}/decision`,
                    reviewActionSchema,
                    { method: 'POST', body },
                  );
                  // Ocultar encerra as outras denúncias da mesma avaliação; a recarga as remove.
                  setRows((current) => current.filter((item) => item.id !== row.id));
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
