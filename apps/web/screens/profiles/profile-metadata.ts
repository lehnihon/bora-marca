import type { BusinessProfile } from '@bora-marca/contracts';
import type { Metadata } from 'next';

/**
 * Metadados da página pública de um negócio com plano profissional vigente. O app autenticado não é indexado
 * (layout raiz), então esta página liberta a indexação por conta própria, e só em produção. Sem telefone, endereço
 * ou coordenadas. Outros perfis seguem fora do índice.
 */
export function profileMetadata(
  slug: string,
  profile: BusinessProfile | null,
  indexable: boolean,
): Metadata {
  if (!profile) return { title: 'Perfil', robots: { index: false, follow: false } };
  const { name, description, cityName, categories, logoUrl } = profile;
  const summary = description ?? `${categories.join(', ')} em ${cityName}.`;
  return {
    title: name,
    description: summary,
    robots: { index: indexable, follow: indexable },
    alternates: { canonical: `/profiles/${encodeURIComponent(slug)}` },
    openGraph: {
      title: name,
      description: summary,
      type: 'website',
      locale: 'pt_BR',
      ...(logoUrl ? { images: [{ url: logoUrl, alt: `Logo de ${name}` }] } : {}),
    },
  };
}
