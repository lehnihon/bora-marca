import type { BusinessProfile } from '@bora-marca/contracts';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BusinessProfileScreen } from '../screens/profiles/BusinessProfileScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const profile: BusinessProfile = {
  id: '7f1f2b0a-1111-4222-8333-944455556666',
  slug: 'eletrica-exemplo',
  name: 'Elétrica Exemplo',
  description: null,
  logoUrl: null,
  coverUrl: 'https://media.test/capa.webp',
  coverAlt: null,
  galleryUrls: ['https://media.test/galeria.webp'],
  galleryAlts: [],
  timezone: 'America/Sao_Paulo',
  cityName: 'Socorro',
  neighborhood: null,
  distanceBucket: null,
  categories: ['Elétrica'],
  items: [
    {
      id: '7f1f2b0a-2222-4222-8333-944455556666',
      durationMinutes: 60,
      name: 'Troca de tomada',
      action: 'book',
      description: null,
      priceType: 'on_request',
      priceMinMinor: null,
      priceMaxMinor: null,
      priceNote: null,
      photoUrls: ['https://media.test/servico.webp'],
      photoAlts: [],
    },
  ],
  hasWhatsapp: false,
  verified: false,
  hours: [],
  acceptsBooking: false,
  professional: false,
  reviews: { average: null, count: 0 },
  communityFeatured: false,
  diamond: false,
};

describe('fotos na página do negócio', () => {
  it('mostra capa, galeria e fotos do serviço com texto alternativo', () => {
    render(<BusinessProfileScreen profile={profile} visitor={false} tab="items" />);
    expect(screen.getByRole('img', { name: 'Capa de Elétrica Exemplo' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Foto 1 de Troca de tomada' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Sobre' }));
    expect(screen.getByRole('img', { name: 'Foto 1 de Elétrica Exemplo' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Informar um erro nesta página' }).getAttribute('href'),
    ).toBe('/profiles/eletrica-exemplo/request');
  });
});

describe('carrinho na página do negócio', () => {
  it('leva os itens escolhidos para o dia e hora', () => {
    render(
      <BusinessProfileScreen
        profile={{ ...profile, acceptsBooking: true }}
        visitor={false}
        tab="items"
      />,
    );
    expect(screen.queryByRole('link', { name: 'Escolher dia e hora' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Troca de tomada' }));
    expect(screen.getByRole('link', { name: 'Escolher dia e hora' }).getAttribute('href')).toBe(
      '/profiles/eletrica-exemplo/book?items=7f1f2b0a-2222-4222-8333-944455556666:1',
    );
  });

  it('visitante não monta carrinho', () => {
    render(
      <BusinessProfileScreen profile={{ ...profile, acceptsBooking: true }} visitor tab="items" />,
    );
    expect(screen.queryByRole('button', { name: 'Adicionar Troca de tomada' })).toBeNull();
  });
});
