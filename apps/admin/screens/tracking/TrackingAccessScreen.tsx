'use client';

import {
  trackingAccessGrantSchema,
  type TrackingAccessGrant,
  trackingSessionSchema,
  type TrackingSession,
  type TrackingStatus,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SelectField, TextareaField, TextField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatDate } from '../review/review-forms';
import { accessFormSchema, type AccessFormValues, toAccessRequest } from './tracking-forms';

const STATUS: Record<TrackingStatus, string> = {
  inactive: 'Não iniciado',
  active: 'Compartilhando',
  arrived: 'Chegou',
  completed: 'Concluído',
  cancelled: 'Cancelado',
  expired: 'Expirado',
};

const TIME_ZONE = 'America/Sao_Paulo';

export function TrackingAccessScreen() {
  const [grant, setGrant] = useState<TrackingAccessGrant | null>(null);
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<AccessFormValues>({
      initialValues: {
        sourceType: '',
        sourceId: '',
        caseReference: '',
        justification: '',
        minutes: '15',
      },
      validation: { resolver: zodResolver(accessFormSchema) },
    }),
  );

  async function read(grantId: string) {
    try {
      setSession(await api.request(`/admin/tracking-access/${grantId}`, trackingSessionSchema));
      setError(null);
    } catch {
      setSession(null);
      setError('O acesso terminou ou não está disponível.');
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Localização em atendimento"
        lead="Uso excepcional, com caso aberto. A abertura e cada consulta ficam na auditoria com o seu nome."
      />
      <Form
        store={store}
        aria-label="Abrir acesso"
        submitLabel="Abrir acesso"
        pendingLabel="Abrindo…"
        onSubmit={async (values) => {
          try {
            const created = await api.request('/admin/tracking-access', trackingAccessGrantSchema, {
              method: 'POST',
              body: toAccessRequest(values),
            });
            setGrant(created);
            await read(created.id);
            return undefined;
          } catch (failure) {
            setGrant(null);
            setSession(null);
            return mapSubmitError(failure, {
              fields: ['sourceType', 'sourceId', 'caseReference', 'justification', 'minutes'],
              messages: { not_found: 'Não há compartilhamento para esta contratação.' },
            });
          }
        }}
      >
        <SelectField
          name="sourceType"
          label="Origem"
          options={[
            { value: 'appointment', label: 'Horário marcado' },
            { value: 'service_request', label: 'Pedido de serviço' },
          ]}
        />
        <TextField name="sourceId" label="Identificador da contratação" />
        <TextField name="caseReference" label="Referência do caso" />
        <TextareaField name="justification" label="Justificativa" rows={3} maxLength={500} />
        <SelectField
          name="minutes"
          label="Duração do acesso"
          options={[
            { value: '15', label: '15 minutos' },
            { value: '30', label: '30 minutos' },
            { value: '60', label: '60 minutos' },
          ]}
        />
      </Form>
      <div role="status" aria-live="polite" className="flex flex-col gap-2">
        {error ? <Notice tone="error" title={error} /> : null}
        {grant && session ? (
          <>
            <p>
              {STATUS[session.status]}
              {session.stale ? ' · posição desatualizada' : ''}. Acesso até{' '}
              {formatDate(grant.expiresAt, TIME_ZONE)}.
            </p>
            <p className="break-words">
              {session.position
                ? `Posição: ${String(session.position.latitude)}, ${String(session.position.longitude)} (precisão de ${String(session.position.accuracyM)} m)`
                : 'Nenhuma posição visível.'}
              {session.lastPointAt
                ? ` · enviada ${formatDate(session.lastPointAt, TIME_ZONE)}`
                : ''}
            </p>
          </>
        ) : null}
      </div>
      {grant ? (
        <button
          type="button"
          className="min-h-11 w-fit text-brand-primary underline"
          onClick={() => void read(grant.id)}
        >
          Atualizar posição
        </button>
      ) : null}
    </div>
  );
}
