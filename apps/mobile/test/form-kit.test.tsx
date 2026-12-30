import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { z } from 'zod';

import {
  CheckboxField,
  Form,
  PhoneField,
  SelectField,
  SwitchField,
  TextField,
  formMasks,
} from '../components/form';
import { toPhoneE164 } from '../lib/forms/canonical';
import { toast } from '../lib/toast';

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.'),
  phone: z.string().refine((value): boolean => value.length >= 10, 'Informe o telefone com DDD.'),
  city: z.string().min(1, 'Escolha a cidade.'),
  accept: z.boolean(),
  alerts: z.boolean(),
});
type Values = z.infer<typeof schema>;

async function renderForm(onSubmit = jest.fn().mockResolvedValue(undefined)) {
  const store = createBitStore<Values>({
    initialValues: { name: '', phone: '', city: '', accept: false, alerts: true },
    fields: { phone: { mask: formMasks.phone } },
    validation: { resolver: zodResolver(schema) },
  });
  await render(
    <Form store={store} onSubmit={onSubmit} submitLabel="Enviar" pendingLabel="Enviando…">
      <TextField name="name" label="Nome" />
      <PhoneField name="phone" label="Telefone" />
      <SelectField
        name="city"
        label="Cidade"
        options={[
          { value: 'mogi-guacu', label: 'Mogi Guaçu' },
          { value: 'mogi-mirim', label: 'Mogi Mirim' },
          { value: 'socorro', label: 'Socorro' },
          { value: 'amparo', label: 'Amparo' },
        ]}
      />
      <CheckboxField name="accept" label="Aceito os termos" />
      <SwitchField name="alerts" label="Receber lembretes" />
    </Form>,
  );
  return { store, onSubmit };
}

describe('kit de formulário nativo (Bit Form)', () => {
  it('máscara de telefone pelo Bit Form, valor canônico só com dígitos', async () => {
    const { store } = await renderForm();
    await fireEvent.changeText(screen.getByLabelText('Telefone'), '19999998888');
    expect(screen.getByLabelText('Telefone').props.value).toBe('(19) 99999-8888');
    expect(toPhoneE164(store.read.getState().values.phone)).toBe('+5519999998888');
  });

  it('envio inválido avisa no toast, sem card, marca os campos e não envia', async () => {
    const { onSubmit } = await renderForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos marcados']);
    });
    expect(screen.queryByTestId('error-summary')).toBeNull();
    expect(
      screen.getByText('Erro: Informe o nome.', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Nome').props.accessibilityHint).toBe('Erro: Informe o nome.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('erro de um valor sem campo na tela vai escrito no toast', async () => {
    const store = createBitStore<{ startsAt: string }>({
      initialValues: { startsAt: '' },
      validation: {
        resolver: zodResolver(z.object({ startsAt: z.string().min(1, 'Escolha um horário.') })),
      },
    });
    await render(
      <Form store={store} onSubmit={jest.fn()} submitLabel="Reservar" pendingLabel="Enviando…">
        {null}
      </Form>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Reservar' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Escolha um horário.']);
    });
  });

  it('select abre lista acessível de opções e grava a escolha', async () => {
    const { store } = await renderForm();
    await fireEvent.press(screen.getByRole('button', { name: /Cidade: nenhuma opção escolhida/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Mogi Mirim' }));
    await waitFor(() => {
      expect(store.read.getState().values.city).toBe('mogi-mirim');
    });
    expect(screen.getByRole('button', { name: /Cidade: Mogi Mirim/ })).toBeOnTheScreen();
  });

  it('select com até 3 opções mostra todas como rádio', async () => {
    const store = createBitStore<{ city: string }>({ initialValues: { city: '' } });
    await render(
      <Form store={store} onSubmit={jest.fn()} submitLabel="Enviar" pendingLabel="Enviando…">
        <SelectField
          name="city"
          label="Cidade"
          options={[
            { value: 'mogi-guacu', label: 'Mogi Guaçu' },
            { value: 'mogi-mirim', label: 'Mogi Mirim' },
          ]}
        />
      </Form>,
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Mogi Mirim' }));
    await waitFor(() => {
      expect(store.read.getState().values.city).toBe('mogi-mirim');
    });
  });

  it('checkbox e switch expõem estado ao leitor de tela', async () => {
    const { store } = await renderForm();
    const checkbox = screen.getByRole('checkbox', { name: 'Aceito os termos' });
    expect(checkbox.props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(checkbox);
    expect(store.read.getState().values.accept).toBe(true);
    expect(screen.getByRole('switch', { name: 'Receber lembretes' }).props.value).toBe(true);
  });

  it('erros de servidor (422) entram nos campos e o aviso geral vai no toast', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      fieldErrors: { name: ['Nome já usado.'] },
      summary: ['Revise os campos indicados.'],
    });
    await renderForm(onSubmit);
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Ana');
    await fireEvent.changeText(screen.getByLabelText('Telefone'), '19999998888');
    await fireEvent.press(screen.getByRole('button', { name: /Cidade/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Mogi Guaçu' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
    expect(
      await screen.findByText('Erro: Nome já usado.', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Nome').props.accessibilityHint).toBe('Erro: Nome já usado.');
    expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos indicados.']);
    expect(screen.getByLabelText('Nome').props.value).toBe('Ana');
  });
});
