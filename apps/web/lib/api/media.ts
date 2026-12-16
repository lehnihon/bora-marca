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
