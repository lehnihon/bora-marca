import { type Claim, claimSchema, type VerificationChannel } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Form, PhotoField, RadioGroupField, TextareaField, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { uploadPhoto } from '../../lib/api/media';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import {
  appealFormSchema,
  channelFormSchema,
  channelLabels,
  cnpjDigits,
  codeFormSchema,
  evidenceFormSchema,
  type EvidenceFormValues,
  statusLabels,
} from './claim-forms';
import { toast } from '../../lib/toast';
import { BackButton } from '../../components/BackBar';
import { FormCard } from '../../components/FormCard';

export function ClaimScreen({ claimId }: { readonly claimId: string }) {
  const { resource, reload } = useResource(`claim:${claimId}`, () =>
    api.request(`/claims/${encodeURIComponent(claimId)}`, claimSchema),
  );
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="detail"
        resource={resource}
        loading="Carregando a reivindicação…"
        onRetry={reload}
      >
        {(claim) => <Details initial={claim} />}
      </ResourceView>
    </Screen>
  );
}

interface FormProps {
  readonly claim: Claim;
  readonly onChange: (claim: Claim) => void;
}

async function send(
  { claim, onChange }: FormProps,
  action: string,
  body: Readonly<Record<string, unknown>>,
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

function Details({ initial }: { readonly initial: Claim }) {
  const [claim, setClaim] = useState(initial);
  const [manual, setManual] = useState(false);
  const open = claim.status === 'started' || claim.status === 'pending_contact_verification';
  const active = open || claim.status === 'pending_manual_review';

  async function cancel() {
    try {
      setClaim(await api.request(`/claims/${claim.id}/cancel`, claimSchema, { method: 'POST' }));
      toast.success('Reivindicação cancelada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        back
        title={claim.businessName}
        lead={`Reivindicação: ${statusLabels[claim.status]}`}
      />
      {claim.status === 'approved' ? (
        <Notice tone="success" title="Agora você responde por este perfil">
          Ele aparece em Seus negócios, na aba Conta.
        </Notice>
      ) : null}
      {claim.status === 'pending_manual_review' ? (
        <Notice tone="info" title="Vamos conferir o comprovante">
          A decisão aparece nesta tela.
        </Notice>
      ) : null}
      {claim.status === 'rejected' ? (
        <Notice tone="warning" title="Não foi possível confirmar o vínculo">
          {claim.decisionReason}
        </Notice>
      ) : null}
      {claim.pendingCode ? (
        <>
          <Text style={text.body} accessibilityLiveRegion="polite">
            Código enviado para {claim.pendingCode.destinationMasked}. Vale por 10 minutos;
            tentativas restantes: {claim.pendingCode.attemptsLeft}.
          </Text>
          <CodeForm key={claim.pendingCode.expiresAt} claim={claim} onChange={setClaim} />
        </>
      ) : null}
      {open && claim.channels.length > 0 ? (
        <SendCodeForm claim={claim} onChange={setClaim} />
      ) : null}
      {open && claim.channels.length > 0 && !manual ? (
        <Button
          label="Não recebo nesses contatos"
          variant="text"
          onPress={() => {
            setManual(true);
          }}
        />
      ) : null}
      {open && (manual || claim.channels.length === 0) ? (
        <EvidenceForm claim={claim} onChange={setClaim} />
      ) : null}
      {claim.canAppeal ? <AppealForm claim={claim} onChange={setClaim} /> : null}
      {active ? (
        <Button label="Desistir da reivindicação" variant="secondary" onPress={() => cancel()} />
      ) : null}
    </View>
  );
}

function SendCodeForm({ claim, onChange }: FormProps) {
  const [store] = useState(() =>
    createBitStore<{ channel: VerificationChannel | '' }>({
      initialValues: { channel: claim.pendingCode?.channel ?? '' },
      validation: { resolver: zodResolver(channelFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ channel }) => send({ claim, onChange }, 'codes', { channel })}
      successMessage="Código enviado"
      submitLabel={claim.pendingCode ? 'Enviar outro código' : 'Enviar código'}
      pendingLabel="Enviando…"
    >
      <FormCard>
        <RadioGroupField
          name="channel"
          label="Onde receber o código"
          description="Só usamos os contatos comerciais que o perfil já tem."
          options={claim.channels.map(({ channel, destinationMasked }) => ({
            value: channel,
            label: `${channelLabels[channel]} ${destinationMasked}`,
          }))}
        />
      </FormCard>
    </Form>
  );
}

function CodeForm({ claim, onChange }: FormProps) {
  const [store] = useState(() =>
    createBitStore({
      initialValues: { code: '' },
      validation: { resolver: zodResolver(codeFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ code }) => send({ claim, onChange }, 'verify', { code: code.trim() })}
      successMessage="Código confirmado"
      submitLabel="Confirmar código"
      pendingLabel="Conferindo…"
    >
      <FormCard>
        <TextField name="code" label="Código de 6 números" keyboardType="number-pad" />
      </FormCard>
    </Form>
  );
}

function EvidenceForm({ claim, onChange }: FormProps) {
  const [store] = useState(() =>
    createBitStore<EvidenceFormValues>({
      initialValues: { cnpj: '', note: '', photo: '' },
      validation: { resolver: zodResolver(evidenceFormSchema) },
    }),
  );
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Comprovar com o CNPJ
      </Text>
      <Form
        store={store}
        onSubmit={async ({ cnpj, note, photo }) => {
          try {
            const evidenceMediaId = await uploadPhoto(photo, {
              purpose: 'claim_evidence',
              contextId: claim.id,
            });
            if (!evidenceMediaId) {
              return {
                fieldErrors: {},
                summary: ['Não foi possível usar essa foto. Escolha uma imagem maior.'],
              };
            }
            onChange(
              await api.request(`/claims/${claim.id}/evidence`, claimSchema, {
                method: 'POST',
                body: { cnpj: cnpjDigits(cnpj), note: note.trim(), evidenceMediaId },
              }),
            );
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['cnpj', 'note'] });
          }
        }}
        successMessage="Enviado para análise"
        submitLabel="Enviar para análise"
        pendingLabel="Enviando…"
      >
        <FormCard>
          <TextField name="cnpj" label="CNPJ do negócio" autoCapitalize="characters" />
          <TextareaField name="note" label="Qual é o seu vínculo com o negócio" maxLength={600} />
          <PhotoField
            name="photo"
            label="Comprovante"
            description="Foto do contrato social, certificado MEI ou conta no nome do negócio. Para PDF, use o site."
          />
        </FormCard>
      </Form>
    </View>
  );
}

function AppealForm({ claim, onChange }: FormProps) {
  const [store] = useState(() =>
    createBitStore({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(appealFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ reason }) => send({ claim, onChange }, 'appeal', { reason: reason.trim() })}
      successMessage="Nova análise pedida"
      submitLabel="Pedir nova análise"
      pendingLabel="Enviando…"
    >
      <FormCard>
        <TextareaField name="reason" label="Por que a decisão deve mudar" maxLength={600} />
      </FormCard>
    </Form>
  );
}
