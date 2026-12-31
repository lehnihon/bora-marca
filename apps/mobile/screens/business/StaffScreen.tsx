import { managedStaffSchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useFocusEffect } from 'expo-router';

import { Fab } from '../../components/Fab';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { ItemList } from './ItemList';
import { useRouter } from '../../lib/router';

export function StaffScreen({ businessId }: { readonly businessId: string }) {
  const router = useRouter();
  const { resource, reload } = useResource(`staff-list:${businessId}`, async () => {
    const path = `/businesses/${encodeURIComponent(businessId)}/staff`;
    return (await api.requestPage(`${path}?limit=${String(PAGE_LIMIT_MAX)}`, managedStaffSchema))
      .items;
  });
  useFocusEffect(reload);
  const open = (staffId: string) => {
    router.push({
      pathname: '/staff-member/[businessId]/[staffId]',
      params: { businessId, staffId },
    });
  };
  return (
    <Screen
      floating={
        <Fab
          label="Adicionar profissional"
          onPress={() => {
            open('new');
          }}
        />
      }
    >
      <Heading
        back
        title="Equipe"
        info="Quem atende com horário marcado. Se você trabalha sozinho, cadastre só você."
      />
      <ResourceView
        shape="rows"
        resource={resource}
        loading="Carregando a equipe…"
        onRetry={reload}
      >
        {(staff) => (
          <ItemList
            onOpen={open}
            items={staff.map((member) => ({
              id: member.id,
              name: member.displayName,
              detail: [
                member.itemIds.length === 1
                  ? '1 serviço'
                  : `${String(member.itemIds.length)} serviços`,
                member.isSelf ? 'Você' : null,
                member.isActive ? null : 'Fora da agenda',
              ]
                .filter(Boolean)
                .join(' · '),
            }))}
          />
        )}
      </ResourceView>
    </Screen>
  );
}
