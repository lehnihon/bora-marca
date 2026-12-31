'use client';

import { type BusinessGallery, businessGallerySchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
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

const ROLES = {
  cover: { purpose: 'business_cover', label: 'Nova capa', submit: 'Salvar capa' },
  gallery: { purpose: 'business_gallery', label: 'Nova foto da galeria', submit: 'Adicionar foto' },
} as const;

/** Capa e galeria do perfil, dentro da cota de imagens do plano. */
export function GalleryForm({
  businessId,
  businessName,
  initial,
}: {
  readonly businessId: string;
  readonly businessName: string;
  readonly initial: BusinessGallery;
}) {
  const [gallery, setGallery] = useState(initial);
  const [failure, setFailure] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const path = `/businesses/${businessId}/gallery`;
  const full = gallery.used >= gallery.limit;

  async function remove(mediaId: string) {
    setFailure(null);
    try {
      setGallery(
        await api.request(`${path}/${mediaId}`, businessGallerySchema, { method: 'DELETE' }),
      );
      toast.success('Foto removida');
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <section aria-labelledby="gallery-title" className={cardClass}>
      <h2 id="gallery-title" className="font-brand text-lg font-semibold text-ink">
        Capa e galeria
      </h2>
      <p className="text-ink-secondary">
        {gallery.used} de {gallery.limit} imagens de apresentação em uso (logo, capa e galeria).
      </p>
      {gallery.items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gallery.items.map((item, index) => (
            <li key={item.mediaId} className="flex flex-col gap-1">
              {/* URL assinada e curta: não passa pelo otimizador de imagens. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={
                  item.altText ??
                  `${item.role === 'cover' ? 'Capa' : `Foto ${String(index)}`} de ${businessName}`
                }
                width={240}
                height={180}
                className="aspect-4/3 w-full rounded-md border border-border-strong object-cover"
              />
              <span className="text-sm text-ink-secondary">
                {item.role === 'cover' ? 'Capa' : 'Galeria'}
              </span>
              <ActionButton
                onClick={() => remove(item.mediaId)}
                className={cn(dangerButton, 'self-start')}
              >
                Remover {item.role === 'cover' ? 'capa' : `foto ${String(index)}`}
              </ActionButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-secondary">Sem capa nem fotos de galeria.</p>
      )}
      {failure ? <Notice tone="error" role="alert" title={failure} /> : null}
      {(['cover', 'gallery'] as const).map((role) => (
        <Upload
          key={`${role}-${String(round)}`}
          businessId={businessId}
          role={role}
          disabled={role === 'gallery' && full}
          onSaved={(next) => {
            setGallery(next);
            setRound((value) => value + 1);
          }}
        />
      ))}
      {full ? (
        <p className="text-ink-secondary">
          A cota do plano está cheia. Remova uma imagem para adicionar outra.
        </p>
      ) : null}
    </section>
  );
}

function Upload({
  businessId,
  role,
  disabled,
  onSaved,
}: {
  readonly businessId: string;
  readonly role: keyof typeof ROLES;
  readonly disabled: boolean;
  readonly onSaved: (gallery: BusinessGallery) => void;
}) {
  const [store] = useState(() =>
    createBitStore<{ mediaId: string; altText: string }>({
      initialValues: { mediaId: '', altText: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  const config = ROLES[role];

  async function submit({ mediaId, altText }: { mediaId: string; altText: string }) {
    try {
      if (!(await waitForMedia(mediaId))) {
        return {
          fieldErrors: {},
          summary: ['Não foi possível usar essa imagem. Envie uma JPG, PNG ou WebP maior.'],
        };
      }
      onSaved(
        await api.request(`/businesses/${businessId}/gallery`, businessGallerySchema, {
          method: 'POST',
          body: { mediaId, role, ...(altText.trim() && { altText }) },
        }),
      );
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['mediaId', 'altText'] });
    }
  }

  if (disabled) return null;
  return (
    <Form
      store={store}
      onSubmit={submit}
      successMessage="Foto salva"
      submitLabel={config.submit}
      pendingLabel="Salvando…"
    >
      <UploadField
        name="mediaId"
        label={config.label}
        description="JPG, PNG ou WebP de até 10 MB."
        accept="image/jpeg,image/png,image/webp"
        purpose={config.purpose}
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
