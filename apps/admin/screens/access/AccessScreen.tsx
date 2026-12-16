'use client';

import { adminRoleAssignmentSchema, type AdminRoleAssignment } from '@bora-marca/contracts';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api, type Page } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { roleLabels } from '../../lib/navigation';
import { formatInstant, upsertAssignment } from './access-forms';
import { GrantRoleForm } from './GrantRoleForm';
import { RevokeDialog } from './RevokeDialog';

const PAGE_LIMIT = 50;

/** Concessões administrativas: tabela densa, concessão e revogação auditadas. */
export function AccessScreen({
  initial,
  timeZone,
}: {
  readonly initial: Page<AdminRoleAssignment>;
  readonly timeZone: string;
}) {
  const [rows, setRows] = useState<AdminRoleAssignment[]>(initial.items);
  const [cursor, setCursor] = useState(initial.page.hasMore ? initial.page.nextCursor : null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function loadMore() {
    if (!cursor) return;
    setLoading(true);
    setLoadError(null);
    try {
      const page = await api.requestPage(
        `/admin/role-assignments?limit=${String(PAGE_LIMIT)}&cursor=${encodeURIComponent(cursor)}`,
        adminRoleAssignmentSchema,
      );
      setRows((current) => [...current, ...page.items]);
      setCursor(page.page.hasMore ? page.page.nextCursor : null);
    } catch (error) {
      setLoadError(describeApiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Acessos administrativos"
        lead="Quem tem papel no backoffice. Conceder e revogar exige motivo e fica na auditoria."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <section aria-labelledby="assignments-title" className="flex min-w-0 flex-col gap-3">
          <h2 id="assignments-title" className="text-lg font-semibold text-ink">
            Concessões
          </h2>
          {rows.length === 0 ? (
            <p className="text-ink-secondary">Nenhuma concessão registrada.</p>
          ) : (
            <div
              className="relative overflow-x-auto rounded-sm border border-border-subtle"
              tabIndex={0}
              role="region"
              aria-label="Tabela de concessões"
            >
              <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
                <thead className="bg-subtle text-ink">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Usuário
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Papel
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Situação
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Concedido em
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Concedido por
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-t border-border-subtle align-middle">
                      <td className="px-3 py-2 font-mono break-all text-ink">{row.userId}</td>
                      <td className="px-3 py-2 text-ink">{roleLabels[row.role]}</td>
                      <td className="px-3 py-2">
                        {row.revokedAt ? (
                          <span className="text-ink-secondary">
                            Revogado em{' '}
                            <time dateTime={row.revokedAt}>
                              {formatInstant(row.revokedAt, timeZone)}
                            </time>
                          </span>
                        ) : (
                          <span className="font-semibold text-success">Ativo</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-ink">
                        <time dateTime={row.grantedAt}>
                          {formatInstant(row.grantedAt, timeZone)}
                        </time>
                      </td>
                      <td className="px-3 py-2 font-mono break-all text-ink-secondary">
                        {row.grantedByUserId ?? 'Não registrado'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.revokedAt ? null : (
                          <RevokeDialog
                            assignment={row}
                            onRevoked={(revoked) => {
                              setRows((current) => upsertAssignment(current, revoked));
                              setStatus(`Papel de ${roleLabels[revoked.role]} revogado.`);
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {loadError ? <Notice tone="error" role="alert" title={loadError} /> : null}
          {cursor ? (
            <div>
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loading}
                className="inline-flex min-h-11 items-center rounded-sm border border-border-strong bg-raised px-4 text-sm font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-progress"
              >
                {loading ? 'Carregando…' : 'Carregar mais'}
              </button>
            </div>
          ) : null}
        </section>
        <GrantRoleForm
          onGranted={(assignment) => {
            setRows((current) => upsertAssignment(current, assignment));
            setStatus(`Papel de ${roleLabels[assignment.role]} concedido.`);
          }}
        />
      </div>
    </div>
  );
}
