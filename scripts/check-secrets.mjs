#!/usr/bin/env node
// Verificação barata de segredos versionados: arquivos .env reais e padrões de credenciais conhecidos.
// Não substitui um scanner dedicado no CI; evita o erro mais comum antes do commit.
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PATTERNS = [
  { name: 'chave privada', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { name: 'AWS access key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'token GitHub', re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'token Slack', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'chave Stripe live', re: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/ },
  { name: 'DigitalOcean token', re: /\bdop_v1_[a-f0-9]{64}\b/ },
  {
    name: 'URL com senha embutida',
    re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:(?!\$\{)[^\s@/]{6,}@(?!localhost\b|127\.0\.0\.1\b|postgres\b)[^\s/]+/i,
  },
];

export function isForbiddenEnvFile(path) {
  const name = basename(path);
  return name === '.env' || (name.startsWith('.env.') && name !== '.env.example');
}

export function scanContent(path, content) {
  return PATTERNS.filter(({ re }) => re.test(content)).map(
    ({ name }) => `${path}: possível ${name}`,
  );
}

export function trackedAndNewFiles() {
  const out = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    {
      encoding: 'utf8',
    },
  );
  return out.split('\0').filter(Boolean);
}

function main() {
  const problems = [];
  for (const file of trackedAndNewFiles()) {
    if (isForbiddenEnvFile(file)) {
      problems.push(`${file}: arquivo de ambiente real não pode ser versionado (use .env.example)`);
      continue;
    }
    let content;
    try {
      content = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    if (content.includes('\0')) continue;
    problems.push(...scanContent(file, content));
  }
  if (problems.length > 0) {
    console.error(
      'Segredos potenciais encontrados:\n' + problems.map((p) => `  - ${p}`).join('\n'),
    );
    process.exit(1);
  }
  console.log('Nenhum segredo detectado.');
}

// Compara caminhos reais: `file://${argv[1]}` falhava com espaços (%20) e symlinks (/var no macOS),
// e o scan era pulado em silêncio com saída 0.
const isEntrypoint = () => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};
if (process.argv[1] && isEntrypoint()) main();
