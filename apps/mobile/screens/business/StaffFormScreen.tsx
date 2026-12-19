import {
  type ManagedService,
  managedServiceSchema,
  type ManagedStaff,
  managedStaffSchema,
  PAGE_LIMIT_MAX,
  staffInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { CheckboxField, Form, TextareaField, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text } from '../../lib/theme';
import { RemoveItem } from './RemoveItem';
import {
  serviceField,
  staffFormFields,
  staffFormSchema,
  type StaffFormValues,
  toStaffFormValues,
  toStaffInput,
} from './staff-form';

/** `staffId` igual a `new`: cadastro. */
export function StaffFormScreen({
  businessId,
  staffId,
}: {
  readonly businessId: string;
  readonly staffId: string;
}) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const { resource, reload } = useResource(`staff:${businessId}:${staffId}`, async () => {
    const [member, { items: services }] = await Promise.all([
      staffId === 'new'
        ? Promise.resolve(null)
        : api.request(`${base}/staff/${encodeURIComponent(staffId)}`, managedStaffSchema),
      api.requestPage(`${base}/services?limit=${String(PAGE_LIMIT_MAX)}`, managedServiceSchema),
    ]);
    return { member, services };
  });
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando…" onRetry={reload}>
        {(data) => <StaffForm path={`${base}/staff`} {...data} />}
      </ResourceView>
    </Screen>
  );
}

function StaffForm({
  path,
  member,
  services,
}: {
  readonly path: string;
  readonly member: ManagedStaff | null;
  readonly services: readonly ManagedService[];
}) {
  const router = useRouter();
  const serviceIds = services.map((service) => service.id);
  const [store] = useState(() =>
    createBitStore<StaffFormValues>({
      initialValues: toStaffFormValues(member, serviceIds),
      // `looseObject` mantém os campos por serviço.
      validation: { resolver: zodResolver(staffFormSchema.loose()) },
    }),
  );
  return (
    <>
      <Heading title={member ? member.displayName : 'Novo profissional'} />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = staffInputSchema.safeParse(toStaffInput(values, serviceIds));
          if (!body.success) {
            return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
          }
          try {
            await api.request(member ? `${path}/${member.id}` : path, managedStaffSchema, {
              method: member ? 'PUT' : 'POST',
              body: body.data,
            });
            router.back();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: staffFormFields });
          }
        }}
        submitLabel="Salvar profissional"
        pendingLabel="Salvando…"
      >
        <TextField name="displayName" label="Nome" />
        <TextareaField name="bio" label="Apresentação" optional maxLength={300} />
        <CheckboxField name="isSelf" label="Este profissional sou eu" />
        <CheckboxField name="isActive" label="Atende na agenda" />
        {services.length > 0 ? (
          <>
            <Text style={text.heading} accessibilityRole="header">
              Serviços que faz
            </Text>
            {services.map((service) => (
              <CheckboxField
                key={service.id}
                name={serviceField(service.id)}
                label={service.name}
              />
            ))}
          </>
        ) : (
          <Text style={text.small}>Cadastre um serviço para ligar a este profissional.</Text>
        )}
      </Form>
      {member ? (
        <RemoveItem
          name={member.displayName}
          label="Retirar da equipe"
          onRemove={async () => {
            await api.request(`${path}/${member.id}`, managedStaffSchema, { method: 'DELETE' });
            router.back();
          }}
        />
      ) : null}
    </>
  );
}
