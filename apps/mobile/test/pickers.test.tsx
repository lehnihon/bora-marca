import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { z } from 'zod';

import { DateField, Form, formMasks, TextField, TimeField } from '../components/form';
import { isPastDate } from '../lib/forms/canonical';
import { rescheduleFormSchema } from '../screens/appointments/appointment-forms';
import { pickDate, pickTime } from './pick';

const submit = jest.fn(() => Promise.resolve(undefined));

async function renderForm() {
  const schema = rescheduleFormSchema.extend({
    name: z.string().min(3, 'Informe o nome.'),
  });
  const store = createBitStore<z.infer<typeof schema>>({
    initialValues: { date: '', time: '', name: '' },
    fields: { date: { mask: formMasks.date }, time: { mask: formMasks.time } },
    validation: { resolver: zodResolver(schema) },
  });
  await render(
    <Form store={store} onSubmit={submit} submitLabel="Salvar" pendingLabel="Salvando…">
      <DateField name="date" label="Dia" />
      <TimeField name="time" label="Hora" />
      <TextField name="name" label="Nome" />
    </Form>,
  );
}

beforeEach(() => {
  submit.mockClear();
});

describe('seletores e validação ao vivo', () => {
  it('grava data e hora no formato do formulário', async () => {
    await renderForm();
    await pickDate('date', '2030-01-10');
    await pickTime('time', '09:30');
    expect(screen.getByRole('button', { name: 'Dia: 10/01/2030' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Hora: 09:30' })).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Ana');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(submit).toHaveBeenCalledWith({ date: '10/01/2030', time: '09:30', name: 'Ana' });
  });

  it('mostra o erro ao sair do campo e o apaga assim que é corrigido', async () => {
    await renderForm();
    const name = screen.getByLabelText('Nome');
    await fireEvent.changeText(name, 'A');
    await fireEvent(name, 'blur');
    const hidden = { includeHiddenElements: true };
    expect(await screen.findByText('Erro: Informe o nome.', hidden)).toBeOnTheScreen();
    await fireEvent.changeText(name, 'Ana');
    await waitFor(() => {
      expect(screen.queryByText('Erro: Informe o nome.', hidden)).toBeNull();
    });
  });

  it('recusa data passada', () => {
    const now = new Date('2026-12-18T12:00:00');
    expect(isPastDate('17/12/2026', now)).toBe(true);
    expect(isPastDate('18/12/2026', now)).toBe(false);
    expect(rescheduleFormSchema.safeParse({ date: '01/01/2020', time: '10:00' }).success).toBe(
      false,
    );
  });
});
