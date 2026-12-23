'use client';

import { type AdminBusiness, adminBusinessSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api, type Page } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { DecisionForm } from './DecisionForm';
import { formatDate } from './review-forms';

const buttonClass =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function BusinessApprovalsScreen({
  initial,
  timeZone,
}: {
  readonly initial: Page<AdminBusiness>;
  readonly timeZone: string;
}) {
  const [rows, setRows] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.page.nextCursor);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function loadMore() {
    if (!cursor) return;
    try {
      const page = await api.requestPage(
        `/admin/businesses/pending?cursor=${encodeURIComponent(cursor)}`,
        adminBusinessSchema,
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
        title="Perfis novos"
        lead="Cadastros feitos por profissionais, dos mais antigos. Só aparecem para clientes depois de aprovados."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      {rows.length === 0 ? <p className="text-ink-secondary">Nada aguardando análise.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4">
            <div>
              <h2 className="text-lg font-semibold break-words text-ink">{row.name}</h2>
              <p className="break-words text-ink-secondary">
                {row.ownerName} ({row.ownerEmail}) · {formatDate(row.createdAt, timeZone)}
              </p>
              <p className="break-words text-ink">
                {[row.neighborhoodName, row.cityName, row.phoneE164].filter(Boolean).join(' · ')}
              </p>
              <p className="break-words text-ink">{row.categoryNames.join(', ')}</p>
            </div>
            {open === row.id ? (
              <DecisionForm
                approveLabel="Aprovar e publicar"
                rejectLabel="Recusar"
                onDecide={async (body) => {
                  await api.request(`/admin/businesses/${row.id}/decision`, adminBusinessSchema, {
                    method: 'POST',
                    body,
                  });
                  setRows((current) => current.filter((item) => item.id !== row.id));
                  setOpen(null);
                  setStatus(`Decisão registrada para ${row.name}.`);
                }}
              />
            ) : (
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  setStatus(null);
                  setOpen(row.id);
                }}
              >
                Analisar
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
