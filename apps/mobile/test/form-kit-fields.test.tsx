import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { z } from 'zod';

import {
  CepField,
  ComboboxField,
  DateField,
  Form,
  formMasks,
  MoneyField,
  NumberField,
  RadioGroupField,
  TextareaField,
  TextField,
  TimeField,
} from '../components/form';
import { toIsoDate, toMinorUnits } from '../lib/forms/canonical';
import { toast } from '../lib/toast';
import { pickDate, pickTime } from './pick';

const schema = z.object({
  cep: z.string(),
  price: z.union([z.number(), z.string()]),
  quantity: z.union([z.number(), z.string()]),
  day: z.string(),
  time: z.string(),
  notes: z.string().min(1, 'Escreva o recado.'),
  city: z.string(),
  delivery: z.string(),
});
type Values = z.infer<typeof schema>;

async function renderForm() {
  const store = createBitStore<Values>({
    initialValues: {
      cep: '',
      price: '',
      quantity: '',
      day: '',
      time: '',
      notes: '',
      city: '',
      delivery: 'pickup',
    },
    fields: {
      cep: { mask: formMasks.cep },
      price: { mask: formMasks.money },
      quantity: { mask: formMasks.integer },
      day: { mask: formMasks.date },
      time: { mask: formMasks.time },
    },
    validation: { resolver: zodResolver(schema) },
  });
  await render(
    <Form store={store} onSubmit={jest.fn()} submitLabel="Enviar" pendingLabel="Enviando…">
      <CepField name="cep" label="CEP" />
      <MoneyField name="price" label="Preço" />
      <NumberField name="quantity" label="Quantidade" />
      <DateField name="day" label="Data" minimumDate={new Date('2020-01-01')} />
      <TimeField name="time" label="Hora" />
      <TextareaField name="notes" label="Recado" />
      <ComboboxField
        name="city"
        label="Cidade"
        options={[{ value: 'socorro', label: 'Socorro' }]}
      />
      <RadioGroupField
        name="delivery"
        label="Entrega"
        options={[
          { value: 'pickup', label: 'Retiro' },
          { value: 'delivery', label: 'Receber' },
        ]}
      />
    </Form>,
  );
  return store;
}

const type = (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);

describe('demais campos do kit nativo', () => {
  it('CEP, valor, número, data e hora exibem a máscara e guardam o valor canônico', async () => {
    const store = await renderForm();
    await type('CEP', '13960000');
    await type('Preço', '123456');
    await type('Quantidade', '12');
    await pickDate('day', '2026-12-15');
    await pickTime('time', '22:00');
    const values = store.read.getState().values;
    expect(screen.getByLabelText('CEP').props.value).toBe('13960-000');
    expect(values.cep).toBe('13960000');
    expect(toMinorUnits(Number(values.price))).toBe(123456);
    expect(Number(values.quantity)).toBe(12);
    expect(toIsoDate(values.day)).toBe('2026-12-15');
    expect(values.time).toBe('22:00');
  });

  it('textarea, combobox e radio gravam a escolha com rótulo acessível', async () => {
    const store = await renderForm();
    await type('Recado', 'Portão azul');
    await fireEvent.press(screen.getByRole('button', { name: /Cidade/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Socorro' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Receber' }));
    await waitFor(() => {
      expect(store.read.getState().values).toMatchObject({
        notes: 'Portão azul',
        city: 'socorro',
        delivery: 'delivery',
      });
    });
  });

  it('o envio com erro avisa no toast e marca o campo de texto', async () => {
    await renderForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos marcados']);
    });
    expect(screen.getByLabelText('Recado').props.accessibilityHint).toBe('Erro: Escreva o recado.');
  });
});

describe('campo de senha', () => {
  it('começa oculta e o olho mostra e esconde', async () => {
    const store = createBitStore<{ password: string }>({ initialValues: { password: '' } });
    await render(
      <Form store={store} onSubmit={jest.fn()} submitLabel="Entrar" pendingLabel="Entrando…">
        <TextField name="password" label="Senha" secureTextEntry />
      </Form>,
    );
    const input = () => screen.getByTestId('field-password');
    expect(input().props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(input().props.secureTextEntry).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(input().props.secureTextEntry).toBe(true);
  });
});
