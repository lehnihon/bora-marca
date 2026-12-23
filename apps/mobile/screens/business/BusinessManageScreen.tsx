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
import { useRouter } from 'expo-router';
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

const LINKS = [
  ['Logo e fotos', '/photos/[businessId]', 'images-outline'],
  ['Horários de atendimento', '/hours/[businessId]', 'time-outline'],
  ['Bloqueios na agenda', '/blocks/[businessId]', 'ban-outline'],
  ['Equipe', '/staff/[businessId]', 'people-outline'],
  ['Onde você atende', '/location/[businessId]', 'location-outline'],
  ['Promoções', '/manage-promotions/[businessId]', 'megaphone-outline'],
  ['Pedidos de orçamento', '/business-requests/[businessId]', 'chatbubbles-outline'],
  ['Pedidos', '/business-orders/[businessId]', 'bag-outline'],
] as const;

export function BusinessManageScreen({
  businessId,
  header,
  footer,
}: {
  readonly businessId: string;
  readonly header?: (name: string) => ReactNode;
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
      <ResourceView resource={resource} loading="Carregando o negócio…" onRetry={reload}>
        {(data) => (
          <View style={{ gap: theme.space[5] }}>
            {header?.(data.business.name)}
            <Manage {...data} />
            {footer}
          </View>
        )}
      </ResourceView>
    </Screen>
  );
}

function Manage({
  business,
  categories,
}: {
  readonly business: ManagedBusiness;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const options = categoryOptions(categories);
  const slugs = options.map((option) => option.value);
  const version = useRef(business.version);
  const [saved, setSaved] = useState(false);
  const [store] = useState(() =>
    createBitStore<BusinessFormValues>({
      initialValues: toBusinessFormValues(business, slugs),
      fields: { phone: { mask: formMasks.phone } },
      validation: { resolver: zodResolver(businessFormSchema) },
    }),
  );

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        title={business.name}
        lead={`Dados que aparecem na busca em ${business.cityName}.`}
      />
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
      {saved ? <Notice tone="success" live="polite" title="Dados salvos" /> : null}
      <Form
        store={store}
        onSubmit={async (values) => {
          setSaved(false);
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
            setSaved(true);
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: businessFormFields, pathMap: businessPathMap });
          }
        }}
        submitLabel="Salvar negócio"
        pendingLabel="Salvando…"
      >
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
        <Text style={text.heading} accessibilityRole="header">
          Serviços que você orça
        </Text>
        <Text style={text.small}>Seu negócio aparece na busca por estes serviços.</Text>
        {options.map((option) => (
          <CheckboxField
            key={option.value}
            name={`categories.${option.value}`}
            label={option.label}
          />
        ))}
      </Form>
    </View>
  );
}
