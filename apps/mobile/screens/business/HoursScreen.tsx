import {
  type ManagedStaff,
  managedStaffSchema,
  PAGE_LIMIT_MAX,
  weeklyHoursInputSchema,
  weeklyHoursSchema,
  type WeeklyHours,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../components/Button';
import { CheckboxField, Form, formMasks, TimeField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { theme } from '../../lib/theme';
import {
  toIntervals,
  toWeekFormValues,
  weekFields,
  weekFormSchema,
  type WeekFormValues,
  WEEKDAYS,
} from './hours-form';

export function HoursScreen({ businessId }: { readonly businessId: string }) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const [staffId, setStaffId] = useState<string | null>(null);
  const staff = useResource(`staff:${businessId}`, async () => {
    const path = `${base}/staff?limit=${String(PAGE_LIMIT_MAX)}`;
    return (await api.requestPage(path, managedStaffSchema)).items;
  });
  const hours = useResource(`hours:${businessId}:${staffId ?? 'business'}`, () =>
    api.request(
      `${base}/availability/hours${staffId ? `?staffId=${encodeURIComponent(staffId)}` : ''}`,
      weeklyHoursSchema,
    ),
  );
  const members: readonly ManagedStaff[] =
    staff.resource.status === 'ready' ? staff.resource.data : [];

  return (
    <Screen>
      <Heading title="Horários" lead="Quem não tem horário próprio segue o padrão do negócio." />
      {members.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
          {[{ id: null, displayName: 'Padrão do negócio' }, ...members].map((member) => (
            <Button
              key={member.id ?? 'business'}
              label={member.displayName}
              compact
              variant={member.id === staffId ? 'primary' : 'secondary'}
              hint={member.id === staffId ? 'Selecionado' : 'Mostra este horário'}
              onPress={() => {
                setStaffId(member.id);
              }}
            />
          ))}
        </View>
      ) : null}
      <ResourceView resource={hours.resource} loading="Carregando horários…" onRetry={hours.reload}>
        {(data) => <WeekHoursForm key={data.staffId ?? 'business'} path={base} hours={data} />}
      </ResourceView>
    </Screen>
  );
}

function Day({ day, label }: { readonly day: number; readonly label: string }) {
  const f = weekFields(day);
  const open: unknown = useBitField(f.open).value;
  return (
    <>
      <CheckboxField name={f.open} label={label} />
      {open === true ? (
        <>
          <TimeField name={f.start} label={`${label}: início`} description="24 horas" />
          <TimeField name={f.end} label={`${label}: fim`} description="24 horas" />
          <TimeField name={f.start2} label={`${label}: volta`} optional description="Após pausa" />
          <TimeField name={f.end2} label={`${label}: saída`} optional description="Após pausa" />
        </>
      ) : null}
    </>
  );
}

function WeekHoursForm({ path, hours }: { readonly path: string; readonly hours: WeeklyHours }) {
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
  return (
    <>
      {saved ? <Notice tone="success" live="polite" title="Horários salvos" /> : null}
      <Form
        store={store}
        onSubmit={async (values) => {
          setSaved(false);
          const body = weeklyHoursInputSchema.safeParse({
            staffId: hours.staffId,
            intervals: toIntervals(values),
          });
          if (!body.success) {
            return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
          }
          try {
            await api.request(`${path}/availability/hours`, weeklyHoursSchema, {
              method: 'PUT',
              body: body.data,
            });
            setSaved(true);
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: [] });
          }
        }}
        submitLabel="Salvar horários"
        pendingLabel="Salvando…"
      >
        {WEEKDAYS.map((item) => (
          <Day key={item.day} day={item.day} label={item.label} />
        ))}
      </Form>
    </>
  );
}
