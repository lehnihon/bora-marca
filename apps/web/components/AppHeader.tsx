import Link from 'next/link';

import { routes } from '../lib/navigation';
import { Logo } from './Logo';
import { AlertBell } from './AlertBell';
import { TopNav } from './AppNav';

/** Cabeçalho do tablet para cima: marca e menu principal. */
export function AppHeader({
  professional,
  businessId,
}: {
  readonly professional: boolean;
  readonly businessId?: string | undefined;
}) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-raised px-4 py-3 font-semibold text-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:outline-2 focus:outline-focus"
      >
        Pular para o conteúdo
      </a>
      {/* No celular as telas são limpas: a navegação fica nas abas de baixo. */}
      <header className="hidden border-b border-border-subtle bg-raised md:block">
        <div className="mx-auto flex w-full max-w-site flex-wrap items-center justify-between gap-x-3 px-4 py-2 sm:px-6">
          <Link
            href={routes.home}
            className="flex shrink-0 items-center rounded-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Logo preload />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <TopNav professional={professional} businessId={businessId} />
            <div className="hidden md:block">
              <AlertBell panel />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
