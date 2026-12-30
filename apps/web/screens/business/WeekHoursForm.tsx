'use client';

import { weeklyHoursInputSchema, weeklyHoursSchema, type WeeklyHours } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField, useBitStore } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { CheckboxField, Form, formMasks, RadioGroupField, TimeField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  keptNotice,
  spreadCommon,
  TIME_FIELDS,
  toIntervals,
  toWeekFormValues,
  weekFields,
  weekFormSchema,
  type WeekFormValues,
  WEEKDAYS,
} from './hours-form';
import { DetailCard } from '../../components/Detail';

function Day({ day, label }: { readonly day: number; readonly label: string }) {
  const f = weekFields(day);
  const open: unknown = useBitField(f.open).value;
  if (open !== true) return null;
  return (
    <fieldset className="flex flex-col gap-2 border-t border-border-subtle pt-3">
      <legend className="font-semibold text-ink">{label}</legend>
      <div className="grid grid-cols-2 gap-3">
        <TimeField name={f.start} label={`${label}: início`} />
        <TimeField name={f.end} label={`${label}: fim`} />
        <TimeField name={f.start2} label={`${label}: volta`} optional description="Após pausa" />
        <TimeField name={f.end2} label={`${label}: saída`} optional description="Após pausa" />
      </div>
    </fieldset>
  );
}

/** Um horário para todos os dias marcados; o ajuste dia a dia é opcional. */
function Times() {
  const store = useBitStore<WeekFormValues>();
  const perDay = useBitField('perDay').value === true;
  const lunch = useBitField('lunch').value === true;
  const start: unknown = useBitField('start').value;
  const end: unknown = useBitField('end').value;
  const lunchStart: unknown = useBitField('lunchStart').value;
  const lunchEnd: unknown = useBitField('lunchEnd').value;
  const was = useRef(perDay);
  // Ao abrir o ajuste, cada dia começa com o horário que estava na tela.
  useEffect(() => {
    if (perDay && !was.current) {
      store.write.setValues(spreadCommon({ start, end, lunch, lunchStart, lunchEnd }), {
        partial: true,
      });
    }
    was.current = perDay;
  }, [perDay, store, start, end, lunch, lunchStart, lunchEnd]);
  return (
    <>
      <fieldset className="flex flex-col gap-1">
        <legend className="font-semibold text-ink">Dias que você atende</legend>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-4">
          {WEEKDAYS.map((item) => (
            <CheckboxField key={item.day} name={weekFields(item.day).open} label={item.label} />
          ))}
        </div>
      </fieldset>
      {perDay ? (
        WEEKDAYS.map((item) => <Day key={item.day} day={item.day} label={item.label} />)
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <TimeField name="start" label="Das" />
            <TimeField name="end" label="Às" />
          </div>
          <CheckboxField name="lunch" label="Parar para almoço" />
          {lunch ? (
            <div className="grid grid-cols-2 gap-3">
              <TimeField name="lunchStart" label="Saída para o almoço" />
              <TimeField name="lunchEnd" label="Volta do almoço" />
            </div>
          ) : null}
        </>
      )}
      <CheckboxField name="perDay" label="Algum dia tem horário diferente" />
    </>
  );
}

/** Profissional segue o horário do negócio ou tem o próprio. */
function Fields({ staff }: { readonly staff: boolean }) {
  const mode: unknown = useBitField('mode').value;
  if (!staff) return <Times />;
  return (
    <>
      <RadioGroupField
        name="mode"
        label="Horário deste profissional"
        options={[
          { value: 'business', label: 'Usa o horário do negócio' },
          { value: 'own', label: 'Horário próprio' },
        ]}
      />
      {mode === 'own' ? <Times /> : null}
    </>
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
  const staff = hours.staffId !== null;
  const [outside, setOutside] = useState(0);
  const [store] = useState(() =>
    createBitStore<WeekFormValues>({
      initialValues: toWeekFormValues(hours.intervals, staff),
      fields: Object.fromEntries(TIME_FIELDS.map((name) => [name, { mask: formMasks.time }])),
      validation: { resolver: zodResolver(weekFormSchema) },
    }),
  );

  async function submit(values: WeekFormValues) {
    const body = weeklyHoursInputSchema.safeParse({
      staffId: hours.staffId,
      intervals: toIntervals(values),
    });
    if (!body.success) {
      return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
    }
    try {
      const saved = await api.request(
        `/businesses/${businessId}/availability/hours`,
        weeklyHoursSchema,
        { method: 'PUT', body: body.data },
      );
      setOutside(saved.outsideAppointments ?? 0);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: [] });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {outside > 0 ? <Notice tone="warning" role="status" title={keptNotice(outside)} /> : null}
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="week-title"
        successMessage="Horários salvos"
        submitLabel="Salvar horários"
        pendingLabel="Salvando…"
      >
        <DetailCard>
          <Fields staff={staff} />
        </DetailCard>
      </Form>
    </div>
  );
}
