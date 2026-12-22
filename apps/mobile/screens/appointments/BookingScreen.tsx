import {
  appointmentSchema,
  type BookingOptions,
  bookingOptionsSchema,
  type Slot,
  slotSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Form, RadioGroupField, SelectField, TextareaField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { ApiRequestError } from '../../lib/api/errors';
import { formatDay, formatTime, PAYMENT_LABEL } from '../../lib/appointments';
import { nextDays } from '../../lib/dates';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';
import {
  confirmFormSchema,
  type ConfirmFormValues,
  slotFormSchema,
  type SlotFormValues,
} from './appointment-forms';

interface Search {
  readonly serviceId: string;
  readonly staffId: string | null;
  readonly slots: readonly Slot[];
  /** Muda a cada busca para recomeçar a escolha do horário. */
  readonly key: string;
}

/** Escolha já feita em "Marcar": serviço, dia (ISO) e hora local. */
export interface BookingPreset {
  readonly serviceId?: string | undefined;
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
      <ResourceView resource={resource} loading="Carregando os serviços…" onRetry={reload}>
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
  const [days] = useState(() => nextDays(14, options.timezone));
  const [search, setSearch] = useState<Search | null>(null);
  const [store] = useState(() =>
    createBitStore<SlotFormValues>({
      initialValues: {
        serviceId:
          options.services.find((item) => item.id === preset.serviceId)?.id ??
          options.services[0]?.id ??
          '',
        staffId: 'any',
        date: days.find((day) => day.value === preset.date)?.value ?? '',
      },
      validation: { resolver: zodResolver(slotFormSchema) },
    }),
  );

  if (options.services.length === 0) {
    return (
      <View style={{ gap: theme.space[3] }}>
        <Heading title={`Agendar com ${options.businessName}`} />
        <Text style={text.body}>Este negócio não está aceitando agendamentos pela Bora Marca.</Text>
      </View>
    );
  }

  async function find(values: SlotFormValues) {
    const staffId = values.staffId === 'any' ? null : values.staffId;
    const query = [
      `serviceId=${encodeURIComponent(values.serviceId)}`,
      `date=${values.date}`,
      ...(staffId ? [`staffId=${encodeURIComponent(staffId)}`] : []),
    ].join('&');
    try {
      const slots = await api.request(
        `/profiles/${options.businessSlug}/booking/slots?${query}`,
        z.array(slotSchema),
      );
      setSearch({ serviceId: values.serviceId, staffId, slots, key: query });
      return undefined;
    } catch (error) {
      setSearch(null);
      return mapSubmitError(error, { fields: ['date'] });
    }
  }

  return (
    <View style={{ gap: theme.space[8] }}>
      <View style={{ gap: theme.space[5] }}>
        <Heading
          title={`Agendar com ${options.businessName}`}
          lead="O horário é confirmado na hora. Valor e pagamento são combinados direto com o profissional."
        />
        <Form store={store} onSubmit={find} submitLabel="Ver horários" pendingLabel="Buscando…">
          <SelectField
            name="serviceId"
            label="Serviço"
            options={options.services.map((item) => ({ value: item.id, label: item.name }))}
          />
          <ServiceDetails options={options} />
          <RadioGroupField name="date" label="Dia" layout="chips" options={days} />
          <LoadOnChoice find={find} />
        </Form>
      </View>
      {search ? (
        <ConfirmSlot
          key={search.key}
          options={options}
          search={search}
          time={preset.time}
          onReset={() => {
            setSearch(null);
          }}
        />
      ) : null}
    </View>
  );
}

/** Escolhido o dia, os horários aparecem sem precisar enviar o formulário. */
function LoadOnChoice({ find }: { readonly find: (values: SlotFormValues) => Promise<unknown> }) {
  const serviceId: unknown = useBitField('serviceId').value;
  const staffId: unknown = useBitField('staffId').value;
  const date: unknown = useBitField('date').value;
  const [load] = useState(() => find);
  useEffect(() => {
    if (typeof serviceId === 'string' && typeof date === 'string' && date) {
      void load({ serviceId, date, staffId: typeof staffId === 'string' ? staffId : 'any' });
    }
  }, [load, serviceId, staffId, date]);
  return null;
}

/** Acompanha o serviço escolhido dentro do formulário. */
function ServiceDetails({ options }: { readonly options: BookingOptions }) {
  const value: unknown = useBitField('serviceId').value;
  const service = options.services.find((item) => item.id === value);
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

function ConfirmSlot({
  options,
  search,
  time,
  onReset,
}: {
  readonly options: BookingOptions;
  readonly search: Search;
  readonly time: string | undefined;
  readonly onReset: () => void;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<ConfirmFormValues>({
      initialValues: {
        startsAt:
          search.slots.find((slot) => time && slot.localStart.endsWith(`T${time}`))?.startsAt ?? '',
        paymentMethod: '',
        notes: '',
      },
      validation: { resolver: zodResolver(confirmFormSchema) },
    }),
  );
  // Uma chave por escolha: repetir o envio não cria dois pedidos.
  const [attempts] = useState(() => new Map<string, string>());
  const [limitReached, setLimitReached] = useState(false);
  const first = search.slots[0];
  const atCustomer =
    options.services.find((item) => item.id === search.serviceId)?.fulfillment === 'at_customer';

  if (!first) {
    return <Notice tone="info" title="Não há horário livre nesse dia. Escolha outra data." />;
  }

  async function submit(values: ConfirmFormValues) {
    const id = `${values.startsAt}|${values.paymentMethod}`;
    const key = attempts.get(id) ?? Crypto.randomUUID();
    attempts.set(id, key);
    try {
      const created = await api.request('/appointments', appointmentSchema, {
        method: 'POST',
        idempotencyKey: key,
        body: {
          businessSlug: options.businessSlug,
          serviceId: search.serviceId,
          staffId: search.staffId,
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
      return mapSubmitError(error, { fields: ['startsAt', 'paymentMethod', 'notes'] });
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      <Text style={text.heading} accessibilityRole="header">
        Horários livres em {formatDay(first.startsAt, options.timezone)}
      </Text>
      <Form
        store={store}
        onSubmit={submit}
        submitLabel="Reservar este horário"
        pendingLabel="Enviando…"
      >
        <RadioGroupField
          name="startsAt"
          layout="chips"
          label="Horário"
          options={search.slots.map((slot) => ({
            value: slot.startsAt,
            label: formatTime(slot.startsAt, options.timezone),
          }))}
        />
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
            atCustomer
              ? 'Informe o endereço do atendimento. Só o negócio vê.'
              : 'Algo que o profissional precisa saber. Não informe dados de saúde.'
          }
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
      <Button label="Escolher outra data" variant="secondary" onPress={onReset} />
    </View>
  );
}
