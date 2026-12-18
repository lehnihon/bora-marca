'use client';

import {
  type ManagedProduct,
  managedProductSchema,
  productInputSchema,
  type ServiceCategory,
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
import { optionPriceFields } from './option-groups-form';
import { OptionGroups } from './OptionGroups';
import { PriceFields } from './PriceFields';
import {
  productFormFields,
  productFormSchema,
  type ProductFormValues,
  productPathMap,
  toProductFormValues,
  toProductInput,
} from './product-form';
import { CatalogPhotos } from './CatalogPhotos';
import { RemoveItem } from './RemoveItem';

export function ProductFormScreen({
  businessId,
  product,
  categories,
}: {
  readonly businessId: string;
  readonly product: ManagedProduct | null;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
  const listHref = `${routes.business}/${businessId}/products`;
  const [store] = useState(() =>
    createBitStore<ProductFormValues>({
      initialValues: toProductFormValues(product),
      fields: {
        priceMin: { mask: formMasks.money },
        priceMax: { mask: formMasks.money },
        leadTimeHours: { mask: formMasks.integer },
        preparationMinutes: { mask: formMasks.integer },
        ...Object.fromEntries(optionPriceFields.map((name) => [name, { mask: formMasks.money }])),
      },
      validation: { resolver: zodResolver(productFormSchema) },
    }),
  );
  const path = `/businesses/${businessId}/products`;

  async function submit(values: ProductFormValues) {
    const body = productInputSchema.safeParse(toProductInput(values));
    if (!body.success) {
      return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
    }
    try {
      await api.request(product ? `${path}/${product.id}` : path, managedProductSchema, {
        method: product ? 'PUT' : 'POST',
        body: body.data,
      });
      router.push(listHref);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: productFormFields, pathMap: productPathMap });
    }
  }

  async function remove() {
    if (!product) return;
    await api.request(`${path}/${product.id}`, managedProductSchema, { method: 'DELETE' });
    router.push(listHref);
    router.refresh();
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={listHref}>Voltar aos produtos</BackLink>
      <PageHeading id="product-title" title={product ? product.name : 'Novo produto'} />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="product-title"
        submitLabel="Salvar produto"
        pendingLabel="Salvando…"
      >
        <TextField name="name" label="Nome do produto" />
        <TextareaField name="description" label="Descrição" optional maxLength={600} />
        <SelectField name="categorySlug" label="Categoria" options={categoryOptions(categories)} />
        <RadioGroupField
          name="productKind"
          label="Tipo"
          options={[
            { value: 'product', label: 'Pronta entrega' },
            { value: 'preorder', label: 'Sob encomenda' },
          ]}
        />
        <SelectField
          name="fulfillmentMode"
          label="Como o cliente recebe"
          options={[
            { value: 'pickup', label: 'Retira comigo' },
            { value: 'delivery', label: 'Eu entrego' },
            { value: 'both', label: 'Retirada ou entrega' },
          ]}
        />
        <PriceFields />
        <OptionGroups />
        <NumberField
          name="leadTimeHours"
          label="Antecedência mínima em horas"
          optional
          description="Obrigatória para encomendas."
        />
        <NumberField name="preparationMinutes" label="Tempo de preparo em minutos" optional />
        <CheckboxField
          name="available"
          label="Disponível agora"
          description="Desmarque quando estiver em falta."
        />
        <CheckboxField
          name="published"
          label="Mostrar na busca"
          description="Desmarcado, o produto fica salvo como rascunho."
        />
      </Form>
      {product ? (
        <CatalogPhotos
          businessId={businessId}
          itemId={product.id}
          itemName={product.name}
          kind="product"
        />
      ) : null}
      {product ? (
        <RemoveItem name={product.name} label="Remover produto" onRemove={remove} />
      ) : null}
    </div>
  );
}
