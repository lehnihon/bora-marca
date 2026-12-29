'use client';

import { affectedIdSchema, type PublicReview } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SelectField, TextareaField } from '../../components/form';
import { Skeleton } from '../../components/Skeleton';
import { Stars } from '../../components/Stars';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { loadReviewPage } from '../../lib/api/reviews';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { REPORT_REASONS, reportFormSchema, type ReportFormValues } from './review-forms';

const FIRST = 3;
const MORE = 5;
const month = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const link =
  'inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Avaliações na própria página do negócio: poucas de início, mais a pedido. */
export function ReviewList({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(slug, () => loadReviewPage(slug, FIRST));
  const [more, setMore] = useState<readonly PublicReview[]>([]);
  /** `undefined`: ainda vale o cursor da primeira página. */
  const [next, setNext] = useState<string | null | undefined>(undefined);
  const [failed, setFailed] = useState('');
  const [loading, setLoading] = useState(false);

  if (resource.status === 'loading') {
    return (
      <div role="status">
        <p className="sr-only">Carregando as avaliações…</p>
        <Skeleton shape="chips" />
      </div>
    );
  }
  if (resource.status === 'error') {
    return (
      <div className="flex flex-col gap-2">
        <p role="alert" className="font-semibold text-error">
          {resource.message}
        </p>
        <button type="button" onClick={reload} className={link}>
          Tentar novamente
        </button>
      </div>
    );
  }
  const items = [...resource.data.items, ...more];
  const cursor = next === undefined ? resource.data.page.nextCursor : next;

  async function loadMore() {
    if (!cursor) return;
    setLoading(true);
    setFailed('');
    try {
      const found = await loadReviewPage(slug, MORE, cursor);
      setMore((current) => [...current, ...found.items]);
      setNext(found.page.nextCursor);
    } catch (error) {
      setFailed(describeApiError(error));
    }
    setLoading(false);
  }

  if (items.length === 0) return <p className="text-ink-secondary">Ainda sem avaliações.</p>;
  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="Avaliações" className="flex flex-col gap-3">
        {items.map((item) => (
          <Review key={item.id} review={item} />
        ))}
      </ul>
      {failed ? (
        <p role="alert" className="font-semibold text-error">
          {failed}
        </p>
      ) : null}
      {cursor ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            void loadMore();
          }}
          className={link}
        >
          {loading ? 'Carregando…' : 'Ver mais avaliações'}
        </button>
      ) : null}
    </div>
  );
}

function Review({ review }: { readonly review: PublicReview }) {
  const [state, setState] = useState<'closed' | 'open' | 'sent'>('closed');
  return (
    <li className="flex flex-col gap-1 rounded-lg border border-border-subtle bg-raised p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold break-words text-ink">{review.authorName}</span>
        <Stars value={review.rating} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-ink-secondary">
          {month.format(new Date(review.createdAt))}
        </span>
        {state === 'sent' ? null : (
          <button
            type="button"
            aria-expanded={state === 'open'}
            aria-label={`Denunciar avaliação de ${review.authorName}`}
            className="min-h-11 text-sm text-ink-secondary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            onClick={() => {
              setState(state === 'open' ? 'closed' : 'open');
            }}
          >
            Denunciar
          </button>
        )}
      </div>
      {state === 'sent' ? <p role="status">Denúncia enviada para moderação.</p> : null}
      {state === 'open' ? (
        <ReportForm
          reviewId={review.id}
          onDone={() => {
            setState('sent');
          }}
        />
      ) : null}
    </li>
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
          await api.request(`/reviews/${reviewId}/reports`, affectedIdSchema, {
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
