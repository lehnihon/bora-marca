'use client';

import { type Agenda, appointmentStatusSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import { FilterIcon } from '../../components/icons';
import { Sheet } from '../../components/Sheet';
import { CheckboxField, DateField, Form, formMasks, SelectField } from '../../components/form';
import { toIsoDate } from '../../lib/forms/canonical';
import type { AgendaFilterValues } from './agenda-query';
import { STATUS_LABEL } from './labels';

const schema = z.object({
  date: z
    .string()
    .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).'),
  staffId: z.string(),
  itemId: z.string(),
  locationId: z.string(),
  status: z.string(),
  mine: z.boolean(),
});
type Values = z.infer<typeof schema>;

export function AgendaFilters(props: {
  readonly base: string;
  readonly view: string;
  readonly date: string;
  readonly staff: Agenda['staff'];
  readonly items: Agenda['items'];
  readonly locations: Agenda['locations'];
  readonly canSeeAll: boolean;
  readonly filters: AgendaFilterValues;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = Object.values(props.filters).filter(Boolean).length;
  const label = active > 0 ? `Filtros (${String(active)})` : 'Filtros';
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: {
        date: props.date.split('-').reverse().join('/'),
        staffId: props.filters.staffId || 'all',
        itemId: props.filters.itemId || 'all',
        locationId: props.filters.locationId || 'all',
        status: props.filters.status || 'all',
        mine: props.filters.mine,
      },
      fields: { date: { mask: formMasks.date } },
      validation: { resolver: zodResolver(schema) },
    }),
  );

  function apply(values: Values) {
    const query = new URLSearchParams({
      view: props.view,
      date: toIsoDate(values.date) ?? props.date,
      ...(values.staffId !== 'all' ? { staffId: values.staffId } : {}),
      ...(values.itemId !== 'all' ? { itemId: values.itemId } : {}),
      ...(values.locationId !== 'all' ? { locationId: values.locationId } : {}),
      ...(values.status !== 'all' ? { status: values.status } : {}),
      ...(values.mine ? { mine: 'true' } : {}),
    }).toString();
    router.push(`${props.base}?${query}`);
    setOpen(false);
    return Promise.resolve(undefined);
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
        className="relative flex size-11 items-center justify-center rounded-full border border-border-subtle bg-raised text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <FilterIcon />
        {active > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-action-primary text-sm text-inverse"
          >
            {active}
          </span>
        ) : null}
      </button>
      <Sheet title="Filtros" open={open} onOpenChange={setOpen}>
        <Form store={store} onSubmit={apply} submitLabel="Filtrar" pendingLabel="Filtrando…">
          <DateField name="date" label="Data" />
          {props.canSeeAll && props.staff.length > 0 ? (
            <SelectField
              name="staffId"
              label="Profissional"
              options={[
                { value: 'all', label: 'Todos' },
                ...props.staff.map((item) => ({ value: item.id, label: item.name })),
              ]}
            />
          ) : null}
          {props.items.length > 1 ? (
            <SelectField
              name="itemId"
              label="Serviço"
              options={[
                { value: 'all', label: 'Todos' },
                ...props.items.map((item) => ({ value: item.id, label: item.name })),
              ]}
            />
          ) : null}
          {props.locations.length > 1 ? (
            <SelectField
              name="locationId"
              label="Unidade"
              options={[
                { value: 'all', label: 'Todas' },
                ...props.locations.map((item) => ({ value: item.id, label: item.name })),
              ]}
            />
          ) : null}
          <SelectField
            name="status"
            label="Situação"
            options={[
              { value: 'all', label: 'Todas' },
              ...appointmentStatusSchema.options.map((value) => ({
                value,
                label: STATUS_LABEL[value],
              })),
            ]}
          />
          {props.canSeeAll ? <CheckboxField name="mine" label="Só os meus atendimentos" /> : null}
        </Form>
        {active > 0 ? (
          <button
            type="button"
            className="min-h-11 rounded-md border border-border-strong font-semibold text-brand-primary"
            onClick={() => {
              store.write.setValues({
                ...store.read.getState().values,
                staffId: 'all',
                itemId: 'all',
                locationId: 'all',
                status: 'all',
                mine: false,
              });
              apply(store.read.getState().values).catch(() => undefined);
            }}
          >
            Limpar filtros
          </button>
        ) : null}
      </Sheet>
    </>
  );
}
