'use client';

import {
  appointmentSchema,
  type BookingOptions,
  formatCartParam,
  orderSchema,
  type Slot,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useStepHistory } from '../../../hooks/useStepHistory';
import { api } from '../../../lib/api/client';
import { ApiRequestError } from '../../../lib/api/errors';
import { clampStep, FROM_BOOK_SCREEN, initialStep, type StepName } from '../../../lib/booking-flow';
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
import { bookingFormSchema, type BookingFormValues } from '../booking-forms';

/** Escolha já feita antes de chegar: itens (`id:quantidade`), dia (ISO) e horário. */
export interface BookingPreset {
  readonly items?: string | undefined;
  readonly date?: string | undefined;
  /** Início escolhido (ISO), vindo de "Marcar"; o servidor confere de novo no envio. */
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
  const [arrival] = useState(() =>
    initialStep({
      hasItems: Boolean(preset.items) && lines.length > 0 && !needsWhatsapp(lines),
      date,
      startsAt,
    }),
  );
  const [step, setStep] = useState<StepName>(arrival);
  // Etapa da entrada de chegada no histórico, que não tem `?step=`.
  const base = useRef(arrival);
  // Veio com o horário escolhido em "Marcar": o voltar do fim devolve para lá.
  const [direct, setDirect] = useState(
    () => preset.from === FROM_BOOK_SCREEN && step === 'confirm',
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  // Uma chave por conteúdo: repetir o envio não cria dois.
  const [attempts] = useState(() => new Map<string, string>());
  // Cancelar troca o formulário inteiro: nada do que foi digitado ou marcado como erro sobra.
  const [{ attempt, store }, setSession] = useState(() => ({
    attempt: 0,
    store: bookingStore(date, startsAt),
  }));

  const cart = formatCartParam(toInput(lines));
  useEffect(() => {
    const url = new URL(window.location.href);
    if (cart) url.searchParams.set('items', cart);
    else url.searchParams.delete('items');
    window.history.replaceState(window.history.state, '', url);
  }, [cart]);

  const history = useStepHistory((requested) => {
    const chosen = store.read.getState().values;
    const furthest = initialStep({
      hasItems: lines.length > 0 && !needsWhatsapp(lines),
      date: chosen.date,
      startsAt: chosen.startsAt,
    });
    setLimitReached(false);
    setStep(clampStep(requested, furthest, base.current));
  });

  function goTo(next: StepName) {
    setNotice(null);
    setLimitReached(false);
    setStep(next);
    history.push(next);
  }

  function goBack(previous: StepName) {
    setNotice(null);
    history.back(previous);
  }

  /** Trocar de item, de profissional ou de dia invalida o horário. */
  function forgetSlot() {
    store.write.setField('startsAt', '');
    setNotice(null);
  }

  function chooseQuantity(itemId: string, quantity: number) {
    setQuantities((current) => ({ ...current, [itemId]: quantity }));
    store.write.setValues({ startsAt: '', staffId: 'any' }, { partial: true });
    setNotice(null);
  }

  function pickSlot(slot: Slot) {
    store.write.setField('startsAt', slot.startsAt);
    goTo('confirm');
  }

  /** Desiste e volta à etapa 1 de onde a marcação começou, sem nada escolhido. */
  async function cancel() {
    await history.unwind();
    if (preset.from === FROM_BOOK_SCREEN) {
      router.push(routes.book);
      return;
    }
    base.current = 'items';
    setQuantities(startingCart(options.items, {}));
    setStep('items');
    setNotice(null);
    setLimitReached(false);
    setSession((current) => ({ attempt: current.attempt + 1, store: bookingStore('', '') }));
    const url = new URL(window.location.href);
    for (const key of ['date', 'startsAt', 'step']) url.searchParams.delete(key);
    window.history.replaceState(null, '', url);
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
    const key = attempts.get(content) ?? crypto.randomUUID();
    attempts.set(content, key);
    try {
      const init = { method: 'POST', idempotencyKey: key, body } as const;
      if (timed) {
        const created = await api.request('/appointments', appointmentSchema, init);
        celebrate('appointment');
        await history.unwind();
        router.replace(`${routes.appointments}/${created.id}?created=1`);
      } else {
        const created = await api.request('/orders', orderSchema, init);
        celebrate('order');
        await history.unwind();
        router.replace(`${routes.orders}/${created.id}?created=1`);
      }
      return undefined;
    } catch (error) {
      setLimitReached(error instanceof ApiRequestError && error.code === 'booking_limit_reached');
      // O horário foi ocupado no meio do caminho: volta à escolha com a lista atualizada.
      if (error instanceof ApiRequestError && error.code === 'conflict') {
        store.write.setField('startsAt', '');
        setNotice(error.message);
        setDirect(false);
        history.back('time');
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
    goBack,
    forgetSlot,
    chooseQuantity,
    pickSlot,
    cancel,
    submit,
  };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
