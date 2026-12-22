'use client';

import { usePathname } from 'next/navigation';

import { BusinessMark } from '../../components/BusinessMark';
import { ButtonLink } from '../../components/ButtonLink';
import { businessMode } from '../../lib/business-mode';
import { routes } from '../../lib/navigation';

/** Deixa claro em qual negócio se está e devolve ao modo cliente. */
export function ProBar({ name }: { readonly name: string }) {
  const pathname = usePathname();
  // Só em Hoje e Negócio; as demais telas ficam limpas, com as abas embaixo.
  const area = businessMode(pathname)?.area;
  if (area !== 'today' && !/^\/business\/[^/]+$/.test(pathname)) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <BusinessMark name={name} url={null} />
        <p className="min-w-0 font-semibold break-words text-ink">
          {name}
          <span className="block text-sm font-normal text-ink-secondary">Modo profissional</span>
        </p>
      </div>
      <ButtonLink href={routes.account} variant="secondary">
        Usar como cliente
      </ButtonLink>
    </div>
  );
}
