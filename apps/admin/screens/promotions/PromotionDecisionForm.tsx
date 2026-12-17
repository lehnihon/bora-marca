'use client';

import { promotionDecisionSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, RadioGroupField, TextareaField } from '../../components/form';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  promotionDecisionFormSchema,
  type PromotionDecisionFormValues,
} from './promotion-decision-forms';

export function PromotionDecisionForm({
  onDecide,
}: {
  readonly onDecide: (body: {
    decision: 'dismiss' | 'pause' | 'remove';
    reason: string;
  }) => Promise<void>;
}) {
  const [store] = useState(() =>
    createBitStore<PromotionDecisionFormValues>({
      initialValues: { decision: '', reason: '' },
      validation: { resolver: zodResolver(promotionDecisionFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Decisão"
      submitLabel="Registrar decisão"
      pendingLabel="Registrando…"
      onSubmit={async (values) => {
        try {
          await onDecide(promotionDecisionSchema.parse(values));
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['decision', 'reason'] });
        }
      }}
    >
      <RadioGroupField
        name="decision"
        label="Decisão"
        options={[
          { value: 'dismiss', label: 'Manter no ar' },
          { value: 'pause', label: 'Pausar (o negócio não retoma)' },
          { value: 'remove', label: 'Remover' },
        ]}
      />
      <TextareaField
        name="reason"
        label="Motivo"
        rows={3}
        maxLength={600}
        description="O negócio pode ver o motivo. Fica na auditoria."
      />
    </Form>
  );
}
