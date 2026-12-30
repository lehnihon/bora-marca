import { claimSchema, type UnclaimedProfile, unclaimedProfileSchema } from '@bora-marca/contracts';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useAccountType } from '../../hooks/useAccountType';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { text, theme } from '../../lib/theme';
import { CorrectionForm } from './CorrectionForm';
import { toast } from '../../lib/toast';
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';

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
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="profile"
        resource={resource}
        loading="Carregando o perfil…"
        onRetry={reload}
      >
        {(profile) => <Unclaimed profile={profile} />}
      </ResourceView>
    </Screen>
  );
}

function Unclaimed({ profile }: { readonly profile: UnclaimedProfile }) {
  const router = useRouter();
  const type = useAccountType();
  const [pending, setPending] = useState(false);
  const [requesting, setRequesting] = useState(false);

  async function claim() {
    if (pending) return;
    setPending(true);
    try {
      const created = await api.request(`/profiles/${profile.slug}/claims`, claimSchema, {
        method: 'POST',
      });
      router.finishTo('/claims', {
        pathname: '/claims/[claimId]',
        params: { claimId: created.id },
      });
    } catch (caught) {
      toast.error(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        back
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
      {type === 'customer' ? (
        <Text style={text.small}>
          É o seu negócio? Entre com uma conta de profissional para assumir o perfil.
        </Text>
      ) : (
        <Button label="É o meu negócio" onPress={() => claim()} />
      )}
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
