'use client';

import { usePathname } from 'next/navigation';

import { BusinessMark } from '../../components/BusinessMark';
import { businessMode } from '../../lib/business-mode';

/** Em qual negócio se está, no Hoje do computador; no celular o nome vai no bloco azul. */
export function ProBar({ name }: { readonly name: string }) {
  if (businessMode(usePathname())?.area !== 'today') return null;
  return (
    <div className="hidden min-w-0 items-center gap-3 md:flex">
      <BusinessMark name={name} url={null} />
      <p className="min-w-0 font-semibold break-words text-ink">{name}</p>
    </div>
  );
}
