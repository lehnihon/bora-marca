'use client';

import { type AdminClaim, adminClaimSchema, mediaAssetSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { PageHeading } from '../../components/PageHeading';
import { api, type Page } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { DecisionForm } from './DecisionForm';
import { formatDate } from './review-forms';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';

const buttonClass =
  'inline-flex min-h-11 w-fit items-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function ClaimsScreen({
  initial,
  timeZone,
}: {
  readonly initial: Page<AdminClaim>;
  readonly timeZone: string;
}) {
  const [rows, setRows] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.page.nextCursor);
  const [open, setOpen] = useState<{ claim: AdminClaim; evidenceUrl: string | null } | null>(null);

  async function analyse(id: string) {
    try {
      const claim = await api.request(`/admin/claims/${id}`, adminClaimSchema);
      let evidenceUrl: string | null = null;
      if (claim.evidence) {
        const media = await api.request(`/media/${claim.evidence.mediaId}`, mediaAssetSchema);
        evidenceUrl = media.document?.url ?? media.variants.at(-1)?.url ?? null;
      }
      setOpen({ claim, evidenceUrl });
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  async function loadMore() {
    if (!cursor) return;
    try {
      const page = await api.requestPage(
        `/admin/claims?cursor=${encodeURIComponent(cursor)}`,
        adminClaimSchema,
      );
      setRows((current) => [...current, ...page.items]);
      setCursor(page.page.nextCursor);
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Reivindicações"
        lead="Pedidos com CNPJ e comprovante, dos mais antigos. Abrir um pedido fica na auditoria."
      />
      {rows.length === 0 ? <p className="text-ink-secondary">Nada aguardando análise.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">{row.businessName}</h2>
              <p className="text-ink-secondary">
                {row.claimantName} ({row.claimantEmail}) · {formatDate(row.createdAt, timeZone)}
              </p>
            </div>
            {open?.claim.id === row.id ? (
              <>
                <dl className="flex flex-col gap-2 text-ink">
                  <div>
                    <dt className="font-semibold">CNPJ</dt>
                    <dd className="font-mono">{open.claim.evidence?.cnpj ?? 'Não enviado'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Vínculo declarado</dt>
                    <dd className="break-words">{open.claim.evidence?.note}</dd>
                  </div>
                  {open.claim.appealReason ? (
                    <div>
                      <dt className="font-semibold">Recurso</dt>
                      <dd className="break-words">{open.claim.appealReason}</dd>
                    </div>
                  ) : null}
                </dl>
                {open.evidenceUrl ? (
                  <a
                    href={open.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 w-fit items-center underline"
                  >
                    Abrir comprovante (link de curta duração)
                  </a>
                ) : (
                  <p className="text-ink-secondary">Comprovante ainda não disponível.</p>
                )}
                <DecisionForm
                  approveLabel="Aprovar e tornar responsável"
                  rejectLabel="Recusar"
                  onDecide={async (body) => {
                    await api.request(`/admin/claims/${row.id}/decision`, adminClaimSchema, {
                      method: 'POST',
                      body,
                    });
                    setRows((current) => current.filter((item) => item.id !== row.id));
                    setOpen(null);
                    toast.success(`Decisão registrada para ${row.businessName}`);
                  }}
                />
              </>
            ) : (
              <ActionButton className={buttonClass} onClick={() => analyse(row.id)}>
                Analisar
              </ActionButton>
            )}
          </li>
        ))}
      </ul>
      {cursor ? (
        <ActionButton className={buttonClass} onClick={() => loadMore()}>
          Carregar mais
        </ActionButton>
      ) : null}
    </div>
  );
}
