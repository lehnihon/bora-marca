'use client';

import {
  appointmentSchema,
  availableDaysSchema,
  type BookingOptions,
  commonStaff,
  formatCartParam,
  orderSchema,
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
import {
  type CartLine,
  countLabel,
  linesOf,
  needsWhatsapp,
  type Quantities,
  quantitiesFrom,
  summaryOf,
  toInput,
  totalLabel,
  whatsappHref,
} from '../../lib/cart';
import { nextDays } from '../../lib/dates';
import { Skeleton } from '../../components/Skeleton';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { CartBar } from '../booking/CartBar';
import { ItemList } from '../booking/ItemList';
import { bookingFormSchema, type BookingFormValues } from './booking-forms';
import { formatTime, PAYMENT_LABEL } from './labels';

type StepName = 'items' | 'day' | 'time' | 'confirm';

const STEPS: readonly StepName[] = ['items', 'day', 'time', 'confirm'];
const TITLES: Record<StepName, string> = {
  items: 'O que você quer?',
  day: 'Que dia?',
  time: 'Que horário?',
  confirm: 'Confirme',
};

const primary =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const textLink =
  'inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Escolha já feita antes de chegar: itens (`id:quantidade`), dia (ISO) e hora local. */
export interface BookingPreset {
  readonly items?: string | undefined;
  readonly date?: string | undefined;
  readonly time?: string | undefined;
}

type Option = BookingOptions['items'][number];

/**
 * Um fluxo só para qualquer item (ADR 0027). Com algo que tem duração vira horário marcado; só com
 * produtos vira pedido que o negócio confirma.
 */
export function BookingScreen({
  options,
  preset = {},
}: {
  readonly options: BookingOptions;
  readonly preset?: BookingPreset;
}) {
  const router = useRouter();
  const [today] = useState(() => nextDays(1, options.timezone)[0]?.value ?? '');
  const [quantities, setQuantities] = useState<Quantities>(() => {
    const chosen = quantitiesFrom(preset.items);
    const only = options.items.length === 1 ? options.items[0] : undefined;
    // Um item só: já vem escolhido.
    return only && !chosen[only.id] ? { [only.id]: 1 } : chosen;
  });
  const lines = linesOf(options.items, quantities);
  const timed = lines.some((line) => line.item.durationMinutes > 0);
  const cart = formatCartParam(toInput(lines));
  const presetDate = preset.date && preset.date >= today ? preset.date : '';
  const [step, setStep] = useState<StepName>(() => {
    if (!preset.items || lines.length === 0 || needsWhatsapp(lines)) return 'items';
    return presetDate ? 'time' : 'day';
  });
  const [wanted, setWanted] = useState(presetDate ? preset.time : undefined);
  const [notice, setNotice] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  // Uma chave por conteúdo: repetir o envio não cria dois.
  const [attempts] = useState(() => new Map<string, string>());
  const [localStart, setLocalStart] = useState('');
  const [store] = useState(() =>
    createBitStore<BookingFormValues>({
      initialValues: {
        staffId: 'any',
        date: presetDate,
        startsAt: '',
        paymentMethod: '',
        notes: '',
      },
      validation: { resolver: zodResolver(bookingFormSchema) },
    }),
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (cart) url.searchParams.set('items', cart);
    else url.searchParams.delete('items');
    window.history.replaceState(window.history.state, '', url);
  }, [cart]);

  if (options.items.length === 0) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <PageHeading title={options.businessName} />
        <p className="text-ink">Este negócio não está aceitando pedidos pela Bora Marca.</p>
      </div>
    );
  }

  async function submit(values: BookingFormValues) {
    const common = {
      businessSlug: options.businessSlug,
      items: toInput(lines),
      paymentMethod: values.paymentMethod,
      notes: values.notes.trim() || null,
    };
    const summary = summaryOf(lines);
    const body = timed
      ? {
          ...common,
          staffId: values.staffId === 'any' ? null : values.staffId,
          startsAt: values.startsAt,
          expectedTotalMinor: summary.priceMinMinor,
        }
      : { ...common, requestedAt: localStart, expectedTotalMinor: summary.priceMinMinor ?? 0 };
    const content = JSON.stringify(body);
    const key = attempts.get(content) ?? crypto.randomUUID();
    attempts.set(content, key);
    try {
      const init = { method: 'POST', idempotencyKey: key, body } as const;
      if (timed) {
        const created = await api.request('/appointments', appointmentSchema, init);
        router.push(`${routes.appointments}/${created.id}`);
      } else {
        const created = await api.request('/orders', orderSchema, init);
        router.push(`${routes.orders}/${created.id}`);
      }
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
        title={options.businessName}
        lead="Valor e pagamento são combinados direto com o negócio."
      />
      <Form
        store={store}
        onSubmit={submit}
        successMessage={timed ? 'Horário reservado' : 'Pedido registrado'}
        submitLabel={timed ? 'Reservar este horário' : 'Fazer pedido'}
        pendingLabel="Enviando…"
        noSubmit={step !== 'confirm'}
        footer={
          limitReached ? (
            <Link href={routes.appointments} className={textLink}>
              Ver meus horários para cancelar um
            </Link>
          ) : null
        }
      >
        <Wizard
          options={options}
          today={today}
          lines={lines}
          quantities={quantities}
          step={step}
          wanted={wanted}
          notice={notice}
          onQuantity={(itemId, quantity) => {
            setQuantities((current) => ({ ...current, [itemId]: quantity }));
            store.write.setValues({ startsAt: '', staffId: 'any' }, { partial: true });
            setNotice(null);
          }}
          onWanted={() => {
            setWanted(undefined);
          }}
          onChoice={() => {
            store.write.setField('startsAt', '');
            setNotice(null);
          }}
          onSlot={(slot) => {
            setLocalStart(slot.localStart);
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
  lines,
  quantities,
  step,
  wanted,
  notice,
  onQuantity,
  onWanted,
  onChoice,
  onSlot,
  onStep,
  onNotice,
}: {
  readonly options: BookingOptions;
  readonly today: string;
  readonly lines: readonly CartLine<Option>[];
  readonly quantities: Quantities;
  readonly step: StepName;
  readonly wanted: string | undefined;
  readonly notice: string | null;
  readonly onQuantity: (itemId: string, quantity: number) => void;
  readonly onWanted: () => void;
  readonly onChoice: () => void;
  readonly onSlot: (slot: Slot) => void;
  readonly onStep: (step: StepName) => void;
  readonly onNotice: (notice: string | null) => void;
}) {
  const staffId = String(useBitField('staffId').value);
  const date = String(useBitField('date').value);
  const startsAt = useBitField('startsAt');
  const team = commonStaff(lines.map((line) => line.item));
  const staff = staffId === 'any' ? '' : `&staffId=${encodeURIComponent(staffId)}`;
  const chosen = `items=${encodeURIComponent(formatCartParam(toInput(lines)))}${staff}`;
  const base = `/profiles/${options.businessSlug}/booking`;
  const index = STEPS.indexOf(step);
  const previous = STEPS[index - 1];
  const time = typeof startsAt.value === 'string' ? startsAt.value : '';
  const timed = lines.some((line) => line.item.durationMinutes > 0);
  const nobody = team?.length === 0;
  const whatsappOnly = lines.length > 0 && needsWhatsapp(lines);

  const summary = [
    step === 'items' ? null : countLabel(lines),
    step === 'items' ? null : team?.find((item) => item.id === staffId)?.name,
    step === 'time' || step === 'confirm' ? dayLabel(date) : null,
    step === 'confirm' && time ? formatTime(time, options.timezone) : null,
  ].filter((item): item is string => Boolean(item));

  return (
    <Step
      current={index + 1}
      total={STEPS.length}
      title={TITLES[step]}
      summary={summary}
      back={
        previous ? (
          <button
            type="button"
            className={stepBackClass}
            aria-label="Etapa anterior"
            onClick={() => {
              onNotice(null);
              onStep(previous);
            }}
          >
            ‹
          </button>
        ) : (
          <Link
            href={`/profiles/${options.businessSlug}`}
            className={stepBackClass}
            aria-label="Voltar ao perfil"
          >
            ‹
          </Link>
        )
      }
    >
      {step === 'items' ? (
        <>
          <ItemList
            items={options.items.map((item) => ({
              ...item,
              photos: item.photoUrl ? [{ url: item.photoUrl, alt: `Foto de ${item.name}` }] : [],
            }))}
            quantities={quantities}
            onChange={onQuantity}
          />
          {team && team.length > 1 ? (
            <SelectField
              name="staffId"
              label="Profissional"
              options={[
                { value: 'any', label: 'Qualquer um disponível' },
                ...team.map((item) => ({ value: item.id, label: item.name })),
              ]}
            />
          ) : null}
          {nobody ? (
            <p role="alert" className="font-semibold text-error">
              Ninguém faz todos esses itens juntos. Marque em separado.
            </p>
          ) : null}
          {whatsappOnly ? (
            <p className="text-ink">
              Há item sem preço fixo: esse pedido é combinado direto com o negócio.
            </p>
          ) : null}
          <CartBar lines={lines}>
            {whatsappOnly && options.whatsappUrl ? (
              <a
                href={whatsappHref(options.whatsappUrl, options.businessName, lines)}
                target="_blank"
                rel="noreferrer"
                className={`${primary} hover:no-underline`}
              >
                Combinar pelo WhatsApp
              </a>
            ) : (
              <button
                type="button"
                className={primary}
                disabled={lines.length === 0 || nobody || whatsappOnly}
                onClick={() => {
                  onChoice();
                  onStep('day');
                }}
              >
                Escolher dia
              </button>
            )}
          </CartBar>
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
            onPick={(slot) => {
              onWanted();
              onNotice(null);
              onSlot(slot);
              startsAt.setValue(slot.startsAt);
              onStep('confirm');
            }}
          />
        </>
      ) : (
        <>
          <Receipt lines={lines} />
          {timed ? null : (
            <p className="text-ink-secondary">
              O negócio confirma o pedido e você é avisado. Os detalhes vocês combinam pelo
              WhatsApp.
            </p>
          )}
          <RadioGroupField
            name="paymentMethod"
            label="Como vai pagar"
            description="O pagamento é feito direto ao negócio, fora da Bora Marca."
            options={Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))}
          />
          <TextareaField
            name="notes"
            label="Observações"
            optional
            description={
              lines.some((line) => line.item.fulfillment === 'at_customer')
                ? 'Informe o endereço do atendimento. Só o negócio vê.'
                : 'Algo que o negócio precisa saber. Não informe dados de saúde.'
            }
          />
        </>
      )}
    </Step>
  );
}

/** O que será marcado, antes de confirmar. */
function Receipt({ lines }: { readonly lines: readonly CartLine<Option>[] }) {
  const policies = [...new Set(lines.flatMap((line) => line.item.cancellationPolicy ?? []))];
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4">
      <ul className="flex flex-col gap-2">
        {lines.map(({ item, quantity }) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="break-words">
              {quantity}x {item.name}
            </span>
            <span className="shrink-0 text-ink-secondary">{formatPrice(item)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-3 border-t border-border-subtle pt-2 font-semibold">
        <span>Total</span>
        <span>{totalLabel(lines)}</span>
      </p>
      {policies.map((policy) => (
        <p key={policy} className="text-sm text-ink-secondary">
          {policy}
        </p>
      ))}
    </div>
  );
}

interface TimesProps {
  readonly timezone: string;
  readonly value: string;
  readonly wanted: string | undefined;
  readonly onPick: (slot: Slot) => void;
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
        <button
          type="button"
          onClick={reload}
          className="inline-flex min-h-11 w-fit items-center rounded-md px-2 font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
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
    if (found) onPick(found);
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
              onPick(slot);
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
