import { userProfileSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { z } from 'zod';

import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { uploadPhoto } from '../../lib/api/media';
import { pickPhoto } from '../../lib/photo';
import { theme } from '../../lib/theme';
import { toast } from '../../lib/toast';
import { Icon } from '../Icon';

const schema = z.object({ photo: z.string().min(1, 'Escolha uma foto.') });

/**
 * O "+" sobre a foto da conta: escolher da galeria já envia e salva; com foto, substitui. A foto é
 * opcional e privada: o negócio só a vê depois da contratação (ADR 0023).
 */
export function PhotoButton({
  profileId,
  onSaved,
}: {
  readonly profileId: string;
  readonly onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [store] = useState(() =>
    createBitStore<z.infer<typeof schema>>({
      initialValues: { photo: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  async function choose() {
    try {
      const uri = await pickPhoto(() => {
        setBusy(true);
      });
      if (!uri) return;
      store.write.setField('photo', uri);
      await store.write.submit(async ({ photo }) => {
        try {
          const mediaId = await uploadPhoto(photo, {
            purpose: 'customer_photo',
            contextId: profileId,
          });
          if (!mediaId) {
            toast.error('Não foi possível usar essa foto. Escolha uma imagem maior');
            return;
          }
          await api.request('/me/photo', userProfileSchema, { method: 'PUT', body: { mediaId } });
          toast.success('Foto salva');
          onSaved();
        } catch (error) {
          toast.error(describeApiError(error));
        }
      });
    } catch {
      toast.error('Não foi possível ler essa foto. Escolha outra');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busy ? 'Enviando foto…' : 'Trocar foto'}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={() => void choose()}
      style={styles.button}
    >
      {busy ? (
        <ActivityIndicator color={theme.color.ink} />
      ) : (
        <Icon name="add" color={theme.color.ink} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: theme.color.accent,
  },
});
