'use client';

import {
  type NotificationItem,
  type NotificationPreferences,
  notificationPreferencesSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';

import { CheckboxField, Form } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  preferencesFormSchema,
  type PreferencesFormValues,
  toFormValues,
  toPreferences,
} from './preferences-form';

const date = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function NotificationsScreen({
  items,
  preferences,
}: {
  readonly items: readonly NotificationItem[];
  readonly preferences: NotificationPreferences;
}) {
  const [saved, setSaved] = useState(false);
  const [store] = useState(() =>
    createBitStore<PreferencesFormValues>({
      initialValues: toFormValues(preferences),
      validation: { resolver: zodResolver(preferencesFormSchema) },
    }),
  );

  async function submit(values: PreferencesFormValues) {
    setSaved(false);
    try {
      await api.request('/me/notification-preferences', notificationPreferencesSchema, {
        method: 'PUT',
        body: toPreferences(values),
      });
      setSaved(true);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: [] });
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-10">
      <section className="flex flex-col gap-4">
        <PageHeading title="Avisos" />
        {items.length === 0 ? (
          <p className="text-ink-secondary">Nenhum aviso por enquanto.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {items.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 py-3">
                {item.route ? (
                  <Link href={item.route} className="font-semibold text-brand-blue underline">
                    {item.title}
                  </Link>
                ) : (
                  <p className="font-semibold text-ink">{item.title}</p>
                )}
                <p className="break-words text-ink">{item.body}</p>
                <p className="text-sm text-ink-secondary">
                  {date.format(new Date(item.createdAt))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="reminders-title" className="flex flex-col gap-4">
        <h2 id="reminders-title" className="font-brand text-lg font-semibold text-ink">
          Lembretes de horário marcado
        </h2>
        <p className="text-ink-secondary">
          Avisos de segurança da conta são sempre enviados. O horário silencioso fica na sua conta.
        </p>
        {saved ? <Notice tone="success" role="status" title="Preferências salvas" /> : null}
        <Form
          store={store}
          onSubmit={submit}
          aria-labelledby="reminders-title"
          submitLabel="Salvar preferências"
          pendingLabel="Salvando…"
        >
          <CheckboxField name="push1440" label="No celular, 1 dia antes" />
          <CheckboxField name="push60" label="No celular, 1 hora antes" />
          <CheckboxField name="email1440" label="Por e-mail, 1 dia antes" />
          <CheckboxField name="email60" label="Por e-mail, 1 hora antes" />
        </Form>
      </section>
    </div>
  );
}
