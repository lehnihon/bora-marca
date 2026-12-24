import { orderSchema, type Shop } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Linking, Share, Text, View } from 'react-native';

import { Button } from '../../components/Button';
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
import { PAYMENT_LABEL } from '../../lib/appointments';
import { toIsoDate } from '../../lib/forms/canonical';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { type CartLine, toCreateOrder, whatsappMessage } from '../../lib/orders/cart';
import { clearCart } from '../../lib/orders/cart-store';
import {
  checkoutFormSchema,
  type CheckoutValues,
  messageFormSchema,
  type MessageFormValues,
} from '../../lib/orders/order-forms';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

/** Acima disto alguns aparelhos cortam o texto do `wa.me`: resta compartilhar. */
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
  // A mensagem acompanha o carrinho: item novo aparece sem refazer o formulário.
  const message = details ? whatsappMessage(shop, lines, details) : null;
  const url =
    message && shop.whatsappUrl ? `${shop.whatsappUrl}?text=${encodeURIComponent(message)}` : null;

  return (
    <View style={{ gap: theme.space[4] }}>
      <Form
        store={store}
        onSubmit={(values) => {
          setDetails({ ...values });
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
        <View style={{ gap: theme.space[3] }}>
          <Text style={text.body} selectable accessibilityLabel={`Prévia da mensagem. ${message}`}>
            {message}
          </Text>
          {url && url.length <= URL_LIMIT ? (
            <Button label="Abrir WhatsApp" onPress={() => void Linking.openURL(url)} />
          ) : (
            <Text style={text.small}>
              {shop.whatsappUrl
                ? 'A mensagem é longa demais para abrir direto: compartilhe ou copie o texto.'
                : 'Este negócio não publica WhatsApp: compartilhe o texto pelo canal que usar.'}
            </Text>
          )}
          <Button
            label="Compartilhar ou copiar"
            variant="secondary"
            onPress={() => void Share.share({ message })}
          />
          <Text style={text.small}>
            Abrir o WhatsApp não registra nem confirma o pedido na Bora Marca.
          </Text>
        </View>
      ) : null}
    </View>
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
    const key = attempts.get(content) ?? randomUUID();
    attempts.set(content, key);
    try {
      const order = await api.request('/orders', orderSchema, {
        method: 'POST',
        body,
        idempotencyKey: key,
      });
      clearCart();
      router.push({ pathname: '/orders/[orderId]', params: { orderId: order.id } });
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
