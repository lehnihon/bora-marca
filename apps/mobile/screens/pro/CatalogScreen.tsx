import { useState } from 'react';

import { Segmented } from '../../components/Segmented';
import { ProductsScreen } from '../business/ProductsScreen';
import { ServicesScreen } from '../business/ServicesScreen';

const PARTS = [
  { value: 'services', label: 'Serviços' },
  { value: 'products', label: 'Produtos' },
] as const;

/** Aba Catálogo: serviços e produtos do negócio. */
export function CatalogScreen({ businessId }: { readonly businessId: string }) {
  const [part, setPart] = useState<'services' | 'products'>('services');
  const tabs = <Segmented label="Catálogo" options={PARTS} value={part} onChange={setPart} />;
  return part === 'services' ? (
    <ServicesScreen businessId={businessId} header={tabs} />
  ) : (
    <ProductsScreen businessId={businessId} header={tabs} />
  );
}
