'use client';

import {
  type ManagedService,
  managedServiceSchema,
  type ServiceCategory,
  serviceInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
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
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { BackLink } from './BackLink';
import { PriceFields } from './PriceFields';
import { CatalogPhotos } from './CatalogPhotos';
import { RemoveItem } from './RemoveItem';
import {
  serviceFormFields,
  serviceFormSchema,
  type ServiceFormValues,
  servicePathMap,
  toServiceFormValues,
  toServiceInput,
} from './service-form';

export function ServiceFormScreen({
  businessId,
  service,
  categories,
}: {
  readonly businessId: string;
  readonly service: ManagedService | null;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const listHref = `${routes.business}/${businessId}/services`;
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
  const path = `/businesses/${businessId}/services`;

  async function submit(values: ServiceFormValues) {
    const body = serviceInputSchema.safeParse(toServiceInput(values));
    if (!body.success) {
      return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
    }
    try {
      await api.request(service ? `${path}/${service.id}` : path, managedServiceSchema, {
        method: service ? 'PUT' : 'POST',
        body: body.data,
      });
      router.push(listHref);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: serviceFormFields, pathMap: servicePathMap });
    }
  }

  async function remove() {
    if (!service) return;
    await api.request(`${path}/${service.id}`, managedServiceSchema, { method: 'DELETE' });
    router.push(listHref);
    router.refresh();
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={listHref}>Voltar aos serviços</BackLink>
      <PageHeading id="service-title" title={service ? service.name : 'Novo serviço'} />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="service-title"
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
        <CatalogPhotos
          businessId={businessId}
          itemId={service.id}
          itemName={service.name}
          kind="service"
        />
      ) : null}
      {service ? (
        <RemoveItem name={service.name} label="Remover serviço" onRemove={remove} />
      ) : null}
    </div>
  );
}
