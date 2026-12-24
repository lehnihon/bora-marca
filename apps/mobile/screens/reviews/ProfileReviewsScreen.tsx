import { affectedIdSchema, type PublicReviews, publicReviewsSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Form, SelectField, TextareaField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import { REPORT_REASONS, reportFormSchema, type ReportFormValues } from './review-forms';

const date = new Intl.DateTimeFormat('pt-BR', { month: '2-digit', year: 'numeric' });

export function ProfileReviewsScreen({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(`reviews:${slug}`, () =>
    api.request(`/profiles/${encodeURIComponent(slug)}/reviews`, publicReviewsSchema),
  );
  return (
    <Screen>
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando avaliações…"
        onRetry={reload}
      >
        {(reviews) => <Reviews reviews={reviews} />}
      </ResourceView>
    </Screen>
  );
}

function Reviews({ reviews }: { readonly reviews: PublicReviews }) {
  const [open, setOpen] = useState<string | null>(null);
  const [reported, setReported] = useState<readonly string[]>([]);
  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        title={`Avaliações de ${reviews.businessName}`}
        lead={
          reviews.average === null
            ? 'Ainda sem avaliações.'
            : `Média ${reviews.average.toLocaleString('pt-BR')} de 5, em ${String(reviews.count)} ${reviews.count === 1 ? 'avaliação' : 'avaliações'}.`
        }
      />
      {reviews.items.map((item) => (
        <Card key={item.id}>
          <Text style={text.label}>
            {item.authorName} · nota {String(item.rating)} de 5
          </Text>
          <Text style={text.small}>{date.format(new Date(item.createdAt))}</Text>
          {reported.includes(item.id) ? (
            <Text style={text.body} accessibilityLiveRegion="polite">
              Denúncia enviada para moderação.
            </Text>
          ) : (
            <Button
              label={open === item.id ? 'Fechar denúncia' : 'Denunciar'}
              hint={`Avaliação de ${item.authorName}`}
              variant="text"
              compact
              onPress={() => {
                setOpen(open === item.id ? null : item.id);
              }}
            />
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
        </Card>
      ))}
    </View>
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
