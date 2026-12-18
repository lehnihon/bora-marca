'use client';

import { creditBalanceSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, RadioGroupField, TextareaField, TextField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { type CreditFormValues, creditFormSchema, toCreditAdjustment } from './credit-forms';

const EMPTY: CreditFormValues = { operation: 'grant', userEmail: '', quantity: '1', reason: '' };

/** Compensa erro da plataforma ou revoga saldo não usado (fraude). Cada ajuste fica na auditoria. */
export function CreditsScreen() {
  const [status, setStatus] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<CreditFormValues>({
      initialValues: EMPTY,
      validation: { resolver: zodResolver(creditFormSchema) },
    }),
  );
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Créditos"
        lead="Ajuste manual do saldo de uma conta. O saldo nunca passa de 5 e consumos já feitos não são editados."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      <Form
        store={store}
        aria-label="Ajustar créditos"
        submitLabel="Aplicar ajuste"
        pendingLabel="Aplicando…"
        onSubmit={async (values) => {
          setStatus(null);
          try {
            const balance = await api.request('/admin/credit-adjustments', creditBalanceSchema, {
              method: 'POST',
              body: toCreditAdjustment(values),
              idempotencyKey: true,
            });
            store.write.setValues(EMPTY, { rebase: true });
            setStatus(
              `Ajuste aplicado. Saldo atual: ${String(balance.balance)} de ${String(balance.limit)}.`,
            );
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: ['operation', 'userEmail', 'quantity', 'reason'],
            });
          }
        }}
      >
        <RadioGroupField
          name="operation"
          label="Operação"
          options={[
            { value: 'grant', label: 'Compensar com créditos' },
            { value: 'revoke', label: 'Revogar o saldo não usado' },
          ]}
        />
        <TextField name="userEmail" label="E-mail da conta" />
        <TextField
          name="quantity"
          label="Créditos (1 a 5)"
          description="Ignorado ao revogar: o saldo não usado inteiro é retirado."
        />
        <TextareaField name="reason" label="Motivo" rows={3} maxLength={500} />
      </Form>
    </div>
  );
}
