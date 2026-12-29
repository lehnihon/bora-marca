import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ReviewList } from '../screens/reviews/ReviewList';

const requestPage = vi.fn();
vi.mock('../lib/api/client', () => ({
  api: { requestPage: (...args: unknown[]): unknown => requestPage(...args) },
}));

const review = (id: string, authorName: string) => ({
  id,
  authorName,
  rating: 4,
  createdAt: '2026-12-01T12:00:00.000Z',
});

describe('avaliações no perfil', () => {
  it('mostra estrelas com texto e traz mais pelo cursor', async () => {
    requestPage
      .mockResolvedValueOnce({ items: [review('1', 'Ana')], page: { nextCursor: 'abc' } })
      .mockResolvedValueOnce({ items: [review('2', 'Beto')], page: { nextCursor: null } });
    render(<ReviewList slug="eletrica-exemplo" />);
    expect(await screen.findByText('Ana')).toBeTruthy();
    expect(screen.getByText('4 de 5 estrelas')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais avaliações' }));
    expect(await screen.findByText('Beto')).toBeTruthy();
    expect(requestPage.mock.calls[1]?.[0]).toBe(
      '/profiles/eletrica-exemplo/reviews?limit=5&cursor=abc',
    );
    expect(screen.queryByRole('button', { name: 'Ver mais avaliações' })).toBeNull();
  });
});
