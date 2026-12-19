import { type OwnReview, ownReviewSchema, type ReviewSource } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Form, RadioGroupField } from '../../components/form';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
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

/**
 * Aparece para o cliente de uma contratação concluída; some quando não há o que fazer. Sem resposta da API, a tela da
 * contratação continua utilizável e a seção só não aparece.
 */
export function ReviewSection({ sourceType, sourceId }: Props) {
  const { resource } = useResource(`review:${sourceType}:${sourceId}`, () =>
    api.request(`/me/reviews/${sourceType}/${sourceId}`, ownReviewSchema),
  );
  return resource.status === 'ready' ? (
    <Loaded sourceType={sourceType} sourceId={sourceId} initial={resource.data} />
  ) : null;
}

function Loaded({ sourceType, sourceId, initial }: Props & { readonly initial: OwnReview }) {
  const [data, setData] = useState(initial);
  const [editing, setEditing] = useState(false);
  const { review } = data;
  if (!data.eligible && !review) return null;
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Sua avaliação
      </Text>
      {review ? (
        <Text style={text.body} accessibilityLiveRegion="polite">
          Nota {String(review.rating)} de 5
          {review.status !== 'published' ? ' (ocultada pela moderação)' : ''}
        </Text>
      ) : null}
      {review?.editable && !editing ? (
        <Button
          label="Editar avaliação"
          variant="secondary"
          onPress={() => {
            setEditing(true);
          }}
        />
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
    </View>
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
      submitLabel={review ? 'Salvar avaliação' : 'Publicar avaliação'}
      pendingLabel="Salvando…"
    >
      <RadioGroupField name="rating" label="Nota" options={RATINGS} />
    </Form>
  );
}
