'use client';

import { type RequestAttachments, requestAttachmentsSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';
import { z } from 'zod';

import { Form, UploadField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { waitForMedia } from '../../lib/api/media';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { ActionButton } from '../../components/ActionButton';
import { toast } from '../../lib/toast';
import { dangerButton } from '../../components/danger-class';
import { cn } from '../../lib/cn';

const schema = z.object({ mediaId: z.string().min(1, 'Escolha uma foto.') });
const MAX = 3;

/** Fotos privadas do pedido: o cliente anexa até 3 antes do aceite; o negócio escolhido só as vê. */
export function AttachmentsSection({ requestId }: { readonly requestId: string }) {
  const path = `/service-requests/${requestId}/attachments`;
  const [data, setData] = useState<RequestAttachments | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .request(path, requestAttachmentsSchema)
      .then((next) => {
        if (active) setData(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [path]);

  async function remove(mediaId: string) {
    setFailure(null);
    try {
      setData(
        await api.request(`${path}/${mediaId}`, requestAttachmentsSchema, { method: 'DELETE' }),
      );
      toast.success('Foto removida');
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  if (!data || (data.items.length === 0 && !data.canEdit)) return null;
  return (
    <section aria-labelledby="attachments-title" className="flex flex-col gap-3">
      <h2 id="attachments-title" className="font-brand text-lg font-semibold text-ink">
        Fotos do pedido
      </h2>
      {data.items.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3">
          {data.items.map((item, index) => (
            <li key={item.mediaId} className="flex flex-col gap-1">
              {/* URL assinada e curta: não passa pelo otimizador de imagens. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={`Foto ${String(index + 1)} do pedido`}
                width={200}
                height={200}
                className="aspect-square w-full rounded-md border border-border-strong object-cover"
              />
              {data.canEdit ? (
                <ActionButton
                  onClick={() => remove(item.mediaId)}
                  className={cn(dangerButton, 'self-start')}
                >
                  Remover foto {index + 1}
                </ActionButton>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-secondary">
          Sem fotos. Elas ajudam o profissional a entender o pedido.
        </p>
      )}
      {failure ? <Notice tone="error" role="alert" title={failure} /> : null}
      {data.canEdit && data.items.length < MAX ? (
        <Upload
          key={round}
          requestId={requestId}
          path={path}
          onSaved={(next) => {
            setData(next);
            setRound((value) => value + 1);
          }}
        />
      ) : null}
      {data.canEdit ? (
        <p className="text-sm text-ink-secondary">
          Só você e o profissional escolhido veem as fotos. Até {MAX} imagens de 5 MB.
        </p>
      ) : null}
    </section>
  );
}

function Upload({
  requestId,
  path,
  onSaved,
}: {
  readonly requestId: string;
  readonly path: string;
  readonly onSaved: (next: RequestAttachments) => void;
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
          summary: ['Não foi possível usar essa foto. Envie uma JPG, PNG ou WebP maior.'],
        };
      }
      onSaved(
        await api.request(path, requestAttachmentsSchema, { method: 'POST', body: { mediaId } }),
      );
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['mediaId'] });
    }
  }

  return (
    <Form
      store={store}
      onSubmit={submit}
      successMessage="Foto anexada"
      submitLabel="Anexar foto"
      pendingLabel="Anexando…"
    >
      <UploadField
        name="mediaId"
        label="Nova foto"
        description="JPG, PNG ou WebP de até 5 MB."
        accept="image/jpeg,image/png,image/webp"
        purpose="request_attachment"
        contextId={requestId}
      />
    </Form>
  );
}
