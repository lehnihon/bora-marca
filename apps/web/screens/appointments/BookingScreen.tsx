'use client';

import {
  appointmentSchema,
  type BookingOptions,
  type Slot,
  slotSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';

import {
  DateField,
  Form,
  formMasks,
  RadioGroupField,
  SelectField,
  TextareaField,
} from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { ApiRequestError } from '../../lib/api/errors';
import { toIsoDate } from '../../lib/forms/canonical';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import {
  confirmFormSchema,
  type ConfirmFormValues,
  searchFormSchema,
  type SearchFormValues,
} from './booking-forms';
import { formatDay, formatTime, PAYMENT_LABEL } from './labels';

interface Search {
  readonly serviceId: string;
  readonly staffId: string | null;
  readonly slots: readonly Slot[];
  /** Muda a cada busca para recomeçar a escolha do horário. */
  readonly key: string;
}

export function BookingScreen({ options }: { readonly options: BookingOptions }) {
  const [search, setSearch] = useState<Search | null>(null);
  const [store] = useState(() =>
    createBitStore<SearchFormValues>({
      initialValues: { serviceId: options.services[0]?.id ?? '', staffId: 'any', date: '' },
      fields: { date: { mask: formMasks.date } },
      validation: { resolver: zodResolver(searchFormSchema) },
    }),
  );

  if (options.services.length === 0) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <PageHeading title={`Agendar com ${options.businessName}`} />
        <p className="text-ink">Este negócio não está aceitando agendamentos pela Bora Marca.</p>
      </div>
    );
  }

  async function find(values: SearchFormValues) {
    const staffId = values.staffId === 'any' ? null : values.staffId;
    const query = new URLSearchParams({
      serviceId: values.serviceId,
      date: toIsoDate(values.date) ?? '',
      ...(staffId ? { staffId } : {}),
    }).toString();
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
    <div className="flex max-w-xl flex-col gap-10">
      <div className="flex flex-col gap-4">
        <PageHeading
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
          <DateField name="date" label="Data" />
        </Form>
      </div>
      {search ? (
        <ConfirmSlot
          key={search.key}
          options={options}
          search={search}
          onTaken={() => {
            setSearch(null);
          }}
        />
      ) : null}
    </div>
  );
}

/** Acompanha o serviço escolhido dentro do formulário. */
function ServiceDetails({ options }: { readonly options: BookingOptions }) {
  const value: unknown = useBitField('serviceId').value;
  const service = options.services.find((item) => item.id === value);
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

function ConfirmSlot({
  options,
  search,
  onTaken,
}: {
  readonly options: BookingOptions;
  readonly search: Search;
  readonly onTaken: () => void;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<ConfirmFormValues>({
      initialValues: { startsAt: '', paymentMethod: '', notes: '' },
      validation: { resolver: zodResolver(confirmFormSchema) },
    }),
  );
  // Uma chave por busca: repetir o envio não cria dois pedidos.
  const [attempt] = useState(() => new Map<string, string>());
  const [limitReached, setLimitReached] = useState(false);
  const first = search.slots[0];
  const atCustomer =
    options.services.find((item) => item.id === search.serviceId)?.fulfillment === 'at_customer';

  if (!first) {
    return (
      <p role="status" className="text-ink">
        Não há horário livre nesse dia. Escolha outra data.
      </p>
    );
  }

  async function submit(values: ConfirmFormValues) {
    const id = `${values.startsAt}|${values.paymentMethod}`;
    const key = attempt.get(id) ?? crypto.randomUUID();
    attempt.set(id, key);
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
      router.push(`${routes.appointments}/${created.id}`);
      return undefined;
    } catch (error) {
      setLimitReached(error instanceof ApiRequestError && error.code === 'booking_limit_reached');
      const mapping = mapSubmitError(error, { fields: ['startsAt', 'paymentMethod', 'notes'] });
      if (mapping.summary.some((message) => message.includes('horário'))) {
        store.write.setField('startsAt', '');
      }
      return mapping;
    }
  }

  return (
    <section aria-labelledby="slots-title" className="flex flex-col gap-4">
      <h2 id="slots-title" className="font-brand text-lg font-semibold text-ink">
        Horários livres em {formatDay(first.startsAt, options.timezone)}
      </h2>
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="slots-title"
        submitLabel="Reservar este horário"
        pendingLabel="Enviando…"
        footer={
          <>
            {limitReached ? (
              <Link
                href={routes.appointments}
                className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary underline"
              >
                Ver meus horários para cancelar um
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onTaken}
              className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary underline"
            >
              Escolher outra data
            </button>
          </>
        }
      >
        <RadioGroupField
          name="startsAt"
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
    </section>
  );
}
