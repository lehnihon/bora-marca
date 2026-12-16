import type { MetadataRoute } from 'next';

/** Backoffice nunca é indexado, em nenhum ambiente. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
