import {
  type ManagedBusiness,
  managedBusinessSchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
  updateBusinessRequestSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { type ReactNode, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { ListRow } from '../../components/ListRow';
import { ListGroup } from '../../components/ListGroup';
import {
  CheckboxField,
  Form,
  formMasks,
  PhoneField,
  TextareaField,
  TextField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import {
  businessFormFields,
  businessFormSchema,
  type BusinessFormValues,
  businessPathMap,
  toBusinessFormValues,
  toUpdateBusinessRequest,
} from './business-form';
import { ToolsForm } from './ToolsForm';
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';
import { FormCard } from '../../components/FormCard';

const LINKS = [
  ['Logo e fotos', '/photos/[businessId]', 'images-outline'],
  ['Horários de atendimento', '/hours/[businessId]', 'time-outline'],
  ['Folgas e extras', '/blocks/[businessId]', 'ban-outline'],
  ['Equipe', '/staff/[businessId]', 'people-outline'],
  ['Onde você atende', '/location/[businessId]', 'location-outline'],
  ['Promoções', '/manage-promotions/[businessId]', 'megaphone-outline'],
  ['Pedidos de orçamento', '/business-requests/[businessId]', 'chatbubbles-outline'],
  ['Pedidos', '/business-orders/[businessId]', 'bag-outline'],
] as const;

export function BusinessManageScreen({
  businessId,
  header,
  tab = false,
  footer,
}: {
  readonly businessId: string;
  readonly header?: (name: string) => ReactNode;
  /** Aba Negócio do profissional: título próprio com o sino. */
  readonly tab?: boolean;
  readonly footer?: ReactNode;
}) {
  const { resource, reload } = useResource(`business:${businessId}`, async () => {
    const [business, { items: categories }] = await Promise.all([
      api.request(
        `/businesses/${encodeURIComponent(businessId)}/management`,
        managedBusinessSchema,
      ),
      api.requestPage(`/categories?limit=${String(PAGE_LIMIT_MAX)}`, serviceCategorySchema),
    ]);
    return { business, categories };
  });
  return (
    <Screen>
      {/* Na aba o título fica fora do carregamento, para o sino não sumir. */}
      {tab ? (
        <Heading
          title="Negócio"
          info={resource.status === 'ready' ? searchInfo(resource.data.business) : undefined}
          bell
        />
      ) : null}
      {tab || resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="business"
        resource={resource}
        loading="Carregando o negócio…"
        onRetry={reload}
      >
        {(data) => (
          <View style={{ gap: theme.space[5] }}>
            {header?.(data.business.name)}
            <Manage {...data} tab={tab} />
            {footer}
          </View>
        )}
      </ResourceView>
    </Screen>
  );
}

const searchInfo = (business: ManagedBusiness) =>
  `Dados que aparecem na busca em ${business.cityName}.`;

function Manage({
  business,
  categories,
  tab,
}: {
  readonly tab: boolean;
  readonly business: ManagedBusiness;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const options = categoryOptions(categories);
  const slugs = options.map((option) => option.value);
  const version = useRef(business.version);
  const [store] = useState(() =>
    createBitStore<BusinessFormValues>({
      initialValues: toBusinessFormValues(business, slugs),
      fields: { phone: { mask: formMasks.phone } },
      validation: { resolver: zodResolver(businessFormSchema) },
    }),
  );

  return (
    <View style={{ gap: theme.space[5] }}>
      {tab ? null : <Heading back title={business.name} info={searchInfo(business)} />}
      {business.moderationStatus !== 'approved' ? (
        <Notice tone="info" title="Este negócio não aparece na busca">
          O cadastro ainda não está aprovado.
        </Notice>
      ) : null}
      <ToolsForm businessId={business.id} initial={business.tools} />
      <Button
        label="Ver como o cliente vê"
        variant="secondary"
        onPress={() => {
          router.push({ pathname: '/profiles/[slug]', params: { slug: business.slug } });
        }}
      />
      <ListGroup>
        {LINKS.map(([label, pathname, icon]) => (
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
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = updateBusinessRequestSchema.safeParse(
            toUpdateBusinessRequest(values, version.current),
          );
          if (!body.success) return { fieldErrors: {}, summary: ['Revise os campos indicados.'] };
          try {
            const updated = await api.request(`/businesses/${business.id}`, managedBusinessSchema, {
              method: 'PATCH',
              body: body.data,
            });
            version.current = updated.version;
            store.write.setValues(toBusinessFormValues(updated, slugs), { rebase: true });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: businessFormFields, pathMap: businessPathMap });
          }
        }}
        successMessage="Dados salvos"
        submitLabel="Salvar negócio"
        pendingLabel="Salvando…"
      >
        <FormCard title="Dados do negócio">
          <TextField name="name" label="Nome do negócio" />
          <TextareaField
            name="description"
            label="Descrição"
            optional
            maxLength={600}
            description="O que você faz e onde atende, em poucas linhas."
          />
          <PhoneField
            name="phone"
            label="Telefone comercial"
            optional
            description="Com DDD. É o número do botão WhatsApp no seu perfil."
          />
        </FormCard>
        <FormCard title="Serviços que você orça">
          <Text style={text.small}>Seu negócio aparece na busca por estes serviços.</Text>
          {options.map((option) => (
            <CheckboxField
              key={option.value}
              name={`categories.${option.value}`}
              label={option.label}
            />
          ))}
        </FormCard>
      </Form>
    </View>
  );
}
