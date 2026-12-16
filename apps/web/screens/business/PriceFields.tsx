'use client';

import { useBitField } from '@lehnihon/bit-form/react';

import { MoneyField, SelectField, TextField } from '../../components/form';

/** Preço de referência; precisa estar dentro de um `Form` do kit. */
export function PriceFields() {
  const priceType: unknown = useBitField('priceType').value;
  return (
    <>
      <SelectField
        name="priceType"
        label="Preço"
        description="É uma referência. O pagamento é combinado direto com o cliente."
        options={[
          { value: 'on_request', label: 'Sob consulta' },
          { value: 'fixed', label: 'Valor fixo' },
          { value: 'from', label: 'A partir de' },
          { value: 'range', label: 'Faixa de valores' },
        ]}
      />
      {priceType === 'on_request' ? null : (
        <MoneyField name="priceMin" label={priceType === 'range' ? 'Valor mínimo' : 'Valor'} />
      )}
      {priceType === 'range' ? <MoneyField name="priceMax" label="Valor máximo" /> : null}
      <TextField
        name="priceNote"
        label="Observação sobre o preço"
        optional
        description="Exemplo: material à parte. Sem telefone, e-mail ou link."
      />
    </>
  );
}
