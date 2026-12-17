'use client';

import { type BookingRestrictionRules, bookingRestrictionRulesSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, NumberField, SwitchField, formMasks } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';

const FIELDS = [
  'enabled',
  'cancellationThreshold',
  'cancellationWindowDays',
  'noShowThreshold',
  'noShowWindowDays',
  'pauseDays',
];

export function BookingRulesScreen({ initial }: { readonly initial: BookingRestrictionRules }) {
  const [status, setStatus] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<BookingRestrictionRules>({
      initialValues: initial,
      fields: {
        cancellationThreshold: { mask: formMasks.integer },
        cancellationWindowDays: { mask: formMasks.integer },
        noShowThreshold: { mask: formMasks.integer },
        noShowWindowDays: { mask: formMasks.integer },
        pauseDays: { mask: formMasks.integer },
      },
      validation: { resolver: zodResolver(bookingRestrictionRulesSchema) },
    }),
  );

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Regras de reserva"
        lead="Pausa novas reservas de quem cancela ou falta demais. Vale para a conta toda e volta sozinha ao fim do prazo. Cada bloqueio fica na auditoria."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      <Form
        store={store}
        aria-label="Regra de pausa"
        submitLabel="Salvar regra"
        pendingLabel="Salvando…"
        onSubmit={async (values) => {
          try {
            const body = bookingRestrictionRulesSchema.parse(values);
            await api.request('/admin/booking-restrictions', bookingRestrictionRulesSchema, {
              method: 'PUT',
              body,
            });
            setStatus('Regra salva. Vale para as próximas tentativas de reserva.');
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: FIELDS });
          }
        }}
      >
        <SwitchField name="enabled" label="Pausar quem passar dos limites" />
        <NumberField name="cancellationThreshold" label="Cancelamentos do cliente para pausar" />
        <NumberField name="cancellationWindowDays" label="Período dos cancelamentos (dias)" />
        <NumberField name="noShowThreshold" label="Ausências para pausar" />
        <NumberField name="noShowWindowDays" label="Período das ausências (dias)" />
        <NumberField name="pauseDays" label="Duração da pausa (dias)" />
      </Form>
    </div>
  );
}
