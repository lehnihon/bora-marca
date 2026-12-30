'use client';

import {
  type ManagedItem,
  type ManagedStaff,
  managedStaffSchema,
  staffInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CheckboxField, Form, TextareaField, TextField } from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { RemoveItem } from './RemoveItem';
import {
  serviceField,
  staffFormFields,
  staffFormSchema,
  type StaffFormValues,
  toStaffFormValues,
  toStaffInput,
} from './staff-form';
import { DetailCard } from '../../components/Detail';

export function StaffFormScreen({
  businessId,
  member,
  services,
}: {
  readonly businessId: string;
  readonly member: ManagedStaff | null;
  readonly services: readonly ManagedItem[];
}) {
  const router = useRouter();
  const listHref = `${routes.business}/${businessId}/staff`;
  const itemIds = services.map((service) => service.id);
  const [store] = useState(() =>
    createBitStore<StaffFormValues>({
      initialValues: toStaffFormValues(member, itemIds),
      // `looseObject` mantém os campos por serviço.
      validation: { resolver: zodResolver(staffFormSchema.loose()) },
    }),
  );
  const path = `/businesses/${businessId}/staff`;

  async function submit(values: StaffFormValues) {
    const body = staffInputSchema.safeParse(toStaffInput(values, itemIds));
    if (!body.success) {
      return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
    }
    try {
      await api.request(member ? `${path}/${member.id}` : path, managedStaffSchema, {
        method: member ? 'PUT' : 'POST',
        body: body.data,
      });
      router.replace(listHref);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: staffFormFields });
    }
  }

  async function remove() {
    if (!member) return;
    await api.request(`${path}/${member.id}`, managedStaffSchema, { method: 'DELETE' });
    router.replace(listHref);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back={listHref}
        id="staff-title"
        title={member ? member.displayName : 'Novo profissional'}
      />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="staff-title"
        successMessage="Profissional salvo"
        submitLabel="Salvar profissional"
        pendingLabel="Salvando…"
      >
        <DetailCard title="Dados">
          <TextField name="displayName" label="Nome" />
          <TextareaField name="bio" label="Apresentação" optional maxLength={300} />
          <CheckboxField name="isSelf" label="Este profissional sou eu" />
          <CheckboxField name="isActive" label="Atende na agenda" />
        </DetailCard>
        <DetailCard>
          {services.length > 0 ? (
            <fieldset className="flex flex-col gap-1">
              <legend className="font-semibold text-ink">Serviços que faz</legend>
              {services.map((service) => (
                <CheckboxField
                  key={service.id}
                  name={serviceField(service.id)}
                  label={service.name}
                />
              ))}
            </fieldset>
          ) : (
            <p className="text-ink-secondary">
              Cadastre um item com horário marcado para ligar a este profissional.
            </p>
          )}
        </DetailCard>
      </Form>
      {member ? (
        <RemoveItem
          name={member.displayName}
          label="Retirar da equipe"
          question={`Retirar ${member.displayName} da equipe?`}
          onRemove={remove}
        />
      ) : null}
    </div>
  );
}
