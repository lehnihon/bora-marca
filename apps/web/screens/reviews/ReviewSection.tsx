'use client';

import { type OwnReview, ownReviewSchema, type ReviewSource } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';

import { StarRow, Stars } from '../../components/Stars';
import { Form, RadioGroupField, TextareaField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  appealFormSchema,
  type AppealFormValues,
  reviewFormSchema,
  type ReviewFormValues,
  toContent,
} from './review-forms';
import { cardClass } from '../../components/Detail';

const RATINGS = [
  { value: '5', label: '5 · Ótimo' },
  { value: '4', label: '4 · Bom' },
  { value: '3', label: '3 · Regular' },
  { value: '2', label: '2 · Ruim' },
  { value: '1', label: '1 · Péssimo' },
];

interface Props {
  readonly sourceType: ReviewSource;
  readonly sourceId: string;
}

/** Aparece para o cliente de uma contratação concluída; some quando não há o que fazer. */
export function ReviewSection({ sourceType, sourceId }: Props) {
  const [data, setData] = useState<OwnReview | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let current = true;
    api.request(`/me/reviews/${sourceType}/${sourceId}`, ownReviewSchema).then(
      (value) => {
        if (current) setData(value);
      },
      // Sem resposta, a tela da contratação continua utilizável; a seção só não aparece.
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [sourceType, sourceId]);

  if (!data || (!data.eligible && !data.review)) return null;
  const { review } = data;
  return (
    <section aria-labelledby="review-title" className={cardClass}>
      <h2 id="review-title" className="font-brand text-lg font-semibold text-ink">
        Sua avaliação
      </h2>
      {review ? (
        <p role="status" className="break-words">
          <Stars value={review.rating} />
          {review.status !== 'published' ? ' (ocultada pela moderação)' : ''}
        </p>
      ) : null}
      {review?.moderation ? (
        <Moderation reviewId={review.id} moderation={review.moderation} onDone={setData} />
      ) : null}
      {review?.editable && !editing ? (
        <button
          type="button"
          className="min-h-11 w-fit text-brand-primary font-semibold"
          onClick={() => {
            setEditing(true);
          }}
        >
          Editar avaliação
        </button>
      ) : null}
      {!review || editing ? (
        <ReviewForm
          sourceType={sourceType}
          sourceId={sourceId}
          review={review}
          onDone={(next) => {
            setData(next);
            setEditing(false);
          }}
        />
      ) : null}
    </section>
  );
}

type ModerationState = NonNullable<NonNullable<OwnReview['review']>['moderation']>;

function Moderation({
  reviewId,
  moderation,
  onDone,
}: {
  readonly reviewId: string;
  readonly moderation: ModerationState;
  readonly onDone: (next: OwnReview) => void;
}) {
  return (
    <div className="flex flex-col gap-2 break-words">
      <p>Motivo da ocultação: {moderation.reason}</p>
      {moderation.appeal === 'pending' ? (
        <p role="status">Recurso enviado. A moderação ainda vai decidir.</p>
      ) : null}
      {moderation.appeal === 'upheld' ? <p>Recurso negado: {moderation.decisionReason}</p> : null}
      {moderation.appeal === 'available' ? (
        <AppealForm reviewId={reviewId} onDone={onDone} />
      ) : null}
    </div>
  );
}

function AppealForm({
  reviewId,
  onDone,
}: {
  readonly reviewId: string;
  readonly onDone: (next: OwnReview) => void;
}) {
  const [store] = useState(() =>
    createBitStore<AppealFormValues>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(appealFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          onDone(
            await api.request(`/reviews/${reviewId}/appeal`, ownReviewSchema, {
              method: 'POST',
              body: appealFormSchema.parse(values),
            }),
          );
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['reason'] });
        }
      }}
      successMessage="Recurso enviado"
      submitLabel="Enviar recurso"
      pendingLabel="Enviando…"
    >
      <TextareaField name="reason" label="Por que a avaliação deve voltar" maxLength={500} />
    </Form>
  );
}

function ReviewForm({
  sourceType,
  sourceId,
  review,
  onDone,
}: Props & { readonly review: OwnReview['review']; readonly onDone: (next: OwnReview) => void }) {
  const [store] = useState(() =>
    createBitStore<ReviewFormValues>({
      initialValues: {
        rating: review ? (String(review.rating) as ReviewFormValues['rating']) : '',
      },
      validation: { resolver: zodResolver(reviewFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          const content = toContent(values);
          onDone(
            await (review
              ? api.request(`/reviews/${review.id}`, ownReviewSchema, {
                  method: 'PUT',
                  body: content,
                })
              : api.request('/reviews', ownReviewSchema, {
                  method: 'POST',
                  body: { sourceType, sourceId, ...content },
                })),
          );
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['rating'] });
        }
      }}
      successMessage="Avaliação enviada"
      submitLabel={review ? 'Salvar avaliação' : 'Publicar avaliação'}
      pendingLabel="Salvando…"
    >
      <RadioGroupField
        name="rating"
        label="Nota"
        options={RATINGS}
        renderAdornment={(value) => <StarRow value={Number(value)} />}
      />
    </Form>
  );
}
