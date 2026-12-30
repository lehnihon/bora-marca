'use client';

import { Tabs } from '@base-ui/react/tabs';
import type { ReactNode } from 'react';

import { segmentedTab, segmentedTrack } from '../../components/segmented-class';

export function ProfileTabs({
  initial,
  items,
  reviews,
  about,
}: {
  readonly initial: 'items' | 'reviews' | 'about';
  /** `null`: o negócio não mostra itens. */
  readonly items: ReactNode | null;
  readonly reviews: ReactNode;
  readonly about: ReactNode;
}) {
  const first = initial === 'items' && items === null ? 'about' : initial;
  return (
    <Tabs.Root defaultValue={first} className="flex flex-col gap-2">
      <Tabs.List aria-label="Sobre o negócio" className={segmentedTrack}>
        <Tabs.Tab value="about" className={segmentedTab}>
          Sobre
        </Tabs.Tab>
        {items === null ? null : (
          <Tabs.Tab value="items" className={segmentedTab}>
            Itens
          </Tabs.Tab>
        )}
        <Tabs.Tab value="reviews" className={segmentedTab}>
          Avaliações
        </Tabs.Tab>
      </Tabs.List>
      {items === null ? null : (
        <Tabs.Panel value="items" keepMounted className="data-[hidden]:hidden">
          {items}
        </Tabs.Panel>
      )}
      <Tabs.Panel value="reviews" className="pt-2">
        {reviews}
      </Tabs.Panel>
      <Tabs.Panel value="about" keepMounted className="pt-2 data-[hidden]:hidden">
        {about}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
