#!/usr/bin/env node
// Regenera o schema do Better Auth com o gerador oficial e compara com o arquivo versionado (AC-03 da TASK-003).
// Qualquer diferença significa edição manual do arquivo gerado ou mudança de opção/plugin sem regenerar.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const committed = join(root, 'src/database/schema/auth.generated.ts');
const dir = mkdtempSync(join(tmpdir(), 'auth-schema-'));
const fresh = join(dir, 'auth.generated.ts');

try {
  execFileSync(
    'pnpm',
    [
      'exec',
      'auth',
      'generate',
      '--config',
      'src/modules/auth/auth.schema-config.ts',
      '--output',
      fresh,
      '--yes',
    ],
    { cwd: root, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  if (readFileSync(fresh, 'utf8') !== readFileSync(committed, 'utf8')) {
    console.error(
      'ERRO: src/database/schema/auth.generated.ts difere do gerador oficial. Rode `pnpm --filter @bora-marca/api auth:generate`, revise o diff e gere a migration.',
    );
    process.exit(1);
  }
  console.log('Schema do Better Auth idêntico ao gerado.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
