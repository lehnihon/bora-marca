'use client';

import {
  appointmentSchema,
  availableDaysSchema,
  type BookingOptions,
  type Slot,
  slotSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';

import {
  CalendarField,
  Form,
  RadioGroupField,
  SelectField,
  TextareaField,
} from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { Step } from '../../components/Step';
import { stepBackClass } from '../../components/step-back-class';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { ApiRequestError } from '../../lib/api/errors';
import { dayLabel } from '../../lib/calendar';
import { nextDays } from '../../lib/dates';
import { Skeleton } from '../../components/Skeleton';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { bookingFormSchema, type BookingFormValues } from './booking-forms';
import { formatTime, PAYMENT_LABEL } from './labels';

type StepName = 'service' | 'day' | 'time' | 'confirm';

const TITLES: Record<StepName, string> = {
  service: 'Qual serviço?',
  day: 'Que dia?',
  time: 'Que horário?',
  confirm: 'Confirme o horário',
};

const primary =
  'inline-flex min-h-11 w-fit items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Escolha já feita em "Marcar": serviço, dia (ISO) e hora local. */
export interface BookingPreset {
  readonly itemId?: string | undefined;
  readonly date?: string | undefined;
  readonly time?: string | undefined;
}

export function BookingScreen({
  options,
  preset = {},
}: {
  readonly options: BookingOptions;
  readonly preset?: BookingPreset;
}) {
  const router = useRouter();
  const [today] = useState(() => nextDays(1, options.timezone)[0]?.value ?? '');
  const first = options.items.find((item) => item.id === preset.itemId) ?? options.items[0];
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
      <div className="flex max-w-xl flex-col gap-4">
        <PageHeading title={`Agendar com ${options.businessName}`} />
        <p className="text-ink">Este negócio não está aceitando agendamentos pela Bora Marca.</p>
      </div>
    );
  }

  async function submit(values: BookingFormValues) {
    const id = `${values.startsAt}|${values.paymentMethod}`;
    const key = attempts.get(id) ?? crypto.randomUUID();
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
      router.push(`${routes.appointments}/${created.id}`);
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
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title={`Agendar com ${options.businessName}`}
        lead="O horário é confirmado na hora. Valor e pagamento são combinados direto com o profissional."
      />
      <Form
        store={store}
        onSubmit={submit}
        successMessage="Horário reservado"
        submitLabel="Reservar este horário"
        pendingLabel="Enviando…"
        noSubmit={step !== 'confirm'}
        footer={
          limitReached ? (
            <Link
              href={routes.appointments}
              className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary"
            >
              Ver meus horários para cancelar um
            </Link>
          ) : null
        }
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
    </div>
  );
}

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
      back={
        previous ? (
          <button
            type="button"
            className={stepBackClass}
            onClick={() => {
              onNotice(null);
              onStep(previous);
            }}
          >
            Etapa anterior
          </button>
        ) : null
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
          <button
            type="button"
            className={primary}
            onClick={() => {
              onChoice();
              onStep('day');
            }}
          >
            Continuar
          </button>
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
          {notice ? (
            <p role="status" className="font-semibold text-ink">
              {notice}
            </p>
          ) : null}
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

interface TimesProps {
  readonly timezone: string;
  readonly value: string;
  readonly wanted: string | undefined;
  readonly onPick: (startsAt: string) => void;
  readonly onMissed: () => void;
}

/** Horários do dia; se veio um escolhido de "Marcar" e ele continua livre, segue direto. */
function Times({ path, ...rest }: TimesProps & { readonly path: string }) {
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
        <button type="button" onClick={reload} className={stepBackClass}>
          Tentar novamente
        </button>
      </div>
    );
  }
  return <SlotList slots={resource.data} {...rest} />;
}

/** Botões, e não opções de rádio: percorrer com as setas não pode avançar a etapa sozinho. */
function SlotList({
  slots,
  timezone,
  value,
  wanted,
  onPick,
  onMissed,
}: TimesProps & { readonly slots: readonly Slot[] }) {
  const handled = useRef(false);
  useEffect(() => {
    if (!wanted || handled.current) return;
    handled.current = true;
    const found = slots.find((slot) => slot.localStart.endsWith(`T${wanted}`));
    if (found) onPick(found.startsAt);
    else onMissed();
  }, [wanted, slots, onPick, onMissed]);
  if (slots.length === 0) {
    return <p role="status">Não há horário livre nesse dia. Escolha outra data.</p>;
  }
  return (
    <ul aria-label="Horário" className="grid grid-cols-4 gap-2">
      {slots.map((slot) => (
        <li key={slot.startsAt}>
          <button
            type="button"
            aria-pressed={slot.startsAt === value}
            onClick={() => {
              onPick(slot.startsAt);
            }}
            className="min-h-11 w-full rounded-md border border-border-subtle bg-raised font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-pressed:border-brand-primary aria-pressed:bg-brand-primary aria-pressed:text-inverse"
          >
            {formatTime(slot.startsAt, timezone)}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Acompanha o serviço escolhido dentro do formulário. */
function ServiceDetails({ options }: { readonly options: BookingOptions }) {
  const value: unknown = useBitField('itemId').value;
  const service = options.items.find((item) => item.id === value);
  if (!service) return null;
  return (
    <>
      <p className="text-ink-secondary">
        {formatPrice(service)} · {service.durationMinutes} minutos
        {service.priceNote ? ` · ${service.priceNote}` : ''}
        {service.cancellationPolicy ? ` · ${service.cancellationPolicy}` : ''}
      </p>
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
