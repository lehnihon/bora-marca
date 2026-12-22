'use client';

import { type AdminPromotionReport, affectedIdSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { PromotionDecisionForm } from './PromotionDecisionForm';

const REASONS: Record<AdminPromotionReport['reason'], string> = {
  spam: 'Propaganda ou repetição',
  misleading_offer: 'Oferta enganosa',
  prohibited_content: 'Conteúdo proibido',
  personal_data: 'Expõe dados pessoais',
  other: 'Outro motivo',
};

export function PromotionReportsScreen({ initial }: { readonly initial: AdminPromotionReport[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Promoções denunciadas"
        lead="Não há aprovação prévia: a moderação age depois, por denúncia. Pausar ou remover não devolve o crédito."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      {rows.length === 0 ? <p className="text-ink-secondary">Nenhuma denúncia em aberto.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4">
            <h2 className="text-lg font-semibold break-words text-ink">
              {row.businessName} · {row.title}
            </h2>
            <p className="break-words">{row.description}</p>
            <p className="break-words text-ink-secondary">
              Motivo: {REASONS[row.reason]}
              {row.details ? `. ${row.details}` : ''}
            </p>
            <button
              type="button"
              aria-expanded={selected === row.id}
              aria-label={`Decidir denúncia sobre ${row.title}`}
              className="min-h-11 w-fit text-brand-primary underline"
              onClick={() => {
                setSelected(selected === row.id ? null : row.id);
              }}
            >
              Decidir
            </button>
            {selected === row.id ? (
              <PromotionDecisionForm
                onDecide={async (body) => {
                  await api.request(
                    `/admin/promotion-reports/${row.id}/decision`,
                    affectedIdSchema,
                    { method: 'POST', body },
                  );
                  // Pausar ou remover encerra as demais denúncias da mesma promoção.
                  setRows((current) =>
                    current.filter(
                      (item) =>
                        item.id !== row.id &&
                        (body.decision === 'dismiss' || item.promotionId !== row.promotionId),
                    ),
                  );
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
