'use client';

import {
  adminRoleAssignmentSchema,
  grantAdminRoleRequestSchema,
  type AdminRoleAssignment,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SelectField, TextareaField, TextField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { grantFormSchema, roleOptions, type GrantFormValues } from './access-forms';

const initialValues: GrantFormValues = { userId: '', role: '', reason: '' };

export function GrantRoleForm({
  onGranted,
}: {
  readonly onGranted: (assignment: AdminRoleAssignment) => void;
}) {
  const [store] = useState(() =>
    createBitStore<GrantFormValues>({
      initialValues,
      validation: { resolver: zodResolver(grantFormSchema) },
    }),
  );

  async function submit(values: GrantFormValues) {
    const body = grantAdminRoleRequestSchema.parse(values);
    try {
      const assignment = await api.request('/admin/role-assignments', adminRoleAssignmentSchema, {
        method: 'POST',
        body,
      });
      store.write.setValues(initialValues, { rebase: true });
      onGranted(assignment);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, {
        fields: ['userId', 'role', 'reason'],
        messages: {
          conflict: 'Este usuário já tem esse papel ativo. Confira a lista antes de conceder.',
          forbidden: 'Somente o papel de administração pode conceder acessos.',
        },
      });
    }
  }

  return (
    <section aria-labelledby="grant-title" className="flex flex-col gap-4">
      <h2 id="grant-title" className="text-lg font-semibold text-ink">
        Conceder papel
      </h2>
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="grant-title"
        submitLabel="Conceder papel"
        pendingLabel="Concedendo…"
      >
        <TextField
          name="userId"
          label="ID do usuário"
          autoComplete="off"
          description="Identificador da conta (não é o e-mail)."
        />
        <SelectField name="role" label="Papel" options={roleOptions} />
        <TextareaField
          name="reason"
          label="Motivo"
          rows={3}
          maxLength={500}
          description="Fica registrado na auditoria. Entre 5 e 500 caracteres."
        />
      </Form>
    </section>
  );
}
