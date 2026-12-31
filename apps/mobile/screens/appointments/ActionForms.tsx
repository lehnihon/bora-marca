import { type Appointment, appointmentSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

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
  reassignFormSchema,
  reasonFormSchema,
  rescheduleFormSchema,
  toLocalStart,
} from './appointment-forms';

export const send = (id: string, path: string, body?: unknown): Promise<Appointment> =>
  api.request(`/appointments/${id}/${path}`, appointmentSchema, {
    method: 'POST',
    ...(body === undefined ? {} : { body }),
  });

interface Props {
  readonly appointmentId: string;
  readonly onDone: (appointment: Appointment) => void;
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

/** Motivo de cancelamento, recusa ou contestação. */
export function ReasonForm({
  appointmentId,
  onDone,
  action,
}: Props & { readonly action: 'cancel' | 'reject' | 'dispute' }) {
  const [store] = useState(() =>
    createBitStore<{ reason: string }>({
      initialValues: { reason: '' },
      validation: {
        resolver: zodResolver(action === 'dispute' ? disputeFormSchema : reasonFormSchema),
      },
    }),
  );
  const labels = {
    cancel: {
      field: 'Motivo do cancelamento',
      submit: 'Cancelar horário',
      done: 'Horário cancelado',
    },
    reject: { field: 'Motivo da recusa', submit: 'Recusar pedido', done: 'Pedido recusado' },
    dispute: {
      field: 'O que aconteceu',
      submit: 'Enviar contestação',
      done: 'Contestação enviada',
    },
  }[action];
  return (
    <Form
      store={store}
      onSubmit={({ reason }) =>
        submitting(
          () =>
            action === 'dispute'
              ? send(appointmentId, 'dispute', { reason })
              : send(appointmentId, 'transitions', { action, reason }),
          onDone,
          ['reason'],
        )
      }
      successMessage={labels.done}
      submitLabel={labels.submit}
      danger={action !== 'dispute'}
      pendingLabel="Enviando…"
    >
      <TextareaField
        name="reason"
        label={labels.field}
        description="A outra parte vê este texto."
      />
    </Form>
  );
}

export function RescheduleForm({ appointmentId, onDone }: Props) {
  const [store] = useState(() =>
    createBitStore<{ date: string; time: string }>({
      initialValues: { date: '', time: '' },
      fields: { date: { mask: formMasks.date }, time: { mask: formMasks.time } },
      validation: { resolver: zodResolver(rescheduleFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) =>
        submitting(
          () =>
            send(appointmentId, 'reschedule', {
              startsAt: toLocalStart(values.date, values.time),
            }),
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
  appointmentId,
  onDone,
  staff,
}: Props & { readonly staff: readonly { readonly id: string; readonly name: string }[] }) {
  const [store] = useState(() =>
    createBitStore<{ staffId: string }>({
      initialValues: { staffId: '' },
      validation: { resolver: zodResolver(reassignFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) =>
        submitting(() => send(appointmentId, 'staff', values), onDone, ['staffId'])
      }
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
