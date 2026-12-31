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
import { ActionButton } from '../../components/ActionButton';
import { toast } from '../../lib/toast';
import { cardClass } from '../../components/Detail';
import { dangerButton } from '../../components/danger-class';
import { cn } from '../../lib/cn';

const schema = z.object({
  mediaId: z.string().min(1, 'Escolha uma imagem.'),
  altText: z.string().trim().max(150, 'Use até 150 caracteres.'),
});

/** Até 5 fotos de um item; a lista vem da API com URL assinada curta. */
export function CatalogPhotos({
  businessId,
  itemId,
  itemName,
}: {
  readonly businessId: string;
  readonly itemId: string;
  readonly itemName: string;
}) {
  const path = `/businesses/${businessId}/items/${itemId}/photos`;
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
      toast.success('Foto removida');
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  const full = photos !== null && photos.used >= photos.limit;
  return (
    <section aria-labelledby={`photos-${itemId}`} className={cardClass}>
      <h2 id={`photos-${itemId}`} className="font-brand text-lg font-semibold text-ink">
        Fotos do item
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
              <ActionButton
                onClick={() => remove(item.mediaId)}
                className={cn(dangerButton, 'self-start')}
              >
                Remover foto {index + 1}
              </ActionButton>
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
  onSaved,
}: {
  readonly path: string;
  readonly businessId: string;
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
    <Form
      store={store}
      onSubmit={submit}
      successMessage="Foto adicionada"
      submitLabel="Adicionar foto"
      pendingLabel="Salvando…"
    >
      <UploadField
        name="mediaId"
        label="Nova foto"
        description="JPG, PNG ou WebP de até 10 MB."
        accept="image/jpeg,image/png,image/webp"
        purpose="item_photo"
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
