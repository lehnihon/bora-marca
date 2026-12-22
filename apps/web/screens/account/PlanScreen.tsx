'use client';

import {
  checkoutRequestSchema,
  checkoutResponseSchema,
  affectedIdSchema,
  type ManagedBusinessSummary,
  type MyPlan,
  type PlanOffer,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Form, SelectField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { ApiRequestError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { type CheckoutFormValues, checkoutFormSchema, formatBrl } from './plan-forms';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

const PERKS: Record<PlanOffer['code'], readonly string[]> = {
  customer_pro: [
    'Recarga de 3 créditos por mês para pedidos de orçamento (o saldo máximo continua sendo 5).',
    'Selo “Cliente Pro” no seu perfil. O selo mostra o plano ativo; não é verificação nem garantia de pagamento.',
  ],
  professional_plus: [
    'Mais fotos e itens no perfil e no catálogo do negócio.',
    'Pedidos abertos chegam ao seu negócio 6 horas antes dos demais.',
    'Peso extra na busca depois dos filtros, sem garantia de aparecer no topo.',
    'Recarga de 3 créditos por mês, para quem administra o negócio.',
  ],
};

export function PlanScreen({
  offers,
  plan,
  businesses,
  justPaid,
}: {
  readonly offers: readonly PlanOffer[];
  readonly plan: MyPlan | null;
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly justPaid: boolean;
}) {
  const hasPlan = Boolean(plan?.customerPro) || (plan?.professional.length ?? 0) > 0;
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeading
        title="Planos"
        lead="O essencial é gratuito. Os planos pagos são opcionais e renovam todo mês até você cancelar."
      />
      {justPaid && !hasPlan ? (
        <Notice tone="info" role="status" title="Estamos confirmando o pagamento">
          Isso pode levar alguns minutos. Atualize esta página para ver o plano ativo.
        </Notice>
      ) : null}
      {plan ? <Current plan={plan} /> : null}
      <ul className="flex flex-col gap-8">
        {offers.map((offer) => (
          <li key={offer.code} className="flex flex-col gap-3 border-t border-border-subtle pt-6">
            <h2 className="text-xl font-semibold text-ink">{offer.name}</h2>
            <p className="text-lg font-semibold">
              {offer.amountMinor === null
                ? 'Preço ainda não definido'
                : `${formatBrl(offer.amountMinor)} por mês`}
            </p>
            <ul className="list-disc pl-5 text-ink-secondary">
              {PERKS[offer.code].map((perk) => (
                <li key={perk}>{perk}</li>
              ))}
            </ul>
            {offer.amountMinor === null ? null : (
              <Subscribe offer={offer} businesses={businesses} plan={plan} />
            )}
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink-secondary">
        O pagamento é feito na página segura da AbacatePay, por cartão ou PIX Automático. A Bora
        Marca não recebe nem guarda dados do seu cartão.
      </p>
    </div>
  );
}

function Current({ plan }: { readonly plan: MyPlan }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const items = [
    ...(plan.customerPro ? [{ key: 'Cliente Pro', ...plan.customerPro }] : []),
    ...plan.professional.map((item) => ({
      key: `Profissional Plus de ${item.businessName}`,
      ...item,
    })),
  ];
  if (items.length === 0) return null;

  async function cancel(id: string) {
    setError(null);
    setPending(id);
    try {
      await api.request(`/billing/subscriptions/${id}/cancel`, affectedIdSchema, {
        method: 'POST',
      });
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiRequestError ? cause.message : 'Não foi possível cancelar agora.',
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="current-plans" className="flex flex-col gap-3">
      <h2 id="current-plans" className="text-xl font-semibold text-ink">
        Seus planos
      </h2>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => (
          <li key={item.subscriptionId} className="flex flex-col gap-2 py-3">
            <strong className="text-ink">{item.key}</strong>
            <span>
              {item.cancelRequested
                ? `Não renova. Vale até ${day.format(new Date(item.endsAt))}.`
                : `Vale até ${day.format(new Date(item.endsAt))}${item.billed ? ' e renova sozinho' : ''}.`}
            </span>
            {item.paymentFailed ? (
              <Notice tone="warning" title="A última cobrança não foi aprovada">
                Seu plano segue ativo até {day.format(new Date(item.endsAt))}. A AbacatePay tenta
                cobrar de novo; confira o meio de pagamento.
              </Notice>
            ) : null}
            {item.billed && !item.cancelRequested ? (
              <button
                type="button"
                disabled={pending === item.subscriptionId}
                className="min-h-11 w-fit text-brand-primary font-semibold"
                onClick={() => void cancel(item.subscriptionId)}
              >
                {pending === item.subscriptionId ? 'Cancelando…' : 'Cancelar renovação'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Subscribe({
  offer,
  businesses,
  plan,
}: {
  readonly offer: PlanOffer;
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly plan: MyPlan | null;
}) {
  const professional = offer.code === 'professional_plus';
  const taken = professional
    ? new Set(plan?.professional.map((item) => item.businessName))
    : new Set<string>();
  const options = businesses
    .filter((business) => !taken.has(business.name))
    .map((business) => ({ value: business.slug, label: business.name }));
  const [store] = useState(() =>
    createBitStore<CheckoutFormValues>({
      initialValues: { businessSlug: '' },
      validation: { resolver: zodResolver(checkoutFormSchema(professional)) },
    }),
  );
  if (!professional && plan?.customerPro) return null;
  if (professional && options.length === 0) {
    return (
      <p className="text-ink-secondary">
        {businesses.length === 0
          ? 'Para assinar, você precisa administrar um negócio.'
          : 'Todos os seus negócios já têm este plano.'}
      </p>
    );
  }
  return (
    <Form
      store={store}
      aria-label={`Assinar ${offer.name}`}
      submitLabel="Assinar"
      pendingLabel="Abrindo o pagamento…"
      onSubmit={async (values) => {
        try {
          const body = checkoutRequestSchema.safeParse({
            planCode: offer.code,
            businessSlug: professional ? values.businessSlug || null : null,
          });
          if (!body.success)
            return { fieldErrors: {}, summary: ['Revise o pedido de assinatura.'] };
          const { url } = await api.request('/billing/checkout', checkoutResponseSchema, {
            method: 'POST',
            body: body.data,
          });
          window.location.assign(url);
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['businessSlug'] });
        }
      }}
    >
      {professional ? <SelectField name="businessSlug" label="Negócio" options={options} /> : null}
    </Form>
  );
}
