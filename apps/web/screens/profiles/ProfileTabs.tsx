'use client';

import { Tabs } from '@base-ui/react/tabs';
import type { ReactNode } from 'react';

const tab =
  'min-h-11 border-b-4 border-transparent px-1 font-semibold text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[active]:border-action-accent data-[active]:text-ink';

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
      <Tabs.List aria-label="Sobre o negócio" className="flex gap-6 border-b border-border-subtle">
        <Tabs.Tab value="about" className={tab}>
          Sobre
        </Tabs.Tab>
        {items === null ? null : (
          <Tabs.Tab value="items" className={tab}>
            Itens
          </Tabs.Tab>
        )}
        <Tabs.Tab value="reviews" className={tab}>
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
