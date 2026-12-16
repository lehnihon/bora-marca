import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { listFiles, webRoot } from './helpers.js';

const nextDir = join(webRoot, '.next');
const repoRoot = join(webRoot, '..', '..');

function clientChunks(): string[] {
  const chunks = listFiles(join(nextDir, 'static')).filter((file) => file.endsWith('.js'));
  if (chunks.length === 0) {
    throw new Error(
      'Nenhum chunk de cliente: rode `pnpm --filter @bora-marca/web build` antes dos testes.',
    );
  }
  return chunks;
}

/** Valores sensíveis do `.env` local (ausente no CI): nunca podem aparecer no bundle. */
function localSecretValues(): string[] {
  const file = join(repoRoot, '.env');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => /^([A-Z0-9_]+)=(.*)$/.exec(line.trim()))
    .filter((match): match is RegExpExecArray => match !== null)
    .filter(([, key]) => /SECRET|PASSWORD|TOKEN|_KEY$|DATABASE_URL/.test(key ?? ''))
    .map(([, , value]) => (value ?? '').replace(/^["']|["']$/g, ''))
    .filter((value) => value.length >= 8);
}

describe('bundle de cliente (TASK-004 CLIENT-10)', () => {
  const chunks = clientChunks().map((file) => ({ file, source: readFileSync(file, 'utf8') }));

  it('não contém banco, adapters do servidor nem o endereço interno da API', () => {
    for (const { file, source } of chunks) {
      expect(source, file).not.toMatch(
        /drizzle|kysely|nodemailer|better-auth\/adapters|postgres:\/\/|DATABASE_URL|API_INTERNAL_URL|SEED_USER_PASSWORD|-----BEGIN/,
      );
    }
  });

  it('não contém valores de segredo do .env local', () => {
    const secrets = localSecretValues();
    for (const { file, source } of chunks) {
      for (const secret of secrets) expect(source.includes(secret), file).toBe(false);
    }
  });

  it('não chama funções administrativas da API', () => {
    for (const { file, source } of chunks)
      expect(source, file).not.toMatch(/\/api\/v1\/admin|role-assignments/);
  });
});

describe('cabeçalhos de segurança no build', () => {
  const manifest = JSON.parse(readFileSync(join(nextDir, 'routes-manifest.json'), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const all = manifest.headers.find((entry) => entry.source === '/:path*');
  const header = (key: string) => all?.headers.find((h) => h.key === key)?.value;

  it('aplica nosniff, DENY, Referrer-Policy e Permissions-Policy em todas as rotas', () => {
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    // Só a própria origem pede a posição (tela “Onde você atende”); câmera, microfone e pagamento seguem negados.
    expect(header('Permissions-Policy')).toBe(
      'camera=(), microphone=(), geolocation=(self), payment=()',
    );
  });
});
