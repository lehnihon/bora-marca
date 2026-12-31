'use client';

import type { ManagedBusinessSummary } from '@bora-marca/contracts';
import { usePathname } from 'next/navigation';

import { BusinessMark } from '../../components/BusinessMark';
import { businessMode } from '../../lib/business-mode';
import { BusinessSwitcher } from './BusinessSwitcher';

/** Em qual negócio se está, no Hoje do computador; no celular o nome vai no bloco azul. */
export function ProBar({
  businesses,
  businessId,
  name,
}: {
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly businessId: string;
  readonly name: string;
}) {
  if (businessMode(usePathname())?.area !== 'today') return null;
  return (
    <div className="hidden min-w-0 items-center gap-3 md:flex">
      <BusinessMark name={name} url={null} />
      <BusinessSwitcher businesses={businesses} businessId={businessId} name={name} />
    </div>
  );
}
