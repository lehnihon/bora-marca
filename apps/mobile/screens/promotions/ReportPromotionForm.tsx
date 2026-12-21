import { affectedIdSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Form, SelectField, TextareaField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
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
      <Notice tone="success" live="polite" title="Denúncia enviada">
        A moderação confere. Obrigado por avisar.
      </Notice>
    );
  }
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Denunciar esta promoção
      </Text>
      <Form
        store={store}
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
        submitLabel="Enviar denúncia"
        pendingLabel="Enviando…"
      >
        <SelectField name="reason" label="Motivo" options={REASONS} />
        <TextareaField name="details" label="O que há de errado" maxLength={600} />
      </Form>
    </View>
  );
}
