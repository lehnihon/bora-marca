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

// O filtro por bairro está desligado no lançamento (lib/features.ts); aqui ele é testado ligado.
vi.mock('../lib/features', () => ({ neighborhoodFilterEnabled: true }));

import { HomeScreen } from '../screens/HomeScreen';

const cities = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Alfa',
    slug: 'alfa',
    timezone: 'America/Sao_Paulo',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    name: 'Beta',
    slug: 'beta',
    timezone: 'America/Sao_Paulo',
  },
];

describe('vitrine de promoções da home', () => {
  it('lista as cidades, marca a atual e mostra o vazio sem exibir patrocínio', async () => {
    const { container } = render(
      <HomeScreen
        promotions={{
          status: 'ok',
          city: cities[1] ?? null,
          cities,
          neighborhoods: [],
          neighborhood: null,
          promotions: [],
        }}
      />,
    );
    const links = screen.getAllByRole('link', { name: /Alfa|Beta/ });
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/?cidade=alfa',
      '/?cidade=beta',
    ]);
    expect(links[1]?.getAttribute('aria-current')).toBe('true');
    expect(screen.getByText('Nenhuma promoção no ar neste momento.')).toBeTruthy();
    expect(screen.queryByText(/patrocinad/i)).toBeNull();
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('com uma cidade só, não mostra seletor; se a API falha, avisa', () => {
    const { rerender } = render(
      <HomeScreen
        promotions={{
          status: 'ok',
          city: cities[0] ?? null,
          cities: cities.slice(0, 1),
          neighborhoods: [],
          neighborhood: null,
          promotions: [],
        }}
      />,
    );
    expect(screen.queryByRole('navigation', { name: 'Cidade das promoções' })).toBeNull();
    rerender(<HomeScreen promotions={{ status: 'unavailable' }} />);
    expect(screen.getByText(/Não foi possível carregar as promoções/)).toBeTruthy();
  });

  it('com bairros, oferece o filtro por bairro da cidade escolhida', async () => {
    const neighborhoods = [
      {
        id: '00000000-0000-4000-8000-000000000003',
        name: 'Centro',
        slug: 'centro',
        precision: 'neighborhood' as const,
      },
    ];
    const { container } = render(
      <HomeScreen
        promotions={{
          status: 'ok',
          city: cities[0] as (typeof cities)[number],
          cities,
          neighborhoods,
          neighborhood: null,
          promotions: [],
        }}
      />,
    );
    expect(screen.getByLabelText('Bairro')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Filtrar por bairro' })).toBeTruthy();
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
