import {
  BOOKING_NOTICE_OPTIONS,
  type BookingSettings,
  bookingSettingsSchema,
  type ManagedStaff,
  managedStaffSchema,
  PAGE_LIMIT_MAX,
  weeklyHoursInputSchema,
  weeklyHoursSchema,
  type WeeklyHours,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField, useBitStore } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import {
  CheckboxField,
  Form,
  formMasks,
  RadioGroupField,
  SelectField,
  TimeField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { useRouter } from '../../lib/router';
import { text, theme } from '../../lib/theme';
import { keptNotice } from '../agenda/block-form';
import { BookingReadiness } from './BookingReadiness';
import {
  spreadCommon,
  TIME_FIELDS,
  toIntervals,
  toWeekFormValues,
  weekFields,
  weekFormSchema,
  type WeekFormValues,
  WEEKDAYS,
} from './hours-form';
import { FormCard } from '../../components/FormCard';
import { Card } from '../../components/Card';

export function HoursScreen({ businessId }: { readonly businessId: string }) {
  const router = useRouter();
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
  const settings = useResource(`booking-settings:${businessId}`, () =>
    api.request(`${base}/availability/settings`, bookingSettingsSchema),
  );
  const members: readonly ManagedStaff[] =
    staff.resource.status === 'ready' ? staff.resource.data : [];

  return (
    <Screen>
      <Heading
        back
        title="Horários"
        info="Quem não tem horário próprio segue o padrão do negócio."
      />
      {settings.resource.status === 'ready' ? (
        <BookingReadiness businessId={businessId} missing={settings.resource.data.missing} />
      ) : null}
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
      <ResourceView
        shape="hours"
        resource={hours.resource}
        loading="Carregando horários…"
        onRetry={hours.reload}
      >
        {(data) => (
          <WeekHoursForm
            key={data.staffId ?? 'business'}
            path={base}
            hours={data}
            onSaved={settings.reload}
          />
        )}
      </ResourceView>
      {settings.resource.status === 'ready' ? (
        <NoticeForm path={base} initial={settings.resource.data.minNoticeMinutes} />
      ) : null}
      <Button
        label="Folgas e extras"
        variant="secondary"
        icon="ban-outline"
        onPress={() => {
          router.push({ pathname: '/blocks/[businessId]', params: { businessId } });
        }}
      />
    </Screen>
  );
}

const NOTICE_LABELS: Record<(typeof BOOKING_NOTICE_OPTIONS)[number], string> = {
  0: 'Sem antecedência',
  60: '1 hora',
  120: '2 horas',
  1440: '1 dia',
};

/** Com quanta antecedência o cliente precisa marcar. */
function NoticeForm({
  path,
  initial,
}: {
  readonly path: string;
  readonly initial: BookingSettings['minNoticeMinutes'];
}) {
  const [store] = useState(() =>
    createBitStore<{ minNotice: string }>({ initialValues: { minNotice: String(initial) } }),
  );
  return (
    <Card>
      <Text style={text.heading} accessibilityRole="header">
        Marcação em cima da hora
      </Text>
      <Form
        store={store}
        successMessage="Antecedência salva"
        submitLabel="Salvar antecedência"
        pendingLabel="Salvando…"
        onSubmit={async (values) => {
          try {
            await api.request(`${path}/availability/settings`, bookingSettingsSchema, {
              method: 'PUT',
              body: { minNoticeMinutes: Number(values.minNotice) },
            });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: [] });
          }
        }}
      >
        <SelectField
          name="minNotice"
          label="Antecedência mínima"
          options={BOOKING_NOTICE_OPTIONS.map((value) => ({
            value: String(value),
            label: NOTICE_LABELS[value],
          }))}
        />
      </Form>
    </Card>
  );
}

function Day({ day, label }: { readonly day: number; readonly label: string }) {
  const f = weekFields(day);
  const open: unknown = useBitField(f.open).value;
  if (open !== true) return null;
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text style={text.label}>{label}</Text>
      <TimeField name={f.start} label={`${label}: início`} />
      <TimeField name={f.end} label={`${label}: fim`} />
      <TimeField name={f.start2} label={`${label}: volta`} optional description="Após pausa" />
      <TimeField name={f.end2} label={`${label}: saída`} optional description="Após pausa" />
    </View>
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
      <Text style={text.label}>Dias que você atende</Text>
      {WEEKDAYS.map((item) => (
        <CheckboxField key={item.day} name={weekFields(item.day).open} label={item.label} />
      ))}
      {perDay ? (
        WEEKDAYS.map((item) => <Day key={item.day} day={item.day} label={item.label} />)
      ) : (
        <>
          <TimeField name="start" label="Das" />
          <TimeField name="end" label="Às" />
          <CheckboxField name="lunch" label="Parar para almoço" />
          {lunch ? (
            <>
              <TimeField name="lunchStart" label="Saída para o almoço" />
              <TimeField name="lunchEnd" label="Volta do almoço" />
            </>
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

function WeekHoursForm({
  path,
  hours,
  onSaved,
}: {
  readonly path: string;
  readonly hours: WeeklyHours;
  readonly onSaved: () => void;
}) {
  const staff = hours.staffId !== null;
  const [outside, setOutside] = useState(0);
  const [store] = useState(() =>
    createBitStore<WeekFormValues>({
      initialValues: toWeekFormValues(hours.intervals, staff),
      fields: Object.fromEntries(TIME_FIELDS.map((name) => [name, { mask: formMasks.time }])),
      validation: { resolver: zodResolver(weekFormSchema) },
    }),
  );
  return (
    <>
      {outside > 0 ? <Notice tone="warning" live="polite" title={keptNotice(outside)} /> : null}
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = weeklyHoursInputSchema.safeParse({
            staffId: hours.staffId,
            intervals: toIntervals(values),
          });
          if (!body.success) {
            return { fieldErrors: {}, summary: body.error.issues.map((issue) => issue.message) };
          }
          try {
            const saved = await api.request(`${path}/availability/hours`, weeklyHoursSchema, {
              method: 'PUT',
              body: body.data,
            });
            setOutside(saved.outsideAppointments ?? 0);
            onSaved();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: [] });
          }
        }}
        successMessage="Horários salvos"
        submitLabel="Salvar horários"
        pendingLabel="Salvando…"
      >
        <FormCard title="Semana">
          <Fields staff={staff} />
        </FormCard>
      </Form>
    </>
  );
}
