import Link from 'next/link';

import { routes } from '../lib/navigation';
import { Logo } from './Logo';
import { NavLink } from './NavLink';

/**
 * Cabeçalho do web app: marca + navegação principal sempre visível (os destinos ficam
 * visíveis em 320px), sem menu escondido para as jornadas centrais.
 */
export function AppHeader() {
  return (
    <header className="border-b border-border-subtle bg-raised">
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-raised px-4 py-3 font-semibold text-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:outline-2 focus:outline-focus"
      >
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex w-full max-w-site flex-wrap items-center justify-between gap-x-3 px-4 py-2 sm:px-6">
        <Link
          href={routes.home}
          className="flex shrink-0 items-center rounded-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Logo preload />
        </Link>
        <nav aria-label="Principal">
          <ul className="flex flex-wrap items-center sm:gap-2">
            <li>
              <NavLink href={routes.home}>Início</NavLink>
            </li>
            <li>
              <NavLink href={routes.search}>Buscar</NavLink>
            </li>
            <li>
              <NavLink href={routes.business}>Negócios</NavLink>
            </li>
            <li>
              <NavLink href={routes.account}>Conta</NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
