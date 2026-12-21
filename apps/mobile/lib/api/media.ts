import {
  type MediaPurpose,
  mediaAssetSchema,
  mediaUploadIntentSchema,
} from '@bora-marca/contracts';

import { api } from './client';
import { networkError } from './errors';

const CONTENT_TYPE = 'image/jpeg';

/**
 * Upload direto: intenção → PUT na URL assinada (sem sessão) → confirmação → espera o processamento.
 * `uri` é o JPEG local já reduzido. Devolve `null` quando o servidor recusa a imagem ou demora demais.
 */
export async function uploadPhoto(
  uri: string,
  target: { readonly purpose: MediaPurpose; readonly contextId: string },
): Promise<string | null> {
  const file = await (await fetch(uri)).blob();
  const intent = await api.request('/media/uploads', mediaUploadIntentSchema, {
    method: 'POST',
    body: { ...target, contentType: CONTENT_TYPE, byteSize: file.size },
  });
  const put = await fetch(intent.upload.url, {
    method: 'PUT',
    headers: intent.upload.headers,
    body: file,
    credentials: 'omit',
  }).catch(() => null);
  if (!put?.ok) throw networkError();
  const { id } = intent.media;
  await api.request(`/media/${id}/complete`, mediaAssetSchema, { method: 'POST' });
  return (await waitForMedia(id)) ? id : null;
}

const POLL_MS = 500;
const POLL_ATTEMPTS = 30;

async function waitForMedia(mediaId: string): Promise<boolean> {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    const media = await api.request(`/media/${mediaId}`, mediaAssetSchema);
    if (media.status === 'ready') return true;
    if (media.status !== 'processing') return false;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
}
