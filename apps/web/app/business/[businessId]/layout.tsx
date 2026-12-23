import type { ReactNode } from 'react';

import { loadManagedBusinesses } from '../../../lib/api/business';
import { ProBar, ProBell } from '../../../screens/business/ProBar';

/** Só identifica o negócio; sessão e acesso são conferidos por cada página. */
export default async function BusinessLayout({
  children,
  params,
}: {
  readonly children: ReactNode;
  readonly params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const business = (await loadManagedBusinesses())?.find((item) => item.id === businessId);
  return (
    <div className="flex flex-col gap-6">
      <ProBell />
      {business ? <ProBar name={business.name} /> : null}
      {children}
    </div>
  );
}
