'use client';

import {
  type AvailabilityException,
  availabilityExceptionSchema,
  type ManagedStaff,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  CheckboxField,
  DateField,
  Form,
  formMasks,
  RadioGroupField,
  SelectField,
  TextField,
  TimeField,
} from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  blockFormSchema,
  type BlockFormValues,
  emptyBlock,
  EVERYONE,
  formatBlock,
  keptNotice,
  toBlockInput,
} from './hours-form';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';
import { DetailCard } from '../../components/Detail';

function Period() {
  const allDay = useBitField('allDay').value === true;
  return (
    <>
      <DateField name="date" label="Data de início" />
      {allDay ? null : <TimeField name="start" label="Hora de início" />}
      <DateField name="endDate" label="Data de fim" optional />
      {allDay ? null : <TimeField name="end" label="Hora de fim" />}
    </>
  );
}

function BlockForm({
  path,
  staff,
  onSaved,
}: {
  readonly path: string;
  readonly staff: readonly ManagedStaff[];
  readonly onSaved: (kept: number) => void;
}) {
  const [store] = useState(() =>
    createBitStore<BlockFormValues>({
      initialValues: emptyBlock,
      fields: {
        date: { mask: formMasks.date },
        endDate: { mask: formMasks.date },
        start: { mask: formMasks.time },
        end: { mask: formMasks.time },
      },
      validation: { resolver: zodResolver(blockFormSchema) },
    }),
  );

  async function submit(values: BlockFormValues) {
    try {
      const saved = await api.request(path, availabilityExceptionSchema, {
        method: 'POST',
        body: toBlockInput(values),
      });
      onSaved(saved.outsideAppointments ?? 0);
      return undefined;
    } catch (caught) {
      return mapSubmitError(caught, {
        fields: ['staffId', 'start', 'end', 'reason'],
        pathMap: { startsAt: 'start', endsAt: 'end' },
      });
    }
  }

  return (
    <Form
      store={store}
      onSubmit={submit}
      aria-labelledby="blocks-title"
      successMessage="Período salvo"
      submitLabel="Salvar período"
      pendingLabel="Salvando…"
    >
      <DetailCard title="Novo período">
        <RadioGroupField
          name="kind"
          label="Neste período"
          options={[
            { value: 'closed', label: 'Não vou atender' },
            { value: 'custom_open', label: 'Vou atender a mais' },
          ]}
        />
        <SelectField
          name="staffId"
          label="De quem"
          options={[
            { value: EVERYONE, label: 'Negócio inteiro' },
            ...staff.map((member) => ({ value: member.id, label: member.displayName })),
          ]}
        />
        <CheckboxField name="allDay" label="Dia inteiro" />
        <Period />
        <TextField name="reason" label="Motivo" optional />
      </DetailCard>
    </Form>
  );
}

export function Blocks({
  businessId,
  staff,
  blocks,
}: {
  readonly businessId: string;
  readonly staff: readonly ManagedStaff[];
  readonly blocks: readonly AvailabilityException[];
}) {
  const router = useRouter();
  // O formulário é remontado depois de cada bloqueio para voltar vazio.
  const [round, setRound] = useState(0);
  const [kept, setKept] = useState(0);
  const path = `/businesses/${businessId}/availability/exceptions`;
  const who = (staffId: string | null) =>
    staff.find((member) => member.id === staffId)?.displayName ?? 'Negócio inteiro';

  async function remove(id: string) {
    try {
      await api.request(`${path}/${id}`, availabilityExceptionSchema, { method: 'DELETE' });
      toast.success('Período removido');
      router.refresh();
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <section aria-labelledby="blocks-title" className="flex flex-col gap-4">
      <PageHeading
        level={2}
        id="blocks-title"
        title="Folgas e extras"
        info="Folgas, feriados, imprevistos ou um dia a mais de atendimento. Nada disso cancela o que já foi marcado."
      />
      {blocks.length > 0 ? (
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {blocks.map((block) => (
            <li key={block.id} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{formatBlock(block)}</p>
                <p className="break-words text-ink-secondary">
                  {who(block.staffId)}
                  {block.reason ? ` · ${block.reason}` : null}
                </p>
              </div>
              <ActionButton
                aria-label={`Remover ${formatBlock(block)}`}
                className="inline-flex min-h-11 items-center font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-focus"
                onClick={() => remove(block.id)}
              >
                Remover
              </ActionButton>
            </li>
          ))}
        </ul>
      ) : null}
      {kept > 0 ? <Notice tone="warning" role="status" title={keptNotice(kept)} /> : null}
      <BlockForm
        key={round}
        path={path}
        staff={staff}
        onSaved={(count) => {
          setKept(count);
          setRound((value) => value + 1);
          router.refresh();
        }}
      />
    </section>
  );
}
