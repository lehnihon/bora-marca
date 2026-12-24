import {
  appointmentSchema,
  type BookingOptions,
  bookingOptionsSchema,
  availableDaysSchema,
  type Slot,
  slotSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import {
  CalendarField,
  Form,
  RadioGroupField,
  SelectField,
  TextareaField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Step } from '../../components/Steps';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { ApiRequestError } from '../../lib/api/errors';
import { formatTime, PAYMENT_LABEL } from '../../lib/appointments';
import { dayLabel } from '../../lib/calendar';
import { nextDays } from '../../lib/dates';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';
import { bookingFormSchema, type BookingFormValues } from './appointment-forms';
import { useRouter } from '../../lib/router';

type StepName = 'service' | 'day' | 'time' | 'confirm';

/** Escolha já feita em "Marcar": serviço, dia (ISO) e hora local. */
export interface BookingPreset {
  readonly itemId?: string | undefined;
  readonly date?: string | undefined;
  readonly time?: string | undefined;
}

export function BookingScreen({
  slug,
  preset = {},
}: {
  readonly slug: string;
  readonly preset?: BookingPreset;
}) {
  const { resource, reload } = useResource(slug, () =>
    api.request(`/profiles/${encodeURIComponent(slug)}/booking`, bookingOptionsSchema),
  );
  return (
    <Screen>
      <ResourceView
        shape="form"
        resource={resource}
        loading="Carregando os serviços…"
        onRetry={reload}
      >
        {(options) => <Booking options={options} preset={preset} />}
      </ResourceView>
    </Screen>
  );
}

function Booking({
  options,
  preset,
}: {
  readonly options: BookingOptions;
  readonly preset: BookingPreset;
}) {
  const router = useRouter();
  const [today] = useState(() => nextDays(1, options.timezone)[0]?.value ?? '');
  const presetItem = options.items.find((item) => item.id === preset.itemId);
  const first = presetItem ?? options.items[0];
  /** Com um só serviço e sem escolha de profissional, não há o que perguntar. */
  const asksService = options.items.length > 1 || (first?.staff.length ?? 0) > 1;
  const steps: readonly StepName[] = asksService
    ? ['service', 'day', 'time', 'confirm']
    : ['day', 'time', 'confirm'];
  const presetDate = preset.date && preset.date >= today ? preset.date : '';
  const [step, setStep] = useState<StepName>(presetDate ? 'time' : (steps[0] ?? 'day'));
  const [wanted, setWanted] = useState(presetDate ? preset.time : undefined);
  const [notice, setNotice] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  // Uma chave por escolha: repetir o envio não cria dois pedidos.
  const [attempts] = useState(() => new Map<string, string>());
  const [store] = useState(() =>
    createBitStore<BookingFormValues>({
      initialValues: {
        itemId: first?.id ?? '',
        staffId: 'any',
        date: presetDate,
        startsAt: '',
        paymentMethod: '',
        notes: '',
      },
      validation: { resolver: zodResolver(bookingFormSchema) },
    }),
  );

  if (options.items.length === 0) {
    return (
      <View style={{ gap: theme.space[3] }}>
        <Heading title={`Agendar com ${options.businessName}`} />
        <Text style={text.body}>Este negócio não está aceitando agendamentos pela Bora Marca.</Text>
      </View>
    );
  }

  async function submit(values: BookingFormValues) {
    const id = `${values.startsAt}|${values.paymentMethod}`;
    const key = attempts.get(id) ?? Crypto.randomUUID();
    attempts.set(id, key);
    try {
      const created = await api.request('/appointments', appointmentSchema, {
        method: 'POST',
        idempotencyKey: key,
        body: {
          businessSlug: options.businessSlug,
          itemId: values.itemId,
          staffId: values.staffId === 'any' ? null : values.staffId,
          startsAt: values.startsAt,
          paymentMethod: values.paymentMethod,
          notes: values.notes.trim() || null,
        },
      });
      router.replace({
        pathname: '/appointments/[appointmentId]',
        params: { appointmentId: created.id },
      });
      return undefined;
    } catch (error) {
      setLimitReached(error instanceof ApiRequestError && error.code === 'booking_limit_reached');
      // O horário foi ocupado no meio do caminho: volta à escolha com a lista atualizada.
      if (error instanceof ApiRequestError && error.code === 'conflict') {
        store.write.setField('startsAt', '');
        setNotice(error.message);
        setStep('time');
        return undefined;
      }
      return mapSubmitError(error, { fields: ['startsAt', 'paymentMethod', 'notes'] });
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        title={`Agendar com ${options.businessName}`}
        lead="O horário é confirmado na hora. Valor e pagamento são combinados direto com o profissional."
      />
      <Form
        store={store}
        onSubmit={submit}
        successMessage="Horário reservado"
        submitLabel="Reservar este horário"
        pendingLabel="Enviando…"
        hideSubmit={step !== 'confirm'}
      >
        <Wizard
          options={options}
          today={today}
          steps={steps}
          step={step}
          wanted={wanted}
          notice={notice}
          onWanted={() => {
            setWanted(undefined);
          }}
          onChoice={() => {
            store.write.setField('startsAt', '');
            setNotice(null);
          }}
          onStep={(next) => {
            setLimitReached(false);
            setStep(next);
          }}
          onNotice={setNotice}
        />
      </Form>
      {limitReached ? (
        <Button
          label="Ver meus horários para cancelar um"
          variant="secondary"
          onPress={() => {
            router.push(routes.appointments);
          }}
        />
      ) : null}
    </View>
  );
}

const TITLES: Record<StepName, string> = {
  service: 'Qual serviço?',
  day: 'Que dia?',
  time: 'Que horário?',
  confirm: 'Confirme o horário',
};

/** Só a etapa atual aparece; os valores das outras continuam no formulário. */
function Wizard({
  options,
  today,
  steps,
  step,
  wanted,
  notice,
  onWanted,
  onChoice,
  onStep,
  onNotice,
}: {
  readonly options: BookingOptions;
  readonly today: string;
  readonly steps: readonly StepName[];
  readonly step: StepName;
  readonly wanted: string | undefined;
  readonly notice: string | null;
  readonly onWanted: () => void;
  readonly onChoice: () => void;
  readonly onStep: (step: StepName) => void;
  readonly onNotice: (notice: string | null) => void;
}) {
  const itemId = String(useBitField('itemId').value);
  const staffId = String(useBitField('staffId').value);
  const date = String(useBitField('date').value);
  const startsAt = useBitField('startsAt');
  const service = options.items.find((item) => item.id === itemId);
  const staff = staffId === 'any' ? '' : `&staffId=${encodeURIComponent(staffId)}`;
  const chosen = `itemId=${encodeURIComponent(itemId)}${staff}`;
  const base = `/profiles/${options.businessSlug}/booking`;
  const index = steps.indexOf(step);
  const previous = steps[index - 1];
  const time = typeof startsAt.value === 'string' ? startsAt.value : '';

  const summary = [
    step === 'service' ? null : service?.name,
    step === 'service' ? null : service?.staff.find((item) => item.id === staffId)?.name,
    step === 'time' || step === 'confirm' ? dayLabel(date) : null,
    step === 'confirm' && time ? formatTime(time, options.timezone) : null,
  ].filter((item): item is string => Boolean(item));

  return (
    <Step
      current={index + 1}
      total={steps.length}
      title={TITLES[step]}
      summary={summary}
      onBack={
        previous
          ? () => {
              onNotice(null);
              onStep(previous);
            }
          : undefined
      }
    >
      {step === 'service' ? (
        <>
          <SelectField
            name="itemId"
            label="Serviço"
            options={options.items.map((item) => ({ value: item.id, label: item.name }))}
          />
          <ServiceDetails options={options} />
          <Button
            label="Continuar"
            onPress={() => {
              onChoice();
              onStep('day');
            }}
          />
        </>
      ) : step === 'day' ? (
        <CalendarField
          name="date"
          label="Dia"
          today={today}
          loadKey={chosen}
          loadDays={(from, to) =>
            api.request(`${base}/days?${chosen}&from=${from}&to=${to}`, availableDaysSchema)
          }
          onPicked={() => {
            onChoice();
            onStep('time');
          }}
        />
      ) : step === 'time' ? (
        <>
          {notice ? <Notice tone="warning" live="polite" title={notice} /> : null}
          <Times
            key={`${chosen}&date=${date}`}
            path={`${base}/slots?${chosen}&date=${date}`}
            timezone={options.timezone}
            value={time}
            wanted={wanted}
            onMissed={() => {
              onWanted();
              onNotice('O horário escolhido não está mais livre. Escolha outro.');
            }}
            onPick={(value) => {
              onWanted();
              onNotice(null);
              startsAt.setValue(value);
              onStep('confirm');
            }}
          />
        </>
      ) : (
        <>
          <RadioGroupField
            name="paymentMethod"
            label="Como vai pagar"
            description="O pagamento é feito direto ao profissional, fora da Bora Marca."
            options={Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))}
          />
          <TextareaField
            name="notes"
            label="Observações"
            optional
            description={
              service?.fulfillment === 'at_customer'
                ? 'Informe o endereço do atendimento. Só o negócio vê.'
                : 'Algo que o profissional precisa saber. Não informe dados de saúde.'
            }
          />
        </>
      )}
    </Step>
  );
}

