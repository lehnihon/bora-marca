'use client';

import { type MeResponse, userProfileSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import { Form, UploadField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { waitForMedia } from '../../lib/api/media';
import { mapSubmitError } from '../../lib/forms/server-errors';

const schema = z.object({ mediaId: z.string().min(1, 'Escolha uma foto.') });

/** Foto opcional e privada: o negócio só a vê depois da contratação (ADR 0023). */
export function PhotoForm({ profile }: { readonly profile: MeResponse['profile'] }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [store] = useState(() =>
    createBitStore<z.infer<typeof schema>>({
      initialValues: { mediaId: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  async function save(mediaId: string | null) {
    await api.request('/me/photo', userProfileSchema, { method: 'PUT', body: { mediaId } });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {failed ? (
        <Notice tone="error" role="alert" title="Não foi possível salvar a foto agora" />
      ) : null}
      <Form
        store={store}
        onSubmit={async ({ mediaId }) => {
          setFailed(false);
          try {
            if (!(await waitForMedia(mediaId))) {
              setFailed(true);
              return undefined;
            }
            await save(mediaId);
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['mediaId'] });
          }
        }}
        successMessage="Foto salva"
        submitLabel="Salvar foto"
        pendingLabel="Salvando…"
      >
        <UploadField
          name="mediaId"
          label="Foto de perfil"
          description="JPG, PNG ou WebP até 5 MB. O negócio só vê depois que você contratar."
          accept="image/jpeg,image/png,image/webp"
          purpose="customer_photo"
          contextId={profile.id}
        />
      </Form>
      {profile.photoUrl ? (
        <button
          type="button"
          onClick={() => {
            void save(null).catch(() => {
              setFailed(true);
            });
          }}
          className="inline-flex min-h-11 w-fit items-center font-semibold text-error"
        >
          Remover foto
        </button>
      ) : null}
    </div>
  );
}
