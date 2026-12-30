'use client';

import { type Claim, claimSchema } from '@bora-marca/contracts';
import { useState } from 'react';

import { ButtonLink } from '../../components/ButtonLink';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { routes } from '../../lib/navigation';
import { RemoveItem } from '../business/RemoveItem';
import { AppealForm, CodeForm, EvidenceForm, SendCodeForm } from './ClaimForms';
import { statusLabels } from './claim-forms';
import { toast } from '../../lib/toast';
import { describeApiError } from '../../lib/api/errors';

export function ClaimScreen({ initial }: { readonly initial: Claim }) {
  const [claim, setClaim] = useState(initial);
  const open = claim.status === 'started' || claim.status === 'pending_contact_verification';
  const active = open || claim.status === 'pending_manual_review';

  async function cancel() {
    try {
      setClaim(await api.request(`/claims/${claim.id}/cancel`, claimSchema, { method: 'POST' }));
      toast.success('Reivindicação cancelada');
    } catch (error) {
      toast.error(describeApiError(error));
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        back="/claims"
        title={claim.businessName}
        lead={`Reivindicação: ${statusLabels[claim.status]}`}
      />

      {claim.status === 'approved' ? (
        <>
          <Notice tone="success" role="status" title="Agora você responde por este perfil" />
          <ButtonLink href={routes.business}>Ver meus negócios</ButtonLink>
        </>
      ) : null}
      {claim.status === 'pending_manual_review' ? (
        <Notice tone="info" title="Vamos conferir o comprovante">
          A decisão aparece nesta página.
        </Notice>
      ) : null}
      {claim.status === 'rejected' ? (
        <Notice tone="warning" title="Não foi possível confirmar o vínculo">
          {claim.decisionReason}
        </Notice>
      ) : null}

      {claim.pendingCode ? (
        <section className="flex flex-col gap-3">
          <p role="status" className="text-ink">
            Código enviado para {claim.pendingCode.destinationMasked}. Vale por 10 minutos;
            tentativas restantes: {claim.pendingCode.attemptsLeft}.
          </p>
          <CodeForm key={claim.pendingCode.expiresAt} claim={claim} onChange={setClaim} />
        </section>
      ) : null}
      {open && claim.channels.length > 0 ? (
        <SendCodeForm claim={claim} onChange={setClaim} />
      ) : null}
      {open ? (
        <details open={claim.channels.length === 0}>
          <summary className="min-h-11 cursor-pointer font-semibold text-ink">
            {claim.channels.length === 0 ? 'Comprove com o CNPJ' : 'Não recebo nesses contatos'}
          </summary>
          <div className="pt-4">
            <EvidenceForm claim={claim} onChange={setClaim} />
          </div>
        </details>
      ) : null}
      {claim.canAppeal ? <AppealForm claim={claim} onChange={setClaim} /> : null}
      {active ? (
        <RemoveItem
          name={claim.businessName}
          label="Desistir da reivindicação"
          question={`Desistir de reivindicar ${claim.businessName}?`}
          onRemove={cancel}
        />
      ) : null}
    </div>
  );
}
