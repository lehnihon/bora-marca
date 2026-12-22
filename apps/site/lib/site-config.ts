/**
 * Configuração pública do site, resolvida no build (static-first). Nenhum valor aqui é segredo:
 * são URLs públicas de destino dos CTAs. Fora de development/ci, as URLs são obrigatórias para
 * que canonical, sitemap e CTAs nunca apontem para localhost em produção.
 */
export interface SiteConfig {
  readonly appEnv: string;
  readonly siteUrl: URL;
  readonly webAppUrl: URL;
  readonly appStoreUrl: URL | undefined;
  readonly playStoreUrl: URL | undefined;
  readonly indexable: boolean;
}

const LOCAL_ENVS = new Set(['development', 'ci', 'test']);

function parseUrl(name: string, value: string | undefined, fallback: string | undefined): URL {
  const raw = value?.trim() || fallback;
  if (!raw) throw new Error(`${name} é obrigatória fora de development/ci.`);
  const url = new URL(raw);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`${name} precisa ser http(s).`);
  }
  return url;
}

function optionalUrl(name: string, value: string | undefined): URL | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;
  const url = new URL(raw);
  if (url.protocol !== 'https:') throw new Error(`${name} precisa ser https.`);
  return url;
}

export function resolveSiteConfig(env: Record<string, string | undefined>): SiteConfig {
  const appEnv = env['APP_ENV']?.trim() || 'development';
  const local = LOCAL_ENVS.has(appEnv);
  const siteUrl = parseUrl(
    'SITE_URL',
    env['SITE_URL'],
    local ? 'http://localhost:3001' : undefined,
  );
  const webAppUrl = parseUrl(
    'WEB_APP_URL',
    env['WEB_APP_URL'],
    local ? 'http://localhost:3002' : undefined,
  );
  if (!local && (siteUrl.protocol !== 'https:' || webAppUrl.protocol !== 'https:')) {
    throw new Error('SITE_URL e WEB_APP_URL precisam ser https fora de development/ci.');
  }
  return {
    appEnv,
    siteUrl,
    webAppUrl,
    appStoreUrl: optionalUrl('APP_STORE_URL', env['APP_STORE_URL']),
    playStoreUrl: optionalUrl('PLAY_STORE_URL', env['PLAY_STORE_URL']),
    // Somente produção é indexável; demais ambientes publicam robots com Disallow.
    indexable: appEnv === 'production',
  };
}

export const siteConfig: SiteConfig = resolveSiteConfig(process.env);

/** Destinos dos CTAs em apps/web. Rotas do web app são definidas nesta mesma task. */
export function webLink(
  path: '/' | '/business' | '/sign-in' | '/search' | `/search?${string}`,
): string {
  return new URL(path, siteConfig.webAppUrl).toString();
}
