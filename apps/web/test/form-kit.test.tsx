import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import {
  CheckboxField,
  DateField,
  Form,
  PhoneField,
  RadioGroupField,
  SwitchField,
  TextareaField,
  TextField,
  TimeField,
  formMasks,
} from '../components/form';
import type { FormErrorMapping } from '../lib/forms/server-errors';
import { toast } from '../lib/toast';

const schema = z.object({
  name: z.string().trim().min(1, 'Informe seu nome.'),
  phone: z.string().regex(/^\d{10,11}$/, 'Informe DDD e número.'),
  start: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM.'),
  day: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/AAAA.'),
  notes: z.string(),
  mode: z.string(),
  accept: z.boolean(),
  reminders: z.boolean(),
});
type Values = z.infer<typeof schema>;

function setup(onSubmit: (values: Values) => Promise<FormErrorMapping | undefined>) {
  const store = createBitStore<Values>({
    initialValues: {
      name: '',
      phone: '',
      start: '',
      day: '',
      notes: '',
      mode: 'direct',
      accept: false,
      reminders: true,
    },
    fields: {
      phone: { mask: formMasks.phone },
      start: { mask: formMasks.time },
      day: { mask: formMasks.date },
    },
    validation: { resolver: zodResolver(schema) },
  });
  const view = render(
    <>
      <h1 id="title">Teste</h1>
      <Form
        store={store}
        onSubmit={onSubmit}
        aria-labelledby="title"
        submitLabel="Enviar"
        pendingLabel="Enviando…"
      >
        <TextField name="name" label="Nome" />
        <PhoneField name="phone" label="Telefone" />
        <TimeField name="start" label="Início" />
        <DateField name="day" label="Data" />
        <TextareaField name="notes" label="Observações" optional />
        <RadioGroupField
          name="mode"
          label="Como contratar"
          options={[
            { value: 'direct', label: 'Direto' },
            { value: 'open', label: 'Pedido aberto' },
          ]}
        />
        <CheckboxField name="accept" label="Li os termos" />
        <SwitchField name="reminders" label="Lembretes" />
      </Form>
    </>,
  );
  return { store, ...view };
}

async function expectNoAxeViolations(container: HTMLElement) {
  // color-contrast depende de layout real; contraste é coberto pelos testes do packages/brand.
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

describe('kit components/form (Bit Form + Base UI)', () => {
  it('cada campo tem label associada e o formulário passa no axe', async () => {
    const { container } = setup(() => Promise.resolve(undefined));
    expect(screen.getByLabelText('Nome')).toBeTruthy();
    expect(screen.getByLabelText('Telefone')).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'Como contratar' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Li os termos' })).toBeTruthy();
    expect(screen.getByRole('switch', { name: /Lembretes/ })).toBeTruthy();
    await expectNoAxeViolations(container);
  });

  it('envio inválido avisa no toast, foca o primeiro campo errado e não chama onSubmit', async () => {
    const onSubmit = vi.fn(() => Promise.resolve(undefined));
    const { container } = setup(onSubmit);
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText('Nome'));
    });
    expect(toast.snapshot().map((item) => item.message)).toEqual(['Revise os campos marcados']);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('Nome').getAttribute('aria-invalid')).toBe('true');
    expect(onSubmit).not.toHaveBeenCalled();
    await expectNoAxeViolations(container);
    // Um novo envio troca o aviso, sem empilhar.
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(toast.snapshot()).toHaveLength(1);
  });

  it('máscaras exibem formato BR e guardam o valor sem máscara', async () => {
    const onSubmit = vi.fn<(values: Values) => Promise<undefined>>(() =>
      Promise.resolve(undefined),
    );
    setup(onSubmit);
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Telefone'), '19987654321');
    await userEvent.type(screen.getByLabelText('Início'), '2200');
    await userEvent.type(screen.getByLabelText('Data'), '15122026');
    expect(screen.getByLabelText<HTMLInputElement>('Telefone').value).toBe('(19) 98765-4321');
    expect(screen.getByLabelText<HTMLInputElement>('Início').value).toBe('22:00');
    expect(screen.getByLabelText<HTMLInputElement>('Data').value).toBe('15/12/2026');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      name: 'Ana',
      phone: '19987654321',
      start: '22:00',
      day: '15/12/2026',
      mode: 'direct',
      reminders: true,
    });
  });

  it('erros do servidor entram no campo e no toast sem apagar o que foi digitado', async () => {
    setup(() =>
      Promise.resolve({
        fieldErrors: { phone: ['Telefone já usado por outra conta.'] },
        summary: ['Informe ao menos um campo'],
      }),
    );
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Telefone'), '19987654321');
    await userEvent.type(screen.getByLabelText('Início'), '2200');
    await userEvent.type(screen.getByLabelText('Data'), '15122026');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText('Telefone já usado por outra conta.')).toBeTruthy();
    expect(toast.snapshot().map((item) => item.message)).toEqual(['Informe ao menos um campo']);
    expect(screen.getByLabelText('Telefone').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText<HTMLInputElement>('Telefone').value).toBe('(19) 98765-4321');
  });

  it('erro do servidor aparece no campo mesmo com envio por Enter, sem sair dele', async () => {
    setup(() => Promise.resolve({ fieldErrors: { day: ['Data indisponível.'] }, summary: [] }));
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Telefone'), '19987654321');
    await userEvent.type(screen.getByLabelText('Início'), '2200');
    await userEvent.type(screen.getByLabelText('Data'), '15122026{Enter}');
    expect(await screen.findByText('Data indisponível.')).toBeTruthy();
    expect(screen.getByLabelText('Data').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('erro sem campo na tela', () => {
  it('vai escrito no toast', async () => {
    const store = createBitStore<{ startsAt: string }>({
      initialValues: { startsAt: '' },
      validation: {
        resolver: zodResolver(z.object({ startsAt: z.string().min(1, 'Escolha um horário.') })),
      },
    });
    render(
      <Form store={store} onSubmit={vi.fn()} submitLabel="Reservar" pendingLabel="Enviando…">
        {null}
      </Form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reservar' }));
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Escolha um horário.']);
    });
  });
});

describe('campo de senha', () => {
  it('começa oculta e o olho mostra e esconde', async () => {
    const store = createBitStore<{ password: string }>({ initialValues: { password: '' } });
    render(
      <Form store={store} onSubmit={vi.fn()} submitLabel="Entrar" pendingLabel="Entrando…">
        <TextField name="password" label="Senha" type="password" />
      </Form>,
    );
    const input = screen.getByLabelText('Senha');
    expect(input.getAttribute('type')).toBe('password');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(input.getAttribute('type')).toBe('text');
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(input.getAttribute('type')).toBe('password');
  });
});
