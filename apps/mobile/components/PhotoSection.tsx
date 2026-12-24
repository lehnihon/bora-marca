import type { MediaPurpose } from '@bora-marca/contracts';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { describeApiError } from '../lib/api/errors';
import { text, theme } from '../lib/theme';
import { Button } from './Button';
import { Notice } from './Notice';
import { PhotoUpload } from './PhotoUpload';
import { toast } from '../lib/toast';

export interface Photos {
  readonly items: readonly {
    readonly mediaId: string;
    readonly url: string;
    readonly altText?: string | null;
  }[];
  readonly canEdit: boolean;
  readonly limit: number;
}

/**
 * Fotos privadas de um pedido ou item do catálogo: ver, anexar e remover. Sem acesso ou sem nada a
 * mostrar, a seção não aparece (quem não pode ver recebe erro da API).
 */
export function PhotoSection({
  title,
  subject,
  note,
  target,
  load,
  add,
  remove,
  describable,
}: {
  readonly title: string;
  /** Usado no texto alternativo: "Foto 1 do pedido". */
  readonly subject: string;
  readonly note: string;
  readonly target: { readonly purpose: MediaPurpose; readonly contextId: string };
  readonly load: () => Promise<Photos>;
  readonly add: (mediaId: string, altText?: string) => Promise<Photos>;
  readonly describable?: boolean;
  readonly remove: (mediaId: string) => Promise<Photos>;
}) {
  const [photos, setPhotos] = useState<Photos | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (next) => {
        if (active) setPhotos(next);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
    // As funções mudam a cada render; a carga depende só de quem é dono das fotos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.contextId]);

  if (!photos || (photos.items.length === 0 && !photos.canEdit)) return null;

  async function drop(mediaId: string) {
    setFailure(null);
    try {
      setPhotos(await remove(mediaId));
      toast.success('Foto removida');
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <View style={styles.section}>
      <Text style={text.heading} accessibilityRole="header">
        {title}
      </Text>
      {photos.items.map((item, index) => (
        <View key={item.mediaId} style={styles.photo}>
          <Image
            source={{ uri: item.url }}
            style={styles.image}
            accessibilityLabel={item.altText ?? `Foto ${String(index + 1)} ${subject}`}
          />
          {photos.canEdit ? (
            <Button
              label={`Remover foto ${String(index + 1)}`}
              variant="text"
              compact
              onPress={() => drop(item.mediaId)}
            />
          ) : null}
        </View>
      ))}
      {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
      {photos.canEdit && photos.items.length < photos.limit ? (
        <PhotoUpload
          key={round}
          target={target}
          label="Nova foto"
          successMessage="Foto anexada"
          submitLabel="Anexar foto"
          describable={describable}
          attach={async (mediaId, altText) => {
            setPhotos(await add(mediaId, altText));
            setRound((value) => value + 1);
          }}
        />
      ) : null}
      {photos.canEdit ? <Text style={text.small}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: theme.space[3] },
  photo: { gap: theme.space[1] },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.subtle,
  },
});
