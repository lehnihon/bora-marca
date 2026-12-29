import { favoriteListSchema } from '@bora-marca/contracts';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { api } from '../lib/api/client';
import { theme } from '../lib/theme';
import { Icon } from './Icon';

/** Coração de favorito: muda na hora e volta atrás se a API recusar. */
export function FavoriteButton({
  businessId,
  name,
  initial,
}: {
  readonly businessId: string;
  readonly name: string;
  readonly initial: boolean;
}) {
  // Os favoritos podem chegar depois da lista; só o toque da pessoa passa na frente deles.
  const [chosen, setOn] = useState<boolean | null>(null);
  const on = chosen ?? initial;
  async function toggle() {
    const next = !on;
    setOn(next);
    try {
      await api.request(`/me/favorites/${businessId}`, favoriteListSchema, {
        method: next ? 'PUT' : 'DELETE',
      });
    } catch {
      setOn(!next);
    }
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? `Tirar ${name} dos favoritos` : `Favoritar ${name}`}
      onPress={() => void toggle()}
      style={styles.button}
    >
      <Icon
        name={on ? 'heart' : 'heart-outline'}
        size={26}
        color={on ? theme.color.error : theme.color.inkSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
