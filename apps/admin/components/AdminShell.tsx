import type { MeResponse } from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { modulesFor, roleLabels, routes } from '../lib/navigation';
import { Logo } from './Logo';
import { SidebarLink } from './SidebarLink';
import { SignOutButton } from './SignOutButton';

/**
 * Estação operacional (DESIGN_SYSTEM §6.4): topbar com ambiente e usuário, sidebar só com os
 * módulos permitidos ao papel. Abaixo de `lg` a sidebar vira uma lista horizontal no topo.
 */
export function AdminShell({
  me,
  environment,
  alerts = {},
  children,
}: {
  readonly me: MeResponse;
  readonly environment: string;
  /** Pendências por rota de módulo; ausente, sem contador. */
  readonly alerts?: Record<string, number>;
  readonly children: ReactNode;
}) {
  const modules = modulesFor(me.capabilities.adminRoles);
  const roles = me.capabilities.adminRoles.map((role) => roleLabels[role]).join(', ');
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-raised px-4 py-3 font-semibold text-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-raised px-4 py-2">
        <div className="flex items-center gap-3">
          <Link
            href={routes.overview}
            className="flex items-center rounded-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Logo preload />
          </Link>
          <span className="font-brand text-sm font-semibold text-ink">Backoffice</span>
          <EnvironmentBadge environment={environment} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink-secondary">
            <span className="sr-only">Conectado como </span>
            <span className="font-semibold break-all text-ink">{me.user.email}</span>
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, papéis: </span>
            {roles}
          </p>
          <SignOutButton />
        </div>
      </header>
      <div className="flex flex-1 flex-col lg:flex-row">
        <nav
          aria-label="Módulos"
          className="border-b border-border-subtle bg-raised px-2 py-2 lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0 lg:py-4"
        >
          <ul className="relative flex gap-1 overflow-x-auto lg:flex-col">
            {modules.map((module) => (
              <li key={module.href} className="shrink-0">
                <SidebarLink href={module.href} pending={alerts[module.href]}>
                  {module.label}
                </SidebarLink>
              </li>
            ))}
          </ul>
        </nav>
        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

/** Ambiente sempre visível em texto, para não confundir staging com produção. */
function EnvironmentBadge({ environment }: { readonly environment: string }) {
  const production = environment === 'production';
  const label = production ? 'Produção' : environment === 'staging' ? 'Staging' : 'Desenvolvimento';
  return (
    <span
      className={
        production
          ? 'rounded-sm border border-error bg-error-surface px-2 py-0.5 text-xs font-semibold text-error'
          : 'rounded-sm border border-border-strong bg-subtle px-2 py-0.5 text-xs font-semibold text-ink'
      }
    >
      Ambiente: {label}
    </span>
  );
}
