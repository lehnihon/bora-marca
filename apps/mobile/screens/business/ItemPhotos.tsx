import { catalogPhotosSchema } from '@bora-marca/contracts';

import { PhotoSection, type Photos } from '../../components/PhotoSection';
import { api } from '../../lib/api/client';

/** Até 5 fotos de um item. `itemPath` é o recurso do item na API. */
export function ItemPhotos({
  businessId,
  itemPath,
}: {
  readonly businessId: string;
  readonly itemPath: string;
}) {
  const call = async (
    suffix = '',
    options?: Parameters<typeof api.request>[2],
  ): Promise<Photos> => {
    const data = await api.request(`${itemPath}/photos${suffix}`, catalogPhotosSchema, options);
    return { items: data.items, limit: data.limit, canEdit: true };
  };
  return (
    <PhotoSection
      title="Fotos do item"
      subject="do item"
      note="Até 5 fotos. A foto é opcional."
      target={{ purpose: 'item_photo', contextId: businessId }}
      load={() => call()}
      describable
      add={(mediaId, altText) => call('', { method: 'POST', body: { mediaId, altText } })}
      remove={(mediaId) => call(`/${mediaId}`, { method: 'DELETE' })}
    />
  );
}
