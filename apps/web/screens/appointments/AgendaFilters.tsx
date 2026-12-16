'use client';

import { type Agenda, appointmentStatusSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import { CheckboxField, DateField, Form, formMasks, SelectField } from '../../components/form';
import { toIsoDate } from '../../lib/forms/canonical';
import type { AgendaFilterValues } from './agenda-query';
import { STATUS_LABEL } from './labels';

const schema = z.object({
  date: z
    .string()
    .refine((value) => toIsoDate(value) !== null, 'Informe uma data válida (DD/MM/AAAA).'),
  staffId: z.string(),
  serviceId: z.string(),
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
  readonly services: Agenda['services'];
  readonly locations: Agenda['locations'];
  readonly canSeeAll: boolean;
  readonly filters: AgendaFilterValues;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<Values>({
      initialValues: {
        date: props.date.split('-').reverse().join('/'),
        staffId: props.filters.staffId || 'all',
        serviceId: props.filters.serviceId || 'all',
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
      ...(values.serviceId !== 'all' ? { serviceId: values.serviceId } : {}),
      ...(values.locationId !== 'all' ? { locationId: values.locationId } : {}),
      ...(values.status !== 'all' ? { status: values.status } : {}),
      ...(values.mine ? { mine: 'true' } : {}),
    }).toString();
    router.push(`${props.base}?${query}`);
    return Promise.resolve(undefined);
  }

  return (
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
      {props.services.length > 1 ? (
        <SelectField
          name="serviceId"
          label="Serviço"
          options={[
            { value: 'all', label: 'Todos' },
            ...props.services.map((item) => ({ value: item.id, label: item.name })),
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
  );
}
