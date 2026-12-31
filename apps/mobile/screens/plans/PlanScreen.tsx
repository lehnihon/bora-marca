import {
  type AccountType,
  affectedIdSchema,
  checkoutRequestSchema,
  checkoutResponseSchema,
  managedBusinessSummarySchema,
  meResponseSchema,
  myPlanSchema,
  PAGE_LIMIT_MAX,
  planOfferSchema,
  type ManagedBusinessSummary,
  type MyPlan,
  type PlanOffer,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { StatusBadge } from '../../components/StatusBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { text, theme } from '../../lib/theme';
import { toast } from '../../lib/toast';
import { formatBrl } from './plan-forms';
import { type Billing, formatDay, planStatus, validity } from './plan-status';

const PERKS: Record<PlanOffer['code'], readonly string[]> = {
  customer_pro: [
    'Recarga de 3 créditos por mês para pedidos de propostas, somados à entrada mensal gratuita (o saldo máximo continua sendo 5).',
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

interface PlanData {
  readonly accountType: AccountType;
  readonly offers: PlanOffer[];
  readonly plan: MyPlan;
  readonly businesses: ManagedBusinessSummary[];
}

async function load(): Promise<PlanData> {
  const [me, offers, plan, businesses] = await Promise.all([
    api.request('/me', meResponseSchema),
    api.request('/billing/plans', z.array(planOfferSchema)),
    api.request('/me/plan', myPlanSchema),
    api
      .requestPage(`/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`, managedBusinessSummarySchema)
      .then((page) => page.items)
      .catch(() => [] as ManagedBusinessSummary[]),
  ]);
  return { accountType: me.accountType, offers, plan, businesses };
}

export function PlanScreen() {
  const { resource, reload } = useResource('plans', load);
  // Voltar do pagamento no navegador mostra o plano já confirmado.
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading
        back
        title="Planos e assinatura"
        info="O essencial é gratuito. O plano pago é opcional e renova todo mês até você cancelar."
      />
      <ResourceView
        shape="plans"
        resource={resource}
        loading="Carregando os planos…"
        onRetry={reload}
      >
        {(data) => <Offer data={data} reload={reload} />}
      </ResourceView>
      <Text style={text.small}>
        O pagamento é feito na página segura da AbacatePay, por cartão ou PIX Automático. A Bora
        Marca não recebe nem guarda dados do seu cartão.
      </Text>
    </Screen>
  );
}

function Offer({ data, reload }: { readonly data: PlanData; readonly reload: () => void }) {
  const { accountType, offers, plan, businesses } = data;
  // Cada conta vê só o plano dela (ADR 0026).
  const mine = offers.filter((item) => item.audience === accountType);
  const professional = accountType === 'professional';
  const [first] = mine;
  if (!first) return null;
  const multi = plan.professional.find((entry) => entry.planCode === 'professional_multi') ?? null;
  // O plano de um negócio que não veio na lista continua visível.
  const rows = [
    ...businesses.map((business) => ({
      name: business.name,
      slug: business.slug,
      item: plan.professional.find((entry) => entry.businessName === business.name) ?? null,
    })),
    ...plan.professional
      .filter((entry) => !businesses.some((business) => business.name === entry.businessName))
      .map((entry) => ({ name: entry.businessName, slug: null, item: entry })),
  ];
  return (
    <View style={{ gap: theme.space[5] }}>
      {mine.map((offer) => (
        <Card key={offer.code}>
          <Text style={text.heading} accessibilityRole="header">
            {offer.name}
          </Text>
          {professional ? null : <StatusBadge {...planStatus(plan.customerPro)} />}
          <Text style={offer.amountMinor === null ? text.body : text.title}>
            {offer.amountMinor === null
              ? 'Preço ainda não definido'
              : `${formatBrl(offer.amountMinor)} por mês`}
          </Text>
          {PERKS[offer.code].map((perk) => (
            <View key={perk} style={styles.perk}>
              <Icon name="checkmark" size={18} color={theme.color.success} />
              <Text style={[text.body, styles.grow]}>{perk}</Text>
            </View>
          ))}
          {professional ? null : (
            <Subscription
              offer={offer}
              item={plan.customerPro}
              businessSlug={null}
              label="Assinar"
              reload={reload}
            />
          )}
        </Card>
      ))}
      {professional ? (
        <Section title="Seus negócios">
          {rows.length === 0 ? (
            <Text style={text.body}>Para assinar, você precisa administrar um negócio.</Text>
          ) : null}
          {rows.map((row) => (
            <Card key={row.name}>
              <Text style={text.label}>{row.name}</Text>
              <StatusBadge {...planStatus(row.item ?? multi)} />
              {!row.item && multi ? (
                <Text style={text.small}>Incluído no Profissional Plus 3.</Text>
              ) : row.item ? (
                <Subscription
                  offer={first}
                  item={row.item}
                  businessSlug={row.slug}
                  label={row.name}
                  reload={reload}
                />
              ) : (
                mine.map((offer) => (
                  <Subscription
                    key={offer.code}
                    offer={offer}
                    item={null}
                    businessSlug={row.slug}
                    label={`Assinar ${offer.name} para ${row.name}`}
                    reload={reload}
                  />
                ))
              )}
            </Card>
          ))}
        </Section>
      ) : null}
    </View>
  );
}

/** Validade e o botão de cada situação: assinar, ou cancelar a renovação. */
function Subscription({
  offer,
  item,
  businessSlug,
  label,
  reload,
}: {
  readonly offer: PlanOffer;
  readonly item: Billing | null;
  readonly businessSlug: string | null;
  readonly label: string;
  readonly reload: () => void;
}) {
  async function subscribe() {
    try {
      const body = checkoutRequestSchema.parse({ planCode: offer.code, businessSlug });
      const { url } = await api.request('/billing/checkout', checkoutResponseSchema, {
        method: 'POST',
        body,
      });
      await Linking.openURL(url);
    } catch (cause) {
      toast.error(describeApiError(cause));
    }
  }

  async function cancel(id: string) {
    try {
      await api.request(`/billing/subscriptions/${id}/cancel`, affectedIdSchema, {
        method: 'POST',
      });
      toast.success('Assinatura cancelada');
      reload();
    } catch (cause) {
      toast.error(describeApiError(cause));
    }
  }

  if (!item) {
    const sellable = offer.amountMinor !== null && (offer.audience === 'customer' || businessSlug);
    return sellable ? (
      <Button
        label={offer.audience === 'professional' ? `Assinar ${offer.name}` : 'Assinar'}
        accessibilityLabel={label}
        onPress={subscribe}
      />
    ) : null;
  }
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text style={text.small}>{validity(item)}</Text>
      {item.paymentFailed ? (
        <Notice tone="warning" title="A última cobrança não foi aprovada">
          Seu plano segue ativo até {formatDay(item.endsAt)}. A AbacatePay tenta cobrar de novo;
          confira o meio de pagamento.
        </Notice>
      ) : null}
      {item.billed && !item.cancelRequested ? (
        <Button
          label="Cancelar renovação"
          variant="danger"
          compact
          onPress={() => cancel(item.subscriptionId)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  perk: { flexDirection: 'row', gap: theme.space[2] },
  grow: { flex: 1 },
});
