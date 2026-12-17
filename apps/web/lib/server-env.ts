/**
 * Configuração do servidor do web app (build e runtime Node). Não é segredo: é o endereço
 * interno da API usado pelo proxy e pelos Server Components. Fora de development/ci é obrigatório.
 */
export interface ServerEnv {
  readonly appEnv: string;
  readonly apiInternalUrl: string;
  readonly indexable: boolean;
  /** Origem pública do web app, para sitemap e links absolutos. */
  readonly publicUrl: string;
}

const LOCAL_ENVS = new Set(['development', 'ci', 'test']);

export function resolveServerEnv(env: Record<string, string | undefined>): ServerEnv {
  const appEnv = env['APP_ENV']?.trim() || 'development';
  const local = LOCAL_ENVS.has(appEnv);
  const raw = env['API_INTERNAL_URL']?.trim() || (local ? 'http://localhost:3000' : undefined);
  if (!raw) throw new Error('API_INTERNAL_URL é obrigatória fora de development/ci.');
  const url = new URL(raw);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('API_INTERNAL_URL precisa ser http(s).');
  }
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error('API_INTERNAL_URL deve ser só a origem da API, sem caminho.');
  }
  const publicUrl = env['WEB_PUBLIC_URL']?.trim() || (local ? 'http://localhost:3002' : undefined);
  if (!publicUrl) throw new Error('WEB_PUBLIC_URL é obrigatória fora de development/ci.');
  const origin = new URL(publicUrl);
  if (origin.protocol !== 'http:' && origin.protocol !== 'https:') {
    throw new Error('WEB_PUBLIC_URL precisa ser http(s).');
  }
  return {
    appEnv,
    apiInternalUrl: url.origin,
    indexable: appEnv === 'production',
    publicUrl: origin.origin,
  };
}
