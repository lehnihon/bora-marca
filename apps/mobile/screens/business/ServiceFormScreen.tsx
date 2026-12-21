import {
  type ManagedService,
  managedServiceSchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
  serviceInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import {
  CheckboxField,
  Form,
  formMasks,
  NumberField,
  RadioGroupField,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { ItemPhotos } from './ItemPhotos';
import { PriceFields } from './PriceFields';
import { RemoveItem } from './RemoveItem';
import {
  serviceFormFields,
  serviceFormSchema,
  type ServiceFormValues,
  servicePathMap,
  toServiceFormValues,
  toServiceInput,
} from './service-form';

/** `serviceId` igual a `new`: cadastro. */
export function ServiceFormScreen({
  businessId,
  serviceId,
}: {
  readonly businessId: string;
  readonly serviceId: string;
}) {
  const path = `/businesses/${encodeURIComponent(businessId)}/services`;
  const { resource, reload } = useResource(`service:${businessId}:${serviceId}`, async () => {
    const [service, { items: categories }] = await Promise.all([
      serviceId === 'new'
        ? Promise.resolve(null)
        : api.request(`${path}/${encodeURIComponent(serviceId)}`, managedServiceSchema),
      api.requestPage(`/categories?limit=${String(PAGE_LIMIT_MAX)}`, serviceCategorySchema),
    ]);
    return { service, categories };
  });
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o serviço…" onRetry={reload}>
        {(data) => (
          <>
            <ServiceForm path={path} {...data} />
            {data.service ? (
              <ItemPhotos
                kind="service"
                businessId={businessId}
                itemPath={`${path}/${data.service.id}`}
              />
            ) : null}
          </>
        )}
      </ResourceView>
    </Screen>
  );
}

function ServiceForm({
  path,
  service,
  categories,
}: {
  readonly path: string;
  readonly service: ManagedService | null;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<ServiceFormValues>({
      initialValues: toServiceFormValues(service),
      fields: {
        priceMin: { mask: formMasks.money },
        priceMax: { mask: formMasks.money },
        durationMinutes: { mask: formMasks.integer },
      },
      validation: { resolver: zodResolver(serviceFormSchema) },
    }),
  );

  return (
    <>
      <Heading title={service ? service.name : 'Novo serviço'} />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = serviceInputSchema.safeParse(toServiceInput(values));
          if (!body.success) {
            return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
          }
          try {
            await api.request(service ? `${path}/${service.id}` : path, managedServiceSchema, {
              method: service ? 'PUT' : 'POST',
              body: body.data,
            });
            router.back();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: serviceFormFields, pathMap: servicePathMap });
          }
        }}
        submitLabel="Salvar serviço"
        pendingLabel="Salvando…"
      >
        <TextField name="name" label="Nome do serviço" />
        <TextareaField name="description" label="Descrição" optional maxLength={600} />
        <SelectField name="categorySlug" label="Categoria" options={categoryOptions(categories)} />
        <RadioGroupField
          name="bookingMode"
          label="Como o cliente contrata"
          options={[
            { value: 'on_demand', label: 'Pede um orçamento' },
            { value: 'scheduled', label: 'Marca um horário' },
          ]}
        />
        <SelectField
          name="fulfillmentMode"
          label="Onde o serviço é feito"
          options={[
            { value: 'at_customer', label: 'No endereço do cliente' },
            { value: 'at_business', label: 'No meu estabelecimento' },
            { value: 'online', label: 'Online' },
          ]}
        />
        <PriceFields />
        <NumberField
          name="durationMinutes"
          label="Duração em minutos"
          optional
          description="Obrigatória quando o cliente marca um horário."
        />
        <CheckboxField
          name="published"
          label="Mostrar na busca"
          description="Desmarcado, o serviço fica salvo como rascunho."
        />
      </Form>
      {service ? (
        <RemoveItem
          name={service.name}
          label="Remover serviço"
          onRemove={async () => {
            await api.request(`${path}/${service.id}`, managedServiceSchema, { method: 'DELETE' });
            router.back();
          }}
        />
      ) : null}
    </>
  );
}
