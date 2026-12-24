import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ActionButton } from '../components/ActionButton';
import { Toaster } from '../components/Toaster';
import { createApiClient, type Fetcher } from '../lib/api/client';
import { toast } from '../lib/toast';
import { jsonResponse } from './helpers';

describe('toast, clique duplo e mutações repetidas', () => {
  it('erro fica até fechar e a mesma mensagem não empilha', () => {
    render(<Toaster />);
    act(() => {
      toast.error('Falhou');
      toast.error('Falhou');
    });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('o botão de ação ignora o segundo clique enquanto a ação roda', async () => {
    let finish: () => void = () => {};
    const onClick = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    render(<ActionButton onClick={onClick}>Excluir</ActionButton>);
    const button = screen.getByRole('button', { name: 'Excluir' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    await act(() => {
      finish();
      return Promise.resolve();
    });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('duas mutações idênticas em andamento fazem um só pedido', async () => {
    const fetcher = vi.fn<Fetcher>(() =>
      Promise.resolve(jsonResponse(200, { data: { id: 'a1' }, meta: { requestId: 'r' } })),
    );
    const client = createApiClient({ baseUrl: '/api/v1', fetcher });
    const schema = z.object({ id: z.string() });
    const send = () => client.request('/x', schema, { method: 'POST', body: { a: 1 } });
    await Promise.all([send(), send()]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
