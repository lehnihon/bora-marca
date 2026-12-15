#!/usr/bin/env node
// Falha se o schema Drizzle mudou sem migration: roda `drizzle-kit generate` sobre uma cópia temporária das
// migrations e só aprova se a ferramenta disser explicitamente que não há mudanças. O drizzle-kit pode sair
// com código 0 mesmo após erro, então qualquer outra saída (drift ou erro) reprova.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
// Caminho relativo a `root`: o drizzle-kit corrompe caminhos absolutos de `out` (prefixa "./").
const relDir = join('node_modules', '.cache', `drizzle-check-${String(process.pid)}`);
const absDir = join(root, relDir);
mkdirSync(absDir, { recursive: true });
cpSync(join(root, 'drizzle'), join(absDir, 'drizzle'), { recursive: true });
const config = join(absDir, 'drizzle.config.mjs');
writeFileSync(
  config,
  `export default ${JSON.stringify({ dialect: 'postgresql', schema: './src/database/schema/index.ts', out: `./${join(relDir, 'drizzle')}` })};\n`,
);

let output;
try {
  try {
    output = execFileSync('pnpm', ['exec', 'drizzle-kit', 'generate', '--config', config], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    output = `${String(error.stdout ?? '')}${String(error.stderr ?? '')}`;
  }
  if (!/No schema changes/i.test(output)) {
    console.error('ERRO: o schema Drizzle mudou sem migration (ou o drizzle-kit falhou). Saída:\n');
    console.error(output.trim());
    console.error('\nRode `pnpm --filter @bora-marca/api db:generate` e revise a migration.');
    process.exit(1);
  }
  console.log('Migrations em dia com o schema.');
} finally {
  rmSync(absDir, { recursive: true, force: true });
}
