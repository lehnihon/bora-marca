'use client';

import {
  type AdminSubscription,
  adminSubscriptionSchema,
  affectedIdSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import {
  Form,
  RadioGroupField,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  cancelFormSchema,
  type CancelFormValues,
  grantFormSchema,
  type GrantFormValues,
  toGrant,
} from './subscription-forms';

const PLANS: Record<AdminSubscription['planCode'], string> = {
  free: 'Gratuito',
  professional_plus: 'Profissional Plus',
  customer_pro: 'Cliente Pro',
};
const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });
const EMPTY: GrantFormValues = {
  planCode: '',
  userEmail: '',
  businessSlug: '',
  days: '30',
  source: 'manual_grant',
  reason: '',
};

export function SubscriptionsScreen({ initial }: { readonly initial: AdminSubscription[] }) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<GrantFormValues>({
      initialValues: EMPTY,
      validation: { resolver: zodResolver(grantFormSchema) },
    }),
  );

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Planos concedidos"
        lead="Concessão manual ou promocional. Não há preço, cobrança nem renovação automática."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      <Form
        store={store}
        aria-label="Conceder plano"
        onSubmit={async (values) => {
          setStatus(null);
          try {
            const created = await api.request('/admin/subscriptions', adminSubscriptionSchema, {
              method: 'POST',
              body: toGrant(values),
            });
            setRows((current) => [...current, created]);
            store.write.setValues(EMPTY, { rebase: true });
            setStatus('Plano concedido.');
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: ['planCode', 'userEmail', 'businessSlug', 'days', 'source', 'reason'],
            });
          }
        }}
        submitLabel="Conceder plano"
        pendingLabel="Concedendo…"
      >
        <SelectField
          name="planCode"
          label="Plano"
          options={[
            { value: 'professional_plus', label: PLANS.professional_plus },
            { value: 'customer_pro', label: PLANS.customer_pro },
          ]}
        />
        <TextField name="userEmail" label="E-mail da conta" />
        <TextField
          name="businessSlug"
          label="Endereço do negócio (slug)"
          optional
          description="Só no Profissional Plus. A conta precisa ser dona ou gerente."
        />
        <TextField name="days" label="Duração em dias" />
        <RadioGroupField
          name="source"
          label="Origem"
          options={[
            { value: 'manual_grant', label: 'Concessão manual' },
            { value: 'promotional_grant', label: 'Promocional' },
          ]}
        />
        <TextareaField name="reason" label="Motivo" rows={3} maxLength={300} />
      </Form>

      <h2 className="font-brand text-lg font-semibold text-ink">Vigentes</h2>
      {rows.length === 0 ? <p className="text-ink-secondary">Nenhum plano vigente.</p> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-2 py-4">
            <h3 className="font-semibold break-words text-ink">
              {PLANS[row.planCode]} · {row.businessName ?? row.userEmail}
            </h3>
            <p className="break-words text-ink-secondary">
              {row.userEmail}, até {day.format(new Date(row.endsAt))}. {row.reason}
            </p>
            <button
              type="button"
              aria-expanded={selected === row.id}
              aria-label={`Encerrar plano de ${row.businessName ?? row.userEmail}`}
              className="min-h-11 w-fit text-brand-blue underline"
              onClick={() => {
                setSelected(selected === row.id ? null : row.id);
              }}
            >
              Encerrar
            </button>
            {selected === row.id ? (
              <CancelForm
                id={row.id}
                onDone={() => {
                  setRows((current) => current.filter((item) => item.id !== row.id));
                  setSelected(null);
                  setStatus('Plano encerrado. Nada foi apagado.');
                }}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CancelForm({ id, onDone }: { readonly id: string; readonly onDone: () => void }) {
  const [store] = useState(() =>
    createBitStore<CancelFormValues>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(cancelFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Encerrar plano"
      onSubmit={async (values) => {
        try {
          await api.request(`/admin/subscriptions/${id}/cancel`, affectedIdSchema, {
            method: 'POST',
            body: values,
          });
          onDone();
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['reason'] });
        }
      }}
      submitLabel="Encerrar plano"
      pendingLabel="Encerrando…"
    >
      <TextareaField name="reason" label="Motivo do encerramento" rows={2} maxLength={300} />
    </Form>
  );
}
