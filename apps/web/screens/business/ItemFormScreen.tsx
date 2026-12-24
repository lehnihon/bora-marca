'use client';

import {
  type ManagedItem,
  managedItemSchema,
  type ServiceCategory,
  itemInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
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
  itemFormFields,
  itemFormSchema,
  type ItemFormValues,
  itemPathMap,
  toItemFormValues,
  toItemInput,
} from './item-form';

export function ItemFormScreen({
  businessId,
  item,
  categories,
}: {
  readonly businessId: string;
  readonly item: ManagedItem | null;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const listHref = `${routes.business}/${businessId}/items`;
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
  const path = `/businesses/${businessId}/items`;

  async function submit(values: ItemFormValues) {
    const body = itemInputSchema.safeParse(toItemInput(values));
    if (!body.success) {
      return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
    }
    try {
      await api.request(item ? `${path}/${item.id}` : path, managedItemSchema, {
        method: item ? 'PUT' : 'POST',
        body: body.data,
      });
      router.push(listHref);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: itemFormFields, pathMap: itemPathMap });
    }
  }

  async function remove() {
    if (!item) return;
    await api.request(`${path}/${item.id}`, managedItemSchema, { method: 'DELETE' });
    router.push(listHref);
    router.refresh();
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={listHref}>Voltar ao catálogo</BackLink>
      <PageHeading id="item-title" title={item ? item.name : 'Novo item'} />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="item-title"
        successMessage="Item salvo"
        submitLabel="Salvar item"
        pendingLabel="Salvando…"
      >
        <TextField name="name" label="Nome" />
        <TextareaField
          name="description"
          label="Descrição"
          optional
          maxLength={600}
          description="Tamanhos, sabores, prazos e o que mais o cliente precisa saber."
        />
        <SelectField name="categorySlug" label="Categoria" options={categoryOptions(categories)} />
        <RadioGroupField
          name="action"
          label="Como o cliente contrata"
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
      </Form>
      {item ? (
        <CatalogPhotos businessId={businessId} itemId={item.id} itemName={item.name} />
      ) : null}
      {item ? <RemoveItem name={item.name} label="Remover item" onRemove={remove} /> : null}
    </div>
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
