import {
  claimSchema,
  profileRequestReceiptSchema,
  type UnclaimedProfile,
  unclaimedProfileSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Form, RadioGroupField, TextareaField, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import { requestFormSchema, type RequestFormValues } from './claim-forms';

const date = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

export function UnclaimedProfileScreen({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(`unclaimed:${slug}`, () =>
    api.request(`/profiles/${encodeURIComponent(slug)}`, unclaimedProfileSchema),
  );
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o perfil…" onRetry={reload}>
        {(profile) => <Unclaimed profile={profile} />}
      </ResourceView>
    </Screen>
  );
}

function Unclaimed({ profile }: { readonly profile: UnclaimedProfile }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  async function claim() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const created = await api.request(`/profiles/${profile.slug}/claims`, claimSchema, {
        method: 'POST',
      });
      router.push({ pathname: '/claims/[claimId]', params: { claimId: created.id } });
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        title={profile.name}
        lead={[...profile.categories, profile.neighborhood, profile.cityName]
          .filter(Boolean)
          .join(' · ')}
      />
      <Notice tone="warning" title="Perfil não verificado">
        Ninguém deste negócio confirmou estas informações. Não é possível contratar por aqui.
      </Notice>
      <Card>
        <Text style={text.body}>
          Origem da informação: {profile.source.name ?? profile.source.url ?? 'Cadastro manual'}
          {profile.source.attribution ? ` · ${profile.source.attribution}` : ''}
        </Text>
        <Text style={text.small}>
          Coletada em {date.format(new Date(profile.source.collectedAt))}
        </Text>
      </Card>
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
      <Button label="É o meu negócio" onPress={() => void claim()} />
      <Button
        label="Corrigir ou remover este perfil"
        variant="secondary"
        onPress={() => {
          setRequesting(!requesting);
        }}
      />
      {requesting ? <CorrectionForm slug={profile.slug} /> : null}
    </View>
  );
}

function CorrectionForm({ slug }: { readonly slug: string }) {
  const [dueAt, setDueAt] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<RequestFormValues>({
      initialValues: { type: '', contact: '', details: '' },
      validation: { resolver: zodResolver(requestFormSchema) },
    }),
  );
  if (dueAt) {
    return (
      <Notice tone="success" title="Pedido recebido">
        Respondemos até {date.format(new Date(dueAt))}, pelo contato que você informou.
      </Notice>
    );
  }
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          const receipt = await api.request(
            `/profiles/${slug}/requests`,
            profileRequestReceiptSchema,
            { method: 'POST', body: values },
          );
          setDueAt(receipt.dueAt);
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['type', 'contact', 'details'] });
        }
      }}
      submitLabel="Enviar pedido"
      pendingLabel="Enviando…"
    >
      <RadioGroupField
        name="type"
        label="O que você pede"
        options={[
          { value: 'correction', label: 'Corrigir uma informação' },
          { value: 'public_source_opt_out', label: 'Remover o perfil' },
        ]}
      />
      <TextField name="contact" label="Seu e-mail ou telefone" />
      <TextareaField name="details" label="Detalhes" maxLength={1000} />
    </Form>
  );
}
