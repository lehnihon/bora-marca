import type { BusinessProfile } from '@bora-marca/contracts';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/**
 * Dados estruturados `LocalBusiness` da página pública Pro. Só o que já está na página: nome, descrição, cidade,
 * bairro, categorias e horários. Sem telefone, endereço, coordenadas nem nota agregada fabricada; a avaliação só
 * entra com ao menos uma avaliação real.
 */
export function profileJsonLd(profile: BusinessProfile, url: string): Record<string, unknown> {
  const { average, count } = profile.reviews;
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: profile.name,
    url,
    ...(profile.description ? { description: profile.description } : {}),
    areaServed: { '@type': 'City', name: profile.cityName },
    ...(profile.categories.length > 0 ? { knowsAbout: profile.categories } : {}),
    ...(profile.hours.length > 0
      ? {
          openingHoursSpecification: profile.hours.map((slot) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: DAYS[slot.weekday],
            opens: slot.start,
            closes: slot.end,
          })),
        }
      : {}),
    ...(average !== null && count > 0
      ? {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: average, reviewCount: count },
        }
      : {}),
  };
}

/** Serializa para `<script>` sem permitir fechar a tag por dentro do texto. */
export const serializeJsonLd = (value: Record<string, unknown>): string =>
  JSON.stringify(value).replace(/</g, '\\u003c');
