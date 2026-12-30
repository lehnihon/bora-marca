'use client';

import { type Slot, slotSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { Skeleton } from '../../../components/Skeleton';
import { TimeGrid } from '../../../components/TimeGrid';
import { useResource } from '../../../hooks/useResource';
import { api } from '../../../lib/api/client';
import { formatTime } from '../labels';

/** Horários livres do dia escolhido. */
export function TimeStep({
  path,
  timezone,
  value,
  notice,
  onPick,
}: {
  readonly path: string;
  readonly timezone: string;
  readonly value: string;
  readonly notice: string | null;
  readonly onPick: (slot: Slot) => void;
}) {
  return (
    <>
      {notice ? (
        <p role="status" className="font-semibold text-ink">
          {notice}
        </p>
      ) : null}
      <Times key={path} path={path} timezone={timezone} value={value} onPick={onPick} />
    </>
  );
}

function Times({
  path,
  timezone,
  value,
  onPick,
}: {
  readonly path: string;
  readonly timezone: string;
  readonly value: string;
  readonly onPick: (slot: Slot) => void;
}) {
  const { resource, reload } = useResource(path, () => api.request(path, z.array(slotSchema)));
  if (resource.status === 'loading') {
    return (
      <div role="status">
        <p className="sr-only">Vendo os horários…</p>
        <Skeleton shape="chips" />
      </div>
    );
  }
  if (resource.status === 'error') {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="font-semibold text-error">
          {resource.message}
        </p>
        <button
          type="button"
          onClick={reload}
          className="inline-flex min-h-11 w-fit items-center rounded-md px-2 font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Tentar novamente
        </button>
      </div>
    );
  }
  const slots = resource.data;
  if (slots.length === 0) {
    return <p role="status">Não há horário livre nesse dia. Escolha outra data.</p>;
  }
  return (
    <TimeGrid
      times={slots.map((slot) => ({
        key: slot.startsAt,
        label: formatTime(slot.startsAt, timezone),
      }))}
      selected={value}
      onPick={(startsAt) => {
        const slot = slots.find((item) => item.startsAt === startsAt);
        if (slot) onPick(slot);
      }}
    />
  );
}
