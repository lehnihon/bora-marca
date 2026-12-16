'use client';

import {
  adminRoleAssignmentSchema,
  revokeAdminRoleRequestSchema,
  type AdminRoleAssignment,
} from '@bora-marca/contracts';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, TextareaField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { roleLabels } from '../../lib/navigation';
import { revokeFormSchema, type RevokeFormValues } from './access-forms';

/** Ação privilegiada: consequência descrita, motivo obrigatório e confirmação (DESIGN_SYSTEM §5). */
export function RevokeDialog({
  assignment,
  onRevoked,
}: {
  readonly assignment: AdminRoleAssignment;
  readonly onRevoked: (assignment: AdminRoleAssignment) => void;
}) {
  const [open, setOpen] = useState(false);
  const [store] = useState(() =>
    createBitStore<RevokeFormValues>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(revokeFormSchema) },
    }),
  );
  const role = roleLabels[assignment.role];

  async function submit(values: RevokeFormValues) {
    const body = revokeAdminRoleRequestSchema.parse(values);
    try {
      const revoked = await api.request(
        `/admin/role-assignments/${encodeURIComponent(assignment.id)}/revoke`,
        adminRoleAssignmentSchema,
        { method: 'POST', body },
      );
      setOpen(false);
      onRevoked(revoked);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, {
        fields: ['reason'],
        messages: {
          conflict:
            'Não foi possível revogar: o papel já estava revogado ou é o último acesso de administração ativo.',
          not_found: 'Esta concessão não existe mais. Recarregue a lista.',
        },
      });
    }
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger className="inline-flex min-h-11 items-center rounded-sm border border-error px-3 text-sm font-semibold text-error hover:bg-error-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        Revogar
        <span className="sr-only">
          {' '}
          {role} de {assignment.userId}
        </span>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-ink/40" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 flex max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-md border border-border-strong bg-raised p-5 text-ink shadow-overlay">
          <AlertDialog.Title className="font-brand text-lg font-semibold">
            Revogar papel de {role}?
          </AlertDialog.Title>
          <AlertDialog.Description className="text-sm text-ink-secondary">
            O usuário <span className="font-mono break-all text-ink">{assignment.userId}</span>{' '}
            perde o acesso deste papel na próxima chamada à API. A revogação fica na auditoria e não
            apaga o histórico.
          </AlertDialog.Description>
          <Form
            store={store}
            onSubmit={submit}
            submitLabel="Revogar papel"
            pendingLabel="Revogando…"
            footer={
              <AlertDialog.Close className="inline-flex min-h-11 items-center justify-center rounded-sm border border-border-strong px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                Cancelar
              </AlertDialog.Close>
            }
          >
            <TextareaField name="reason" label="Motivo da revogação" rows={3} maxLength={500} />
          </Form>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
