'use client';

import {
  type CatalogPhotos as CatalogPhotosData,
  catalogPhotosSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';
import { z } from 'zod';

import { Form, TextField, UploadField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { waitForMedia } from '../../lib/api/media';
import { mapSubmitError } from '../../lib/forms/server-errors';

const schema = z.object({
  mediaId: z.string().min(1, 'Escolha uma imagem.'),
  altText: z.string().trim().max(150, 'Use até 150 caracteres.'),
});

const KINDS = {
  service: { segment: 'services', purpose: 'service_photo', noun: 'serviço' },
  product: { segment: 'products', purpose: 'product_photo', noun: 'produto' },
} as const;

/** Até 5 fotos de um serviço ou produto; a lista vem da API com URL assinada curta. */
export function CatalogPhotos({
  businessId,
  itemId,
  itemName,
  kind,
}: {
  readonly businessId: string;
  readonly itemId: string;
  readonly itemName: string;
  readonly kind: keyof typeof KINDS;
}) {
  const config = KINDS[kind];
  const path = `/businesses/${businessId}/${config.segment}/${itemId}/photos`;
  const [photos, setPhotos] = useState<CatalogPhotosData | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .request(path, catalogPhotosSchema)
      .then((value) => {
        if (active) setPhotos(value);
      })
      .catch((error: unknown) => {
        if (active) setFailure(describeApiError(error));
      });
    return () => {
      active = false;
    };
  }, [path]);

  async function remove(mediaId: string) {
    setFailure(null);
    try {
      setPhotos(await api.request(`${path}/${mediaId}`, catalogPhotosSchema, { method: 'DELETE' }));
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  const full = photos !== null && photos.used >= photos.limit;
  return (
    <section aria-labelledby={`photos-${itemId}`} className="flex flex-col gap-3">
      <h2 id={`photos-${itemId}`} className="font-brand text-lg font-semibold text-ink">
        Fotos do {config.noun}
      </h2>
      {photos ? (
        <p className="text-ink-secondary">
          {photos.used} de {photos.limit} fotos em uso.
        </p>
      ) : null}
      {photos && photos.items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.items.map((item, index) => (
            <li key={item.mediaId} className="flex flex-col gap-1">
              {/* URL assinada e curta: não passa pelo otimizador de imagens. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.altText ?? `Foto ${String(index + 1)} de ${itemName}`}
                width={240}
                height={180}
                className="aspect-4/3 w-full rounded-md border border-border-strong object-cover"
              />
              <button
                type="button"
                onClick={() => void remove(item.mediaId)}
                className="min-h-11 self-start font-semibold text-ink underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Remover foto {index + 1}
              </button>
            </li>
          ))}
        </ul>
      ) : photos ? (
        <p className="text-ink-secondary">Sem fotos. A foto é opcional.</p>
      ) : null}
      {failure ? <Notice tone="error" role="alert" title={failure} /> : null}
      {photos && !full ? (
        <Upload
          key={round}
          path={path}
          businessId={businessId}
          purpose={config.purpose}
          onSaved={(next) => {
            setPhotos(next);
            setRound((value) => value + 1);
          }}
        />
      ) : null}
      {full ? (
        <p className="text-ink-secondary">
          O limite de fotos foi atingido. Remova uma foto para adicionar outra.
        </p>
      ) : null}
    </section>
  );
}

function Upload({
  path,
  businessId,
  purpose,
  onSaved,
}: {
  readonly path: string;
  readonly businessId: string;
  readonly purpose: 'service_photo' | 'product_photo';
  readonly onSaved: (photos: CatalogPhotosData) => void;
}) {
  const [store] = useState(() =>
    createBitStore<{ mediaId: string; altText: string }>({
      initialValues: { mediaId: '', altText: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  async function submit({ mediaId, altText }: { mediaId: string; altText: string }) {
    try {
      if (!(await waitForMedia(mediaId))) {
        return {
          fieldErrors: {},
          summary: ['Não foi possível usar essa imagem. Envie uma JPG, PNG ou WebP maior.'],
        };
      }
      onSaved(
        await api.request(path, catalogPhotosSchema, {
          method: 'POST',
          body: { mediaId, ...(altText.trim() && { altText }) },
        }),
      );
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['mediaId', 'altText'] });
    }
  }

  return (
    <Form store={store} onSubmit={submit} submitLabel="Adicionar foto" pendingLabel="Salvando…">
      <UploadField
        name="mediaId"
        label="Nova foto"
        description="JPG, PNG ou WebP de até 10 MB."
        accept="image/jpeg,image/png,image/webp"
        purpose={purpose}
        contextId={businessId}
      />
      <TextField
        name="altText"
        label="Descrição da imagem"
        description="Lida por quem usa leitor de tela. Ex.: Quadro de luz instalado."
        optional
      />
    </Form>
  );
}
