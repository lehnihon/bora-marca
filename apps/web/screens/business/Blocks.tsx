'use client';

import {
  type AvailabilityException,
  availabilityExceptionSchema,
  type ManagedStaff,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  DateField,
  Form,
  formMasks,
  SelectField,
  TextField,
  TimeField,
} from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  blockFormSchema,
  type BlockFormValues,
  EVERYONE,
  formatBlock,
  toBlockInput,
} from './hours-form';

const empty: BlockFormValues = {
  staffId: EVERYONE,
  date: '',
  start: '',
  endDate: '',
  end: '',
  reason: '',
};

function BlockForm({
  path,
  staff,
  onSaved,
}: {
  readonly path: string;
  readonly staff: readonly ManagedStaff[];
  readonly onSaved: () => void;
}) {
  const [store] = useState(() =>
    createBitStore<BlockFormValues>({
      initialValues: empty,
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
      await api.request(path, availabilityExceptionSchema, {
        method: 'POST',
        body: toBlockInput(values),
      });
      onSaved();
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
      submitLabel="Bloquear período"
      pendingLabel="Bloqueando…"
    >
      <SelectField
        name="staffId"
        label="Quem não vai atender"
        options={[
          { value: EVERYONE, label: 'Negócio inteiro' },
          ...staff.map((member) => ({ value: member.id, label: member.displayName })),
        ]}
      />
      <DateField name="date" label="Data de início" />
      <TimeField name="start" label="Hora de início" />
      <DateField name="endDate" label="Data de fim" optional />
      <TimeField name="end" label="Hora de fim" />
      <TextField name="reason" label="Motivo" optional />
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
  const [error, setError] = useState<string | null>(null);
  // O formulário é remontado depois de cada bloqueio para voltar vazio.
  const [round, setRound] = useState(0);
  const path = `/businesses/${businessId}/availability/exceptions`;
  const who = (staffId: string | null) =>
    staff.find((member) => member.id === staffId)?.displayName ?? 'Negócio inteiro';

  async function remove(id: string) {
    setError(null);
    try {
      await api.request(`${path}/${id}`, availabilityExceptionSchema, { method: 'DELETE' });
      router.refresh();
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  return (
    <section aria-labelledby="blocks-title" className="flex flex-col gap-4">
      <h2 id="blocks-title" className="font-brand text-xl font-semibold text-ink">
        Bloqueios
      </h2>
      <p className="text-ink-secondary">
        Folgas, feriados e imprevistos. Bloquear não cancela o que já foi marcado.
      </p>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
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
              <button
                type="button"
                aria-label={`Remover bloqueio de ${formatBlock(block)}`}
                className="inline-flex min-h-11 items-center font-semibold text-brand-primary underline focus-visible:outline-2 focus-visible:outline-focus"
                onClick={() => void remove(block.id)}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <BlockForm
        key={round}
        path={path}
        staff={staff}
        onSaved={() => {
          setRound((value) => value + 1);
          router.refresh();
        }}
      />
    </section>
  );
}