/** Horários do dia; se veio um escolhido de "Marcar" e ele continua livre, segue direto. */
function Times({
  path,
  timezone,
  value,
  wanted,
  onPick,
  onMissed,
}: {
  readonly path: string;
  readonly timezone: string;
  readonly value: string;
  readonly wanted: string | undefined;
  readonly onPick: (startsAt: string) => void;
  readonly onMissed: () => void;
}) {
  const { resource, reload } = useResource(path, () => api.request(path, z.array(slotSchema)));
  return (
    <ResourceView shape="chips" resource={resource} loading="Vendo os horários…" onRetry={reload}>
      {(slots) => (
        <SlotList
          slots={slots}
          timezone={timezone}
          value={value}
          wanted={wanted}
          onPick={onPick}
          onMissed={onMissed}
        />
      )}
    </ResourceView>
  );
}

function SlotList({
  slots,
  timezone,
  value,
  wanted,
  onPick,
  onMissed,
}: {
  readonly slots: readonly Slot[];
  readonly timezone: string;
  readonly value: string;
  readonly wanted: string | undefined;
  readonly onPick: (startsAt: string) => void;
  readonly onMissed: () => void;
}) {
  const handled = useRef(false);
  useEffect(() => {
    if (!wanted || handled.current) return;
    handled.current = true;
    const found = slots.find((slot) => slot.localStart.endsWith(`T${wanted}`));
    if (found) onPick(found.startsAt);
    else onMissed();
  }, [wanted, slots, onPick, onMissed]);
  if (slots.length === 0) {
    return <Notice tone="info" title="Não há horário livre nesse dia. Escolha outra data." />;
  }
  return (
    <Chips
      label="Horário"
      options={slots.map((slot) => ({
        value: slot.startsAt,
        label: formatTime(slot.startsAt, timezone),
      }))}
      value={value || null}
      onChange={onPick}
    />
  );
}

/** Acompanha o serviço escolhido dentro do formulário. */
function ServiceDetails({ options }: { readonly options: BookingOptions }) {
  const value: unknown = useBitField('itemId').value;
  const service = options.items.find((item) => item.id === value);
  if (!service) return null;
  const details = [
    formatPrice(service),
    `${String(service.durationMinutes)} minutos`,
    service.priceNote,
    service.cancellationPolicy,
  ];
  return (
    <>
      <Text style={text.small}>{details.filter(Boolean).join(' · ')}</Text>
      {service.staff.length > 1 ? (
        <SelectField
          name="staffId"
          label="Profissional"
          options={[
            { value: 'any', label: 'Qualquer um disponível' },
            ...service.staff.map((item) => ({ value: item.id, label: item.name })),
          ]}
        />
      ) : null}
    </>
  );
}
