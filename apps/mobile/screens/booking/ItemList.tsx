import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { QuantityStepper } from '../../components/QuantityStepper';
import type { CartItem, Quantities } from '../../lib/cart';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';

export interface ListedItem extends CartItem {
  readonly description?: string | null;
  readonly priceNote?: string | null;
  readonly photos?: readonly { readonly url: string; readonly alt: string }[];
}

/** Uma linha por item: serviço ou produto, a escolha é a mesma. */
export function ItemList<T extends ListedItem>({
  items,
  quantities,
  onChange,
  canAdd = () => true,
  aside,
}: {
  readonly items: readonly T[];
  readonly quantities: Quantities;
  readonly onChange: (itemId: string, quantity: number) => void;
  /** Sem contador para o que não se pode contratar aqui. */
  readonly canAdd?: (item: T) => boolean;
  readonly aside?: ((item: T) => ReactNode) | undefined;
}) {
  return (
    <View>
      {items.map((item) => (
        <View key={item.id} style={styles.row}>
          {item.photos?.[0] ? <Photo {...item.photos[0]} size={72} /> : null}
          <View style={styles.body}>
            <Text style={text.label}>{item.name}</Text>
            {item.description ? (
              <Text style={text.small} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
            <Text style={text.body}>
              {formatPrice(item)}
              {item.durationMinutes > 0 ? ` · ${String(item.durationMinutes)} min` : ''}
            </Text>
            {item.priceNote ? <Text style={text.small}>{item.priceNote}</Text> : null}
            {aside?.(item)}
            {item.photos && item.photos.length > 1 ? (
              <View style={styles.strip}>
                {item.photos.slice(1).map((photo) => (
                  <Photo key={photo.url} {...photo} size={56} />
                ))}
              </View>
            ) : null}
          </View>
          {canAdd(item) ? (
            <QuantityStepper
              name={item.name}
              value={quantities[item.id] ?? 0}
              onChange={(value) => {
                onChange(item.id, value);
              }}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

function Photo({
  url,
  alt,
  size,
}: {
  readonly url: string;
  readonly alt: string;
  readonly size: number;
}) {
  return (
    <Image
      source={{ uri: url }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={alt}
      style={{ width: size, height: size, borderRadius: theme.radius.md }}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingVertical: theme.space[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.color.borderSubtle,
  },
  body: { flex: 1, gap: theme.space[1] },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
});
