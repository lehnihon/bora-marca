import {
  type MediaPurpose,
  mediaAssetSchema,
  mediaUploadIntentSchema,
} from '@bora-marca/contracts';

import { api } from './client';
import { networkError } from './errors';

/** Upload direto: intenção → PUT na URL assinada (sem cookie) → confirmação. Devolve o id da mídia. */
export async function uploadMedia(
  file: File,
  target: { readonly purpose: MediaPurpose; readonly contextId: string },
): Promise<string> {
  const intent = await api.request('/media/uploads', mediaUploadIntentSchema, {
    method: 'POST',
    body: { ...target, contentType: file.type, byteSize: file.size },
  });
  const put = await fetch(intent.upload.url, {
    method: 'PUT',
    headers: intent.upload.headers,
    body: file,
    credentials: 'omit',
  }).catch(() => null);
  if (!put?.ok) throw networkError();
  await api.request(`/media/${intent.media.id}/complete`, mediaAssetSchema, { method: 'POST' });
  return intent.media.id;
}

const POLL_MS = 500;
const POLL_ATTEMPTS = 30;

/** O processamento é assíncrono: espera a imagem ficar pronta. `false` se foi recusada ou demorou demais. */
export async function waitForMedia(mediaId: string): Promise<boolean> {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    const media = await api.request(`/media/${mediaId}`, mediaAssetSchema);
    if (media.status === 'ready') return true;
    if (media.status !== 'processing') return false;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
}
