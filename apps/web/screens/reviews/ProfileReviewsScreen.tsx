'use client';

import { type PublicReviews, reviewActionSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SelectField, TextareaField } from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { REPORT_REASONS, reportFormSchema, type ReportFormValues } from './review-forms';

const date = new Intl.DateTimeFormat('pt-BR', { month: '2-digit', year: 'numeric' });

export function ProfileReviewsScreen({ reviews }: { readonly reviews: PublicReviews }) {
  const [open, setOpen] = useState<string | null>(null);
  const [reported, setReported] = useState<readonly string[]>([]);
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title={`Avaliações de ${reviews.businessName}`} />
      <p className="font-semibold text-ink">
        {reviews.average === null
          ? 'Ainda sem avaliações.'
          : `Média ${reviews.average.toLocaleString('pt-BR')} de 5, em ${String(reviews.count)} ${reviews.count === 1 ? 'avaliação' : 'avaliações'}.`}
      </p>
      <ul className="flex flex-col divide-y divide-border-subtle">
        {reviews.items.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 py-4">
            <p className="font-semibold text-ink">
              {item.authorName} · nota {String(item.rating)} de 5
            </p>
            <p className="text-sm text-ink-secondary">{date.format(new Date(item.createdAt))}</p>
            {item.comment ? <p className="break-words">{item.comment}</p> : null}
            {reported.includes(item.id) ? (
              <p role="status">Denúncia enviada para moderação.</p>
            ) : (
              <button
                type="button"
                aria-expanded={open === item.id}
                aria-label={`Denunciar avaliação de ${item.authorName}`}
                className="min-h-11 w-fit text-brand-blue underline"
                onClick={() => {
                  setOpen(open === item.id ? null : item.id);
                }}
              >
                Denunciar
              </button>
            )}
            {open === item.id && !reported.includes(item.id) ? (
              <ReportForm
                reviewId={item.id}
                onDone={() => {
                  setReported([...reported, item.id]);
                  setOpen(null);
                }}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportForm({
  reviewId,
  onDone,
}: {
  readonly reviewId: string;
  readonly onDone: () => void;
}) {
  const [store] = useState(() =>
    createBitStore<ReportFormValues>({
      initialValues: { reason: '', details: '' },
      validation: { resolver: zodResolver(reportFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          await api.request(`/reviews/${reviewId}/reports`, reviewActionSchema, {
            method: 'POST',
            body: { reason: values.reason, details: values.details.trim() || null },
          });
          onDone();
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['reason', 'details'] });
        }
      }}
      submitLabel="Enviar denúncia"
      pendingLabel="Enviando…"
    >
      <SelectField
        name="reason"
        label="Motivo"
        options={Object.entries(REPORT_REASONS).map(([value, label]) => ({ value, label }))}
      />
      <TextareaField name="details" label="Detalhes" optional maxLength={500} />
    </Form>
  );
}
