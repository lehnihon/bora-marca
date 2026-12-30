import type { ServiceRequest } from '@bora-marca/contracts';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CustomerRequests } from '../screens/requests/CustomerRequests';

const request = (id: string, status: ServiceRequest['status']) =>
  ({
    id,
    status,
    role: 'customer',
    categoryName: `Categoria ${id}`,
    businessName: null,
    createdAt: '2030-01-10T12:00:00.000Z',
    timezone: 'America/Sao_Paulo',
    quotes: [],
  }) as unknown as ServiceRequest;

describe('pedidos do cliente', () => {
  it('abre nas cotações abertas e troca pelas abas', async () => {
    render(<CustomerRequests items={[request('a', 'quoted'), request('b', 'completed')]} />);
    expect(screen.getByRole('link', { name: /Categoria a/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Categoria b/ })).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Em andamento' }));
    expect(screen.getByText('Nenhum serviço em andamento.')).toBeTruthy();
    await userEvent.click(screen.getByRole('tab', { name: 'Encerradas' }));
    expect(screen.getByRole('link', { name: /Categoria b/ })).toBeTruthy();
  });
});
