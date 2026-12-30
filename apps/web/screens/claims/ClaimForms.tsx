'use client';

import { type Claim, claimSchema, type VerificationChannel } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import {
  Form,
  RadioGroupField,
  TextareaField,
  TextField,
  UploadField,
} from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  appealFormSchema,
  channelFormSchema,
  channelLabels,
  codeFormSchema,
  type EvidenceFormValues,
  evidenceFormSchema,
  toEvidence,
} from './claim-forms';
import { DetailCard } from '../../components/Detail';

interface ClaimFormProps {
  readonly claim: Claim;
  readonly onChange: (claim: Claim) => void;
}

async function send(
  claim: Claim,
  action: string,
  body: Readonly<Record<string, unknown>>,
  onChange: (claim: Claim) => void,
) {
  try {
    onChange(
      await api.request(`/claims/${claim.id}/${action}`, claimSchema, { method: 'POST', body }),
    );
    return undefined;
  } catch (error) {
    return mapSubmitError(error, { fields: Object.keys(body) });
  }
}

export function SendCodeForm({ claim, onChange }: ClaimFormProps) {
  const [store] = useState(() =>
    createBitStore<{ channel: VerificationChannel | '' }>({
      initialValues: { channel: claim.pendingCode?.channel ?? '' },
      validation: { resolver: zodResolver(channelFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ channel }) => send(claim, 'codes', { channel }, onChange)}
      aria-label="Receber código"
      successMessage="Código enviado"
      submitLabel={claim.pendingCode ? 'Enviar outro código' : 'Enviar código'}
      pendingLabel="Enviando…"
    >
      <DetailCard>
        <RadioGroupField
          name="channel"
          label="Onde receber o código"
          description="Só usamos os contatos comerciais que o perfil já tem."
          options={claim.channels.map(({ channel, destinationMasked }) => ({
            value: channel,
            label: `${channelLabels[channel]} ${destinationMasked}`,
          }))}
        />
      </DetailCard>
    </Form>
  );
}

export function CodeForm({ claim, onChange }: ClaimFormProps) {
  const [store] = useState(() =>
    createBitStore({
      initialValues: { code: '' },
      validation: { resolver: zodResolver(codeFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ code }) => send(claim, 'verify', { code: code.trim() }, onChange)}
      aria-label="Confirmar código"
      successMessage="Código confirmado"
      submitLabel="Confirmar código"
      pendingLabel="Conferindo…"
    >
      <DetailCard>
        <TextField
          name="code"
          label="Código de 6 números"
          inputMode="numeric"
          autoComplete="one-time-code"
        />
      </DetailCard>
    </Form>
  );
}

export function EvidenceForm({ claim, onChange }: ClaimFormProps) {
  const [store] = useState(() =>
    createBitStore<EvidenceFormValues>({
      initialValues: { cnpj: '', note: '', evidenceMediaId: '' },
      validation: { resolver: zodResolver(evidenceFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) => send(claim, 'evidence', toEvidence(values), onChange)}
      aria-label="Enviar para análise"
      successMessage="Enviado para análise"
      submitLabel="Enviar para análise"
      pendingLabel="Enviando…"
    >
      <DetailCard>
        <TextField name="cnpj" label="CNPJ do negócio" />
        <TextareaField name="note" label="Qual é o seu vínculo com o negócio" maxLength={600} />
        <UploadField
          name="evidenceMediaId"
          label="Comprovante"
          description="PDF ou foto do contrato social, certificado MEI ou conta no nome do negócio."
          accept="application/pdf,image/jpeg,image/png,image/webp"
          purpose="claim_evidence"
          contextId={claim.id}
        />
      </DetailCard>
    </Form>
  );
}

export function AppealForm({ claim, onChange }: ClaimFormProps) {
  const [store] = useState(() =>
    createBitStore({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(appealFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ reason }) => send(claim, 'appeal', { reason: reason.trim() }, onChange)}
      aria-label="Pedir nova análise"
      successMessage="Nova análise pedida"
      submitLabel="Pedir nova análise"
      pendingLabel="Enviando…"
    >
      <DetailCard>
        <TextareaField name="reason" label="Por que a decisão deve mudar" maxLength={600} />
      </DetailCard>
    </Form>
  );
}
