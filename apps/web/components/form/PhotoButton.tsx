'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { z } from 'zod';

import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { uploadMedia, waitForMedia } from '../../lib/api/media';
import { toast } from '../../lib/toast';
import { PlusIcon } from '../icons';

const schema = z.object({ mediaId: z.string().min(1, 'Escolha uma foto.') });
/** A resposta não é lida: a página é recarregada. */
const saved = z.unknown();

/**
 * O "+" sobre uma foto (conta ou logo do negócio): escolher o arquivo já envia e salva; com foto,
 * substitui.
 */
export function PhotoButton({
  purpose = 'customer_photo',
  contextId,
  savePath = '/me/photo',
  label = 'Trocar foto',
  inputLabel = 'Arquivo da foto de perfil',
}: {
  readonly purpose?: 'customer_photo' | 'business_logo';
  readonly contextId: string;
  /** Rota que liga a imagem enviada ao dono. */
  readonly savePath?: string;
  readonly label?: string;
  readonly inputLabel?: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [store] = useState(() =>
    createBitStore<z.infer<typeof schema>>({
      initialValues: { mediaId: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  async function choose(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadMedia(file, { purpose, contextId });
      store.write.setField('mediaId', uploaded);
      await store.write.submit(async ({ mediaId }) => {
        try {
          if (!(await waitForMedia(mediaId))) {
            toast.error('Não foi possível usar essa foto. Escolha uma imagem maior');
            return;
          }
          await api.request(savePath, saved, { method: 'PUT', body: { mediaId } });
          toast.success('Foto salva');
          router.refresh();
        } catch (error) {
          toast.error(describeApiError(error));
        }
      });
    } catch (error) {
      toast.error(describeApiError(error));
    } finally {
      setBusy(false);
      // Permite escolher o mesmo arquivo outra vez.
      if (input.current) input.current.value = '';
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={busy ? 'Enviando foto…' : label}
        aria-busy={busy}
        disabled={busy}
        onClick={() => input.current?.click()}
        className="absolute -right-1 -bottom-1 flex size-11 items-center justify-center rounded-full bg-action-accent text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inverse disabled:cursor-progress disabled:opacity-60"
      >
        <PlusIcon />
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={inputLabel}
        tabIndex={-1}
        onChange={(event) => void choose(event.target.files?.[0])}
        className="sr-only"
      />
    </>
  );
}
