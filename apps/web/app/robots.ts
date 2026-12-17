import type { MetadataRoute } from 'next';

import { resolveServerEnv } from '../lib/server-env';

/** Só as páginas públicas de perfil são indexáveis; o resto do app exige conta. */
export default function robots(): MetadataRoute.Robots {
  const { indexable, publicUrl } = resolveServerEnv(process.env);
  if (!indexable) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/profiles/', disallow: '/' },
    sitemap: `${publicUrl}/sitemap.xml`,
  };
}
