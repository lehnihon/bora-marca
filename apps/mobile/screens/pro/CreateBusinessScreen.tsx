import {
  type BusinessSuggestions,
  businessSuggestionsSchema,
  citySchema,
  managedBusinessSchema,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import {
  CheckboxField,
  Form,
  formMasks,
  PhoneField,
  SelectField,
  TextField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { saveDefaultBusiness } from '../../lib/default-business';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { theme } from '../../lib/theme';
import {
  createBusinessFields,
  createBusinessFormSchema,
  type CreateBusinessFormValues,
  createBusinessPathMap,
  toCreateBusinessRequest,
} from './create-business-form';
import { Suggestions } from './Suggestions';
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';
import { FormCard } from '../../components/FormCard';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

async function loadDirectory() {
  const [{ items: cities }, { items: categories }] = await Promise.all([
    api.requestPage(`/cities${all}`, citySchema),
    api.requestPage(`/categories${all}`, serviceCategorySchema),
  ]);
  const city = cities[0];
  if (!city) return null;
  const { items: neighborhoods } = await api.requestPage(
    `/cities/${city.slug}/neighborhoods${all}`,
    neighborhoodSchema,
  );
  return { city, categories, neighborhoods };
}

/** Perfil do zero; só aparece para clientes depois de aprovado. */
export function CreateBusinessScreen() {
  const { resource, reload } = useResource('create-business', loadDirectory);
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView shape="form" resource={resource} loading="Carregando…" onRetry={reload}>
        {(directory) =>
          directory ? (
            <CreateForm {...directory} />
          ) : (
            <>
              <BackButton />
              <Notice tone="info" title="Ainda não há cidade ativa">
                O cadastro abre quando a primeira cidade for ativada.
              </Notice>
            </>
          )
        }
      </ResourceView>
    </Screen>
  );
}

function CreateForm({
  city,
  categories,
  neighborhoods,
}: {
  readonly city: { slug: string; name: string };
  readonly categories: readonly ServiceCategory[];
  readonly neighborhoods: readonly { slug: string; name: string }[];
}) {
  const router = useRouter();
  const options = categoryOptions(categories);
  const [similar, setSimilar] = useState<BusinessSuggestions['items']>([]);
  // Quem já viu os parecidos e insiste no mesmo nome quer mesmo um perfil novo.
  const checked = useRef<string | null>(null);
  const [store] = useState(() =>
    createBitStore<CreateBusinessFormValues>({
      initialValues: {
        name: '',
        neighborhood: '',
        phone: '',
        categories: Object.fromEntries(options.map((option) => [option.value, false])),
      },
      fields: { phone: { mask: formMasks.phone } },
      validation: { resolver: zodResolver(createBusinessFormSchema) },
    }),
  );

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        back
        title="Criar meu perfil"
        lead={`Em ${city.name}. Ele aparece para clientes depois que a gente conferir.`}
      />
      {similar.length > 0 ? (
        <Suggestions
          title="Seu negócio já está na lista?"
          items={similar}
          note="Se for um deles, abra e toque em “É o meu negócio”. Se não for, envie de novo."
        />
      ) : null}
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = toCreateBusinessRequest(values, city.slug);
          try {
            if (body.name.length >= 3 && checked.current !== body.name) {
              const query = `name=${encodeURIComponent(body.name)}&citySlug=${city.slug}`;
              const found = await api.request(
                `/me/business-suggestions?${query}`,
                businessSuggestionsSchema,
              );
              checked.current = body.name;
              setSimilar(found.items);
              if (found.items.length > 0) return undefined;
            }
            const created = await api.request('/me/businesses', managedBusinessSchema, {
              method: 'POST',
              body,
            });
            await saveDefaultBusiness(created.id);
            // Segue para marcar o endereço no mapa.
            router.replace({
              pathname: '/location/[businessId]',
              params: { businessId: created.id },
            });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: createBusinessFields,
              pathMap: createBusinessPathMap,
            });
          }
        }}
        successMessage="Perfil enviado para aprovação"
        submitLabel="Enviar para aprovação"
        pendingLabel="Enviando…"
      >
        <FormCard title="O negócio">
          <TextField name="name" label="Nome do negócio" />
          <SelectField
            name="neighborhood"
            label="Bairro"
            options={neighborhoods.map((item) => ({ value: item.slug, label: item.name }))}
          />
          <PhoneField
            name="phone"
            label="Telefone comercial"
            description="Com DDD. É o número do botão WhatsApp no seu perfil."
          />
        </FormCard>
        <FormCard title="Serviços que você faz">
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
