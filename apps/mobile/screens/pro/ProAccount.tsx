import { pointsSummarySchema } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';

import { LevelBadge } from '../../components/LevelBadge';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { Button } from '../../components/Button';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { Section } from '../../components/Section';
import { endLocalSession } from '../../lib/auth/session';
import { routes } from '../../lib/navigation';
import { unregisterDevice } from '../../lib/push';
import { useRouter } from '../../lib/router';

const LINKS = [
  ['Editar dados', 'person-circle-outline', routes.editProfile],
  ['Planos e assinatura', 'card-outline', routes.plans],
  ['Pontos e nível', 'ribbon-outline', routes.points],
  ['Alertas', 'notifications-outline', '/notifications'],
  ['Minhas reivindicações', 'shield-checkmark-outline', '/claims'],
] as const;

/** O nível da pessoa, no alto da tela como na Conta do cliente; sem resposta, não aparece. */
export function ProLevel() {
  const router = useRouter();
  const points = useResource('points-summary', () =>
    api.request('/me/points', pointsSummarySchema),
  );
  useFocusEffect(points.reload);
  if (points.resource.status !== 'ready') return null;
  return (
    <LevelBadge
      summary={points.resource.data}
      onPress={() => {
        router.push(routes.points);
      }}
    />
  );
}

/** A conta de quem atende: não há tela de cliente para voltar. */
export function ProAccount() {
  const router = useRouter();

  async function signOut() {
    await unregisterDevice();
    await endLocalSession();
    router.replace({ pathname: routes.signIn, params: { signed_out: '1' } });
  }

  return (
    <>
      <Section title="Conta">
        <ListGroup>
          {LINKS.map(([label, icon, href]) => (
            <ListRow
              key={label}
              title={label}
              icon={icon}
              onPress={() => {
                router.push(href);
              }}
            />
          ))}
        </ListGroup>
      </Section>
      <Button label="Sair da conta" variant="danger" onPress={() => signOut()} />
    </>
  );
}
