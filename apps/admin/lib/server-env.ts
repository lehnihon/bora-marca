/**
 * Configuração do servidor do web app (build e runtime Node). Não é segredo: é o endereço
 * interno da API usado pelo proxy e pelos Server Components. Fora de development/ci é obrigatório.
 */
export interface ServerEnv {
  readonly appEnv: string;
  readonly apiInternalUrl: string;
  readonly indexable: boolean;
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
  return { appEnv, apiInternalUrl: url.origin, indexable: appEnv === 'production' };
}
