import { type ItemAction, managedItemSchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';

import { Fab } from '../../components/Fab';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatPrice } from '../../lib/price';
import { ItemList } from './ItemList';
import { useRouter } from '../../lib/router';

const ACTIONS: Readonly<Record<ItemAction, string>> = {
  book: 'Marca horário',
  quote: 'Orçamento',
  order: 'Pedido',
};

export function ItemsScreen({
  businessId,
  bell = false,
}: {
  readonly businessId: string;
  /** Aberta como aba: o sino fica ao lado do título. */
  readonly bell?: boolean;
}) {
  const router = useRouter();
  const { resource, reload } = useResource(`items:${businessId}`, async () => {
    const path = `/businesses/${encodeURIComponent(businessId)}/items`;
    return (await api.requestPage(`${path}?limit=${String(PAGE_LIMIT_MAX)}`, managedItemSchema))
      .items;
  });
  // Voltar do formulário mostra o que mudou.
  useFocusEffect(reload);
  const open = (itemId: string) => {
    router.push({ pathname: '/item/[businessId]/[itemId]', params: { businessId, itemId } });
  };
  return (
    <Screen
      floating={
        <Fab
          label="Adicionar item"
          onPress={() => {
            open('new');
          }}
        />
      }
    >
      <Heading
        back={!bell}
        title="Catálogo"
        bell={bell}
        info="O catálogo é opcional. Sem itens, seu negócio atende sob consulta."
      />
      <ResourceView
        shape="rows"
        resource={resource}
        loading="Carregando o catálogo…"
        onRetry={reload}
      >
        {(items) => (
          <ItemList
            onOpen={open}
            items={items.map((item) => ({
              id: item.id,
              name: item.name,
              detail: [
                ACTIONS[item.action],
                formatPrice(item),
                item.status === 'draft' ? 'Rascunho' : null,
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
