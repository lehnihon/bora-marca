import { type Slot, slotSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { Chips } from '../../../components/Chips';
import { Notice } from '../../../components/Notice';
import { ResourceView } from '../../../components/ResourceView';
import { useResource } from '../../../hooks/useResource';
import { api } from '../../../lib/api/client';
import { formatTime } from '../../../lib/appointments';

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
      {notice ? <Notice tone="warning" live="polite" title={notice} /> : null}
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
  return (
    <ResourceView shape="chips" resource={resource} loading="Vendo os horários…" onRetry={reload}>
      {(slots) =>
        slots.length === 0 ? (
          <Notice tone="info" title="Não há horário livre nesse dia. Escolha outra data." />
        ) : (
          <Chips
            label="Horário"
            options={slots.map((slot) => ({
              value: slot.startsAt,
              label: formatTime(slot.startsAt, timezone),
            }))}
            value={value || null}
            onChange={(startsAt) => {
              const slot = slots.find((item) => item.startsAt === startsAt);
              if (slot) onPick(slot);
            }}
          />
        )
      }
    </ResourceView>
  );
}
