import type { ProviderUnlock as Unlock } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Form, SelectField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';

const schema = z.object({ businessId: z.uuid({ error: 'Escolha um negócio.' }) });
type Values = z.infer<typeof schema>;

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });

/** Liberação temporária do nível 3: 2 fotos extras por 7 dias em um negócio que a pessoa administra. */
export function ProviderUnlock({
  unlock,
  businesses,
  onActivated,
}: {
  readonly unlock: Unlock;
  readonly businesses: readonly { readonly id: string; readonly name: string }[];
  readonly onActivated: () => void;
}) {
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: { businessId: businesses[0]?.id ?? '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  const deadline = day.format(new Date(unlock.expiresAt));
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
        A liberação de fornecedor do nível 3 venceu em {deadline} sem ser usada.
      </Notice>
    );
  }
  if (businesses.length === 0) {
    return (
      <Notice tone="info" title="Liberação de fornecedor disponível">
        Você ganhou 2 fotos extras por 7 dias para um negócio seu, usáveis até {deadline}. Cadastre
        ou reivindique um negócio para ativar.
      </Notice>
    );
  }
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Liberação de fornecedor
      </Text>
      <Text style={text.body}>
        Ative 2 fotos extras por 7 dias em um negócio seu. Vale usar até {deadline}. Não há
        antecipação de agenda.
      </Text>
      <Form
        store={store}
        submitLabel="Ativar fotos extras"
        pendingLabel="Ativando…"
        onSubmit={async (values) => {
          try {
            await api.request(`/me/points/unlocks/${unlock.id}/activate`, z.unknown(), {
              method: 'POST',
              body: { businessId: values.businessId },
            });
            onActivated();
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
    </View>
  );
}
