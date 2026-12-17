'use client';

import { type AdminPlanPrice, affectedIdSchema, setPlanPriceSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, MoneyField, RadioGroupField, formMasks } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { toMinorUnits } from '../../lib/forms/canonical';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatDate } from '../review/review-forms';
import { formatBrl, type PlanPriceFormValues, planPriceFormSchema } from './plan-forms';

const NAMES = { professional_plus: 'Profissional Plus', customer_pro: 'Cliente Pro' } as const;

export function PlanPricesScreen({ initial }: { readonly initial: AdminPlanPrice[] }) {
  const [rows, setRows] = useState(initial);
  const [status, setStatus] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<PlanPriceFormValues>({
      initialValues: { planCode: '', amount: 0 },
      fields: { amount: { mask: formMasks.money } },
      validation: { resolver: zodResolver(planPriceFormSchema) },
    }),
  );

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Preços dos planos"
        lead="Valor mensal cobrado na AbacatePay. Uma mudança vale só para novas assinaturas; quem já assina mantém o valor até cancelar."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>

      <section aria-labelledby="current" className="flex flex-col gap-2">
        <h2 id="current" className="text-lg font-semibold text-ink">
          Preço vigente
        </h2>
        <ul className="flex flex-col divide-y divide-border-subtle">
          {(['professional_plus', 'customer_pro'] as const).map((code) => {
            const active = rows.find((row) => row.planCode === code && row.status === 'active');
            return (
              <li key={code} className="flex justify-between gap-4 py-3">
                <span>{NAMES[code]}</span>
                <span className="font-semibold">
                  {active ? `${formatBrl(active.amountMinor)} por mês` : 'Sem preço definido'}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="change" className="flex flex-col gap-3">
        <h2 id="change" className="text-lg font-semibold text-ink">
          Definir novo preço
        </h2>
        <Form
          store={store}
          aria-label="Novo preço"
          submitLabel="Salvar preço"
          pendingLabel="Salvando…"
          onSubmit={async (values) => {
            try {
              const body = setPlanPriceSchema.parse({
                planCode: values.planCode,
                amountMinor: toMinorUnits(values.amount),
              });
              await api.request('/admin/plan-prices', affectedIdSchema, { method: 'PUT', body });
              const now = new Date().toISOString();
              setRows((current) => [
                {
                  id: crypto.randomUUID(),
                  planCode: body.planCode,
                  amountMinor: body.amountMinor,
                  status: 'active' as const,
                  createdAt: now,
                },
                ...current.map((row) =>
                  row.planCode === body.planCode ? { ...row, status: 'archived' as const } : row,
                ),
              ]);
              setStatus('Preço salvo. Vale para as próximas assinaturas.');
              return undefined;
            } catch (error) {
              return mapSubmitError(error, { fields: ['planCode', 'amount'] });
            }
          }}
        >
          <RadioGroupField
            name="planCode"
            label="Plano"
            options={[
              { value: 'professional_plus', label: NAMES.professional_plus },
              { value: 'customer_pro', label: NAMES.customer_pro },
            ]}
          />
          <MoneyField name="amount" label="Valor mensal" />
        </Form>
      </section>

      <section aria-labelledby="history" className="flex flex-col gap-2">
        <h2 id="history" className="text-lg font-semibold text-ink">
          Histórico
        </h2>
        <ul className="flex flex-col divide-y divide-border-subtle">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span>
                {NAMES[row.planCode]} · {formatBrl(row.amountMinor)}
              </span>
              <span className="text-ink-secondary">
                {row.status === 'active' ? 'vigente' : 'arquivado'} ·{' '}
                {formatDate(row.createdAt, 'America/Sao_Paulo')}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
