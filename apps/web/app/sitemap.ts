import { publicProfileIndexSchema } from '@bora-marca/contracts';
import type { MetadataRoute } from 'next';

import { serverClient } from '../lib/api/server';
import { resolveServerEnv } from '../lib/server-env';

/** Revalida a cada hora: um plano que vence sai do sitemap sem novo build. */
export const revalidate = 3600;

/**
 * Só perfis com plano profissional vigente têm página pública indexável. Fora de produção o sitemap fica vazio, e
 * uma falha da API também: sitemap incompleto é melhor que erro para o buscador.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { indexable, publicUrl } = resolveServerEnv(process.env);
  if (!indexable) return [];
  try {
    const api = await serverClient();
    const profiles = await api.request('/profiles', publicProfileIndexSchema);
    return profiles.map((profile) => ({
      url: `${publicUrl}/profiles/${encodeURIComponent(profile.slug)}`,
      lastModified: profile.updatedAt,
    }));
  } catch {
    return [];
  }
}
