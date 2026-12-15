import type { MeResponse } from '@bora-marca/contracts';
import Link from 'next/link';

import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import { modulesFor, roleLabels, routes } from '../lib/navigation';

/**
 * Visão geral sem KPIs: não há fonte de dados operacional ainda (DESIGN_SYSTEM §6.4 exige
 * fonte, período e ação para qualquer número). Mostra papéis e módulos disponíveis.
 */
export function OverviewScreen({ me }: { readonly me: MeResponse }) {
  const modules = modulesFor(me.capabilities.adminRoles).filter(
    (module) => module.href !== routes.overview,
  );
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeading title="Visão geral" />
      <section aria-labelledby="roles-title" className="flex flex-col gap-2">
        <h2 id="roles-title" className="text-lg font-semibold text-ink">
          Seus papéis
        </h2>
        <ul className="flex flex-wrap gap-2">
          {me.capabilities.adminRoles.map((role) => (
            <li
              key={role}
              className="rounded-sm border border-border-strong px-2 py-1 text-sm font-semibold text-ink"
            >
              {roleLabels[role]}
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-secondary">
          Toda ação é autorizada pela API e registrada em auditoria com o motivo informado.
        </p>
      </section>
      <section aria-labelledby="modules-title" className="flex flex-col gap-2">
        <h2 id="modules-title" className="text-lg font-semibold text-ink">
          Módulos disponíveis
        </h2>
        {modules.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {modules.map((module) => (
              <li key={module.href}>
                <Link href={module.href} className="font-semibold">
                  {module.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <Notice tone="info" title="Filas operacionais ainda não existem">
          Claims, moderação, notificações e privacidade entram no backoffice junto com as tarefas
          desses domínios.
        </Notice>
      </section>
    </div>
  );
}
