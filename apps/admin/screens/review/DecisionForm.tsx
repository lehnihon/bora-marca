'use client';

import { reviewDecisionSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, RadioGroupField, TextareaField } from '../../components/form';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { decisionFormSchema, type DecisionFormValues } from './review-forms';

export function DecisionForm({
  approveLabel,
  rejectLabel,
  onDecide,
}: {
  readonly approveLabel: string;
  readonly rejectLabel: string;
  readonly onDecide: (body: { decision: 'approve' | 'reject'; reason: string }) => Promise<void>;
}) {
  const [store] = useState(() =>
    createBitStore<DecisionFormValues>({
      initialValues: { decision: '', reason: '' },
      validation: { resolver: zodResolver(decisionFormSchema) },
    }),
  );

  async function submit(values: DecisionFormValues) {
    try {
      await onDecide(reviewDecisionSchema.parse(values));
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['decision', 'reason'] });
    }
  }

  return (
    <Form
      store={store}
      onSubmit={submit}
      aria-label="Decisão"
      submitLabel="Registrar decisão"
      pendingLabel="Registrando…"
    >
      <RadioGroupField
        name="decision"
        label="Decisão"
        options={[
          { value: 'approve', label: approveLabel },
          { value: 'reject', label: rejectLabel },
        ]}
      />
      <TextareaField
        name="reason"
        label="Motivo"
        rows={3}
        maxLength={600}
        description="A pessoa solicitante pode ver o motivo. Fica na auditoria."
      />
    </Form>
  );
}
