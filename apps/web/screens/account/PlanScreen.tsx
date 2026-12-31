'use client';

import {
  type AccountType,
  affectedIdSchema,
  checkoutRequestSchema,
  checkoutResponseSchema,
  type ManagedBusinessSummary,
  type MyPlan,
  type PlanOffer,
} from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { ActionButton } from '../../components/ActionButton';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { StatusPill } from '../../components/StatusPill';
import { api } from '../../lib/api/client';
import { ApiRequestError } from '../../lib/api/errors';
import { toast } from '../../lib/toast';
import { formatBrl } from './plan-forms';
import { type Billing, formatDay, planStatus, validity } from './plan-status';
import { dangerButton } from '../../components/danger-class';
import { cn } from '../../lib/cn';

const PERKS: Record<PlanOffer['code'], readonly string[]> = {
  customer_pro: [
    'Recarga de 3 créditos por mês para pedidos de orçamento, somados à entrada mensal gratuita (o saldo máximo continua sendo 5).',
    'Selo “Cliente Pro” no seu perfil. O selo mostra o plano ativo; não é verificação nem garantia de pagamento.',
  ],
  professional_plus: [
    'Um negócio, com todas as vantagens abaixo.',
    'Mais fotos e itens no perfil e no catálogo do negócio.',
    'Pedidos abertos chegam ao seu negócio 6 horas antes dos demais.',
    'Destaque na listagem e peso extra na busca depois dos filtros, sem garantia de topo.',
    'Recarga de 3 créditos por mês, para quem administra o negócio.',
  ],
  professional_multi: [
    'Cadastre até 3 negócios, todos com as vantagens do Profissional Plus.',
    'Uma única assinatura cobre os três.',
    'Recarga de 3 créditos por mês, para quem administra os negócios.',
  ],
};

const failure = (cause: unknown) =>
  cause instanceof ApiRequestError ? cause.message : 'Não foi possível concluir agora.';

export function PlanScreen({
  accountType,
  offers,
  plan,
  businesses,
  justPaid,
}: {
  /** Cada conta vê só o plano dela (ADR 0026). */
  readonly accountType: AccountType;
  readonly offers: readonly PlanOffer[];
  readonly plan: MyPlan | null;
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly justPaid: boolean;
}) {
  const mine = offers.filter((item) => item.audience === accountType);
  const hasPlan = Boolean(plan?.customerPro) || (plan?.professional.length ?? 0) > 0;
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back="/account"
        title="Planos e assinatura"
        info="O essencial é gratuito. O plano pago é opcional e renova todo mês até você cancelar."
      />
      {justPaid && !hasPlan ? (
        <Notice tone="info" role="status" title="Estamos confirmando o pagamento">
          Isso pode levar alguns minutos. Atualize esta página para ver o plano ativo.
        </Notice>
      ) : null}
      {mine.length > 0 ? <Offer offers={mine} plan={plan} businesses={businesses} /> : null}
      <p className="text-sm text-ink-secondary">
        O pagamento é feito na página segura da AbacatePay, por cartão ou PIX Automático. A Bora
        Marca não recebe nem guarda dados do seu cartão.
      </p>
    </div>
  );
}

