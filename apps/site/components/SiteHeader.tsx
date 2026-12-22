import Link from 'next/link';

import { webLink } from '../lib/site-config';
import { ButtonLink } from './ButtonLink';
import { Logo } from './Logo';

const navItems = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#para-negocios', label: 'Para negócios' },
  { href: '#perguntas-frequentes', label: 'Perguntas frequentes' },
] as const;

/**
 * Header do site. O menu compacto usa <details>/<summary> nativos: funciona por teclado e leitor
 * de tela sem JavaScript no cliente.
 */
export function SiteHeader({ overHero = false }: { readonly overHero?: boolean }) {
  return (
    <header
      className={`top-0 z-10 w-full border-b border-border-subtle bg-canvas ${overHero ? 'header-over-hero fixed' : 'sticky'}`}
    >
      <a
        href="#conteudo"
        className="sr-only rounded-sm bg-raised px-4 py-3 font-semibold focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex max-w-site items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center"
          aria-label="Bora Marca?, página inicial"
        >
          <Logo preload />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="header-link link-soft inline-flex min-h-11 items-center font-semibold text-ink"
            >
              {item.label}
            </a>
          ))}
          <span className="header-cta">
            <ButtonLink href={webLink('/')}>Encontrar profissionais</ButtonLink>
          </span>
        </nav>

        <details className="group relative lg:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-sm border border-border-strong bg-raised px-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fechar menu</span>
          </summary>
          <nav
            aria-label="Principal"
            className="absolute right-0 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-md border border-border-subtle bg-raised p-2 shadow-overlay"
          >
            <ul className="flex flex-col">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="flex min-h-11 items-center rounded-sm px-3 font-semibold text-ink no-underline hover:bg-subtle"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li className="mt-2 border-t border-border-subtle pt-2">
                <a
                  href={webLink('/')}
                  className="flex min-h-11 items-center justify-center rounded-sm bg-action-primary px-3 font-semibold text-inverse no-underline"
                >
                  Encontrar profissionais
                </a>
              </li>
            </ul>
          </nav>
        </details>
      </div>
    </header>
  );
}
