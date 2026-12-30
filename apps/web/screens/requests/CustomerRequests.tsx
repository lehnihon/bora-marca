'use client';

import { Tabs } from '@base-ui/react/tabs';
import type { ServiceRequest, ServiceRequestStatus } from '@bora-marca/contracts';

import { segmentedTab, segmentedTrack } from '../../components/segmented-class';
import { RequestCard } from './RequestCard';

const GROUPS: readonly {
  readonly value: string;
  readonly label: string;
  readonly empty: string;
  readonly statuses: readonly ServiceRequestStatus[];
}[] = [
  {
    value: 'open',
    label: 'Abertas',
    empty: 'Nenhum pedido aberto.',
    statuses: ['submitted', 'viewed', 'quoted'],
  },
  {
    value: 'ongoing',
    label: 'Em andamento',
    empty: 'Nenhum serviço em andamento.',
    statuses: ['accepted', 'in_progress'],
  },
  {
    value: 'closed',
    label: 'Encerradas',
    empty: 'Nenhum pedido encerrado.',
    statuses: ['completed', 'declined', 'cancelled', 'expired'],
  },
];

/** Pedidos do cliente separados por momento; abre nas cotações ainda abertas. */
export function CustomerRequests({ items }: { readonly items: readonly ServiceRequest[] }) {
  return (
    <Tabs.Root defaultValue="open" className="flex flex-col gap-4">
      <Tabs.List aria-label="Pedidos" className={segmentedTrack}>
        {GROUPS.map((group) => (
          <Tabs.Tab key={group.value} value={group.value} className={segmentedTab}>
            {group.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {GROUPS.map((group) => {
        const found = items.filter((item) => group.statuses.includes(item.status));
        return (
          <Tabs.Panel key={group.value} value={group.value}>
            {found.length === 0 ? (
              <p className="text-ink-secondary">{group.empty}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {found.map((item) => (
                  <li key={item.id}>
                    <RequestCard item={item} />
                  </li>
                ))}
              </ul>
            )}
          </Tabs.Panel>
        );
      })}
    </Tabs.Root>
  );
}
