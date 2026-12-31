'use client';

import { type Appointment, appointmentSchema, type BookingOptions } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import type { z } from 'zod';

import {
  DateField,
  Form,
  formMasks,
  SelectField,
  TextareaField,
  TimeField,
} from '../../components/form';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  disputeFormSchema,
  reasonFormSchema,
  reassignFormSchema,
  rescheduleFormSchema,
  toLocalStart,
} from './booking-forms';

type Send = (path: string, body?: unknown) => Promise<Appointment>;

export const sender =
  (id: string): Send =>
  (path, body) =>
    api.request(`/appointments/${id}/${path}`, appointmentSchema, {
      method: 'POST',
      ...(body === undefined ? {} : { body }),
    });

interface Props {
  readonly send: Send;
  readonly onDone: (appointment: Appointment) => void;
}

const MASKS = { date: { mask: formMasks.date }, time: { mask: formMasks.time } };

function useStore<T extends object>(schema: z.ZodType<T, T>, initialValues: T) {
  const [store] = useState(() =>
    createBitStore<T>({
      initialValues,
      ...('date' in initialValues ? { fields: MASKS } : {}),
      validation: { resolver: zodResolver(schema) },
    }),
  );
  return store;
}

async function submitting(
  run: () => Promise<Appointment>,
  onDone: Props['onDone'],
  fields: readonly string[],
) {
  try {
    onDone(await run());
    return undefined;
  } catch (error) {
    return mapSubmitError(error, { fields });
  }
}

export function ReasonForm({
  send,
  onDone,
  action,
}: Props & { readonly action: 'cancel' | 'reject' }) {
  const store = useStore(reasonFormSchema, { reason: '' });
  return (
    <Form
      store={store}
      onSubmit={(values) =>
        submitting(() => send('transitions', { action, reason: values.reason }), onDone, ['reason'])
      }
      successMessage={action === 'cancel' ? 'Horário cancelado' : 'Pedido recusado'}
      submitLabel={action === 'cancel' ? 'Cancelar horário' : 'Recusar pedido'}
      danger
      pendingLabel="Enviando…"
    >
      <TextareaField
        name="reason"
        label={action === 'cancel' ? 'Motivo do cancelamento' : 'Motivo da recusa'}
        description="A outra parte vê este texto."
      />
    </Form>
  );
}

export function RescheduleForm({ send, onDone }: Props) {
  const store = useStore(rescheduleFormSchema, { date: '', time: '' });
  return (
    <Form
      store={store}
      onSubmit={(values) =>
        submitting(
          () => send('reschedule', { startsAt: toLocalStart(values.date, values.time) }),
          onDone,
          ['date', 'time'],
        )
      }
      successMessage="Novo horário proposto"
      submitLabel="Propor novo horário"
      pendingLabel="Enviando…"
    >
      <DateField name="date" label="Nova data" />
      <TimeField name="time" label="Nova hora" />
    </Form>
  );
}

export function ReassignForm({
  send,
  onDone,
  staff,
}: Props & { readonly staff: BookingOptions['items'][number]['staff'] }) {
  const store = useStore(reassignFormSchema, { staffId: '' });
  return (
    <Form
      store={store}
      onSubmit={(values) => submitting(() => send('staff', values), onDone, ['staffId'])}
      successMessage="Profissional trocado"
      submitLabel="Trocar profissional"
      pendingLabel="Trocando…"
    >
      <SelectField
        name="staffId"
        label="Quem vai atender"
        options={staff.map((item) => ({ value: item.id, label: item.name }))}
      />
    </Form>
  );
}

export function DisputeForm({ send, onDone }: Props) {
  const store = useStore(disputeFormSchema, { reason: '' });
  return (
    <Form
      store={store}
      onSubmit={(values) => submitting(() => send('dispute', values), onDone, ['reason'])}
      successMessage="Contestação enviada"
      submitLabel="Contestar conclusão"
      pendingLabel="Enviando…"
    >
      <TextareaField name="reason" label="O que aconteceu" />
    </Form>
  );
}
