import { MAX_REQUEST_ATTACHMENTS, requestAttachmentsSchema } from '@bora-marca/contracts';

import { PhotoSection, type Photos } from '../../components/PhotoSection';
import { api } from '../../lib/api/client';

/** Fotos do pedido: o cliente anexa até 3 antes do aceite; o negócio escolhido só as vê. */
export function RequestPhotos({ requestId }: { readonly requestId: string }) {
  const path = `/service-requests/${encodeURIComponent(requestId)}/attachments`;
  const call = async (
    suffix = '',
    options?: Parameters<typeof api.request>[2],
  ): Promise<Photos> => ({
    ...(await api.request(`${path}${suffix}`, requestAttachmentsSchema, options)),
    limit: MAX_REQUEST_ATTACHMENTS,
  });
  return (
    <PhotoSection
      title="Fotos do pedido"
      subject="do pedido"
      note="Só você e o profissional escolhido veem as fotos. Até 3."
      target={{ purpose: 'request_attachment', contextId: requestId }}
      load={() => call()}
      add={(mediaId) => call('', { method: 'POST', body: { mediaId } })}
      remove={(mediaId) => call(`/${mediaId}`, { method: 'DELETE' })}
    />
  );
}
