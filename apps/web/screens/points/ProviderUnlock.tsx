'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import { Form, SelectField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';

const schema = z.object({ businessId: z.uuid({ error: 'Escolha um negócio.' }) });
type Values = z.infer<typeof schema>;

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });

interface Props {
  readonly unlock: {
    readonly id: string;
    readonly expiresAt: string;
    readonly status: 'available' | 'activated' | 'expired';
    readonly photoBonusEndsAt: string | null;
  };
  readonly businesses: readonly { readonly id: string; readonly name: string }[];
}

/** Liberação temporária do nível 3: 2 fotos extras por 7 dias em um negócio que a pessoa administra. */
export function ProviderUnlock({ unlock, businesses }: Props) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: { businessId: businesses[0]?.id ?? '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  if (unlock.status === 'activated') {
    return (
      <Notice tone="success" title="Fotos extras ativas">
        Seu negócio pode ter 2 fotos extras até{' '}
        {unlock.photoBonusEndsAt ? day.format(new Date(unlock.photoBonusEndsAt)) : 'o fim do prazo'}
        .
      </Notice>
    );
  }
  if (unlock.status === 'expired') {
    return (
      <Notice tone="info" title="Liberação expirada">
        A liberação de fornecedor do nível 3 venceu em {day.format(new Date(unlock.expiresAt))} sem
        ser usada.
      </Notice>
    );
  }
  if (businesses.length === 0) {
    return (
      <Notice tone="info" title="Liberação de fornecedor disponível">
        Você ganhou 2 fotos extras por 7 dias para um negócio seu, usáveis até{' '}
        {day.format(new Date(unlock.expiresAt))}. Cadastre ou reivindique um negócio para ativar.
      </Notice>
    );
  }
  return (
    <section className="flex flex-col gap-3" aria-labelledby="unlock-title">
      <h2 id="unlock-title" className="font-brand text-lg font-semibold text-ink">
        Liberação de fornecedor
      </h2>
      <p className="text-ink-secondary">
        Ative 2 fotos extras por 7 dias em um negócio seu. Vale usar até{' '}
        {day.format(new Date(unlock.expiresAt))}. Não há antecipação de agenda.
      </p>
      <Form
        store={store}
        aria-labelledby="unlock-title"
        submitLabel="Ativar fotos extras"
        pendingLabel="Ativando…"
        onSubmit={async (values) => {
          try {
            await api.request(`/me/points/unlocks/${unlock.id}/activate`, z.unknown(), {
              method: 'POST',
              body: { businessId: values.businessId },
            });
            router.refresh();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['businessId'] });
          }
        }}
      >
        <SelectField
          name="businessId"
          label="Negócio"
          options={businesses.map((item) => ({ value: item.id, label: item.name }))}
        />
      </Form>
    </section>
  );
}
