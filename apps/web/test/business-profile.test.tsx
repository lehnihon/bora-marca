import type { BusinessProfile } from '@bora-marca/contracts';
import { render, screen } from '@testing-library/react';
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
  cityName: 'Socorro',
  neighborhood: null,
  categories: ['Elétrica'],
  items: [
    {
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
};

describe('fotos na página do negócio', () => {
  it('mostra capa, galeria e fotos do serviço com texto alternativo', () => {
    render(<BusinessProfileScreen profile={profile} visitor={false} />);
    expect(screen.getByRole('img', { name: 'Capa de Elétrica Exemplo' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Foto 1 de Elétrica Exemplo' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Foto 1 de Troca de tomada' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Informar um erro nesta página' }).getAttribute('href'),
    ).toBe('/profiles/eletrica-exemplo/request');
  });
});
