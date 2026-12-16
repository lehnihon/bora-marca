'use client';

import { type OwnReview, ownReviewSchema, type ReviewSource } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';

import { Form, RadioGroupField, TextareaField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { reviewFormSchema, type ReviewFormValues, toContent } from './review-forms';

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
    <section aria-labelledby="review-title" className="flex flex-col gap-3">
      <h2 id="review-title" className="font-brand text-lg font-semibold text-ink">
        Sua avaliação
      </h2>
      {review ? (
        <p role="status" className="break-words">
          Nota {String(review.rating)} de 5{review.comment ? `: ${review.comment}` : ''}
          {review.status !== 'published' ? ' (ocultada pela moderação)' : ''}
        </p>
      ) : null}
      {review?.editable && !editing ? (
        <button
          type="button"
          className="min-h-11 w-fit text-brand-blue underline"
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
        comment: review?.comment ?? '',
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
          return mapSubmitError(error, { fields: ['rating', 'comment'] });
        }
      }}
      submitLabel={review ? 'Salvar avaliação' : 'Publicar avaliação'}
      pendingLabel="Salvando…"
    >
      <RadioGroupField name="rating" label="Nota" options={RATINGS} />
      <TextareaField
        name="comment"
        label="Comentário"
        optional
        maxLength={600}
        description="Fica público com o seu primeiro nome. Não inclua telefone, endereço ou dados de saúde."
      />
    </Form>
  );
}
