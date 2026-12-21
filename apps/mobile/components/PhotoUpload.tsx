import type { MediaPurpose } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';

import { uploadPhoto } from '../lib/api/media';
import { mapSubmitError } from '../lib/forms/server-errors';
import { Form, PhotoField } from './form';

const schema = z.object({ photo: z.string().min(1, 'Escolha uma foto.') });

/**
 * Escolher uma foto, enviar e vincular (`attach`). Quem usa troca a `key` depois de salvar, para
 * limpar o campo.
 */
export function PhotoUpload({
  target,
  label,
  submitLabel,
  attach,
}: {
  readonly target: { readonly purpose: MediaPurpose; readonly contextId: string };
  readonly label: string;
  readonly submitLabel: string;
  readonly attach: (mediaId: string) => Promise<void>;
}) {
  const [store] = useState(() =>
    createBitStore<{ photo: string }>({
      initialValues: { photo: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async ({ photo }) => {
        try {
          const mediaId = await uploadPhoto(photo, target);
          if (!mediaId) {
            return {
              fieldErrors: {},
              summary: ['Não foi possível usar essa foto. Escolha uma imagem maior.'],
            };
          }
          await attach(mediaId);
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: [] });
        }
      }}
      submitLabel={submitLabel}
      pendingLabel="Enviando…"
    >
      <PhotoField name="photo" label={label} />
    </Form>
  );
}
