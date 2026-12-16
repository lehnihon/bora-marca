import type { MetadataRoute } from 'next';

import { siteConfig } from '../lib/site-config';

export const dynamic = 'force-static';

/** Só produção é indexável; staging, CI e desenvolvimento publicam Disallow total. */
export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.indexable) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', siteConfig.siteUrl).toString(),
  };
}
