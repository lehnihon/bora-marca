import {
  type ManagedProduct,
  managedProductSchema,
  PAGE_LIMIT_MAX,
  productInputSchema,
  type ServiceCategory,
  serviceCategorySchema,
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
import { RemoveItem } from './RemoveItem';

/** `productId` igual a `new`: cadastro. */
export function ProductFormScreen({
  businessId,
  productId,
}: {
  readonly businessId: string;
  readonly productId: string;
}) {
  const path = `/businesses/${encodeURIComponent(businessId)}/products`;
  const { resource, reload } = useResource(`product:${businessId}:${productId}`, async () => {
    const [product, { items: categories }] = await Promise.all([
      productId === 'new'
        ? Promise.resolve(null)
        : api.request(`${path}/${encodeURIComponent(productId)}`, managedProductSchema),
      api.requestPage(
        `/categories?limit=${String(PAGE_LIMIT_MAX)}&kind=product`,
        serviceCategorySchema,
      ),
    ]);
    return { product, categories };
  });
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o produto…" onRetry={reload}>
        {(data) => (
          <>
            <ProductForm path={path} {...data} />
            {data.product ? (
              <ItemPhotos
                kind="product"
                businessId={businessId}
                itemPath={`${path}/${data.product.id}`}
              />
            ) : null}
          </>
        )}
      </ResourceView>
    </Screen>
  );
}

function ProductForm({
  path,
  product,
  categories,
}: {
  readonly path: string;
  readonly product: ManagedProduct | null;
  readonly categories: readonly ServiceCategory[];
}) {
  const router = useRouter();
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
  return (
    <>
      <Heading title={product ? product.name : 'Novo produto'} />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = productInputSchema.safeParse(toProductInput(values));
          if (!body.success) {
            return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
          }
          try {
            await api.request(product ? `${path}/${product.id}` : path, managedProductSchema, {
              method: product ? 'PUT' : 'POST',
              body: body.data,
            });
            router.back();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: productFormFields, pathMap: productPathMap });
          }
        }}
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
        <RemoveItem
          name={product.name}
          label="Remover produto"
          onRemove={async () => {
            await api.request(`${path}/${product.id}`, managedProductSchema, { method: 'DELETE' });
            router.back();
          }}
        />
      ) : null}
    </>
  );
}
