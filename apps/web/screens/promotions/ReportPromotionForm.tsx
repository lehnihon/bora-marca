'use client';

import { affectedIdSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SelectField, TextareaField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { reportFormSchema, type ReportFormValues } from './promotion-forms';

const REASONS = [
  { value: 'misleading_offer', label: 'Oferta enganosa' },
  { value: 'spam', label: 'Propaganda ou repetição' },
  { value: 'prohibited_content', label: 'Conteúdo proibido' },
  { value: 'personal_data', label: 'Expõe dados pessoais' },
  { value: 'other', label: 'Outro motivo' },
];

export function ReportPromotionForm({ promotionId }: { readonly promotionId: string }) {
  const [sent, setSent] = useState(false);
  const [store] = useState(() =>
    createBitStore<ReportFormValues>({
      initialValues: { reason: 'misleading_offer', details: '' },
      validation: { resolver: zodResolver(reportFormSchema) },
    }),
  );

  if (sent) {
    return (
      <div role="status">
        <Notice tone="success" title="Denúncia enviada">
          A moderação confere. Obrigado por avisar.
        </Notice>
      </div>
    );
  }
  return (
    <section className="flex flex-col gap-3" aria-labelledby="report-title">
      <h2 id="report-title" className="font-brand text-lg font-semibold text-ink">
        Denunciar esta promoção
      </h2>
      <Form
        store={store}
        aria-labelledby="report-title"
        submitLabel="Enviar denúncia"
        pendingLabel="Enviando…"
        onSubmit={async (values) => {
          try {
            await api.request(`/promotions/${promotionId}/reports`, affectedIdSchema, {
              method: 'POST',
              body: { reason: values.reason, details: values.details.trim() },
            });
            setSent(true);
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['reason', 'details'] });
          }
        }}
      >
        <SelectField name="reason" label="Motivo" options={REASONS} />
        <TextareaField name="details" label="O que há de errado" rows={3} maxLength={600} />
      </Form>
    </section>
  );
}
