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
 * `onProgress` recebe de 0 a 100 enquanto o arquivo sobe.
 */
export async function uploadPhoto(
  uri: string,
  target: { readonly purpose: MediaPurpose; readonly contextId: string },
  onProgress?: (percent: number) => void,
): Promise<string | null> {
  const file = await (await fetch(uri)).blob();
  const intent = await api.request('/media/uploads', mediaUploadIntentSchema, {
    method: 'POST',
    body: { ...target, contentType: CONTENT_TYPE, byteSize: file.size },
  });
  await sendFile(intent.upload, file, onProgress);
  const { id } = intent.media;
  await api.request(`/media/${id}/complete`, mediaAssetSchema, { method: 'POST' });
  return (await waitForMedia(id)) ? id : null;
}

const ATTEMPTS = 3;
const RETRY_MS = 1000;

/**
 * Repete o envio quando a conexão cai ou o storage falha (5xx): regravar o mesmo objeto na mesma URL é
 * seguro. Recusa (4xx) não se repete.
 */
async function sendFile(
  upload: { readonly url: string; readonly headers: Record<string, string> },
  file: Blob,
  onProgress?: (percent: number) => void,
): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    onProgress?.(0);
    const status = await put(upload, file, onProgress);
    if (status >= 200 && status < 300) return;
    if ((status >= 400 && status < 500) || attempt === ATTEMPTS) throw networkError();
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS * attempt));
  }
}

/** `XMLHttpRequest` porque o `fetch` não informa o progresso do envio. Status 0 é falha de rede. */
function put(
  upload: { readonly url: string; readonly headers: Record<string, string> },
  file: Blob,
  onProgress?: (percent: number) => void,
): Promise<number> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.open('PUT', upload.url);
    request.withCredentials = false;
    for (const [name, value] of Object.entries(upload.headers)) {
      request.setRequestHeader(name, value);
    }
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      resolve(request.status);
    };
    request.onerror = request.ontimeout = () => {
      resolve(0);
    };
    request.timeout = TIMEOUT_MS;
    request.send(file);
  });
}

const TIMEOUT_MS = 60_000;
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
