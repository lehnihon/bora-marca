import type { BusinessProfile } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { profileJsonLd, serializeJsonLd } from '../screens/profiles/profile-jsonld';

const profile: BusinessProfile = {
  id: '7f1f2b0a-1111-4222-8333-944455556666',
  slug: 'eletrica-exemplo-central',
  name: 'Elétrica <Exemplo> Central',
  description: 'Instalações elétricas residenciais.',
  logoUrl: 'https://cdn.example.test/logo.webp?assinatura=segredo',
  coverUrl: null,
  coverAlt: null,
  galleryUrls: [],
  galleryAlts: [],
  timezone: 'America/Sao_Paulo',
  cityName: 'Socorro',
  neighborhood: 'Centro',
  distanceBucket: null,
  categories: ['Elétrica'],
  items: [],
  hasWhatsapp: true,
  verified: false,
  hours: [{ weekday: 1, start: '08:00', end: '17:00' }],
  acceptsBooking: true,
  professional: true,
  reviews: { average: null, count: 0 },
  communityFeatured: false,
  diamond: false,
};
const url = 'https://exemplo.test/profiles/eletrica-exemplo-central';

describe('dados estruturados do perfil Pro', () => {
  it('leva só o que a página já mostra, com horários, e nunca contato ou endereço', () => {
    const data = profileJsonLd(profile, url);
    expect(data).toMatchObject({
      '@type': 'LocalBusiness',
      url,
      areaServed: { name: 'Socorro' },
      openingHoursSpecification: [{ dayOfWeek: 'Monday', opens: '08:00', closes: '17:00' }],
    });
    const text = JSON.stringify(data);
    expect(text).not.toMatch(/telephone|address|geo|assinatura|logo/i);
  });

  it('só declara nota com avaliações reais', () => {
    expect(profileJsonLd(profile, url)).not.toHaveProperty('aggregateRating');
    const rated = profileJsonLd({ ...profile, reviews: { average: 4.5, count: 6 } }, url);
    expect(rated).toMatchObject({ aggregateRating: { ratingValue: 4.5, reviewCount: 6 } });
  });

  it('não deixa o texto fechar a tag script', () => {
    expect(serializeJsonLd(profileJsonLd(profile, url))).not.toContain('<');
  });
});
