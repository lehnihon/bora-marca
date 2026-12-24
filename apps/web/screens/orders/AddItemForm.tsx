'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, formMasks, NumberField } from '../../components/form';
import { addSchema, type AddValues } from './order-forms';

export function AddItemForm({ onAdd }: { readonly onAdd: (quantity: number) => void }) {
  const [store] = useState(() =>
    createBitStore<AddValues>({
      initialValues: { quantity: 1 },
      fields: { quantity: { mask: formMasks.integer } },
      validation: { resolver: zodResolver(addSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={({ quantity }) => {
        onAdd(Number(quantity));
        return Promise.resolve(undefined);
      }}
      successMessage="Adicionado ao carrinho"
      submitLabel="Adicionar ao carrinho"
      pendingLabel="Adicionando…"
    >
      <NumberField name="quantity" label="Quantidade" />
    </Form>
  );
}
