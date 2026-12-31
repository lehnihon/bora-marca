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
import { useRef, useState } from 'react';

import {
  CheckboxField,
  Form,
  formMasks,
  PhoneField,
  TextareaField,
  TextField,
} from '../../components/form';
import { FormCard } from '../../components/FormCard';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  businessFormFields,
  businessFormSchema,
  type BusinessFormValues,
  businessPathMap,
  toBusinessFormValues,
  toUpdateBusinessRequest,
} from './business-form';

/** Qual parte do cadastro a tela edita; o envio leva o negócio inteiro. */
export type BusinessPart = 'data' | 'services';

export function BusinessFormScreen({
  businessId,
  part,
}: {
  readonly businessId: string;
  readonly part: BusinessPart;
}) {
  const { resource, reload } = useResource(`business-${part}:${businessId}`, async () => {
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
      <Heading
        back
        title={part === 'data' ? 'Dados do negócio' : 'Serviços que você orça'}
        info={
          part === 'data'
            ? 'O que aparece no seu perfil e na busca.'
            : 'Seu negócio aparece na busca por estes serviços.'
        }
      />
      <ResourceView
        shape="business"
        resource={resource}
        loading="Carregando o negócio…"
        onRetry={reload}
      >
        {(data) => <Fields {...data} part={part} />}
      </ResourceView>
    </Screen>
  );
}

function Fields({
  business,
  categories,
  part,
}: {
  readonly business: ManagedBusiness;
  readonly categories: readonly ServiceCategory[];
  readonly part: BusinessPart;
}) {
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
      submitLabel={part === 'data' ? 'Salvar dados' : 'Salvar serviços'}
      pendingLabel="Salvando…"
    >
      {part === 'data' ? (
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
      ) : (
        <FormCard title="Escolha até 10">
          {options.map((option) => (
            <CheckboxField
              key={option.value}
              name={`categories.${option.value}`}
              label={option.label}
            />
          ))}
        </FormCard>
      )}
    </Form>
  );
}
