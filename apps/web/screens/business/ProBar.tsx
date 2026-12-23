'use client';

import { usePathname } from 'next/navigation';

import { AlertBell } from '../../components/AlertBell';
import { BusinessMark } from '../../components/BusinessMark';
import { businessMode } from '../../lib/business-mode';

/** No celular, o sino no topo das abas do modo profissional. */
export function ProBell() {
  const pathname = usePathname();
  if (!/^\/business\/[^/]+(\/(today|opportunities|agenda|items))?$/.test(pathname)) return null;
  return (
    <div className="-mb-4 flex justify-end md:hidden">
      <AlertBell />
    </div>
  );
}

/** Deixa claro em qual negócio se está. */
export function ProBar({ name }: { readonly name: string }) {
  const pathname = usePathname();
  // Só em Hoje e Negócio; as demais telas ficam limpas, com as abas embaixo.
  const area = businessMode(pathname)?.area;
  if (area !== 'today' && !/^\/business\/[^/]+$/.test(pathname)) return null;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <BusinessMark name={name} url={null} />
      <p className="min-w-0 font-semibold break-words text-ink">{name}</p>
    </div>
  );
}
