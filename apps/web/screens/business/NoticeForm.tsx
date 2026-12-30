'use client';

import {
  BOOKING_NOTICE_OPTIONS,
  type BookingSettings,
  bookingSettingsSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useState } from 'react';

import { Form, SelectField } from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { cardClass } from '../../components/Detail';

const LABELS: Record<(typeof BOOKING_NOTICE_OPTIONS)[number], string> = {
  0: 'Sem antecedência',
  60: '1 hora',
  120: '2 horas',
  1440: '1 dia',
};

/** Com quanta antecedência o cliente precisa marcar. */
export function NoticeForm({
  businessId,
  initial,
}: {
  readonly businessId: string;
  readonly initial: BookingSettings['minNoticeMinutes'];
}) {
  const [store] = useState(() =>
    createBitStore<{ minNotice: string }>({ initialValues: { minNotice: String(initial) } }),
  );
  return (
    <section aria-labelledby="notice-title" className={cardClass}>
      <h2 id="notice-title" className="font-brand text-xl font-semibold text-ink">
        Marcação em cima da hora
      </h2>
      <Form
        store={store}
        aria-labelledby="notice-title"
        successMessage="Antecedência salva"
        submitLabel="Salvar antecedência"
        pendingLabel="Salvando…"
        onSubmit={async (values) => {
          try {
            await api.request(
              `/businesses/${businessId}/availability/settings`,
              bookingSettingsSchema,
              { method: 'PUT', body: { minNoticeMinutes: Number(values.minNotice) } },
            );
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: [] });
          }
        }}
      >
        <SelectField
          name="minNotice"
          label="Antecedência mínima"
          options={BOOKING_NOTICE_OPTIONS.map((value) => ({
            value: String(value),
            label: LABELS[value],
          }))}
        />
      </Form>
    </section>
  );
}