function Offer({
  offers,
  plan,
  businesses,
}: {
  readonly offers: readonly PlanOffer[];
  readonly plan: MyPlan | null;
  readonly businesses: readonly ManagedBusinessSummary[];
}) {
  const [first] = offers;
  const professional = first?.audience === 'professional';
  const customer = plan?.customerPro ?? null;
  const multi = plan?.professional.find((entry) => entry.planCode === 'professional_multi') ?? null;
  // O plano de um negócio que não veio na lista continua visível.
  const rows = [
    ...businesses.map((business) => ({
      name: business.name,
      slug: business.slug,
      item: plan?.professional.find((entry) => entry.businessName === business.name) ?? null,
    })),
    ...(plan?.professional ?? [])
      .filter((entry) => !businesses.some((business) => business.name === entry.businessName))
      .map((entry) => ({ name: entry.businessName, slug: null, item: entry })),
  ];
  return (
    <>
      {offers.map((offer) => (
        <section
          key={offer.code}
          aria-label={offer.name}
          className="flex flex-col gap-4 rounded-lg border border-border-subtle bg-raised p-5"
        >
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-brand text-xl font-semibold text-ink">{offer.name}</h2>
            {!professional && plan ? <StatusPill {...planStatus(customer)} /> : null}
          </header>
          <p className="text-ink">
            {offer.amountMinor === null ? (
              'Preço ainda não definido'
            ) : (
              <span className="font-brand text-2xl font-bold">
                {formatBrl(offer.amountMinor)} por mês
              </span>
            )}
          </p>
          <ul className="flex flex-col gap-2 text-ink">
            {PERKS[offer.code].map((perk) => (
              <li key={perk} className="flex gap-2">
                <span aria-hidden="true" className="font-bold text-success">
                  ✓
                </span>
                {perk}
              </li>
            ))}
          </ul>
          {professional ? null : (
            <Subscription offer={offer} item={customer} businessSlug={null} label="Assinar" />
          )}
        </section>
      ))}
      {professional ? (
        <section aria-labelledby="plan-businesses" className="flex flex-col gap-3">
          <h2 id="plan-businesses" className="font-brand text-lg font-semibold text-ink">
            Seus negócios
          </h2>
          {rows.length === 0 ? (
            <p className="text-ink-secondary">Para assinar, você precisa administrar um negócio.</p>
          ) : null}
          <ul className="flex flex-col gap-3">
            {rows.map((row) => (
              <li
                key={row.name}
                className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="min-w-0 break-words text-ink">{row.name}</strong>
                  {plan ? <StatusPill {...planStatus(row.item ?? multi)} /> : null}
                </div>
                {!row.item && multi ? (
                  <p className="text-sm text-ink-secondary">Incluído no Profissional Plus 3.</p>
                ) : row.item ? (
                  <Subscription
                    offer={first}
                    item={row.item}
                    businessSlug={row.slug}
                    label={row.name}
                  />
                ) : (
                  offers.map((offer) => (
                    <Subscription
                      key={offer.code}
                      offer={offer}
                      item={null}
                      businessSlug={row.slug}
                      label={`Assinar ${offer.name} para ${row.name}`}
                    />
                  ))
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** Validade e o botão de cada situação: assinar, ou cancelar a renovação. */
function Subscription({
  offer,
  item,
  businessSlug,
  label,
}: {
  readonly offer: PlanOffer;
  readonly item: Billing | null;
  readonly businessSlug: string | null;
  readonly label: string;
}): ReactNode {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function subscribe() {
    setPending(true);
    try {
      const body = checkoutRequestSchema.parse({ planCode: offer.code, businessSlug });
      const { url } = await api.request('/billing/checkout', checkoutResponseSchema, {
        method: 'POST',
        body,
      });
      window.location.assign(url);
    } catch (cause) {
      toast.error(failure(cause));
      setPending(false);
    }
  }

  async function cancel(id: string) {
    setPending(true);
    try {
      await api.request(`/billing/subscriptions/${id}/cancel`, affectedIdSchema, {
        method: 'POST',
      });
      toast.success('Assinatura cancelada');
      router.refresh();
    } catch (cause) {
      toast.error(failure(cause));
    } finally {
      setPending(false);
    }
  }

  if (!item) {
    const sellable = offer.amountMinor !== null && (offer.audience === 'customer' || businessSlug);
    return sellable ? (
      <ActionButton
        aria-label={label}
        disabled={pending}
        onClick={subscribe}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink disabled:opacity-60"
      >
        {pending
          ? 'Abrindo o pagamento…'
          : offer.audience === 'professional'
            ? `Assinar ${offer.name}`
            : 'Assinar'}
      </ActionButton>
    ) : null;
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-ink-secondary">{validity(item)}</p>
      {item.paymentFailed ? (
        <Notice tone="warning" title="A última cobrança não foi aprovada">
          Seu plano segue ativo até {formatDay(item.endsAt)}. A AbacatePay tenta cobrar de novo;
          confira o meio de pagamento.
        </Notice>
      ) : null}
      {item.billed && !item.cancelRequested ? (
        <ActionButton
          disabled={pending}
          onClick={() => cancel(item.subscriptionId)}
          className={cn(dangerButton, 'w-fit text-sm')}
        >
          {pending ? 'Cancelando…' : 'Cancelar renovação'}
        </ActionButton>
      ) : null}
    </div>
  );
}
