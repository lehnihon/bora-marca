'use client';

import { type BusinessLogo, businessLogoSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';

import { Form, UploadField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { waitForMedia } from '../../lib/api/media';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { ActionButton } from '../../components/ActionButton';
import { toast } from '../../lib/toast';
import { cardClass } from '../../components/Detail';

const schema = z.object({ mediaId: z.string().min(1, 'Escolha uma imagem.') });

/** A única imagem do negócio: logo ou foto de quem atende. */
export function LogoForm({
  businessId,
  businessName,
  initial,
}: {
  readonly businessId: string;
  readonly businessName: string;
  readonly initial: BusinessLogo;
}) {
  const [url, setUrl] = useState(initial.url);
  const [failure, setFailure] = useState<string | null>(null);
  // Recria o formulário depois de salvar, para limpar o campo de arquivo.
  const [round, setRound] = useState(0);
  const path = `/businesses/${businessId}/logo`;

  async function remove() {
    setFailure(null);
    try {
      setUrl((await api.request(path, businessLogoSchema, { method: 'DELETE' })).url);
      toast.success('Imagem removida');
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <section aria-labelledby="logo-title" className={cardClass}>
      <h2 id="logo-title" className="font-brand text-lg font-semibold text-ink">
        Logo ou foto
      </h2>
      {url ? (
        <>
          {/* URL assinada e curta: não passa pelo otimizador de imagens. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={`Imagem atual de ${businessName}`}
            width={96}
            height={96}
            className="size-24 rounded-md border border-border-strong object-cover"
          />
          <ActionButton
            onClick={() => remove()}
            className="min-h-11 self-start font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Remover imagem
          </ActionButton>
        </>
      ) : (
        <p className="text-ink-secondary">Sem imagem. Ela aparece na busca ao lado do nome.</p>
      )}
      {failure ? <Notice tone="error" role="alert" title={failure} /> : null}
      <Upload
        key={round}
        businessId={businessId}
        onSaved={(next) => {
          setUrl(next);
          setRound((value) => value + 1);
        }}
      />
    </section>
  );
}

function Upload({
  businessId,
  onSaved,
}: {
  readonly businessId: string;
  readonly onSaved: (url: string | null) => void;
}) {
  const [store] = useState(() =>
    createBitStore<{ mediaId: string }>({
      initialValues: { mediaId: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  async function submit({ mediaId }: { mediaId: string }) {
    try {
      if (!(await waitForMedia(mediaId))) {
        return {
          fieldErrors: {},
          summary: ['Não foi possível usar essa imagem. Envie uma JPG, PNG ou WebP maior.'],
        };
      }
      const saved = await api.request(`/businesses/${businessId}/logo`, businessLogoSchema, {
        method: 'PUT',
        body: { mediaId },
      });
      onSaved(saved.url);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['mediaId'] });
    }
  }

  return (
    <Form
      store={store}
      onSubmit={submit}
      successMessage="Imagem salva"
      submitLabel="Salvar imagem"
      pendingLabel="Salvando…"
    >
      <UploadField
        name="mediaId"
        label="Nova imagem"
        description="JPG, PNG ou WebP de até 10 MB."
        accept="image/jpeg,image/png,image/webp"
        purpose="business_logo"
        contextId={businessId}
      />
    </Form>
  );
}
