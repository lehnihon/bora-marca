import type { MediaPurpose } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { z } from 'zod';

import { uploadPhoto } from '../lib/api/media';
import { mapSubmitError } from '../lib/forms/server-errors';
import { Form, PhotoField, TextField } from './form';

const schema = z.object({
  photo: z.string().min(1, 'Escolha uma foto.'),
  altText: z.string().trim().max(150, 'Use até 150 caracteres.'),
});

/**
 * Escolher uma foto, enviar e vincular (`attach`). Quem usa troca a `key` depois de salvar, para
 * limpar o campo.
 */
export function PhotoUpload({
  target,
  label,
  submitLabel,
  successMessage,
  attach,
  describable = false,
}: {
  readonly target: { readonly purpose: MediaPurpose; readonly contextId: string };
  readonly label: string;
  readonly submitLabel: string;
  readonly successMessage: string;
  readonly attach: (mediaId: string, altText?: string) => Promise<void>;
  /** Pede a descrição lida por leitor de tela; só onde a foto aparece para o público. */
  readonly describable?: boolean | undefined;
}) {
  const [store] = useState(() =>
    createBitStore<{ photo: string; altText: string }>({
      initialValues: { photo: '', altText: '' },
      validation: { resolver: zodResolver(schema) },
    }),
  );
  const [percent, setPercent] = useState(0);
  return (
    <Form
      store={store}
      onSubmit={async ({ photo, altText }) => {
        try {
          const mediaId = await uploadPhoto(photo, target, setPercent);
          if (!mediaId) {
            return {
              fieldErrors: {},
              summary: ['Não foi possível usar essa foto. Escolha uma imagem maior.'],
            };
          }
          await attach(mediaId, altText.trim() || undefined);
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: [] });
        }
      }}
      successMessage={successMessage}
      submitLabel={submitLabel}
      pendingLabel={percent > 0 && percent < 100 ? `Enviando… ${String(percent)}%` : 'Enviando…'}
    >
      <PhotoField name="photo" label={label} />
      {describable ? <TextField name="altText" label="Descrição da imagem" optional /> : null}
    </Form>
  );
}
