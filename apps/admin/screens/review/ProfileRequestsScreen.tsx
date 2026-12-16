'use client';

import { type AdminProfileRequest, adminProfileRequestSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api, type Page } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { DecisionForm } from './DecisionForm';
import { formatDate } from './review-forms';

const typeLabels = { correction: 'Correção', public_source_opt_out: 'Remoção do perfil' } as const;

const buttonClass =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function ProfileRequestsScreen({
  initial,
  timeZone,
}: {
  readonly initial: Page<AdminProfileRequest>;
  readonly timeZone: string;
}) {
  const [rows, setRows] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.page.nextCursor);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function loadMore() {
    if (!cursor) return;
    try {
      const page = await api.requestPage(
        `/admin/profile-requests?cursor=${encodeURIComponent(cursor)}`,
        adminProfileRequestSchema,
      );
      setRows((current) => [...current, ...page.items]);
      setCursor(page.page.nextCursor);
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Correções e remoções"
        lead="Pedidos sobre perfis publicados, pelo prazo. A remoção tem prazo de 2 dias úteis."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      {rows.length === 0 ? <p className="text-ink-secondary">Nenhum pedido em aberto.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                {typeLabels[row.type]}: {row.businessName}
              </h2>
              <p className="text-ink-secondary">Prazo: {formatDate(row.dueAt, timeZone)}</p>
            </div>
            <p className="break-words text-ink">{row.details}</p>
            <p className="break-words text-ink-secondary">Contato: {row.contact}</p>
            {selected === row.id ? (
              <DecisionForm
                approveLabel={
                  row.type === 'correction' ? 'Correção feita' : 'Remover o perfil da plataforma'
                }
                rejectLabel="Recusar"
                onDecide={async (body) => {
                  await api.request(
                    `/admin/profile-requests/${row.id}/decision`,
                    adminProfileRequestSchema,
                    { method: 'POST', body },
                  );
                  setRows((current) => current.filter((item) => item.id !== row.id));
                  setStatus(`Pedido sobre ${row.businessName} concluído.`);
                }}
              />
            ) : (
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  setSelected(row.id);
                  setStatus(null);
                }}
              >
                Responder
              </button>
            )}
          </li>
        ))}
      </ul>
      {cursor ? (
        <button type="button" className={buttonClass} onClick={() => void loadMore()}>
          Carregar mais
        </button>
      ) : null}
    </div>
  );
}
