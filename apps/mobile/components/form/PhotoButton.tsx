import { type MediaPurpose } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { z } from 'zod';

import { describeApiError } from '../../lib/api/errors';
import { uploadPhoto } from '../../lib/api/media';
import { pickPhoto } from '../../lib/photo';
import { theme } from '../../lib/theme';
import { toast } from '../../lib/toast';
import { Icon } from '../Icon';

const schema = z.object({ photo: z.string().min(1, 'Escolha uma foto.') });

/**
 * O "+" sobre uma foto (conta ou logo do negócio): escolher da galeria já envia e salva; com foto,
 * substitui.
 */
export function PhotoButton({
  target,
  attach,
  label = 'Trocar foto',
}: {
  readonly target: { readonly purpose: MediaPurpose; readonly contextId: string };
  /** Liga a imagem enviada ao dono. */
  readonly attach: (mediaId: string) => Promise<unknown>;
  readonly label?: string;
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
          const mediaId = await uploadPhoto(photo, target);
          if (!mediaId) {
            toast.error('Não foi possível usar essa foto. Escolha uma imagem maior');
            return;
          }
          await attach(mediaId);
          toast.success('Foto salva');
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
      accessibilityLabel={busy ? 'Enviando foto…' : label}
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
