import type { ReactNode } from 'react';

import { loadAlerts } from '../lib/api/alerts';
import type { StaffAccess } from '../lib/auth/guard';
import { resolveServerEnv } from '../lib/server-env';
import { AccessDeniedScreen } from '../screens/AccessDeniedScreen';
import { ServiceUnavailableScreen } from '../screens/ServiceUnavailableScreen';
import { AdminShell } from './AdminShell';
import { Notice } from './Notice';

const { appEnv } = resolveServerEnv(process.env);

/**
 * Moldura das páginas protegidas a partir do resultado do guard. Sem papel algum: tela de
 * acesso restrito, sem shell. Com papel, mas sem o exigido: shell + aviso, sem dados.
 */
export async function BackofficeFrame({
  access,
  children,
}: {
  readonly access: StaffAccess;
  readonly children: ReactNode;
}) {
  const alerts = access.status === 'unavailable' ? {} : await loadAlerts();
  if (access.status === 'unavailable') return <ServiceUnavailableScreen />;
  if (access.status === 'denied' && access.me.capabilities.adminRoles.length === 0) {
    return <AccessDeniedScreen email={access.me.user.email} />;
  }
  return (
    <AdminShell me={access.me} environment={appEnv} alerts={alerts}>
      {access.status === 'granted' ? (
        children
      ) : (
        <Notice tone="warning" role="alert" title="Seu papel não dá acesso a este módulo">
          Peça a uma pessoa com papel de administração para revisar seus acessos, se necessário.
        </Notice>
      )}
    </AdminShell>
  );
}
