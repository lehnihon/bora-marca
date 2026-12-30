import {
  type ManagedItem,
  managedItemSchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
  itemInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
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
  itemFormFields,
  itemFormSchema,
  type ItemFormValues,
  itemPathMap,
  toItemFormValues,
  toItemInput,
} from './item-form';
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';
import { FormCard } from '../../components/FormCard';

/** `itemId` igual a `new`: cadastro. */
export function ItemFormScreen({
  businessId,
  itemId,
}: {
  readonly businessId: string;
  readonly itemId: string;
}) {
  const path = `/businesses/${encodeURIComponent(businessId)}/items`;
  const { resource, reload } = useResource(`item:${businessId}:${itemId}`, async () => {
    const [item, { items: categories }] = await Promise.all([
      itemId === 'new'
        ? Promise.resolve(null)
        : api.request(`${path}/${encodeURIComponent(itemId)}`, managedItemSchema),
      api.requestPage(`/categories?limit=${String(PAGE_LIMIT_MAX)}`, serviceCategorySchema),
    ]);
    return { item, categories };
  });
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView shape="form" resource={resource} loading="Carregando o item…" onRetry={reload}>
        {(data) => (
          <>
            <ItemForm path={path} {...data} />
            {data.item ? (
              <ItemPhotos businessId={businessId} itemPath={`${path}/${data.item.id}`} />
            ) : null}
          </>
        )}
      </ResourceView>
    </Screen>
  );
}

function ItemForm({
  path,
  item,
  categories,
}: {
  readonly path: string;
  readonly item: ManagedItem | null;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<ItemFormValues>({
      initialValues: toItemFormValues(item),
      fields: {
        priceMin: { mask: formMasks.money },
        priceMax: { mask: formMasks.money },
        durationMinutes: { mask: formMasks.integer },
      },
      validation: { resolver: zodResolver(itemFormSchema) },
    }),
  );

  return (
    <>
      <Heading back title={item ? item.name : 'Novo item'} />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = itemInputSchema.safeParse(toItemInput(values));
          if (!body.success) {
            return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
          }
          try {
            await api.request(item ? `${path}/${item.id}` : path, managedItemSchema, {
              method: item ? 'PUT' : 'POST',
              body: body.data,
            });
            router.back();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: itemFormFields, pathMap: itemPathMap });
          }
        }}
        successMessage="Item salvo"
        submitLabel="Salvar item"
        pendingLabel="Salvando…"
      >
        <FormCard title="O item">
          <TextField name="name" label="Nome" />
          <TextareaField
            name="description"
            label="Descrição"
            optional
            maxLength={600}
            description="Tamanhos, sabores, prazos e o que mais o cliente precisa saber."
          />
          <SelectField
            name="categorySlug"
            label="Categoria"
            options={categoryOptions(categories)}
          />
        </FormCard>
        <FormCard title="Como o cliente contrata">
          <RadioGroupField
            name="action"
            label="Ação"
            options={[
              { value: 'book', label: 'Marca um horário' },
              { value: 'quote', label: 'Pede um orçamento' },
              { value: 'order', label: 'Faz um pedido' },
            ]}
          />
          <PriceFields />
          <ActionFields />
          <CheckboxField
            name="published"
            label="Mostrar na busca"
            description="Desmarcado, o item fica salvo como rascunho."
          />
        </FormCard>
      </Form>
      {item ? (
        <RemoveItem
          name={item.name}
          label="Remover item"
          onRemove={async () => {
            await api.request(`${path}/${item.id}`, managedItemSchema, { method: 'DELETE' });
            router.back();
          }}
        />
      ) : null}
    </>
  );
}

/** Só pergunta o que a ação escolhida usa. */
function ActionFields() {
  const action: unknown = useBitField('action').value;
  if (action === 'order') return null;
  return (
    <>
      <SelectField
        name="fulfillmentMode"
        label="Onde o atendimento é feito"
        options={[
          { value: 'at_customer', label: 'No endereço do cliente' },
          { value: 'at_business', label: 'No meu estabelecimento' },
          { value: 'online', label: 'Online' },
        ]}
      />
      {action === 'book' ? <NumberField name="durationMinutes" label="Duração em minutos" /> : null}
    </>
  );
}
