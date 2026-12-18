import type { ShopProduct } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  CheckboxField,
  Form,
  formMasks,
  NumberField,
  RadioGroupField,
} from '../../components/form';
import { formatAmount } from '../../lib/orders/cart';
import {
  addInitialValues,
  addSchema,
  type AddValues,
  groupField,
  NONE,
  optionField,
  selectedOptions,
} from '../../lib/orders/order-forms';
import { text, theme } from '../../lib/theme';

const extra = (minor: number) => (minor > 0 ? ` (+ ${formatAmount(minor)})` : '');

export function AddProductForm({
  product,
  onAdd,
}: {
  readonly product: ShopProduct;
  readonly onAdd: (quantity: number, optionIds: string[]) => void;
}) {
  const [store] = useState(() =>
    createBitStore<AddValues>({
      initialValues: addInitialValues(product),
      fields: { quantity: { mask: formMasks.integer } },
      validation: { resolver: zodResolver(addSchema(product)) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) => {
        onAdd(Number(values.quantity), selectedOptions(product, values));
        return Promise.resolve(undefined);
      }}
      submitLabel={`Adicionar ${product.name}`}
      pendingLabel="Adicionando…"
    >
      {product.optionGroups.map((group) =>
        group.maxSelections === 1 ? (
          <RadioGroupField
            key={group.id}
            name={groupField(group.id)}
            label={group.name}
            options={[
              ...(group.minSelections === 0 ? [{ value: NONE, label: 'Nenhum' }] : []),
              ...group.options.map((option) => ({
                value: option.id,
                label: `${option.name}${extra(option.additionalPriceMinor)}`,
              })),
            ]}
          />
        ) : (
          <View key={group.id} style={{ gap: theme.space[2] }}>
            <Text style={text.label}>{group.name}</Text>
            {group.options.map((option) => (
              <CheckboxField
                key={option.id}
                name={optionField(option.id)}
                label={`${option.name}${extra(option.additionalPriceMinor)}`}
              />
            ))}
          </View>
        ),
      )}
      <NumberField name="quantity" label="Quantidade" />
    </Form>
  );
}
