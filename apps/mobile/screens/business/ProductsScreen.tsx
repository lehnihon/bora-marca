import type { ReactNode } from 'react';
import { managedProductSchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatPrice } from '../../lib/price';
import { ItemList } from './ItemList';

export function ProductsScreen({
  businessId,
  header,
}: {
  readonly businessId: string;
  /** No modo profissional, a troca entre serviços e produtos. */
  readonly header?: ReactNode;
}) {
  const router = useRouter();
  const { resource, reload } = useResource(`products:${businessId}`, async () => {
    const path = `/businesses/${encodeURIComponent(businessId)}/products`;
    return (await api.requestPage(`${path}?limit=${String(PAGE_LIMIT_MAX)}`, managedProductSchema))
      .items;
  });
  // Voltar do formulário mostra o que mudou.
  useFocusEffect(reload);
  const open = (productId: string) => {
    router.push({
      pathname: '/product/[businessId]/[productId]',
      params: { businessId, productId },
    });
  };
  return (
    <Screen>
      {header}
      <Heading
        title="Produtos"
        lead="O catálogo é opcional. Cadastre o que você vende, pronto ou por encomenda."
      />
      <Button
        label="Adicionar produto"
        onPress={() => {
          open('new');
        }}
      />
      <ResourceView resource={resource} loading="Carregando os produtos…" onRetry={reload}>
        {(products) => (
          <ItemList
            onOpen={open}
            items={products.map((product) => ({
              id: product.id,
              name: product.name,
              detail: [
                formatPrice(product),
                product.status === 'draft' ? 'Rascunho' : null,
                product.isAvailable ? null : 'Em falta',
              ]
                .filter(Boolean)
                .join(' · '),
            }))}
          />
        )}
      </ResourceView>
    </Screen>
  );
}
