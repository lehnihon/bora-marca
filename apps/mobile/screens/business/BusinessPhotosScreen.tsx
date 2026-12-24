import {
  type BusinessGallery,
  type BusinessGalleryRole,
  businessGallerySchema,
  type BusinessLogo,
  businessLogoSchema,
  type MediaPurpose,
} from '@bora-marca/contracts';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { PhotoUpload } from '../../components/PhotoUpload';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { text, theme } from '../../lib/theme';
import { toast } from '../../lib/toast';

export function BusinessPhotosScreen({ businessId }: { readonly businessId: string }) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const { resource, reload } = useResource(`photos:${businessId}`, async () => {
    const [logo, gallery] = await Promise.all([
      api.request(`${base}/logo`, businessLogoSchema),
      api.request(`${base}/gallery`, businessGallerySchema),
    ]);
    return { logo, gallery };
  });
  return (
    <Screen>
      <Heading title="Logo e fotos" info="As imagens são opcionais." />
      <ResourceView
        shape="photos"
        resource={resource}
        loading="Carregando as imagens…"
        onRetry={reload}
      >
        {(data) => <Photos businessId={businessId} base={base} {...data} />}
      </ResourceView>
    </Screen>
  );
}

const UPLOADS = {
  cover: { purpose: 'business_cover', label: 'Nova capa', submit: 'Salvar capa' },
  gallery: { purpose: 'business_gallery', label: 'Nova foto da galeria', submit: 'Adicionar foto' },
} as const satisfies Record<
  BusinessGalleryRole,
  { purpose: MediaPurpose; label: string; submit: string }
>;

function Photos({
  businessId,
  base,
  logo: initialLogo,
  gallery: initialGallery,
}: {
  readonly businessId: string;
  readonly base: string;
  readonly logo: BusinessLogo;
  readonly gallery: BusinessGallery;
}) {
  const [logo, setLogo] = useState(initialLogo.url);
  const [gallery, setGallery] = useState(initialGallery);
  const [failure, setFailure] = useState<string | null>(null);
  // Recria os formulários depois de salvar, para limpar a foto escolhida.
  const [round, setRound] = useState(0);
  const full = gallery.used >= gallery.limit;
  const photos = gallery.items.filter((item) => item.role === 'gallery');

  /** A logo também conta na cota, então a galeria é lida de novo. */
  async function changeLogo(next: BusinessLogo) {
    setLogo(next.url);
    setGallery(await api.request(`${base}/gallery`, businessGallerySchema));
  }

  async function run(action: () => Promise<void>) {
    setFailure(null);
    try {
      await action();
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <View style={styles.page}>
      {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}

      <View style={styles.section}>
        <Text style={text.heading} accessibilityRole="header">
          Logo ou foto
        </Text>
        {logo ? (
          <>
            <Image source={{ uri: logo }} style={styles.logo} accessibilityLabel="Imagem atual" />
            <Button
              label="Remover imagem"
              variant="text"
              compact
              onPress={() =>
                void run(async () => {
                  await changeLogo(
                    await api.request(`${base}/logo`, businessLogoSchema, { method: 'DELETE' }),
                  );
                  toast.success('Imagem removida');
                })
              }
            />
          </>
        ) : (
          <Text style={text.small}>Sem imagem. Ela aparece na busca ao lado do nome.</Text>
        )}
        <PhotoUpload
          key={round}
          target={{ purpose: 'business_logo', contextId: businessId }}
          label="Nova logo ou foto"
          successMessage="Imagem salva"
          submitLabel="Salvar imagem"
          attach={async (mediaId) => {
            await changeLogo(
              await api.request(`${base}/logo`, businessLogoSchema, {
                method: 'PUT',
                body: { mediaId },
              }),
            );
            setRound((value) => value + 1);
          }}
        />
      </View>

      <View style={styles.section}>
        <Text style={text.heading} accessibilityRole="header">
          Capa e galeria
        </Text>
        <Text style={text.small}>
          {`${String(gallery.used)} de ${String(gallery.limit)} imagens de apresentação em uso (logo, capa e galeria).`}
        </Text>
        {gallery.items.length === 0 ? (
          <Text style={text.small}>Sem capa nem fotos de galeria.</Text>
        ) : null}
        {gallery.items.map((item) => {
          const name = item.role === 'cover' ? 'capa' : `foto ${String(photos.indexOf(item) + 1)}`;
          return (
            <View key={item.mediaId} style={styles.item}>
              <Image
                source={{ uri: item.url }}
                style={styles.photo}
                accessibilityLabel={
                  item.altText ?? (item.role === 'cover' ? 'Capa' : `Foto da galeria: ${name}`)
                }
              />
              <Button
                label={`Remover ${name}`}
                variant="text"
                compact
                onPress={() =>
                  void run(async () => {
                    setGallery(
                      await api.request(`${base}/gallery/${item.mediaId}`, businessGallerySchema, {
                        method: 'DELETE',
                      }),
                    );
                    toast.success('Foto removida');
                  })
                }
              />
            </View>
          );
        })}
        {(['cover', 'gallery'] as const).map((role) =>
          role === 'gallery' && full ? null : (
            <PhotoUpload
              key={`${role}-${String(round)}`}
              target={{ purpose: UPLOADS[role].purpose, contextId: businessId }}
              label={UPLOADS[role].label}
              successMessage="Foto salva"
              submitLabel={UPLOADS[role].submit}
              describable
              attach={async (mediaId, altText) => {
                setGallery(
                  await api.request(`${base}/gallery`, businessGallerySchema, {
                    method: 'POST',
                    body: { mediaId, role, altText },
                  }),
                );
                setRound((value) => value + 1);
              }}
            />
          ),
        )}
        {full ? (
          <Text style={text.small}>
            A cota do plano está cheia. Remova uma imagem para adicionar outra.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: theme.space[6] },
  section: { gap: theme.space[3] },
  item: { gap: theme.space[1] },
  logo: {
    width: 96,
    height: 96,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.subtle,
  },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.subtle,
  },
});
