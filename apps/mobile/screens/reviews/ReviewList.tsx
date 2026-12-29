import { affectedIdSchema, type PublicReview, publicReviewSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Form, SelectField, TextareaField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Stars } from '../../components/Stars';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import { REPORT_REASONS, reportFormSchema, type ReportFormValues } from './review-forms';

const FIRST = 3;
const MORE = 5;
const month = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

const loadPage = (slug: string, limit: number, cursor?: string) =>
  api.requestPage(
    `/profiles/${encodeURIComponent(slug)}/reviews?limit=${String(limit)}${
      cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
    }`,
    publicReviewSchema,
  );

/** Avaliações na própria página do negócio: poucas de início, mais a pedido. */
export function ReviewList({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(`reviews:${slug}`, () => loadPage(slug, FIRST));
  const [more, setMore] = useState<readonly PublicReview[]>([]);
  /** `undefined`: ainda vale o cursor da primeira página. */
  const [next, setNext] = useState<string | null | undefined>(undefined);
  const [failed, setFailed] = useState('');
  return (
    <ResourceView
      shape="cards"
      resource={resource}
      loading="Carregando as avaliações…"
      onRetry={reload}
    >
      {(first) => {
        const items = [...first.items, ...more];
        const cursor = next === undefined ? first.page.nextCursor : next;
        if (items.length === 0) return <Text style={text.small}>Ainda sem avaliações.</Text>;
        return (
          <View style={{ gap: theme.space[3] }}>
            {items.map((item) => (
              <Review key={item.id} review={item} />
            ))}
            {failed ? <Notice tone="error" live="assertive" title={failed} /> : null}
            {cursor ? (
              <Button
                label="Ver mais avaliações"
                variant="text"
                onPress={async () => {
                  setFailed('');
                  try {
                    const found = await loadPage(slug, MORE, cursor);
                    setMore((current) => [...current, ...found.items]);
                    setNext(found.page.nextCursor);
                  } catch (error) {
                    setFailed(describeApiError(error));
                  }
                }}
              />
            ) : null}
          </View>
        );
      }}
    </ResourceView>
  );
}

function Review({ review }: { readonly review: PublicReview }) {
  const [state, setState] = useState<'closed' | 'open' | 'sent'>('closed');
  return (
    <Card>
      <View style={styles.head}>
        <Text style={[text.label, styles.grow]}>{review.authorName}</Text>
        <Stars value={review.rating} />
      </View>
      <View style={styles.head}>
        <Text style={[text.small, styles.grow]}>{month.format(new Date(review.createdAt))}</Text>
        {state === 'sent' ? null : (
          <Button
            label={state === 'open' ? 'Fechar denúncia' : 'Denunciar'}
            accessibilityLabel={`${state === 'open' ? 'Fechar denúncia' : 'Denunciar avaliação'} de ${review.authorName}`}
            variant="text"
            compact
            onPress={() => {
              setState(state === 'open' ? 'closed' : 'open');
            }}
          />
        )}
      </View>
      {state === 'sent' ? (
        <Text style={text.body} accessibilityLiveRegion="polite">
          Denúncia enviada para moderação.
        </Text>
      ) : null}
      {state === 'open' ? (
        <ReportForm
          reviewId={review.id}
          onDone={() => {
            setState('sent');
          }}
        />
      ) : null}
    </Card>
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

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  grow: { flex: 1 },
});
