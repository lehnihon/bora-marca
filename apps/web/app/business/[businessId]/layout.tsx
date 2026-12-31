import type { ReactNode } from 'react';

import { loadManagedBusinesses } from '../../../lib/api/business';
import { ProBar } from '../../../screens/business/ProBar';

/** Só identifica o negócio; sessão e acesso são conferidos por cada página. */
export default async function BusinessLayout({
  children,
  params,
}: {
  readonly children: ReactNode;
  readonly params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const businesses = (await loadManagedBusinesses()) ?? [];
  const business = businesses.find((item) => item.id === businessId);
  return (
    <div className="flex flex-col gap-6">
      {business ? (
        <ProBar businesses={businesses} businessId={business.id} name={business.name} />
      ) : null}
      {children}
    </div>
  );
}
