import type { ReactNode } from 'react';
import { managedServiceSchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useFocusEffect, useRouter } from 'expo-router';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { formatPrice } from '../../lib/price';
import { ItemList } from './ItemList';

export function ServicesScreen({
  businessId,
  header,
}: {
  readonly businessId: string;
  /** No modo profissional, a troca entre serviços e produtos. */
  readonly header?: ReactNode;
}) {
  const router = useRouter();
  const { resource, reload } = useResource(`services:${businessId}`, async () => {
    const path = `/businesses/${encodeURIComponent(businessId)}/services`;
    return (await api.requestPage(`${path}?limit=${String(PAGE_LIMIT_MAX)}`, managedServiceSchema))
      .items;
  });
  useFocusEffect(reload);
  const open = (serviceId: string) => {
    router.push({
      pathname: '/service/[businessId]/[serviceId]',
      params: { businessId, serviceId },
    });
  };
  return (
    <Screen>
      {header}
      <Heading
        title="Serviços e preços"
        lead="O catálogo é opcional. Sem serviços, seu negócio atende sob consulta."
      />
      <Button
        label="Adicionar serviço"
        onPress={() => {
          open('new');
        }}
      />
      <ResourceView resource={resource} loading="Carregando os serviços…" onRetry={reload}>
        {(services) => (
          <ItemList
            onOpen={open}
            items={services.map((service) => ({
              id: service.id,
              name: service.name,
              detail: `${formatPrice(service)}${service.status === 'draft' ? ' · Rascunho' : ''}`,
            }))}
          />
        )}
      </ResourceView>
    </Screen>
  );
}
