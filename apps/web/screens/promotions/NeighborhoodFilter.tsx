'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import { Form, SelectField } from '../../components/form';

/** Valor de “a cidade toda”, porque o seletor não aceita texto vazio. */
const ALL = 'all';
const schema = z.object({ neighborhood: z.string() });

export function NeighborhoodFilter({
  citySlug,
  current,
  neighborhoods,
}: {
  readonly citySlug: string;
  readonly current: string | null;
  readonly neighborhoods: readonly { readonly slug: string; readonly name: string }[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<{ neighborhood: string }>({
      initialValues: { neighborhood: current ?? ALL },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Bairro das promoções"
      submitLabel="Filtrar por bairro"
      pendingLabel="Filtrando…"
      onSubmit={({ neighborhood }) => {
        const query = new URLSearchParams({ cidade: citySlug });
        if (neighborhood !== ALL) query.set('bairro', neighborhood);
        router.push(`/?${query.toString()}`);
        return Promise.resolve(undefined);
      }}
    >
      <SelectField
        name="neighborhood"
        label="Bairro"
        options={[
          { value: ALL, label: 'A cidade toda' },
          ...neighborhoods.map((item) => ({ value: item.slug, label: item.name })),
        ]}
      />
    </Form>
  );
}
