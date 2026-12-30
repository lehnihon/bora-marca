import {
  appointmentSchema,
  type BookingOptions,
  formatCartParam,
  orderSchema,
  type Slot,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';

import { api } from '../../../lib/api/client';
import { ApiRequestError } from '../../../lib/api/errors';
import { FROM_BOOK_TAB, resetBookTab } from '../../../lib/book-tab';
import { initialStep, type StepName } from '../../../lib/booking-flow';
import {
  linesOf,
  needsWhatsapp,
  type Quantities,
  quantitiesFrom,
  summaryOf,
  toInput,
} from '../../../lib/cart';
import { celebrate } from '../../../lib/celebration';
import { nextDays, toLocalDateTime } from '../../../lib/dates';
import { mapSubmitError } from '../../../lib/forms/server-errors';
import { routes } from '../../../lib/navigation';
import { useRouter } from '../../../lib/router';
import { bookingFormSchema, type BookingFormValues } from '../appointment-forms';

/** Escolha já feita antes de chegar: itens (`id:quantidade`), dia (ISO) e horário. */
export interface BookingPreset {
  readonly items?: string | undefined;
  readonly date?: string | undefined;
  /** Início escolhido (ISO), vindo da aba Marcar; o servidor confere de novo no envio. */
  readonly startsAt?: string | undefined;
  readonly from?: string | undefined;
}

const bookingStore = (date: string, startsAt: string) =>
  createBitStore<BookingFormValues>({
    initialValues: { staffId: 'any', date, startsAt, paymentMethod: '', notes: '' },
    validation: { resolver: zodResolver(bookingFormSchema) },
  });

/** Item único já vem no carrinho. */
function startingCart(items: BookingOptions['items'], chosen: Quantities): Quantities {
  const only = items.length === 1 ? items[0] : undefined;
  return only && !chosen[only.id] ? { ...chosen, [only.id]: 1 } : chosen;
}

/** Estado e ações da marcação; as telas das etapas só desenham e chamam. */
export function useBookingFlow(options: BookingOptions, preset: BookingPreset) {
  const router = useRouter();
  const [today] = useState(() => nextDays(1, options.timezone)[0]?.value ?? '');
  const date = preset.date && preset.date >= today ? preset.date : '';
  const startsAt = date ? (preset.startsAt ?? '') : '';
  const [quantities, setQuantities] = useState(() =>
    startingCart(options.items, quantitiesFrom(preset.items)),
  );
  const lines = linesOf(options.items, quantities);
  const timed = lines.some((line) => line.item.durationMinutes > 0);
  const [step, setStep] = useState<StepName>(() =>
    initialStep({
      hasItems: Boolean(preset.items) && lines.length > 0 && !needsWhatsapp(lines),
      date,
      startsAt,
    }),
  );
  // Veio com o horário escolhido em "Marcar": o voltar do fim devolve para lá.
  const [direct, setDirect] = useState(() => preset.from === FROM_BOOK_TAB && step === 'confirm');
  const [notice, setNotice] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  // Uma chave por conteúdo: repetir o envio não cria dois.
  const [attempts] = useState(() => new Map<string, string>());
  // Cancelar troca o formulário inteiro: nada do que foi digitado ou marcado como erro sobra.
  const [{ attempt, store }, setSession] = useState(() => ({
    attempt: 0,
    store: bookingStore(date, startsAt),
  }));

  function goTo(next: StepName) {
    setNotice(null);
    setLimitReached(false);
    setStep(next);
  }

  /** Trocar de item, de profissional ou de dia invalida o horário. */
  function forgetSlot() {
    store.write.setField('startsAt', '');
    setNotice(null);
  }

  function chooseQuantity(itemId: string, quantity: number) {
    const next = { ...quantities, [itemId]: quantity };
    setQuantities(next);
    router.setParams({ items: formatCartParam(toInput(linesOf(options.items, next))) });
    store.write.setValues({ startsAt: '', staffId: 'any' }, { partial: true });
    setNotice(null);
  }

  function pickSlot(slot: Slot) {
    store.write.setField('startsAt', slot.startsAt);
    goTo('confirm');
  }

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace(routes.book);
  }

  /** Desiste da marcação e volta à etapa 1 de onde ela começou, sem nada escolhido. */
  function cancel() {
    if (preset.from === FROM_BOOK_TAB) {
      resetBookTab();
      router.dismissTo(routes.book);
      return;
    }
    const next = startingCart(options.items, {});
    setQuantities(next);
    goTo('items');
    setSession((current) => ({ attempt: current.attempt + 1, store: bookingStore('', '') }));
    router.setParams({
      items: formatCartParam(toInput(linesOf(options.items, next))),
      date: undefined,
      startsAt: undefined,
    });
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
      : {
          ...common,
          requestedAt: toLocalDateTime(values.startsAt, options.timezone),
          expectedTotalMinor: summary.priceMinMinor ?? 0,
        };
    const content = JSON.stringify(body);
    const key = attempts.get(content) ?? Crypto.randomUUID();
    attempts.set(content, key);
    try {
      const init = { method: 'POST', idempotencyKey: key, body } as const;
      if (timed) {
        const created = await api.request('/appointments', appointmentSchema, init);
        celebrate('appointment');
        resetBookTab();
        router.finishTo('/appointments', {
          pathname: '/appointments/[appointmentId]',
          params: { appointmentId: created.id },
        });
      } else {
        const created = await api.request('/orders', orderSchema, init);
        celebrate('order');
        resetBookTab();
        router.finishTo('/appointments', {
          pathname: '/orders/[orderId]',
          params: { orderId: created.id },
        });
      }
      return undefined;
    } catch (error) {
      setLimitReached(error instanceof ApiRequestError && error.code === 'booking_limit_reached');
      // O horário foi ocupado no meio do caminho: volta à escolha com a lista atualizada.
      if (error instanceof ApiRequestError && error.code === 'conflict') {
        store.write.setField('startsAt', '');
        setNotice(error.message);
        setDirect(false);
        setStep('time');
        return undefined;
      }
      return mapSubmitError(error, { fields: ['startsAt', 'paymentMethod', 'notes'] });
    }
  }

  return {
    today,
    quantities,
    lines,
    timed,
    step,
    direct,
    notice,
    limitReached,
    attempt,
    store,
    goTo,
    forgetSlot,
    chooseQuantity,
    pickSlot,
    leave,
    cancel,
    submit,
  };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
