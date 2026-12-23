'use client';

import {
  type NotificationItem,
  type NotificationPreferences,
  notificationPreferencesSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AlertList } from '../../components/AlertList';
import { CheckboxField, Form } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { markAllAlertsRead } from '../../lib/alerts';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  preferencesFormSchema,
  type PreferencesFormValues,
  toFormValues,
  toPreferences,
} from './preferences-form';

const dayOf = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/** Hoje primeiro, depois o resto, na ordem que veio. */
function groups(items: readonly NotificationItem[]) {
  const today = dayOf.format(new Date());
  const isToday = (item: NotificationItem) => dayOf.format(new Date(item.createdAt)) === today;
  return [
    ['Hoje', items.filter(isToday)],
    ['Antes', items.filter((item) => !isToday(item))],
  ] as const;
}

export function NotificationsScreen({
  items,
  preferences,
  professional = false,
}: {
  /** Quem atende só recebe o lembrete de 1 hora (FR-NOTIFICATION-009). */
  readonly professional?: boolean;
  readonly items: readonly NotificationItem[];
  readonly preferences: NotificationPreferences;
}) {
  const router = useRouter();
  const refresh = () => {
    router.refresh();
  };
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
        <PageHeading title="Alertas" />
        {items.length === 0 ? (
          <p className="text-ink-secondary">Nenhum alerta por enquanto.</p>
        ) : (
          <>
            {items.some((item) => item.readAt === null) ? (
              <button
                type="button"
                className="min-h-11 self-end font-semibold text-brand-primary"
                onClick={() => {
                  void markAllAlertsRead().then(refresh, refresh);
                }}
              >
                Marcar tudo como lido
              </button>
            ) : null}
            {groups(items).map(([title, group]) =>
              group.length === 0 ? null : (
                <div key={title} className="flex flex-col gap-2">
                  <h2 className="text-sm font-semibold text-ink-secondary">{title}</h2>
                  <AlertList items={group} onRead={refresh} />
                </div>
              ),
            )}
          </>
        )}
      </section>
      <section aria-labelledby="reminders-title" className="flex flex-col gap-4">
        <h2 id="reminders-title" className="font-brand text-lg font-semibold text-ink">
          Lembretes de horário marcado
        </h2>
        <p className="text-ink-secondary">
          Todo lembrete aparece aqui na área de alertas; o aviso no celular é o extra. Avisos de
          segurança da conta são sempre enviados. O horário silencioso fica na sua conta.
        </p>
        {saved ? <Notice tone="success" role="status" title="Preferências salvas" /> : null}
        <Form
          store={store}
          onSubmit={submit}
          aria-labelledby="reminders-title"
          submitLabel="Salvar preferências"
          pendingLabel="Salvando…"
        >
          {professional ? null : <CheckboxField name="push1440" label="Lembrar 1 dia antes" />}
          <CheckboxField name="push60" label="Lembrar 1 hora antes" />
        </Form>
      </section>
    </div>
  );
}
