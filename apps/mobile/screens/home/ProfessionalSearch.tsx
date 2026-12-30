import type { BusinessSummary } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';
import { z } from 'zod';

import { ComboboxField, Form } from '../../components/form';
import { routes } from '../../lib/navigation';
import { useRouter } from '../../lib/router';

const schema = z.object({ name: z.string().trim().max(80, 'Use no máximo 80 caracteres.') });

/** Atalho: escolher o profissional leva direto ao dia e horário. */
export function ProfessionalSearch({
  professionals,
  from,
}: {
  readonly professionals: readonly BusinessSummary[];
  readonly from?: string;
}) {
  const [store] = useState(() =>
    createBitStore<{ name: string }>({
      initialValues: { name: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={() => Promise.resolve(undefined)}
      hideSubmit
      submitLabel="Marcar"
      pendingLabel="Abrindo…"
    >
      <OpenOnChoice professionals={professionals} from={from} />
      <ComboboxField
        labelHidden
        name="name"
        label="Buscar profissional"
        placeholder="Nome do profissional"
        allowCustom
        options={professionals.map((item) => ({ value: item.name, label: item.name }))}
      />
    </Form>
  );
}

/** Escolher um nome já abre os horários; um texto livre abre a lista filtrada. */
function OpenOnChoice({
  professionals,
  from,
}: {
  readonly professionals: readonly BusinessSummary[];
  readonly from?: string | undefined;
}) {
  const router = useRouter();
  const field = useBitField('name');
  const value = typeof field.value === 'string' ? field.value.trim() : '';
  const slug = professionals.find((item) => item.name === value)?.slug;
  const { setValue } = field;
  useEffect(() => {
    if (!value) return;
    if (slug) router.push({ pathname: '/book/[slug]', params: from ? { slug, from } : { slug } });
    else router.push({ pathname: routes.book, params: { mode: 'pro', name: value } });
    setValue('');
  }, [value, slug, from, router, setValue]);
  return null;
}
