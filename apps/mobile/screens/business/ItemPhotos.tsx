import { catalogPhotosSchema } from '@bora-marca/contracts';

import { PhotoSection, type Photos } from '../../components/PhotoSection';
import { api } from '../../lib/api/client';

const KINDS = {
  service: { purpose: 'service_photo', title: 'Fotos do serviço', subject: 'do serviço' },
  product: { purpose: 'product_photo', title: 'Fotos do produto', subject: 'do produto' },
} as const;

/** Até 5 fotos de um serviço ou produto. `itemPath` é o recurso do item na API. */
export function ItemPhotos({
  kind,
  businessId,
  itemPath,
}: {
  readonly kind: keyof typeof KINDS;
  readonly businessId: string;
  readonly itemPath: string;
}) {
  const config = KINDS[kind];
  const call = async (
    suffix = '',
    options?: Parameters<typeof api.request>[2],
  ): Promise<Photos> => {
    const data = await api.request(`${itemPath}/photos${suffix}`, catalogPhotosSchema, options);
    return { items: data.items, limit: data.limit, canEdit: true };
  };
  return (
    <PhotoSection
      title={config.title}
      subject={config.subject}
      note="Até 5 fotos. A foto é opcional."
      target={{ purpose: config.purpose, contextId: businessId }}
      load={() => call()}
      describable
      add={(mediaId, altText) => call('', { method: 'POST', body: { mediaId, altText } })}
      remove={(mediaId) => call(`/${mediaId}`, { method: 'DELETE' })}
    />
  );
}
