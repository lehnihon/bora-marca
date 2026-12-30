import { type OwnReview, ownReviewSchema, type ReviewSource } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { StarRow, Stars } from '../../components/Stars';
import { Form, RadioGroupField, TextareaField } from '../../components/form';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import {
  appealFormSchema,
  type AppealFormValues,
  reviewFormSchema,
  type ReviewFormValues,
  toContent,
} from './review-forms';
import { Card } from '../../components/Card';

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
    <Card>
      <Text style={text.heading} accessibilityRole="header">
        Sua avaliação
      </Text>
      {review ? (
        <View accessibilityLiveRegion="polite" style={{ gap: theme.space[1] }}>
          <Stars value={review.rating} />
          {review.status !== 'published' ? (
            <Text style={text.body}>Ocultada pela moderação.</Text>
          ) : null}
        </View>
      ) : null}
      {review?.moderation ? (
        <Moderation reviewId={review.id} moderation={review.moderation} onDone={setData} />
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
    </Card>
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
    <View style={{ gap: theme.space[2] }}>
      <Text style={text.body}>Motivo da ocultação: {moderation.reason}</Text>
      {moderation.appeal === 'pending' ? (
        <Text style={text.body} accessibilityLiveRegion="polite">
          Recurso enviado. A moderação ainda vai decidir.
        </Text>
      ) : null}
      {moderation.appeal === 'upheld' ? (
        <Text style={text.body}>Recurso negado: {moderation.decisionReason}</Text>
      ) : null}
      {moderation.appeal === 'available' ? (
        <AppealForm reviewId={reviewId} onDone={onDone} />
      ) : null}
    </View>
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
      <TextareaField name="reason" label="Por que a avaliação deve voltar" />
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
