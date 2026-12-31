import {
  businessLogoSchema,
  managedBusinessSchema,
  businessPlanName,
  myPlanSchema,
} from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { BackButton } from '../../components/BackBar';
import { Button } from '../../components/Button';
import { PhotoButton } from '../../components/form/PhotoButton';
import { Heading } from '../../components/Heading';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { PlanBadge } from '../../components/PlanBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { useRouter } from '../../lib/router';
import { theme } from '../../lib/theme';
import { ProBar } from '../pro/ProBar';

const GROUPS = [
  [
    'Cadastro',
    [
      ['Dados do negócio', '/business-data/[businessId]', 'create-outline'],
      ['Serviços que você orça', '/business-services/[businessId]', 'construct-outline'],
      ['O que o cliente pode fazer', '/business-tools/[businessId]', 'options-outline'],
      ['Capa e galeria', '/photos/[businessId]', 'images-outline'],
      ['Onde você atende', '/location/[businessId]', 'location-outline'],
    ],
  ],
  [
    'Atendimento',
    [
      ['Horários de atendimento', '/hours/[businessId]', 'time-outline'],
      ['Folgas e extras', '/blocks/[businessId]', 'ban-outline'],
      ['Equipe', '/staff/[businessId]', 'people-outline'],
    ],
  ],
  [
    'Pedidos',
    [
      ['Propostas', '/opportunities/[businessId]', 'megaphone-outline'],
      ['Categorias que você recebe', '/lead-categories/[businessId]', 'options-outline'],
      ['Pedidos de orçamento', '/business-requests/[businessId]', 'chatbubbles-outline'],
      ['Pedidos', '/business-orders/[businessId]', 'bag-outline'],
    ],
  ],
] as const;

/** Configurações do negócio: a logo e a troca de negócio no alto; cada cadastro abre sua tela. */
export function BusinessManageScreen({
  businessId,
  tab = false,
  level,
  footer,
}: {
  readonly businessId: string;
  /** Aba Negócio do profissional: título próprio com o sino. */
  readonly tab?: boolean;
  /** Nível de quem atende, logo abaixo da identificação. */
  readonly level?: ReactNode;
  readonly footer?: ReactNode;
}) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const { resource, reload } = useResource(`business:${businessId}`, async () => {
    const [business, logo] = await Promise.all([
      api.request(`${base}/management`, managedBusinessSchema),
      api.request(`${base}/logo`, businessLogoSchema).then(
        (value) => value.url,
        () => null,
      ),
    ]);
    return { business, logo };
  });
  const plan = useResource('my-plan', () =>
    api.request('/me/plan', myPlanSchema).catch(() => null),
  );
  useFocusEffect(plan.reload);
  // Voltar de um cadastro mostra o que mudou.
  useFocusEffect(reload);
  const router = useRouter();
  return (
    <Screen>
      {/* Na aba o título fica fora do carregamento, para o sino não sumir. */}
      {tab ? <Heading title="Negócio" bell /> : null}
      {tab || resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="business"
        resource={resource}
        loading="Carregando o negócio…"
        onRetry={reload}
      >
        {({ business, logo }) => {
          const paid =
            plan.resource.status === 'ready' && plan.resource.data
              ? businessPlanName(plan.resource.data, business.name)
              : null;
          return (
            <View style={{ gap: theme.space[5] }}>
              {tab ? null : <Heading back title={business.name} />}
              <View style={styles.identity}>
                <View>
                  <Avatar name={business.name} uri={logo} size={112} />
                  <PhotoButton
                    label="Trocar logo ou foto"
                    target={{ purpose: 'business_logo', contextId: business.id }}
                    attach={async (mediaId) => {
                      await api.request(`${base}/logo`, businessLogoSchema, {
                        method: 'PUT',
                        body: { mediaId },
                      });
                      reload();
                    }}
                  />
                </View>
                {paid ? <PlanBadge name={paid} /> : null}
                {tab ? (
                  <ProBar
                    businessId={business.id}
                    name={business.name}
                    target="/pro/[businessId]/business"
                    avatar={false}
                  />
                ) : null}
                <Button
                  label="Ver como o cliente vê"
                  variant="secondary"
                  compact
                  onPress={() => {
                    router.push({ pathname: '/profiles/[slug]', params: { slug: business.slug } });
                  }}
                />
              </View>
              {level}
              {business.moderationStatus !== 'approved' ? (
                <Notice tone="info" title="Este negócio não aparece na busca">
                  O cadastro ainda não está aprovado.
                </Notice>
              ) : null}
              {GROUPS.map(([title, links]) => (
                <Section key={title} title={title}>
                  <ListGroup>
                    {links.map(([label, pathname, icon]) => (
                      <ListRow
                        key={pathname}
                        title={label}
                        icon={icon}
                        onPress={() => {
                          router.push({ pathname, params: { businessId: business.id } });
                        }}
                      />
                    ))}
                  </ListGroup>
                </Section>
              ))}
              {footer}
            </View>
          );
        }}
      </ResourceView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: theme.space[3] },
});
