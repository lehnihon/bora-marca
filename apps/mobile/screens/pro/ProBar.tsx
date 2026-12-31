import { managedBusinessSummarySchema, PAGE_LIMIT_MAX } from '@bora-marca/contracts';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { ResourceView } from '../../components/ResourceView';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { saveDefaultBusiness } from '../../lib/default-business';
import { useRouter } from '../../lib/router';
import { text, theme } from '../../lib/theme';

type Target = '/pro/[businessId]' | '/pro/[businessId]/business';

/** Em qual negócio se está; tocar no nome troca de negócio. */
export function ProBar({
  businessId,
  name,
  inverse = false,
  target = '/pro/[businessId]',
  avatar = true,
}: {
  readonly businessId: string;
  readonly name: string;
  /** Sobre o bloco azul. */
  readonly inverse?: boolean;
  /** Aba que abre depois da troca. */
  readonly target?: Target;
  readonly avatar?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const color = inverse ? theme.color.inverse : theme.color.ink;
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Trocar de negócio. Atual: ${name}`}
        style={[styles.identity, avatar ? null : styles.centered]}
        onPress={() => {
          setOpen(true);
        }}
      >
        {avatar ? <Avatar name={name} size={44} /> : null}
        <Text style={[text.heading, styles.name, { color }]}>{name}</Text>
        <Icon name="chevron-down" size={20} color={color} />
      </Pressable>
      {open ? (
        <Modal transparent animationType="fade" onRequestClose={close}>
          <View style={styles.backdrop}>
            {/* Tocar fora fecha; o leitor de tela usa o botão. */}
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
            <View style={styles.card} accessibilityViewIsModal>
              <Text style={text.heading} accessibilityRole="header">
                Seus negócios
              </Text>
              <Choices businessId={businessId} target={target} onClose={close} />
              <Button label="Fechar" variant="text" onPress={close} />
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

function Choices({
  businessId,
  target,
  onClose,
}: {
  readonly businessId: string;
  readonly target: Target;
  readonly onClose: () => void;
}) {
  const router = useRouter();
  const { resource, reload } = useResource('pro-switcher', async () => {
    const path = `/me/businesses?limit=${String(PAGE_LIMIT_MAX)}`;
    return (await api.requestPage(path, managedBusinessSummarySchema)).items;
  });

  async function choose(id: string) {
    await saveDefaultBusiness(id);
    onClose();
    if (id !== businessId) router.replace({ pathname: target, params: { businessId: id } });
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
      <ResourceView shape="rows" resource={resource} loading="Carregando…" onRetry={reload}>
        {(items) => (
          <ListGroup>
            {items.map((item) => (
              <ListRow
                key={item.id}
                title={item.name}
                detail={item.id === businessId ? 'Aberto agora' : undefined}
                icon={item.id === businessId ? 'checkmark-circle' : 'storefront-outline'}
                onPress={() => {
                  void choose(item.id);
                }}
              />
            ))}
          </ListGroup>
        )}
      </ResourceView>
      <Button
        label="Criar outro perfil"
        variant="secondary"
        onPress={() => {
          onClose();
          router.push('/create-business');
        }}
      />
      <Button
        label="Já estou na lista"
        variant="secondary"
        onPress={() => {
          onClose();
          router.push('/find-profile');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    minHeight: theme.target.minSize,
  },
  centered: { justifyContent: 'center' },
  name: { flexShrink: 1 },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.space[5],
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    maxHeight: '85%',
    gap: theme.space[4],
    padding: theme.space[5],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.canvas,
  },
  scroll: { flexGrow: 0 },
  list: { gap: theme.space[3] },
});
