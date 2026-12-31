import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import BusinessLayout from '../app/business/layout';
import { TopNav } from '../components/AppNav';

const redirect = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/book',
  redirect: (path: string): unknown => redirect(path),
}));
const getSession = vi.fn();
vi.mock('../lib/api/server', () => ({ getSession: (): unknown => getSession() }));

const session = (accountType: string) => ({ status: 'authenticated', me: { accountType } });

describe('menu do topo e área de quem atende', () => {
  it('o cliente não tem "Negócios" e "Marcar" é um item como os outros', () => {
    render(<TopNav />);
    expect(screen.queryByRole('link', { name: 'Negócios' })).toBeNull();
    const book = screen.getByRole('link', { name: 'Marcar' });
    expect(book.className).not.toContain('bg-action-accent');
    expect(book.getAttribute('aria-current')).toBe('page');
  });

  it('conta de cliente que abre /business vai para o Início', async () => {
    getSession.mockResolvedValue(session('customer'));
    await BusinessLayout({ children: null });
    expect(redirect).toHaveBeenCalledWith('/');
    redirect.mockClear();
    getSession.mockResolvedValue(session('professional'));
    await BusinessLayout({ children: null });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('quem atende mantém o mesmo menu fora das telas do negócio', () => {
    render(<TopNav professional businessId="11111111-1111-4111-8111-111111111111" />);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Hoje',
      'Promoções',
      'Agenda',
      'Catálogo',
      'Negócio',
    ]);
  });
});
