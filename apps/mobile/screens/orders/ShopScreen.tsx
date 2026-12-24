import { type Shop, shopSchema } from '@bora-marca/contracts';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { type CartLine, formatAmount, lineTotal, orderTotal } from '../../lib/orders/cart';
import {
  addToCart,
  removeFromCart,
  replaceCart,
  type StoredCart,
  useCart,
} from '../../lib/orders/cart-store';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';
import { AddItemForm } from './AddItemForm';
import { CheckoutForm, WhatsappForm } from './CartForms';

export function ShopScreen({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(`shop:${slug}`, () =>
    api.request(`/profiles/${encodeURIComponent(slug)}/shop`, shopSchema),
  );
  return (
    <Screen>
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando os itens…"
        onRetry={reload}
      >
        {(shop) => <Body shop={shop} />}
      </ResourceView>
    </Screen>
  );
}

function Body({ shop }: { readonly shop: Shop }) {
  const cart = useCart();
  const mine = cart?.businessSlug === shop.businessSlug;
  const lines = mine ? cart.lines : [];
  // Item que espera a decisão de trocar de fornecedor; nada entra no carrinho antes dela.
  const [pending, setPending] = useState<{ line: CartLine; current: StoredCart } | null>(null);
  const total = orderTotal(lines);

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading
        title={`Pedido em ${shop.businessName}`}
        info="O carrinho vale para um negócio por vez e some se você fechar o app."
      />
      {pending ? (
        <View style={{ gap: theme.space[3] }}>
          <Notice tone="info" live="assertive" title="Trocar de negócio?">
            Seu carrinho é de {pending.current.businessName}. Para adicionar este item de{' '}
            {shop.businessName}, o carrinho atual será esvaziado.
          </Notice>
          <Button
            label="Esvaziar e adicionar"
            onPress={() => {
              replaceCart(shop, pending.line);
              setPending(null);
            }}
          />
          <Button
            label="Manter o carrinho atual"
            variant="secondary"
            onPress={() => {
              setPending(null);
            }}
          />
        </View>
      ) : null}
      {shop.items.length === 0 ? (
        <Notice tone="info" title="Este negócio não tem itens para pedir" />
      ) : null}
      {shop.items.map((item) => (
        <Card key={item.id}>
          <Text style={text.heading} accessibilityRole="header">
            {item.name}
          </Text>
          {item.description ? <Text style={text.small}>{item.description}</Text> : null}
          <Text style={text.body}>{formatPrice(item)}</Text>
          <AddItemForm
            name={item.name}
            onAdd={(quantity) => {
              const line = { item, quantity };
              const result = addToCart(shop, line);
              if (result.status === 'needs_decision') setPending({ line, current: result.current });
            }}
          />
        </Card>
      ))}
      <View style={{ gap: theme.space[3] }}>
        <Text style={text.heading} accessibilityRole="header">
          Carrinho
        </Text>
        <Text style={text.body} accessibilityLiveRegion="polite">
          {lines.length === 0
            ? 'Nenhum item no carrinho.'
            : `${String(lines.length)} no carrinho${total === null ? ', com valor a confirmar' : `, total ${formatAmount(total)}`}.`}
        </Text>
        {lines.map((line) => {
          const value = lineTotal(line);
          return (
            <View key={line.key} style={{ gap: theme.space[1] }}>
              <Text style={text.body}>
                {String(line.quantity)}x {line.item.name}:{' '}
                {value === null ? 'a confirmar' : formatAmount(value)}
              </Text>
              <Button
                label={`Remover ${line.item.name}`}
                variant="text"
                compact
                onPress={() => {
                  removeFromCart(line.key);
                }}
              />
            </View>
          );
        })}
      </View>
      {lines.length > 0 ? (
        <>
          <Text style={text.heading} accessibilityRole="header">
            Finalizar pelo WhatsApp
          </Text>
          <WhatsappForm shop={shop} lines={lines} />
          {total !== null && shop.canOrder ? (
            <>
              <Text style={text.heading} accessibilityRole="header">
                Ou registre o pedido para retirada
              </Text>
              <CheckoutForm shop={shop} lines={lines} />
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
