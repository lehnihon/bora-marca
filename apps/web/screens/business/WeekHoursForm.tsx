'use client';

import { weeklyHoursInputSchema, weeklyHoursSchema, type WeeklyHours } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CheckboxField, Form, formMasks, TimeField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  toIntervals,
  toWeekFormValues,
  weekFields,
  weekFormSchema,
  type WeekFormValues,
  WEEKDAYS,
} from './hours-form';

function Day({ day, label }: { readonly day: number; readonly label: string }) {
  const f = weekFields(day);
  const open: unknown = useBitField(f.open).value;
  return (
    <fieldset className="flex flex-col gap-2 border-t border-border-subtle pt-3">
      <legend className="sr-only">{label}</legend>
      <CheckboxField name={f.open} label={label} />
      {open === true ? (
        <div className="grid grid-cols-2 gap-3">
          <TimeField name={f.start} label={`${label}: início`} description="24 horas" />
          <TimeField name={f.end} label={`${label}: fim`} description="24 horas" />
          <TimeField name={f.start2} label={`${label}: volta`} optional description="Após pausa" />
          <TimeField name={f.end2} label={`${label}: saída`} optional description="Após pausa" />
        </div>
      ) : null}
    </fieldset>
  );
}

export function WeekHoursForm({
  businessId,
  hours,
}: {
  readonly businessId: string;
  readonly hours: WeeklyHours;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [store] = useState(() =>
    createBitStore<WeekFormValues>({
      initialValues: toWeekFormValues(hours.intervals),
      fields: Object.fromEntries(
        WEEKDAYS.flatMap(({ day }) => {
          const f = weekFields(day);
          return [f.start, f.end, f.start2, f.end2].map((name) => [name, { mask: formMasks.time }]);
        }),
      ),
      validation: { resolver: zodResolver(weekFormSchema) },
    }),
  );

  async function submit(values: WeekFormValues) {
    setSaved(false);
    const body = weeklyHoursInputSchema.safeParse({
      staffId: hours.staffId,
      intervals: toIntervals(values),
    });
    if (!body.success) {
      return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
    }
    try {
      await api.request(`/businesses/${businessId}/availability/hours`, weeklyHoursSchema, {
        method: 'PUT',
        body: body.data,
      });
      setSaved(true);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: [] });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {saved ? <Notice tone="success" role="status" title="Horários salvos" /> : null}
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="week-title"
        submitLabel="Salvar horários"
        pendingLabel="Salvando…"
      >
        {WEEKDAYS.map((item) => (
          <Day key={item.day} day={item.day} label={item.label} />
        ))}
      </Form>
    </div>
  );
}
