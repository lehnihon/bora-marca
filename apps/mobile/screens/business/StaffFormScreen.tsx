import {
  type ManagedItem,
  managedItemSchema,
  type ManagedStaff,
  managedStaffSchema,
  PAGE_LIMIT_MAX,
  staffInputSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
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
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';
import { FormCard } from '../../components/FormCard';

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
      api.requestPage(`${base}/items?limit=${String(PAGE_LIMIT_MAX)}`, managedItemSchema),
    ]);
    // Só item de horário marcado entra na agenda de alguém.
    return { member, services: services.filter((item) => item.action === 'book') };
  });
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView shape="form" resource={resource} loading="Carregando…" onRetry={reload}>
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
  readonly services: readonly ManagedItem[];
}) {
  const router = useRouter();
  const itemIds = services.map((service) => service.id);
  const [store] = useState(() =>
    createBitStore<StaffFormValues>({
      initialValues: toStaffFormValues(member, itemIds),
      // `looseObject` mantém os campos por serviço.
      validation: { resolver: zodResolver(staffFormSchema.loose()) },
    }),
  );
  return (
    <>
      <Heading back title={member ? member.displayName : 'Novo profissional'} />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = staffInputSchema.safeParse(toStaffInput(values, itemIds));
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
        successMessage="Profissional salvo"
        submitLabel="Salvar profissional"
        pendingLabel="Salvando…"
      >
        <FormCard title="Dados">
          <TextField name="displayName" label="Nome" />
          <TextareaField name="bio" label="Apresentação" optional maxLength={300} />
          <CheckboxField name="isSelf" label="Este profissional sou eu" />
          <CheckboxField name="isActive" label="Atende na agenda" />
        </FormCard>
        <FormCard title="Serviços que faz">
          {services.length > 0 ? (
            <>
              {services.map((service) => (
                <CheckboxField
                  key={service.id}
                  name={serviceField(service.id)}
                  label={service.name}
                />
              ))}
            </>
          ) : (
            <Text style={text.small}>
              Cadastre um item com horário marcado para ligar a este profissional.
            </Text>
          )}
        </FormCard>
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
