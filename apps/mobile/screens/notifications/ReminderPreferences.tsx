import { notificationPreferencesSchema, type NotificationPreferences } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text } from 'react-native';

import { CheckboxField, Form } from '../../components/form';
import { ResourceView } from '../../components/ResourceView';
import { FormCard } from '../../components/FormCard';
import { useAccountType } from '../../hooks/useAccountType';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text } from '../../lib/theme';
import {
  preferencesFormSchema,
  type PreferencesFormValues,
  toFormValues,
  toPreferences,
} from './preferences-form';

const PATH = '/me/notification-preferences';

/** Antecedências do lembrete de horário marcado, as mesmas opções da web. */
export function ReminderPreferences() {
  const { resource, reload } = useResource('reminder-preferences', () =>
    api.request(PATH, notificationPreferencesSchema),
  );
  return (
    <FormCard title="Lembretes de horário marcado">
      <Text style={text.small}>
        Todo lembrete aparece aqui na caixa de avisos; o aviso no celular é o extra. Avisos de
        segurança da conta são sempre enviados.
      </Text>
      <ResourceView
        shape="form"
        resource={resource}
        loading="Carregando seus lembretes…"
        onRetry={reload}
      >
        {(preferences: NotificationPreferences) => <PreferencesForm preferences={preferences} />}
      </ResourceView>
    </FormCard>
  );
}

function PreferencesForm({ preferences }: { readonly preferences: NotificationPreferences }) {
  // Quem atende só recebe o de 1 hora (FR-NOTIFICATION-009).
  const professional = useAccountType() === 'professional';
  const [store] = useState(() =>
    createBitStore<PreferencesFormValues>({
      initialValues: toFormValues(preferences),
      validation: { resolver: zodResolver(preferencesFormSchema) },
    }),
  );
  return (
    <>
      <Form
        store={store}
        onSubmit={async (values) => {
          try {
            await api.request(PATH, notificationPreferencesSchema, {
              method: 'PUT',
              body: toPreferences(values),
            });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: [] });
          }
        }}
        successMessage="Preferências salvas"
        submitLabel="Salvar preferências"
        pendingLabel="Salvando…"
      >
        {professional ? null : <CheckboxField name="push1440" label="Lembrar 1 dia antes" />}
        <CheckboxField name="push60" label="Lembrar 1 hora antes" />
      </Form>
    </>
  );
}
