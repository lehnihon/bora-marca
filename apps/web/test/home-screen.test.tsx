import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { HomeScreen } from '../screens/HomeScreen';

const city = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Alfa',
  slug: 'alfa',
  timezone: 'America/Sao_Paulo',
};

const promotion = (n: number, title: string, imageUrl: string | null) => ({
  id: `00000000-0000-4000-8000-00000000001${String(n)}`,
  title,
  description: 'Descrição da oferta fictícia.',
  offerTerms: null,
  businessName: 'Padaria Exemplo',
  businessSlug: 'padaria-exemplo',
  categoryName: 'Alimentos',
  cityName: 'Alfa',
  logoUrl: null,
  imageUrl,
  endsAt: '2030-01-05T12:00:00.000Z',
});

const ok = (promotions: ReturnType<typeof promotion>[]) => ({
  status: 'ok' as const,
  city,
  cities: [city],
  neighborhoods: [],
  neighborhood: null,
  promotions,
});

describe('promoções na home', () => {
  it('destaca a primeira, desliza as outras e não tem cidade, filtro nem patrocínio', async () => {
    const { container } = render(
      <HomeScreen
        promotions={ok([
          promotion(1, 'Pão quentinho', 'https://img.example.test/a.webp'),
          promotion(2, 'Marmita da semana', null),
        ])}
      />,
    );
    expect(screen.getByRole('link', { name: /Promoção.*Pão quentinho.*até 05\/01/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Promoção: Marmita da semana/ })).toBeTruthy();
    expect(container.querySelector('img[src="https://img.example.test/a.webp"]')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Cidade das promoções' })).toBeNull();
    expect(screen.queryByLabelText('Bairro')).toBeNull();
    expect(screen.queryByText(/patrocinad/i)).toBeNull();
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('sem promoção ou com a API fora, o bloco não aparece', () => {
    const { rerender } = render(<HomeScreen promotions={ok([])} />);
    expect(screen.queryByRole('heading', { name: 'Promoções' })).toBeNull();
    rerender(<HomeScreen promotions={{ status: 'unavailable' }} />);
    expect(screen.queryByRole('heading', { name: 'Promoções' })).toBeNull();
  });
});
