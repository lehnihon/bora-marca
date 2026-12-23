import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AlertBell } from '../components/AlertBell';

vi.unmock('../components/AlertBell');
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000d1';
const json = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sino de alertas', () => {
  it('mostra o número de não lidos e abre os últimos', async () => {
    vi.stubGlobal('fetch', (url: string) =>
      url.endsWith('unread-count')
        ? json(200, { data: { count: 2 }, meta: { requestId: 'r' } })
        : json(200, {
            data: [
              {
                id: ID,
                title: 'Novo pedido de orçamento',
                body: 'Há um pedido na sua categoria.',
                route: '/requests',
                createdAt: '2030-01-20T12:00:00.000Z',
                readAt: null,
              },
            ],
            meta: { requestId: 'r', page: { limit: 5, hasMore: false, nextCursor: null } },
          }),
    );
    render(<AlertBell panel />);
    fireEvent.click(await screen.findByRole('button', { name: 'Alertas, 2 não lidos' }));
    expect(await screen.findByRole('link', { name: 'Novo pedido de orçamento' })).toHaveProperty(
      'pathname',
      '/requests',
    );
  });

  it('não aparece para quem não entrou', async () => {
    const fetch = vi.fn(() =>
      json(401, { error: { code: 'unauthenticated', message: 'x', requestId: 'r', details: [] } }),
    );
    vi.stubGlobal('fetch', fetch);
    render(<AlertBell />);
    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    await vi.waitFor(() => {
      expect(screen.queryByRole('link')).toBeNull();
    });
  });
});
