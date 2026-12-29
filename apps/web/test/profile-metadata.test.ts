import type { BusinessProfile } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { profileMetadata } from '../screens/profiles/profile-metadata';

const profile: BusinessProfile = {
  id: '7f1f2b0a-1111-4222-8333-944455556666',
  slug: 'eletrica-exemplo-central',
  name: 'Elétrica Exemplo Central',
  description: null,
  logoUrl: 'https://cdn.example.test/logo.webp',
  coverUrl: null,
  coverAlt: null,
  galleryUrls: [],
  galleryAlts: [],
  timezone: 'America/Sao_Paulo',
  cityName: 'Socorro',
  neighborhood: null,
  distanceBucket: null,
  categories: ['Elétrica', 'Iluminação'],
  items: [],
  hasWhatsapp: true,
  verified: false,
  hours: [],
  acceptsBooking: false,
  professional: true,
  reviews: { average: null, count: 0 },
  communityFeatured: false,
  diamond: false,
};

describe('metadados da página pública Pro', () => {
  it('indexa em produção, com canônica, resumo e imagem social', () => {
    const meta = profileMetadata('eletrica-exemplo-central', profile, true);
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(meta.alternates?.canonical).toBe('/profiles/eletrica-exemplo-central');
    expect(meta.description).toBe('Elétrica, Iluminação em Socorro.');
    expect(JSON.stringify(meta.openGraph)).toContain('logo.webp');
  });

  it('fora de produção não indexa', () => {
    expect(profileMetadata('x', profile, false).robots).toEqual({ index: false, follow: false });
  });

  it('sem logo não inventa imagem, e perfil sem página pública fica fora do índice', () => {
    const meta = profileMetadata('x', { ...profile, logoUrl: null }, true);
    expect(JSON.stringify(meta.openGraph)).not.toContain('images');
    expect(profileMetadata('x', null, true).robots).toEqual({ index: false, follow: false });
  });

  it('não vaza contato nem localização', () => {
    expect(JSON.stringify(profileMetadata('x', profile, true))).not.toMatch(
      /phone|telefone|latitude|longitude|whatsapp/i,
    );
  });
});
