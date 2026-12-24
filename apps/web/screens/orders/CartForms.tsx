'use client';

import { orderSchema, type Shop } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  DateField,
  Form,
  formMasks,
  RadioGroupField,
  TextareaField,
  TextField,
  TimeField,
} from '../../components/form';
import { api } from '../../lib/api/client';
import { toIsoDate } from '../../lib/forms/canonical';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { PAYMENT_LABEL } from '../appointments/labels';
import { clearCart } from './cart-store';
import { type CartLine, toCreateOrder, whatsappMessage } from './cart';
import {
  checkoutFormSchema,
  type CheckoutValues,
  messageFormSchema,
  type MessageFormValues,
} from './order-forms';

/** Acima disto alguns aparelhos cortam o texto do `wa.me`: resta copiar. */
const URL_LIMIT = 1800;

function District() {
  const fulfillment: unknown = useBitField('fulfillment').value;
  if (fulfillment !== 'delivery') return null;
  return <TextField name="district" label="Bairro da entrega" />;
}

export function WhatsappForm({
  shop,
  lines,
}: {
  readonly shop: Shop;
  readonly lines: readonly CartLine[];
}) {
  const [store] = useState(() =>
    createBitStore<MessageFormValues>({
      initialValues: { fulfillment: 'pickup', district: '', notes: '' },
      validation: { resolver: zodResolver(messageFormSchema) },
    }),
  );
  const [details, setDetails] = useState<MessageFormValues | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  // A mensagem acompanha o carrinho: item novo aparece sem refazer o formulário.
  const message = details ? whatsappMessage(shop, lines, details) : null;
  const url =
    message && shop.whatsappUrl ? `${shop.whatsappUrl}?text=${encodeURIComponent(message)}` : null;

  return (
    <div className="flex flex-col gap-4">
      <Form
        store={store}
        onSubmit={(values) => {
          setDetails(values);
          setCopied(null);
          return Promise.resolve(undefined);
        }}
        submitLabel="Preparar mensagem"
        pendingLabel="Preparando…"
      >
        <RadioGroupField
          name="fulfillment"
          label="Como quer receber"
          options={[
            { value: 'pickup', label: 'Retirar no local' },
            { value: 'delivery', label: 'Entrega (a combinar)' },
          ]}
        />
        <District />
        <TextareaField name="notes" label="Observações" optional maxLength={300} />
      </Form>
      {message ? (
        <div className="flex flex-col gap-3">
          <pre
            tabIndex={0}
            aria-label="Prévia da mensagem"
            className="rounded-md border border-border-subtle bg-raised p-3 font-sans text-sm break-words whitespace-pre-wrap"
          >
            {message}
          </pre>
          {url && url.length <= URL_LIMIT ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 w-fit items-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Abrir WhatsApp
            </a>
          ) : (
            <p>
              {shop.whatsappUrl
                ? 'A mensagem é longa demais para abrir direto: copie e cole na conversa.'
                : 'Este negócio não publica WhatsApp: copie o texto e envie pelo canal que usar.'}
            </p>
          )}
          <button
            type="button"
            className="min-h-11 w-fit text-brand-primary font-semibold"
            onClick={() => {
              navigator.clipboard.writeText(message).then(
                () => {
                  setCopied('Pedido copiado.');
                },
                () => {
                  setCopied('Não foi possível copiar. Selecione o texto acima.');
                },
              );
            }}
          >
            Copiar pedido
          </button>
          <p role="status">{copied}</p>
          <p className="text-sm text-ink-secondary">
            Abrir o WhatsApp não registra nem confirma o pedido na Bora Marca.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function CheckoutForm({
  shop,
  lines,
}: {
  readonly shop: Shop;
  readonly lines: readonly CartLine[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<CheckoutValues>({
      initialValues: { date: '', time: '', paymentMethod: '', notes: '' },
      fields: { date: { mask: formMasks.date }, time: { mask: formMasks.time } },
      validation: { resolver: zodResolver(checkoutFormSchema) },
    }),
  );
  // Mesmo conteúdo, mesma chave: reenviar não duplica o pedido.
  const [attempts] = useState(() => new Map<string, string>());

  async function submit(values: CheckoutValues) {
    if (!values.paymentMethod) return undefined;
    const body = toCreateOrder(shop.businessSlug, lines, {
      requestedAt: `${toIsoDate(values.date) ?? ''}T${values.time}`,
      paymentMethod: values.paymentMethod,
      notes: values.notes.trim() || null,
    });
    const content = JSON.stringify(body);
    const key = attempts.get(content) ?? crypto.randomUUID();
    attempts.set(content, key);
    try {
      const order = await api.request('/orders', orderSchema, {
        method: 'POST',
        body,
        idempotencyKey: key,
      });
      clearCart();
      router.push(`${routes.orders}/${order.id}`);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: ['notes'] });
    }
  }

  return (
    <Form
      store={store}
      onSubmit={submit}
      successMessage="Pedido registrado"
      submitLabel="Registrar pedido"
      pendingLabel="Enviando…"
    >
      <DateField name="date" label="Dia da retirada" />
      <TimeField name="time" label="Horário da retirada" />
      <RadioGroupField
        name="paymentMethod"
        label="Como vai pagar"
        description="O pagamento é feito direto ao negócio, fora da Bora Marca."
        options={Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))}
      />
      <TextareaField name="notes" label="Observações" optional maxLength={300} />
    </Form>
  );
}
