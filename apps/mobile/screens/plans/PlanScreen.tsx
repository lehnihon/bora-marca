import {
  affectedIdSchema,
  checkoutRequestSchema,
  checkoutResponseSchema,
  managedBusinessSummarySchema,
  myPlanSchema,
  PAGE_LIMIT_MAX,
  planOfferSchema,
  type ManagedBusinessSummary,
  type MyPlan,
  type PlanOffer,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Form, SelectField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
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

interface PlanData {
  readonly offers: PlanOffer[];
  readonly plan: MyPlan;
  readonly businesses: ManagedBusinessSummary[];
}

async function load(): Promise<PlanData> {
  const [offers, plan, businesses] = await Promise.all([
    api.request('/billing/plans', z.array(planOfferSchema)),
    api.request('/me/plan', myPlanSchema),
    api
      .requestPage(`/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`, managedBusinessSummarySchema)
      .then((page) => page.items)
      .catch(() => [] as ManagedBusinessSummary[]),
  ]);
  return { offers, plan, businesses };
}

export function PlanScreen() {
  const { resource, reload } = useResource('plans', load);
  // Voltar do pagamento no navegador mostra o plano já confirmado.
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading title="Planos" />
      <Text style={text.body}>
        O essencial é gratuito. Os planos pagos são opcionais e renovam todo mês até você cancelar.
      </Text>
      <ResourceView resource={resource} loading="Carregando os planos…" onRetry={reload}>
        {(data) => <Plans data={data} reload={reload} />}
      </ResourceView>
      <Text style={text.small}>
        O pagamento é feito na página segura da AbacatePay, por cartão ou PIX Automático. A Bora
        Marca não recebe nem guarda dados do seu cartão.
      </Text>
    </Screen>
  );
}

function Plans({ data, reload }: { readonly data: PlanData; readonly reload: () => void }) {
  const { offers, plan, businesses } = data;
  return (
    <View style={{ gap: theme.space[6] }}>
      <Current plan={plan} reload={reload} />
      {offers.map((offer) => (
        <View key={offer.code} style={{ gap: theme.space[2] }}>
          <Text style={text.heading} accessibilityRole="header">
            {offer.name}
          </Text>
          <Text style={text.body}>
            {offer.amountMinor === null
              ? 'Preço ainda não definido'
              : `${formatBrl(offer.amountMinor)} por mês`}
          </Text>
          {PERKS[offer.code].map((perk) => (
            <Text key={perk} style={text.small}>
              • {perk}
            </Text>
          ))}
          {offer.amountMinor === null ? null : (
            <Subscribe offer={offer} businesses={businesses} plan={plan} />
          )}
        </View>
      ))}
    </View>
  );
}

function Current({ plan, reload }: { readonly plan: MyPlan; readonly reload: () => void }) {
  const [error, setError] = useState<string | null>(null);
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
    try {
      await api.request(`/billing/subscriptions/${id}/cancel`, affectedIdSchema, {
        method: 'POST',
      });
      reload();
    } catch (cause) {
      setError(describeApiError(cause));
    }
  }

  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Seus planos
      </Text>
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
      {items.map((item) => (
        <View key={item.subscriptionId} style={{ gap: theme.space[2] }}>
          <Text style={text.body}>{item.key}</Text>
          <Text style={text.small}>
            {item.cancelRequested
              ? `Não renova. Vale até ${day.format(new Date(item.endsAt))}.`
              : `Vale até ${day.format(new Date(item.endsAt))}${item.billed ? ' e renova sozinho' : ''}.`}
          </Text>
          {item.paymentFailed ? (
            <Notice tone="warning" title="A última cobrança não foi aprovada">
              Seu plano segue ativo até {day.format(new Date(item.endsAt))}. A AbacatePay tenta
              cobrar de novo; confira o meio de pagamento.
            </Notice>
          ) : null}
          {item.billed && !item.cancelRequested ? (
            <Button
              label="Cancelar renovação"
              variant="secondary"
              hint={item.key}
              onPress={() => void cancel(item.subscriptionId)}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

function Subscribe({
  offer,
  businesses,
  plan,
}: {
  readonly offer: PlanOffer;
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly plan: MyPlan;
}) {
  const professional = offer.code === 'professional_plus';
  const taken = new Set(plan.professional.map((item) => item.businessName));
  const options = businesses
    .filter((business) => !taken.has(business.name))
    .map((business) => ({ value: business.slug, label: business.name }));
  const [store] = useState(() =>
    createBitStore<CheckoutFormValues>({
      initialValues: { businessSlug: '' },
      validation: { resolver: zodResolver(checkoutFormSchema(professional)) },
    }),
  );
  if (!professional && plan.customerPro) return null;
  if (professional && options.length === 0) {
    return (
      <Text style={text.small}>
        {businesses.length === 0
          ? 'Para assinar, você precisa administrar um negócio.'
          : 'Todos os seus negócios já têm este plano.'}
      </Text>
    );
  }
  return (
    <Form
      store={store}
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
          await Linking.openURL(url);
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
