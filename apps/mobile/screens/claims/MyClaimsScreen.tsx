import { claimSchema } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { text, theme } from '../../lib/theme';
import { statusLabels } from './claim-forms';
import { useRouter } from '../../lib/router';

export function MyClaimsScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('my-claims', () =>
    api.request('/me/claims', z.array(claimSchema)),
  );
  useFocusEffect(reload);
  return (
    <Screen>
      <Heading back title="Minhas reivindicações" />
      <ResourceView shape="cards" resource={resource} loading="Carregando…" onRetry={reload}>
        {(claims) =>
          claims.length === 0 ? (
            <Notice tone="info" title="Você ainda não reivindicou nenhum perfil">
              Encontre o seu negócio na busca.
            </Notice>
          ) : (
            <View style={{ gap: theme.space[4] }}>
              {claims.map((claim) => (
                <Card key={claim.id}>
                  <Text style={text.small}>{statusLabels[claim.status]}</Text>
                  <Button
                    label={claim.businessName}
                    variant="secondary"
                    onPress={() => {
                      router.push({ pathname: '/claims/[claimId]', params: { claimId: claim.id } });
                    }}
                  />
                </Card>
              ))}
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}
