import {
  appointmentSchema,
  availableDaysSchema,
  type BookingOptions,
  bookingOptionsSchema,
  commonStaff,
  formatCartParam,
  orderSchema,
  type Slot,
  slotSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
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
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { useRouter } from '../../lib/router';
import { text, theme } from '../../lib/theme';
import { CartBar } from '../booking/CartBar';
import { ItemList } from '../booking/ItemList';
import { bookingFormSchema, type BookingFormValues } from './appointment-forms';

type StepName = 'items' | 'day' | 'time' | 'confirm';

const STEPS: readonly StepName[] = ['items', 'day', 'time', 'confirm'];
const TITLES: Record<StepName, string> = {
  items: 'O que você quer?',
  day: 'Que dia?',
  time: 'Que horário?',
  confirm: 'Confirme',
};

type Option = BookingOptions['items'][number];

/** Escolha já feita antes de chegar: itens (`id:quantidade`), dia (ISO) e hora local. */
export interface BookingPreset {
  readonly items?: string | undefined;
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
  if (resource.status === 'ready') return <Booking options={resource.data} preset={preset} />;
  return (
    <Screen>
      <ResourceView
        shape="form"
        resource={resource}
        loading="Carregando os itens…"
        onRetry={reload}
      >
        {() => null}
      </ResourceView>
    </Screen>
  );
}

/**
 * Um fluxo só para qualquer item (ADR 0027). Com algo que tem duração vira horário marcado; só com
 * produtos vira pedido que o negócio confirma.
 */
function Booking({
  options,
  preset,
}: {
  readonly options: BookingOptions;
  readonly preset: BookingPreset;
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
  const presetDate = preset.date && preset.date >= today ? preset.date : '';
  const [step, setStep] = useState<StepName>(() => {
    if (!preset.items || lines.length === 0 || needsWhatsapp(lines)) return 'items';
    return presetDate ? 'time' : 'day';
  });
  const [wanted, setWanted] = useState(presetDate ? preset.time : undefined);
  const [notice, setNotice] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [localStart, setLocalStart] = useState('');
  // Uma chave por conteúdo: repetir o envio não cria dois.
  const [attempts] = useState(() => new Map<string, string>());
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
  const team = commonStaff(lines.map((line) => line.item));
  const nobody = team?.length === 0;
  const whatsappOnly = lines.length > 0 && needsWhatsapp(lines);
  const openWhatsapp = () => {
    if (!options.whatsappUrl) return;
    void Linking.openURL(whatsappHref(options.whatsappUrl, options.businessName, lines));
  };

  if (options.items.length === 0) {
    return (
      <Screen>
        <Heading title={options.businessName} />
        <Text style={text.body}>Este negócio não está aceitando pedidos pela Bora Marca.</Text>
      </Screen>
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
    const key = attempts.get(content) ?? Crypto.randomUUID();
    attempts.set(content, key);
    try {
      const init = { method: 'POST', idempotencyKey: key, body } as const;
      if (timed) {
        const created = await api.request('/appointments', appointmentSchema, init);
        router.replace({
          pathname: '/appointments/[appointmentId]',
          params: { appointmentId: created.id },
        });
      } else {
        const created = await api.request('/orders', orderSchema, init);
        router.replace({ pathname: '/orders/[orderId]', params: { orderId: created.id } });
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
    <Screen
      footer={
        step === 'items' ? (
          <CartBar lines={lines}>
            {whatsappOnly && options.whatsappUrl ? (
              <Button label="Combinar pelo WhatsApp" compact onPress={openWhatsapp} />
            ) : lines.length > 0 && !nobody && !whatsappOnly ? (
              <Button
                label="Escolher dia"
                compact
                onPress={() => {
                  store.write.setField('startsAt', '');
                  setStep('day');
                }}
              />
            ) : null}
          </CartBar>
        ) : undefined
      }
    >
      <Heading
        title={options.businessName}
        lead="Valor e pagamento são combinados direto com o negócio."
      />
      <Form
        store={store}
        onSubmit={submit}
        successMessage={timed ? 'Horário reservado' : 'Pedido registrado'}
        submitLabel={timed ? 'Reservar este horário' : 'Fazer pedido'}
        pendingLabel="Enviando…"
        hideSubmit={step !== 'confirm'}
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
            const next = { ...quantities, [itemId]: quantity };
            setQuantities(next);
            router.setParams({ items: formatCartParam(toInput(linesOf(options.items, next))) });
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
      {limitReached ? (
        <Button
          label="Ver meus horários para cancelar um"
          variant="secondary"
          onPress={() => {
            router.push(routes.appointments);
          }}
        />
      ) : null}
    </Screen>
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
      onBack={
        previous
          ? () => {
              onNotice(null);
              onStep(previous);
            }
          : undefined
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
          {team?.length === 0 ? (
            <Notice
              tone="error"
              live="assertive"
              title="Ninguém faz todos esses itens juntos. Marque em separado."
            />
          ) : null}
          {lines.length > 0 && needsWhatsapp(lines) ? (
            <Text style={text.body}>
              Há item sem preço fixo: esse pedido é combinado direto com o negócio.
            </Text>
          ) : null}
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
            <Text style={text.small}>
              O negócio confirma o pedido e você é avisado. Os detalhes vocês combinam pelo
              WhatsApp.
            </Text>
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
    <Card>
      <View style={{ gap: theme.space[2] }}>
        {lines.map(({ item, quantity }) => (
          <Text key={item.id} style={text.body}>
            {quantity}x {item.name} · {formatPrice(item)}
          </Text>
        ))}
        <Text style={text.label}>Total: {totalLabel(lines)}</Text>
        {policies.map((policy) => (
          <Text key={policy} style={text.small}>
            {policy}
          </Text>
        ))}
      </View>
    </Card>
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
  readonly onPick: (slot: Slot) => void;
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
  readonly onPick: (slot: Slot) => void;
  readonly onMissed: () => void;
}) {
  const handled = useRef(false);
  useEffect(() => {
    if (!wanted || handled.current) return;
    handled.current = true;
    const found = slots.find((slot) => slot.localStart.endsWith(`T${wanted}`));
    if (found) onPick(found);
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
      onChange={(startsAt) => {
        const slot = slots.find((item) => item.startsAt === startsAt);
        if (slot) onPick(slot);
      }}
    />
  );
}
