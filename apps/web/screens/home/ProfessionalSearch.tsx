'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useBitField } from '@lehnihon/bit-form/react';
import { z } from 'zod';

import { AutocompleteField, Form } from '../../components/form';
import { routes } from '../../lib/navigation';

const schema = z.object({ name: z.string().trim().max(80) });

/** Atalho do Início: só profissionais. Escolhido um da lista, vai direto para dia e horário. */
export function ProfessionalSearch({
  professionals,
  from,
}: {
  readonly professionals: readonly { readonly name: string; readonly slug: string }[];
  readonly from?: string;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<z.infer<typeof schema>>({
      initialValues: { name: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) => {
        const term = values.name.trim();
        const found = professionals.find(
          (item) => item.name.toLocaleLowerCase('pt-BR') === term.toLocaleLowerCase('pt-BR'),
        );
        router.push(
          found
            ? `/profiles/${found.slug}/book${from ? `?from=${from}` : ''}`
            : `${routes.book}?mode=pro${term ? `&name=${encodeURIComponent(term)}` : ''}`,
        );
        return Promise.resolve(undefined);
      }}
      hideSubmit
      submitLabel="Marcar"
      pendingLabel="Abrindo…"
    >
      <OpenOnChoice professionals={professionals} suffix={from ? `?from=${from}` : ''} />
      <AutocompleteField
        labelHidden
        name="name"
        label="Buscar profissional"
        placeholder="Nome do profissional"
        options={professionals.map((item) => ({ value: item.slug, label: item.name }))}
      />
    </Form>
  );
}

/** Escolher um nome da lista já abre os horários, sem botão. */
function OpenOnChoice({
  professionals,
  suffix,
}: {
  readonly professionals: readonly { readonly name: string; readonly slug: string }[];
  readonly suffix: string;
}) {
  const router = useRouter();
  const value: unknown = useBitField('name').value;
  const slug = professionals.find((item) => item.name === value)?.slug;
  useEffect(() => {
    if (slug) router.push(`/profiles/${slug}/book${suffix}`);
  }, [slug, suffix, router]);
  return null;
}
