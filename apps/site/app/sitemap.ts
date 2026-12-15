import type { MetadataRoute } from 'next';

import { siteConfig } from '../lib/site-config';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: new URL('/', siteConfig.siteUrl).toString(), changeFrequency: 'monthly', priority: 1 },
  ];
}
