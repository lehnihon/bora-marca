'use client';

import { type AdminReviewAppeal, affectedIdSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { DecisionForm } from './DecisionForm';

/** Recursos do autor contra uma ocultação. */
export function ReviewAppeals({ initial }: { readonly initial: AdminReviewAppeal[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  return (
    <section aria-labelledby="appeals-title" className="flex flex-col gap-3">
      <h2 id="appeals-title" className="text-lg font-semibold text-ink">
        Recursos
      </h2>
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {rows.length === 0 ? <p className="text-ink-secondary">Nenhum recurso pendente.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.reviewId} className="flex flex-col gap-3 py-4">
            <h3 className="font-semibold break-words text-ink">
              {row.businessName} · nota {String(row.rating)} de 5
            </h3>
            <p className="break-words text-ink-secondary">Ocultada por: {row.moderationReason}</p>
            <p className="break-words text-ink-secondary">Recurso: {row.appealReason}</p>
            <button
              type="button"
              aria-expanded={selected === row.reviewId}
              aria-label={`Decidir recurso sobre ${row.businessName}`}
              className="min-h-11 w-fit text-brand-primary underline"
              onClick={() => {
                setSelected(selected === row.reviewId ? null : row.reviewId);
              }}
            >
              Decidir
            </button>
            {selected === row.reviewId ? (
              <DecisionForm
                approveLabel="Restaurar a avaliação"
                rejectLabel="Manter oculta"
                onDecide={async (body) => {
                  await api.request(
                    `/admin/review-appeals/${row.reviewId}/decision`,
                    affectedIdSchema,
                    { method: 'POST', body },
                  );
                  setRows((current) => current.filter((item) => item.reviewId !== row.reviewId));
                  setSelected(null);
                  setStatus('Recurso decidido.');
                }}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
